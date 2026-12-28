import type { StoreApi } from 'zustand';
import { BREEDING_LEVEL } from '../config/seeds/breeding';
import { DAILY_TRIES, getGameReward, pickGiftPollen, pickGiftSeed, SEED_CHANCE } from '../data/games';
import type { GameId } from '../data/games';
import { MAX_POLLEN } from './breeding';

export interface GameGift {
  coins: number;
  exp: number;
  /** Что досталось сверх монет */
  extra: string | null;
}

/** Мини-игры. Результат считается на телефоне, поэтому награда маленькая и только три раза в день */
export interface GamesState {
  games: { date: string; claimed: number; best: Partial<Record<GameId, number>> };
  getGameTries: () => number;
  /** Запоминает лучшее время. Возвращает true, если это рекорд */
  recordGame: (id: GameId, seconds: number) => boolean;
  claimGame: (id: GameId, stars: number) => GameGift | null;
}

interface Owner extends GamesState {
  profile: { level: number };
  inventory: { id: string; quantity: number }[];
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
  addSeed: (strainId: string) => boolean;
  pollen: Record<string, number>;
  addPollen: (strainId: string) => boolean;
  buyEquipment: (type: string, id: string, price?: number) => boolean;
  getTodayDate: () => string;
}

export const createGames = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): GamesState => {
  const set = (games: GamesState['games']) => setState({ games } as Partial<T>);
  const count = (id: string) => get().inventory.find((i) => i.id === id)?.quantity ?? 0;
  // Дарим тот флакон, которого меньше
  const giveBottle = (): string | null => {
    const isDown = count('ph-down') <= count('ph-up');
    return get().buyEquipment('phAdjuster', isDown ? 'ph-down' : 'ph-up', 0) ? `Флакон ${isDown ? 'PH-' : 'PH+'}` : null;
  };
  const giveSeed = (level: number): string | null => {
    if (Math.random() >= SEED_CHANCE) return null;
    const seed = pickGiftSeed(level);
    return get().addSeed(seed.id) ? `Семя «${seed.name}»` : null;
  };

  const giveFertilizer = (): string | null => {
    const isVeg = count('fertilizer-veg-basic') <= count('fertilizer-bloom-basic');
    return get().buyEquipment('fertilizer', isVeg ? 'fertilizer-veg-basic' : 'fertilizer-bloom-basic', 0) ? `Удобрение для ${isVeg ? 'роста' : 'цветения'}` : null;
  };
  const givePollen = (level: number): string | null => {
    if (level < BREEDING_LEVEL) return null;
    const strain = pickGiftPollen(level, (id) => (get().pollen[id] ?? 0) < MAX_POLLEN);
    return strain && get().addPollen(strain.id) ? `Пыльца «${strain.name}»` : null;
  };
  const EXTRAS: Record<GameId, (level: number) => string | null> = { ph: giveBottle, sort: giveSeed, pollen: givePollen, prune: giveFertilizer };

  return {
    games: { date: '', claimed: 0, best: {} },

    // Только вперёд: возврат на вчера не даёт новых попыток
    getGameTries: () => (get().getTodayDate() > get().games.date ? DAILY_TRIES : Math.max(0, DAILY_TRIES - get().games.claimed)),

    recordGame: (id, seconds) => {
      const { games } = get();
      const old = games.best[id];
      if (old !== undefined && old <= seconds) return false;
      set({ ...games, best: { ...games.best, [id]: seconds } });
      return old !== undefined;
    },

    claimGame: (id, stars) => {
      const { games, getTodayDate, getGameTries, profile: { level } } = get();
      if (!(stars >= 1 && stars <= 3) || getGameTries() === 0) return null;
      const today = getTodayDate();
      set(today > games.date ? { ...games, date: today, claimed: 1 } : { ...games, claimed: games.claimed + 1 });
      const reward = getGameReward(level, stars);
      const extra = stars < 3 ? null : EXTRAS[id](level);
      get().addCoins(reward.coins);
      get().addExperience(reward.exp);
      return { ...reward, extra };
    },
  };
};
