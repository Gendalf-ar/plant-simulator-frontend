import type { StoreApi } from 'zustand';
import { DAILY_TRIES, getGameReward, pickGiftSeed, SEED_CHANCE } from '../data/games';
import type { GameId } from '../data/games';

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
  buyEquipment: (type: string, id: string, price?: number) => boolean;
  getTodayDate: () => string;
}

export const createGames = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): GamesState => {
  const set = (games: GamesState['games']) => setState({ games } as Partial<T>);
  const giveBottle = (): string | null => {
    const count = (id: string) => get().inventory.find((i) => i.id === id)?.quantity ?? 0;
    // Дарим тот, которого меньше
    const isDown = count('ph-down') <= count('ph-up');
    return get().buyEquipment('phAdjuster', isDown ? 'ph-down' : 'ph-up', 0) ? `Флакон ${isDown ? 'PH-' : 'PH+'}` : null;
  };
  const giveSeed = (level: number): string | null => {
    if (Math.random() >= SEED_CHANCE) return null;
    const seed = pickGiftSeed(level);
    return get().addSeed(seed.id) ? `Семя «${seed.name}»` : null;
  };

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
      const extra = stars < 3 ? null : id === 'ph' ? giveBottle() : giveSeed(level);
      get().addCoins(reward.coins);
      get().addExperience(reward.exp);
      return { ...reward, extra };
    },
  };
};
