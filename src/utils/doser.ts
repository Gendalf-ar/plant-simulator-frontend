import { EQUIPMENT_SHOP } from '../config/equipment';
import { chooseDose, ELEMENTS, getPpm, getTankPlan, PH_BEST } from './nutrition';
import type { NPK } from './nutrition';
import { readMeter } from './sensors';
import { getSettingsLink } from './settingsLink';

/** Без TDS-датчика дозатор работает на глаз и недоливает, чтобы не сжечь корни */
const BLIND_SHARE = 0.85;
/** Дольше этого не сравниваем: столько доз точно хватает на полный бак */
const MAX_DOSES = 12;

type Stock = { id: string; type: string; quantity: number }[];
type Plants = Parameters<typeof getTankPlan>[0];

export interface DoserGear {
  autoFertilizerId: string | null;
  autoFertilizerEnabled: boolean;
  autoFertilizerByPlan?: boolean;
  autoFertilizerTargetN: number;
  autoFertilizerTargetP: number;
  autoFertilizerTargetK: number;
  autoPHMeterId: string | null;
  autoTDSMeterId: string | null;
  targetPH: number | null;
  tankWater: number;
  tankPH: number;
  tankNPK: NPK;
}

const findTds = (id: string | null) => EQUIPMENT_SHOP.autoTDSMeters.find((m) => m.id === id);
const scale = (v: NPK, by: number): NPK => ({ n: v.n * by, p: v.p * by, k: v.k * by });

/** Какой раствор дозатор держит в баке. Чем точнее датчик, тем меньше он терпит лишнего */
export const getDoserAim = (eq: DoserGear, plants: Plants): { aim: NPK; maxPpm: number; isPro: boolean } | null => {
  const plan = eq.autoFertilizerByPlan ?? true
    ? getTankPlan(plants)
    : { n: eq.autoFertilizerTargetN, p: eq.autoFertilizerTargetP, k: eq.autoFertilizerTargetK };
  if (!plan || getPpm(plan) <= 0) return null;
  const meter = findTds(eq.autoTDSMeterId);
  const isPro = !!meter && meter.accuracy <= 5;
  return { aim: scale(plan, meter ? 1 : BLIND_SHARE), maxPpm: getPpm(plan) * (isPro ? 1.05 : meter ? 1.15 : 1.3), isPro };
};

/** Какой pH держит дозатор и насколько может от него отойти. Без датчика и цели за pH он не следит */
export const getDoserPH = ({ targetPH, autoPHMeterId }: Pick<DoserGear, 'targetPH' | 'autoPHMeterId'>): { target: number; spare: number } | null => {
  const target = targetPH ?? (autoPHMeterId ? PH_BEST : null);
  if (target === null) return null;
  const accuracy = EQUIPMENT_SHOP.autoPHMeters.find((m) => m.id === autoPHMeterId)?.accuracy;
  return { target, spare: Math.max(0.1, accuracy ?? 0.1) };
};

const getMiss = (npk: NPK, aim: NPK): number => Math.hypot(...ELEMENTS.map((el) => npk[el] - aim[el]));

/** Лучший раствор, который выйдет из чистой воды и своих удобрений */
const getFreshMix = (aim: NPK, liters: number, stock: Stock): NPK => {
  let left = stock.map((i) => ({ ...i }));
  let npk: NPK = { n: 0, p: 0, k: 0 };
  for (let i = 0; i < MAX_DOSES; i++) {
    const dose = chooseDose(npk, aim, liters, left);
    if (!dose) break;
    const { npkPercent } = dose.config;
    const by = (dose.ml * 10) / liters;
    npk = { n: npk.n + npkPercent.n * by, p: npk.p + npkPercent.p * by, k: npk.k + npkPercent.k * by };
    left = left.map((item) => (item.id === dose.config.id ? { ...item, quantity: item.quantity - dose.ml } : item));
  }
  return npk;
};

/**
 * Состав остался от прошлой стадии, и пора налить чистую воду.
 * Меняем, только если своими удобрениями выйдет заметно лучше, иначе дозатор лил бы их зря.
 */
export const isStaleMix = (npk: NPK, aim: NPK, isPro: boolean, liters: number, stock: Stock): boolean => {
  const total = getPpm(npk) / getPpm(aim);
  if (total <= 0) return false;
  // Общую крепость дозатор поправит водой, поэтому смотрим только на состав
  const even = scale(npk, 1 / Math.max(1, total));
  const limit = isPro ? 1.6 : 2.2;
  if (!ELEMENTS.some((el) => even[el] > aim[el] * limit)) return false;
  return getMiss(getFreshMix(aim, liters, stock), aim) < getMiss(even, aim) * 0.5;
};

export interface DoserState {
  text: string;
  isOk: boolean;
  /** Где это исправить */
  to?: string;
  label?: string;
}

/** Справляется ли дозатор сам, а если нет – чего ему не хватает */
export const getDoserState = (eq: DoserGear, inventory: Stock, plants: Plants): DoserState | null => {
  if (!eq.autoFertilizerId) return null;
  if (!eq.autoFertilizerEnabled) return { text: 'Дозатор стоит, но выключен.', isOk: false, to: getSettingsLink('automation'), label: 'Включить' };
  if (eq.tankWater <= 0) return { text: 'Бак пуст, дозатору не с чем работать.', isOk: false };

  const goal = getDoserAim(eq, plants);
  const stock = inventory.filter((i) => i.type === 'fertilizer' && i.quantity > 0);
  if (goal && readMeter(getPpm(eq.tankNPK), eq.autoTDSMeterId) < getPpm(goal.aim) * 0.9 && !chooseDose(eq.tankNPK, goal.aim, eq.tankWater, stock)) {
    return { text: 'Дозатору нечем поднять ppm: нет подходящего удобрения.', isOk: false, to: '/shop?category=fertilizers', label: 'Купить удобрение' };
  }

  const ph = getDoserPH(eq);
  if (!ph) return { text: 'За ppm дозатор следит, а за pH – нет: ему нужен pH-датчик.', isOk: false, to: '/shop?category=autoPHMeters', label: 'Выбрать датчик' };
  const off = ph.target - eq.tankPH;
  const type = off > 0 ? 'up' : 'down';
  const hasAdjuster = EQUIPMENT_SHOP.phAdjusters.some((a) => a.type === type && inventory.some((i) => i.id === a.id && i.quantity > 0));
  if (Math.abs(off) > ph.spare * 1.5 && !hasAdjuster) {
    return { text: `Дозатору нечем выправить pH: закончился ${type === 'up' ? 'PH+' : 'PH-'}.`, isOk: false, to: '/shop?category=phAdjusters', label: `Купить ${type === 'up' ? 'PH+' : 'PH-'}` };
  }
  return { text: 'Дозатор сам держит ppm и pH.', isOk: true };
};
