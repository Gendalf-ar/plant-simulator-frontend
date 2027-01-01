import { EQUIPMENT_SHOP } from '../config/equipment';
import { chooseDose, ELEMENTS, getPpm, getPpmPerMl, getTankPlan, PH_BEST } from './nutrition';
import type { NPK } from './nutrition';
import { readMeter } from './sensors';
import { getSettingsLink } from './settingsLink';

/** Без TDS-датчика дозатор работает на глаз и недоливает, чтобы не сжечь корни */
const BLIND_SHARE = 0.85;
/** Какую долю нормы вносим за раз, когда прикидываем свежий раствор, и сколько раз */
const PORTION = 0.04;
const MAX_DOSES = 50;

type Stock = { id: string; type: string; quantity: number }[];
type Plants = Parameters<typeof getTankPlan>[0];

export interface DoserGear {
  autoFertilizerId: string | null;
  autoFertilizerEnabled: boolean;
  autoFertilizerByPlan?: boolean;
  /** Какие удобрения можно брать. Не задано – любые */
  autoFertilizerPicks?: string[];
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

/** Удобрения из запаса, которые игрок разрешил дозатору */
export const getDoserStock = <T extends Stock[number]>({ autoFertilizerPicks: picks }: Pick<DoserGear, 'autoFertilizerPicks'>, inventory: T[]): T[] =>
  inventory.filter((i) => i.type === 'fertilizer' && i.quantity > 0 && (!picks || picks.includes(i.id)));

const getMiss = (npk: NPK, aim: NPK): number => Math.hypot(...ELEMENTS.map((el) => npk[el] - aim[el]));

/** Лучший раствор, который выйдет из чистой воды и своих удобрений */
export const getFreshMix = (aim: NPK, liters: number, stock: Stock): NPK => {
  let left = stock.map((i) => ({ ...i }));
  let npk: NPK = { n: 0, p: 0, k: 0 };
  for (let i = 0; i < MAX_DOSES; i++) {
    const dose = chooseDose(npk, aim, liters, left);
    if (!dose) break;
    const { npkPercent } = dose.config;
    // Мелкими порциями, как льёт дозатор: одной большой состав легко проскочить
    const ml = Math.min(dose.ml, (getPpm(aim) * PORTION) / getPpm(getPpmPerMl(dose.config, liters)));
    const by = (ml * 10) / liters;
    npk = { n: npk.n + npkPercent.n * by, p: npk.p + npkPercent.p * by, k: npk.k + npkPercent.k * by };
    left = left.map((item) => (item.id === dose.config.id ? { ...item, quantity: item.quantity - ml } : item));
  }
  return npk;
};

/**
 * Состав остался от прошлой стадии, и пора понемногу заменить его новым.
 * Меняем, только если своими удобрениями выйдет заметно лучше, иначе дозатор лил бы их зря.
 */
export const isStaleMix = (npk: NPK, aim: NPK, isPro: boolean, liters: number, stock: Stock, isChanging = false): boolean => {
  const total = getPpm(npk) / getPpm(aim);
  if (total <= 0) return false;
  // Общую крепость дозатор поправит водой, поэтому смотрим только на состав
  const even = scale(npk, 1 / Math.max(1, total));
  // Начатую замену доводим почти до новой нормы
  const limit = isChanging ? 1.1 : isPro ? 1.35 : 2.2;
  if (!ELEMENTS.some((el) => even[el] > aim[el] * limit)) return false;
  return getMiss(getFreshMix(aim, liters, stock), aim) < getMiss(even, aim) * (isChanging ? 0.8 : 0.5);
};

interface Lack {
  text: string;
  /** Где это исправить */
  to: string;
  label: string;
}

export interface DoserState extends Partial<Lack> {
  text: string;
  isOk: boolean;
  /** Стоит, но не включён */
  isOff?: boolean;
  /** Чего не хватает ещё */
  more?: Lack[];
}

/** Чего дозатору не хватает, чтобы держать и ppm, и pH */
const getLacks = (eq: DoserGear, inventory: Stock, plants: Plants): Lack[] => {
  const lacks: Lack[] = [];
  const goal = getDoserAim(eq, plants);
  const stock = getDoserStock(eq, inventory);
  if (goal && readMeter(getPpm(eq.tankNPK), eq.autoTDSMeterId) < getPpm(goal.aim) * 0.9 && !chooseDose(eq.tankNPK, goal.aim, eq.tankWater, stock)) {
    // Вдруг подходящее есть, но игрок его не отметил
    const hasOther = !!eq.autoFertilizerPicks && !!chooseDose(eq.tankNPK, goal.aim, eq.tankWater, getDoserStock({}, inventory));
    lacks.push(hasOther
      ? { text: 'Выбранные удобрения закончились или не подходят.', to: getSettingsLink('automation'), label: 'Выбрать другие' }
      : { text: 'Дозатору нечем поднять ppm: нет подходящего удобрения.', to: '/shop?category=fertilizers', label: 'Купить удобрение' });
  }

  const ph = getDoserPH(eq);
  if (!ph) return [...lacks, { text: 'За pH дозатор не следит: ему нужен pH-датчик.', to: '/shop?category=autoPHMeters', label: 'Выбрать датчик' }];
  const off = ph.target - eq.tankPH;
  const type = off > 0 ? 'up' : 'down';
  const hasAdjuster = EQUIPMENT_SHOP.phAdjusters.some((a) => a.type === type && inventory.some((i) => i.id === a.id && i.quantity > 0));
  if (Math.abs(off) > ph.spare * 1.5 && !hasAdjuster) {
    const name = type === 'up' ? 'PH+' : 'PH-';
    lacks.push({ text: `Дозатору нечем выправить pH: нет ${name}.`, to: '/shop?category=phAdjusters', label: `Купить ${name}` });
  }
  return lacks;
};

/** Что дозатор делает сейчас. Раствор меняется постепенно, и без подписи кажется, что ничего не происходит */
const getDoserJob = (eq: DoserGear, plants: Plants): string => {
  const goal = getDoserAim(eq, plants);
  const ppm = readMeter(getPpm(eq.tankNPK), eq.autoTDSMeterId);
  if (goal && ppm > goal.maxPpm) return 'Дозатор понемногу разбавляет раствор, потом займётся pH.';
  if (goal && ppm < getPpm(goal.aim) * 0.97) return 'Дозатор понемногу добавляет удобрение, потом займётся pH.';
  const ph = getDoserPH(eq);
  if (ph && Math.abs(ph.target - eq.tankPH) > ph.spare) {
    return `Дозатор понемногу ${ph.target > eq.tankPH ? 'поднимает' : 'опускает'} pH. Цель – ${ph.target.toLocaleString('ru-RU')}.`;
  }
  return 'Дозатор сам держит ppm и pH.';
};

/** Справляется ли дозатор сам, а если нет – чего ему не хватает */
export const getDoserState = (eq: DoserGear, inventory: Stock, plants: Plants): DoserState | null => {
  if (!eq.autoFertilizerId) return null;
  const isOff = !eq.autoFertilizerEnabled;
  if (eq.tankWater <= 0) return isOff ? { text: 'Дозатор стоит, но выключен.', isOk: false, isOff } : { text: 'Бак пуст, дозатору не с чем работать.', isOk: false };

  const lacks = getLacks(eq, inventory, plants);
  if (isOff) return { text: 'Дозатор стоит, но выключен.', isOk: false, isOff, more: lacks };
  const [first, ...more] = lacks;
  return first ? { ...first, isOk: false, more } : { text: getDoserJob(eq, plants), isOk: true };
};
