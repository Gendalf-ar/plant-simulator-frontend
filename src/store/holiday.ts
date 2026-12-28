import type { StoreApi } from 'zustand';
import { getBestStrain } from '../data/calendar';
import { countClaimed, countHolidayGifts, getHoliday, getHolidayReward, HOLIDAY_GIFTS } from '../data/holiday';
import type { HolidayGift, HolidayProgress } from '../data/holiday';
import { getDecorPlaces, findDecor } from '../data/decor';
import type { Achievement } from '../types/game';
import { updateRosinAchievements } from '../utils/rosinAchievements';
import type { BreedingState } from './breeding';
import { withDecor } from './decor';
import type { DecorState } from './decor';
import type { ProcessingState } from './processing';
import type { RarityState } from './rarity';

/** Новогодние подарки. Часть игрового хранилища */
export interface HolidayState {
  holiday: HolidayProgress;
  /** Забирает следующий подарок. isRepeat – такая вещь уже была, вместо неё монеты */
  claimHolidayGift: () => { gift: HolidayGift; coins: number; isRepeat: boolean } | null;
}

interface Owner extends HolidayState, Pick<DecorState, 'decor' | 'decorOwned'>, Pick<RarityState, 'frame' | 'frames'>, Pick<ProcessingState, 'rosinStats' | 'pressNotes'>, Pick<BreedingState, 'ownStrains'> {
  profile: { coins: number; experience: number; level: number; totalHarvests: number };
  achievements: Achievement[];
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
  addSeed: (strainId: string) => boolean;
  buyEquipment: (type: string, id: string, price?: number) => boolean;
}

export const createHoliday = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): HolidayState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);

  return {
    holiday: { year: 0, claimed: 0 },

    claimHolidayGift: () => {
      const { holiday, profile, decor, decorOwned, frame, frames } = get();
      const now = getHoliday();
      if (!now || countHolidayGifts(holiday) === 0) return null;
      const claimed = countClaimed(holiday);
      const gift = HOLIDAY_GIFTS[claimed];
      const { gives } = gift;
      const isRepeat = (gives?.kind === 'decor' && decorOwned.includes(gives.id)) || (gives?.kind === 'frame' && frames.includes(gives.id));
      const { coins, exp } = getHolidayReward(gift, profile.level, isRepeat);
      set({ holiday: { year: now.year, claimed: claimed + 1 } });

      if (gives?.kind === 'decor' && !isRepeat) {
        // Ставим сразу, если место свободно. Украшения, которые выбрал игрок, не трогаем
        const hasPlace = getDecorPlaces(findDecor(gives.id)!.kind).some((place) => !decor[place]);
        set({ decorOwned: [...decorOwned, gives.id], ...(hasPlace && { decor: withDecor(decor, gives.id) }) });
        set({ achievements: updateRosinAchievements(get().achievements, get()) });
      } else if (gives?.kind === 'frame' && !isRepeat) {
        set({ frames: [...frames, gives.id], frame: frame ?? gives.id });
      } else if (gives?.kind === 'seeds') {
        for (let i = 0; i < gives.count; i++) get().addSeed(gives.id ?? getBestStrain(profile.level).id);
      } else if (gives?.kind === 'item') {
        for (let i = 0; i < gives.count; i++) get().buyEquipment(gives.type, gives.id, 0);
      }
      get().addCoins(coins);
      get().addExperience(exp);
      return { gift, coins, isRepeat };
    },
  };
};
