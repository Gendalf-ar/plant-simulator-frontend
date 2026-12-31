import { getNow } from '../utils/clock';
import type { StoreApi } from 'zustand';
import { EQUIPMENT_SHOP } from '../config/equipment';
import {
  calculatePress, canPress, getYieldBoost, FROZEN_WEIGHT, getDryValue, getFreezer, getKind, getPlateHeat, getPressLoad, isDry, isFree, LIMITS, MAX_BATCHES, MAX_JARS,
} from '../utils/rosin';
import { applyDrying, canCure, closeJar, CURE_STEPS, DRY_ROOM_LIMITS, getDryingMinutes, getJars, getRack, needsAiring, openJar, START_ROOM } from '../utils/curing';
import type { DryRoom } from '../utils/curing';
import { calculatePrep, PREP } from '../utils/extraction';
import type { PrepNote, PrepResult } from '../utils/extraction';
import { updateRosinAchievements } from '../utils/rosinAchievements';
import type { Achievement } from '../types/game';
import { ICE } from '../config/equipment/extraction';
import type { EventState } from './events';
import { getMasteryBonus } from '../data/mastery';
import { getTaskReward, getWeek } from '../data/events';
import { changeScent, fitsScentOrder, getDryScentLoss, getScents, ORDER_BONUS, PREP_SCENT_LOSS } from '../utils/scent';
import type { Scent } from '../config/seeds/scents';
import type { MasteryState } from './mastery';
import type { PrepKind, PressNote, PressResult, PressSettings, RawBatch, RosinJar } from '../utils/rosin';

export interface PressOrder extends PressSettings {
  batchId: string;
  pressId: string;
  /** Сколько граммов заложить */
  load: number;
}

export interface PrepOrder {
  batchId: string;
  load: number;
  minutes: number;
}

/** grams – вес после сушки */
type FreshHarvest = Pick<RawBatch, 'strainId' | 'quality' | 'grams' | 'value' | 'resinBoost' | 'scent'>;

/** Переработка: сушка, пресс и готовый розин. Часть игрового хранилища, поэтому сохраняется вместе с ним */
export interface ProcessingState {
  batches: RawBatch[];
  rosin: RosinJar[];
  /** Лучший отжим каждого сорта */
  pressNotes: PressNote[];
  /** Лучшее время просеивания и стирки каждого сорта */
  prepNotes: PrepNote[];
  rosinStats: { presses: number; grams: number; bestQuality: number };
  /** Климат в сушильном шкафу. Действует на урожай, который повесят после настройки */
  dryRoom: DryRoom;
  setDryRoom: (room: DryRoom) => void;
  /** Почему цветы нельзя поставить на выдержку. null – можно */
  getCuringProblem: () => string | null;
  /** Кладёт сухие цветы в банку */
  cureBatch: (id: string) => boolean;
  /** Проветривает банку, когда подошло время */
  airBatch: (id: string) => boolean;
  /** Достаёт цветы раньше срока. Прошедшие проветривания остаются */
  takeFromJar: (id: string) => void;
  /** Почему урожай нельзя повесить сушиться. null – можно */
  getDryingProblem: () => string | null;
  dryHarvest: (harvest: FreshHarvest) => boolean;
  /** Почему урожай нельзя заморозить. null – можно */
  getFreezingProblem: () => string | null;
  freezeHarvest: (harvest: FreshHarvest) => boolean;
  /** Продаёт сырьё и возвращает выручку */
  sellBatch: (id: string) => number;
  /** Просеивает цветы в сифт или стирает их в хэш */
  prepareBatch: (kind: PrepKind, order: PrepOrder) => PrepResult | null;
  pressBatch: (order: PressOrder) => PressResult | null;
  /** Продаёт банку, без номера – все */
  sellRosin: (id?: string) => number;
  /** Самый сильный запах каждого вида и сорт, у которого он вышел */
  scentBook: Partial<Record<Scent, { strength: number; strainId: string }>>;
  noteScent: (strainId: string, strength?: number) => void;
  /** Неделя, когда дегустатору уже отдали партию */
  scentOrderWeek: number;
  /** Отдаёт партию цветов или розина дегустатору и возвращает плату */
  sendScent: (id: string) => number;
}

interface Owner extends ProcessingState, Pick<MasteryState, 'mastery'>, Pick<EventState, 'trackEvent'> {
  inventory: { id: string; quantity: number }[];
  profile: { level: number };
  achievements: Achievement[];
  addCoins: (amount: number) => void;
  addExperience: (amount: number) => void;
}

const createId = (kind: string) => `${kind}_${getNow()}_${Math.random().toString(36).slice(2, 8)}`;
const round1 = (value: number) => Math.round(value * 10) / 10;

/** Забирает часть сырья. Стоимость делится по весу, поэтому дробить сырьё не выгодно и не вредно */
const takePart = (batches: RawBatch[], id: string, load: number): RawBatch[] =>
  batches.flatMap((b) => {
    if (b.id !== id) return [b];
    const grams = round1(b.grams - load);
    return grams > 0 ? [{ ...b, grams, value: b.value * (grams / b.grams) }] : [];
  });

/** Одинаковое сырьё ссыпается вместе, чтобы не отжимать крошки по отдельности */
const addPart = (batches: RawBatch[], part: RawBatch): RawBatch[] => {
  const same = batches.find((b) => b.strainId === part.strainId && b.kind === part.kind && b.micron === part.micron);
  if (!same) return [...batches, part];
  const grams = round1(same.grams + part.grams);
  const quality = Math.round((same.quality * same.grams + part.quality * part.grams) / (same.grams + part.grams));
  const scent = same.scent === undefined || part.scent === undefined ? undefined : Math.round((same.scent * same.grams + part.scent * part.grams) / (same.grams + part.grams));
  const resinBoost = ((same.resinBoost ?? 0) * same.grams + (part.resinBoost ?? 0) * part.grams) / (same.grams + part.grams);
  return batches.map((b) => (b === same ? { ...same, grams, quality, resinBoost, scent, value: same.value + part.value, readyAt: Math.max(same.readyAt, part.readyAt) } : b));
};

const isBetween = (value: number, min: number, max: number) => value >= min && value <= max;

export const createProcessing = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): ProcessingState => {
  const set = (change: Partial<Owner>) => setState(change as Partial<T>);
  const has = (id: string) => get().inventory.some((i) => i.id === id && i.quantity >= 1);

  return {
    batches: [],
    rosin: [],
    pressNotes: [],
    prepNotes: [],
    rosinStats: { presses: 0, grams: 0, bestQuality: 0 },
    dryRoom: START_ROOM,
    scentBook: {},
    scentOrderWeek: 0,

    setDryRoom: ({ temperature, humidity }) => {
      const { temperature: t, humidity: h } = DRY_ROOM_LIMITS;
      if (isBetween(temperature, t.min, t.max) && isBetween(humidity, h.min, h.max)) set({ dryRoom: { temperature, humidity } });
    },

    getDryingProblem: () => {
      const { batches, inventory } = get();
      if (batches.length >= MAX_BATCHES) return 'Склад полон: продайте или переработайте сырьё';
      const drying = batches.filter((b) => getKind(b) === 'flower' && !isDry(b, getNow())).length;
      return drying >= getRack(inventory).dryingPlaces ? 'В сушилке нет места' : null;
    },

    dryHarvest: (harvest) => {
      if (get().getDryingProblem()) return false;
      const { inventory, dryRoom } = get();
      const rack = getRack(inventory);
      const readyAt = getNow() + (rack.climateSet ? getDryingMinutes(dryRoom) : rack.dryingMinutes) * 60_000;
      set({ batches: [...get().batches, { ...(rack.climateSet ? applyDrying(harvest, dryRoom) : harvest), ...changeScent(harvest.scent, -getDryScentLoss(rack.climateSet ? dryRoom : START_ROOM)), id: createId('batch'), readyAt }] });
      return true;
    },

    getFreezingProblem: () => {
      const { batches, inventory } = get();
      const freezer = getFreezer(inventory);
      if (!freezer) return 'Нужна морозилка, она продаётся с 10 уровня';
      if (batches.length >= MAX_BATCHES) return 'Склад полон: продайте или переработайте сырьё';
      return batches.filter((b) => b.kind === 'frozen').length >= freezer.freezerPlaces ? 'В морозилке нет места' : null;
    },

    freezeHarvest: (harvest) => {
      if (get().getFreezingProblem()) return false;
      set({ batches: [...get().batches, { ...harvest, grams: harvest.grams * FROZEN_WEIGHT, kind: 'frozen', id: createId('frozen'), readyAt: getNow() }] });
      return true;
    },

    getCuringProblem: () => {
      const { batches, inventory } = get();
      const jars = getJars(inventory);
      if (!jars) return 'Нужны банки для выдержки, они продаются с 7 уровня';
      return batches.filter((b) => b.jar).length >= jars.curingPlaces ? 'Все банки заняты' : null;
    },

    cureBatch: (id) => {
      const { batches, inventory, getCuringProblem } = get();
      const now = getNow();
      const jars = getJars(inventory);
      const batch = batches.find((b) => b.id === id);
      if (!jars || !batch || getCuringProblem() || !isFree(batch, now) || !canCure(batch)) return false;
      set({ batches: batches.map((b) => (b === batch ? closeJar(b, jars, now) : b)) });
      return true;
    },

    airBatch: (id) => {
      const { batches, inventory } = get();
      const now = getNow();
      const batch = batches.find((b) => b.id === id);
      if (!batch || !needsAiring(batch, now)) return false;
      const aired = openJar(batch);
      get().noteScent(aired.strainId, aired.scent);
      const jars = getJars(inventory);
      // Банку закрывают снова, пока цветы не дозреют
      const next = jars && (aired.cured ?? 0) < CURE_STEPS ? closeJar(aired, jars, now) : aired;
      set({ batches: batches.map((b) => (b === batch ? next : b)) });
      return true;
    },

    takeFromJar: (id) => {
      const now = getNow();
      set({ batches: get().batches.map((b) => (b.id !== id || !b.jar ? b : needsAiring(b, now) ? openJar(b) : { ...b, jar: undefined })) });
    },

    sellBatch: (id) => {
      const batch = get().batches.find((b) => b.id === id);
      if (!batch || !isFree(batch, getNow())) return 0;
      const coins = getDryValue(batch);
      set({ batches: get().batches.filter((b) => b.id !== id) });
      get().addCoins(coins);
      return coins;
    },

    prepareBatch: (kind, { batchId, load, minutes }) => {
      const { batches, prepNotes, inventory } = get();
      const { toolId, source, minLoad, maxLoad, minutes: limits, dryingMinutes } = PREP[kind];
      const washing = kind !== 'sift';
      const batch = batches.find((b) => b.id === batchId);
      if (!batch || getKind(batch) !== source || !isFree(batch, getNow())) return null;
      if (!has(toolId) || (washing && !has(ICE.id))) return null;
      if (!isBetween(load, Math.min(minLoad, batch.grams), Math.min(maxLoad, batch.grams)) || !isBetween(minutes, limits.min, limits.max)) return null;

      const bags = EQUIPMENT_SHOP.extraction.flatMap((item) => ('micron' in item && has(item.id) ? [item.micron] : []));
      const result = calculatePrep(kind, batch, load, minutes, bags);
      const left = takePart(batches, batchId, load);
      const readyAt = getNow() + dryingMinutes * 60_000;
      const next = result.parts.reduce((list, part) => addPart(list, { ...part, kind, id: createId(kind), strainId: batch.strainId, resinBoost: batch.resinBoost, ...changeScent(batch.scent, -PREP_SCENT_LOSS[kind]), readyAt }), left);
      if (!result.parts.length || next.length > MAX_BATCHES) return null;
      const isBest = result.score > (prepNotes.find((n) => n.strainId === batch.strainId && n.kind === kind)?.score ?? 0);
      set({
        batches: next,
        inventory: washing
          ? inventory.map((i) => (i.id === ICE.id ? { ...i, quantity: i.quantity - 1 } : i)).filter((i) => i.quantity > 0)
          : inventory,
        prepNotes: isBest
          ? [...prepNotes.filter((n) => n.strainId !== batch.strainId || n.kind !== kind), { strainId: batch.strainId, kind, minutes, score: result.score }]
          : prepNotes,
      });
      get().addExperience(result.exp);
      return { ...result, isBest };
    },

    pressBatch: ({ batchId, pressId, load, ...settings }) => {
      const { batches, rosin, pressNotes, rosinStats, inventory } = get();
      const batch = batches.find((b) => b.id === batchId);
      const press = EQUIPMENT_SHOP.presses.find((p) => p.id === pressId);
      const bagId = `press-bag-${settings.micron}`;
      if (!batch || !press || !canPress(batch) || !isFree(batch, getNow()) || rosin.length >= MAX_JARS) return null;
      if (!has(press.id) || !has(bagId) || !has('press-paper')) return null;
      const { temperature, seconds, tons } = LIMITS;
      const portion = getPressLoad(press, batch);
      const kind = getKind(batch);
      if (
        !isBetween(load, portion.min, portion.max) ||
        !isBetween(settings.temperature, temperature.min, temperature.max) ||
        !isBetween(settings.seconds, seconds.min, seconds.max) ||
        !isBetween(settings.tons, tons.min, press.maxTons)
      ) return null;

      const pressed = calculatePress(batch, load, settings, getPlateHeat(press, settings.temperature));
      const result = { ...pressed, coins: Math.round(pressed.coins * getMasteryBonus(get().mastery, 'workshop')) };
      // Удобрение увеличивает выход, но настройки от этого лучше не становятся
      const score = (result.quality * result.yieldPercent) / getYieldBoost(batch);
      const isBest = score > (pressNotes.find((n) => n.strainId === batch.strainId && getKind(n) === kind)?.score ?? 0);
      set({
        batches: takePart(batches, batchId, load),
        inventory: inventory
          .map((i) => (i.id === bagId || i.id === 'press-paper' ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0),
        rosin: [...rosin, { id: createId('rosin'), kind, strainId: batch.strainId, quality: result.quality, grams: result.grams, coins: result.coins, ...(result.scent !== undefined && { scent: result.scent }) }],
        pressNotes: isBest
          ? [...pressNotes.filter((n) => n.strainId !== batch.strainId || getKind(n) !== kind), {
              ...settings, kind, strainId: batch.strainId, load, quality: result.quality, yieldPercent: result.yieldPercent, score,
            }]
          : pressNotes,
        rosinStats: {
          presses: rosinStats.presses + 1,
          grams: round1(rosinStats.grams + result.grams),
          bestQuality: Math.max(rosinStats.bestQuality, result.quality),
        },
      });
      set({ achievements: updateRosinAchievements(get().achievements, get()) });
      get().addExperience(result.exp);
      get().trackEvent({ kind: 'press' });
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

    noteScent: (strainId, strength) => {
      if (strength === undefined) return;
      const better = getScents(strainId).filter((s) => strength > (get().scentBook[s]?.strength ?? 0));
      if (better.length) set({ scentBook: { ...get().scentBook, ...Object.fromEntries(better.map((s) => [s, { strength, strainId }])) } });
    },

    sendScent: (id) => {
      const { batches, rosin, profile, scentOrderWeek } = get();
      const week = getWeek();
      const batch = batches.find((b) => b.id === id && getKind(b) !== 'frozen' && isFree(b, getNow()));
      const jar = rosin.find((r) => r.id === id);
      const item = batch ?? jar;
      if (!item || scentOrderWeek === week || !fitsScentOrder(item, week)) return 0;
      const coins = Math.round((batch ? getDryValue(batch) : jar!.coins) * (1 + ORDER_BONUS));
      set({ scentOrderWeek: week, batches: batches.filter((b) => b.id !== id), rosin: rosin.filter((r) => r.id !== id) });
      get().addCoins(coins);
      get().addExperience(getTaskReward(profile.level).exp);
      return coins;
    },
  };
};
