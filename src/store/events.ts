import type { StoreApi } from 'zustand';
import { findDecor } from '../data/decor';
import { getEventSeed, getRepeatCoins, getTaskReward, getWeek, getWeekEvent, PRIZE_SEEDS, TASKS_FOR_PRIZE } from '../data/events';
import type { EventAction } from '../data/events';
import type { Achievement } from '../types/game';
import { updateRosinAchievements } from '../utils/rosinAchievements';
import type { BreedingState } from './breeding';
import type { DecorState } from './decor';
import type { ProcessingState } from './processing';
import type { RarityState } from './rarity';

/** Как у игрока идёт событие одной недели */
export interface EventProgress {
  week: number;
  done: Record<string, number>;
  /** Сорта, которые уже зачтены в задание на разные сорта */
  strains: string[];
  /** Полученные награды: номера заданий и prize */
  claimed: string[];
}

export interface EventState {
  event: EventProgress;
  /** Прошлые недели, за которые остались неполученные награды. Они ждут сколько угодно */
  pastEvents: EventProgress[];
  /** Начинает новое событие, когда сменилась неделя */
  refreshEvent: () => void;
  trackEvent: (action: EventAction) => void;
  /** Награда за задание этой или прошлой недели */
  claimEventTask: (week: number, taskId: string) => { coins: number } | null;
  /** Главный приз: украшение и семена, а если украшение уже есть – монеты и семена */
  claimEventPrize: (week: number) => { decorId: string | null; coins: number; seedName: string } | null;
}

interface Owner extends EventState, Pick<RarityState, 'countEventPrize'>, Pick<DecorState, 'decorOwned'>, Pick<ProcessingState, 'rosinStats' | 'pressNotes'>, Pick<BreedingState, 'ownStrains'> {
  profile: { level: number };
  achievements: Achievement[];
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
  addSeed: (strainId: string) => boolean;
}

const createProgress = (week: number): EventProgress => ({ week, done: {}, strains: [], claimed: [] });

export const isTaskDone = ({ week, done }: EventProgress, taskId: string): boolean => {
  const task = getWeekEvent(week).tasks.find((t) => t.id === taskId);
  return !!task && (done[taskId] ?? 0) >= task.target;
};
export const countDoneTasks = (progress: EventProgress): number =>
  getWeekEvent(progress.week).tasks.filter((t) => isTaskDone(progress, t.id)).length;
export const isPrizeReady = (progress: EventProgress): boolean =>
  countDoneTasks(progress) >= TASKS_FOR_PRIZE && !progress.claimed.includes('prize');
/** Сколько наград можно забрать прямо сейчас */
export const countReadyRewards = (progress: EventProgress): number =>
  getWeekEvent(progress.week).tasks.filter((t) => isTaskDone(progress, t.id) && !progress.claimed.includes(t.id)).length + Number(isPrizeReady(progress));

/** Вместе с прошлыми неделями */
export const countAllRewards = ({ event, pastEvents }: Pick<EventState, 'event' | 'pastEvents'>): number =>
  [event, ...pastEvents].reduce((sum, p) => sum + countReadyRewards(p), 0);

export const createEvents = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): EventState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  const find = (week: number) => [get().event, ...get().pastEvents].find((p) => p.week === week);
  const markClaimed = (progress: EventProgress, id: string) => {
    const next = { ...progress, claimed: [...progress.claimed, id] };
    if (progress === get().event) set({ event: next });
    else set({ pastEvents: get().pastEvents.map((p) => (p === progress ? next : p)).filter((p) => countReadyRewards(p) > 0) });
  };

  return {
    event: createProgress(0),
    pastEvents: [],

    refreshEvent: () => {
      const { event, pastEvents } = get();
      const week = getWeek();
      // Только вперёд. После перелёта в другой часовой пояс неделя может на время стать прошлой
      if (week <= event.week) return;
      set({ event: createProgress(week), pastEvents: countReadyRewards(event) > 0 ? [event, ...pastEvents] : pastEvents });
    },

    trackEvent: (action) => {
      get().refreshEvent();
      const { event } = get();
      const done = { ...event.done };
      let { strains } = event;
      for (const task of getWeekEvent(event.week).tasks) {
        if (!task.fits(action) || isTaskDone(event, task.id)) continue;
        if (task.isDistinct && action.kind === 'harvest') {
          if (strains.includes(action.strainId)) continue;
          strains = [...strains, action.strainId];
        }
        done[task.id] = (done[task.id] ?? 0) + 1;
      }
      set({ event: { ...event, done, strains } });
    },

    claimEventTask: (week, taskId) => {
      const progress = find(week);
      if (!progress || !isTaskDone(progress, taskId) || progress.claimed.includes(taskId)) return null;
      const { coins, exp } = getTaskReward(get().profile.level);
      markClaimed(progress, taskId);
      get().addCoins(coins);
      get().addExperience(exp);
      return { coins };
    },

    claimEventPrize: (week) => {
      const progress = find(week);
      if (!progress || !isPrizeReady(progress)) return null;
      const event = getWeekEvent(progress.week);
      const { profile, decorOwned } = get();
      const isNew = !!findDecor(event.prize) && !decorOwned.includes(event.prize);
      const coins = isNew ? 0 : getRepeatCoins(profile.level);
      const seed = getEventSeed(event, profile.level);
      markClaimed(progress, 'prize');
      get().countEventPrize(progress.week);
      if (isNew) {
        set({ decorOwned: [...decorOwned, event.prize] });
        set({ achievements: updateRosinAchievements(get().achievements, get()) });
      } else get().addCoins(coins);
      for (let i = 0; i < PRIZE_SEEDS; i++) get().addSeed(seed.id);
      return { decorId: isNew ? event.prize : null, coins, seedName: seed.name };
    },
  };
};
