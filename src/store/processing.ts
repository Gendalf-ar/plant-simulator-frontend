import type { StoreApi } from 'zustand';
import { EQUIPMENT_SHOP } from '../config/equipment';
import {
  calculatePress, getDryValue, getPlateHeat, getRack, isDry, LIMITS, MAX_BATCHES, MAX_JARS,
} from '../utils/rosin';
import type { PressNote, PressResult, PressSettings, RawBatch, RosinJar } from '../utils/rosin';

export interface PressOrder extends PressSettings {
  batchId: string;
  pressId: string;
  /** Сколько граммов заложить */
  load: number;
}

/** Переработка: сушка, пресс и готовый розин. Часть игрового хранилища, поэтому сохраняется вместе с ним */
export interface ProcessingState {
  batches: RawBatch[];
  rosin: RosinJar[];
  /** Лучший отжим каждого сорта */
  pressNotes: PressNote[];
  rosinStats: { presses: number; grams: number; bestQuality: number };
  /** Почему урожай нельзя повесить сушиться. null – можно */
  getDryingProblem: () => string | null;
  dryHarvest: (harvest: Pick<RawBatch, 'strainId' | 'quality' | 'grams' | 'value'>) => boolean;
  /** Продаёт сухие цветы и возвращает выручку */
  sellBatch: (id: string) => number;
  pressBatch: (order: PressOrder) => PressResult | null;
  /** Продаёт банку, без номера – все */
  sellRosin: (id?: string) => number;
}

interface Owner extends ProcessingState {
  inventory: { id: string; quantity: number }[];
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
}

const createId = (kind: string) => `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const isBetween = (value: number, min: number, max: number) => value >= min && value <= max;

export const createProcessing = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): ProcessingState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  const has = (id: string) => get().inventory.some((i) => i.id === id && i.quantity >= 1);

  return {
    batches: [],
    rosin: [],
    pressNotes: [],
    rosinStats: { presses: 0, grams: 0, bestQuality: 0 },

    getDryingProblem: () => {
      const { batches, inventory } = get();
      if (batches.length >= MAX_BATCHES) return 'Склад полон: продайте или отожмите сухие цветы';
      const drying = batches.filter((b) => !isDry(b, Date.now())).length;
      return drying >= getRack(inventory).dryingPlaces ? 'В сушилке нет места' : null;
    },

    dryHarvest: (harvest) => {
      if (get().getDryingProblem()) return false;
      const readyAt = Date.now() + getRack(get().inventory).dryingMinutes * 60_000;
      set({ batches: [...get().batches, { ...harvest, id: createId('batch'), readyAt }] });
      return true;
    },

    sellBatch: (id) => {
      const batch = get().batches.find((b) => b.id === id);
      if (!batch || !isDry(batch, Date.now())) return 0;
      const coins = getDryValue(batch);
      set({ batches: get().batches.filter((b) => b.id !== id) });
      get().addCoins(coins);
      return coins;
    },

    pressBatch: ({ batchId, pressId, load, ...settings }) => {
      const { batches, rosin, pressNotes, rosinStats, inventory } = get();
      const batch = batches.find((b) => b.id === batchId);
      const press = EQUIPMENT_SHOP.presses.find((p) => p.id === pressId);
      const bagId = `press-bag-${settings.micron}`;
      if (!batch || !press || !isDry(batch, Date.now()) || rosin.length >= MAX_JARS) return null;
      if (!has(press.id) || !has(bagId) || !has('press-paper')) return null;
      const { temperature, seconds, tons } = LIMITS;
      if (
        !isBetween(load, Math.min(LIMITS.grams.min, batch.grams), Math.min(press.loadGrams, batch.grams)) ||
        !isBetween(settings.temperature, temperature.min, temperature.max) ||
        !isBetween(settings.seconds, seconds.min, seconds.max) ||
        !isBetween(settings.tons, tons.min, press.maxTons)
      ) return null;

      const result = calculatePress(batch, load, settings, getPlateHeat(press, settings.temperature));
      const score = result.quality * result.yieldPercent;
      const isBest = score > (pressNotes.find((n) => n.strainId === batch.strainId)?.score ?? 0);
      const rest = batch.grams - load;
      set({
        // Выручка делится по весу, поэтому частями отжимать не выгоднее и не дороже
        batches: batches.flatMap((b) => (b.id !== batchId ? [b] : rest > 0 ? [{ ...b, grams: rest, value: b.value * (rest / b.grams) }] : [])),
        inventory: inventory
          .map((i) => (i.id === bagId || i.id === 'press-paper' ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0),
        rosin: [...rosin, { id: createId('rosin'), strainId: batch.strainId, quality: result.quality, grams: result.grams, coins: result.coins }],
        pressNotes: isBest
          ? [...pressNotes.filter((n) => n.strainId !== batch.strainId), {
              ...settings, strainId: batch.strainId, load, quality: result.quality, yieldPercent: result.yieldPercent, score,
            }]
          : pressNotes,
        rosinStats: {
          presses: rosinStats.presses + 1,
          grams: Math.round((rosinStats.grams + result.grams) * 10) / 10,
          bestQuality: Math.max(rosinStats.bestQuality, result.quality),
        },
      });
      get().addExperience(result.exp);
      return { ...result, isBest };
    },

    sellRosin: (id) => {
      const sold = get().rosin.filter((jar) => id === undefined || jar.id === id);
      const coins = sold.reduce((sum, jar) => sum + jar.coins, 0);
      if (!coins) return 0;
      set({ rosin: get().rosin.filter((jar) => !sold.includes(jar)) });
      get().addCoins(coins);
      return coins;
    },
  };
};
