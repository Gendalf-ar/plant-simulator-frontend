import type { StoreApi } from 'zustand';
import { ALBUM_REWARDS, createAlbumFromWorkshop, getRewardProgress } from '../data/album';
import type { Album } from '../data/album';
import { CALENDAR, getBestStrain, getCalendarReward } from '../data/calendar';
import type { CalendarDay } from '../data/calendar';
import { createDayOffers } from '../utils/dayShop';
import type { DayOffer } from '../utils/dayShop';
import type { ProcessingState } from './processing';

export type AlbumNews = 'new' | 'record' | null;

/** То, ради чего заходят каждый день: календарь, альбом и магазин дня. Часть игрового хранилища */
export interface DailyState {
  /** Сколько подарков календаря получено за всё время. Пропуск дня ничего не сбрасывает */
  calendarClaims: number;
  lastDailyRewardDate: string;
  /** day – номер дня в календаре от 1, done – сколько дней уже закрыто */
  getCalendar: () => { day: number; done: number; canClaim: boolean };
  claimDailyReward: () => CalendarDay | null;

  album: Album;
  claimedAlbumRewards: string[];
  /** Записывает урожай в альбом и говорит, чем он примечателен */
  recordHarvest: (strainId: string, quality: number) => AlbumNews;
  claimAlbumReward: (id: string) => number;

  dayShop: { date: string; offers: DayOffer[] };
  /** Приносит новые товары, когда начался новый день */
  refreshDayShop: () => void;
  buyDayOffer: (itemId: string) => boolean;
}

interface Owner extends DailyState {
  profile: { coins: number; level: number };
  inventory: { id: string; quantity: number }[];
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
  addSeed: (strainId: string) => boolean;
  buySeed: (strainId: string, price?: number) => boolean;
  buyEquipment: (type: string, id: string, price?: number) => boolean;
  generateDailyQuests: () => void;
  getTodayDate: () => string;
}

export const createDaily = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): DailyState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);

  return {
    calendarClaims: 0,
    lastDailyRewardDate: '',

    getCalendar: () => {
      const { calendarClaims, lastDailyRewardDate, getTodayDate } = get();
      // Только вперёд: возврат на вчера не даёт получить подарок ещё раз
      const canClaim = getTodayDate() > lastDailyRewardDate;
      const passed = calendarClaims % CALENDAR.length;
      // Последний день остаётся закрытым до завтра, потом календарь начинается заново
      const done = passed === 0 && calendarClaims > 0 && !canClaim ? CALENDAR.length : passed;
      return { day: canClaim ? done + 1 : done, done, canClaim };
    },

    claimDailyReward: () => {
      const { day, canClaim } = get().getCalendar();
      if (!canClaim) return null;
      const reward = getCalendarReward(day, get().profile.level);
      set({ calendarClaims: get().calendarClaims + 1, lastDailyRewardDate: get().getTodayDate() });
      const { gift } = reward;
      if (gift?.kind === 'item') get().buyEquipment(gift.type, gift.id, 0);
      else if (gift) get().addSeed(gift.kind === 'seed' ? gift.id : getBestStrain(get().profile.level).id);
      get().addCoins(reward.coins);
      get().addExperience(reward.exp);
      get().generateDailyQuests();
      return reward;
    },

    album: {},
    claimedAlbumRewards: [],

    recordHarvest: (strainId, quality) => {
      const { album } = get();
      const old = album[strainId];
      set({ album: { ...album, [strainId]: { harvests: (old?.harvests ?? 0) + 1, bestQuality: Math.max(old?.bestQuality ?? 0, quality) } } });
      if (!old) return 'new';
      return old.bestQuality > 0 && quality > old.bestQuality ? 'record' : null;
    },

    claimAlbumReward: (id) => {
      const { album, claimedAlbumRewards } = get();
      const reward = ALBUM_REWARDS.find((r) => r.id === id);
      if (!reward || claimedAlbumRewards.includes(id) || getRewardProgress(album, reward) < reward.target) return 0;
      set({ claimedAlbumRewards: [...claimedAlbumRewards, id] });
      get().addCoins(reward.coins);
      get().addExperience(reward.exp);
      return reward.coins;
    },

    dayShop: { date: '', offers: [] },

    refreshDayShop: () => {
      const { dayShop, profile, inventory, getTodayDate } = get();
      const date = getTodayDate();
      if (date > dayShop.date) set({ dayShop: { date, offers: createDayOffers(date, { ...profile, inventory }) } });
    },

    buyDayOffer: (itemId) => {
      const { dayShop, buySeed, buyEquipment } = get();
      const offer = dayShop.offers.find((o) => o.itemId === itemId);
      if (!offer || offer.isBought) return false;
      const buy = (price: number) => (offer.type === 'seed' ? buySeed(itemId, price) : buyEquipment(offer.type, itemId, price));
      // Первая штука несёт цену всего набора
      if (!buy(offer.price)) return false;
      for (let i = 1; i < offer.count; i++) buy(0);
      set({ dayShop: { ...dayShop, offers: dayShop.offers.map((o) => (o === offer ? { ...o, isBought: true } : o)) } });
      return true;
    },
  };
};

/** Сохранения, сделанные до появления календаря и альбома */
export const fillDailyState = (saved: Partial<DailyState & ProcessingState> & { dailyStreak?: number }): Partial<DailyState> => {
  const { batches = [], rosin = [], pressNotes = [], prepNotes = [] } = saved;
  return {
    calendarClaims: saved.calendarClaims ?? saved.dailyStreak ?? 0,
    album: saved.album ?? createAlbumFromWorkshop(batches, [...rosin, ...pressNotes, ...prepNotes]),
  };
};
