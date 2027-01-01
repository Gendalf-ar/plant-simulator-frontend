import type { StoreApi } from 'zustand';
import { EQUIPMENT_SHOP } from '../config/equipment';
import type { PlantState } from '../types/plant';
import { chooseDose, ELEMENTS, getMicro, getPpm, getPpmPerMl, getTankPlan, PH_BEST, TAP_PH } from '../utils/nutrition';
import { getDoserAim, getDoserPH, getDoserStock, isStaleMix } from '../utils/doser';
import type { NPK, Solution } from '../utils/nutrition';
import { readMeter } from '../utils/sensors';

const EMPTY: NPK = { n: 0, p: 0, k: 0 };
/** Регулятор pH рассчитан на бак в 5 литров: в большом баке нужно больше */
const PH_LITERS = 5;
/** Насколько дозатор меняет раствор за секунду. Настоящий капает понемногу и ждёт, пока всё перемешается */
const PPM_SPEED = 5;
const PH_SPEED = 0.02;
/** Какую часть бака он за секунду заменяет чистой водой */
const DILUTE_SPEED = 0.01;
/** То же, когда меняется весь состав */
const CHANGE_SPEED = 0.02;
/** Долгое отсутствие считаем не дольше стольких шагов, но крупнее */
const MAX_STEPS = 120;

/** Поля экипировки, которые относятся к баку */
interface TankFields {
  tankWater: number;
  tankCapacity: number;
  tankPH: number;
  tankTDS: number;
  tankNPK: NPK;
  tankFertilizerAmount: number;
  tankMicro?: number;
  autoFertilizerId: string | null;
  autoFertilizerEnabled: boolean;
  autoFertilizerByPlan?: boolean;
  autoFertilizerPicks?: string[];
  autoFertilizerTargetN: number;
  autoFertilizerTargetP: number;
  autoFertilizerTargetK: number;
  targetPH: number | null;
  autoPHMeterId: string | null;
  autoTDSMeterId: string | null;
}

type Eaters = Pick<PlantState, 'stage' | 'strainId' | 'substrateId' | 'soilLife' | 'progress'>[];

/** Бак для полива: вода, раствор и дозатор. Часть игрового хранилища */
export interface TankState {
  /** Что сейчас растворено в баке */
  getSolution: () => Solution;
  refillTank: () => void;
  /** Выливает раствор и наливает чистую воду */
  drainTank: () => void;
  useWaterFromTank: (volume: number) => boolean;
  addFertilizerToTank: (fertilizerId: string, amountMl: number) => void;
  addPHAdjuster: (adjusterId: string, amountMl: number) => void;
  /** Доливает бак и разводит удобрения из запаса по норме. Говорит, сколько миллилитров ушло */
  mixTank: (plants: Eaters) => number;
  /** Доводит pH в баке до лучшего регуляторами из запаса */
  fixTankPH: () => 'done' | 'empty';
  /** Дозатор выравнивает ppm и pH: шаг в секунду */
  runDoser: (plants: Eaters, seconds?: number) => void;
  setAutoFertilizerByPlan: (byPlan: boolean) => void;
  /** Какие удобрения берёт дозатор. undefined – любые */
  setAutoFertilizerPicks: (ids?: string[]) => void;
}

interface Owner extends TankState {
  inventory: { id: string; type: string; quantity: number }[];
  selectedEquipment: TankFields;
}

export const createTank = <T extends Owner>(setState: StoreApi<T>['setState'], get: () => T): TankState => {
  const change = (fields: Partial<TankFields>) =>
    setState((state) => ({ selectedEquipment: { ...state.selectedEquipment, ...fields } }) as Partial<T>);
  const spend = (id: string, type: string, ml: number) =>
    setState({
      inventory: get().inventory
        .map((i) => (i.id === id && i.type === type ? { ...i, quantity: i.quantity - ml } : i))
        .filter((i) => i.quantity > 0 || i.type !== type),
    } as Partial<T>);
  const getStock = () => get().inventory.filter((i) => i.type === 'fertilizer' && i.quantity > 0);

  /** Сливает часть раствора и доливает столько же чистой воды */
  const dilute = (keep: number) => {
    const { npk, ph } = get().getSolution();
    const next = { n: npk.n * keep, p: npk.p * keep, k: npk.k * keep };
    change({ tankNPK: next, tankTDS: getPpm(next), tankPH: TAP_PH + (ph - TAP_PH) * keep, tankFertilizerAmount: (get().selectedEquipment.tankFertilizerAmount ?? 0) * keep });
  };

  // Начатое доводим до цели, а не до края допуска, иначе дозатор включался бы каждую минуту
  let fixing: 'up' | 'down' | null = null;
  let isDiluting = false;
  let isChanging = false;

  /** Один шаг дозатора: сначала крепость, потом pH. Говорит, было ли что исправлять */
  const stepDoser = (plants: Eaters, seconds: number): boolean => {
    const eq = get().selectedEquipment;
    const { tankWater = 0 } = eq;
    if (!eq.autoFertilizerId || !eq.autoFertilizerEnabled || tankWater <= 0) return false;

    const goal = getDoserAim(eq, plants);
    if (goal) {
      const stock = getDoserStock(eq, get().inventory);
      const { aim, maxPpm, isPro } = goal;
      isChanging = isStaleMix(get().getSolution().npk, aim, isPro, tankWater, stock, isChanging);
      // Старый раствор уходит понемногу, и тут же добавляется новый: пустой воды растения не видят
      if (isChanging) dilute(Math.max(0, 1 - CHANGE_SPEED * seconds));
      const { npk } = get().getSolution();
      const ppm = readMeter(getPpm(npk), eq.autoTDSMeterId);
      isDiluting = ppm > maxPpm || (isDiluting && ppm > Math.ceil(getPpm(aim)));
      if (isDiluting) {
        // Делим на показание датчика: по нему же дозатор решает, пора ли закончить
        dilute(Math.max(getPpm(aim) / ppm, 1 - DILUTE_SPEED * seconds));
        return true;
      }
      // Датчик округляет показания, поэтому точный прибор держит раствор ближе к норме
      const dose = ppm < Math.floor(getPpm(aim)) ? chooseDose(npk, aim, tankWater, stock) : null;
      if (dose) {
        get().addFertilizerToTank(dose.config.id, Math.min(((isChanging ? 2 : 1) * PPM_SPEED * seconds) / getPpm(getPpmPerMl(dose.config, tankWater)), dose.ml));
        return true;
      }
    }

    const acid = getDoserPH(eq);
    if (!acid) return isChanging;
    const { ph } = get().getSolution();
    const diff = acid.target - (readMeter(ph, eq.autoPHMeterId) || ph);
    const type = diff > 0 ? 'up' : 'down';
    // Перешли цель или дошли до неё – хватит
    if (Math.abs(diff) < 0.005 || fixing !== type) fixing = null;
    if (Math.abs(diff) >= acid.spare - 0.001) fixing = type;
    if (!fixing) return isChanging;
    const adjuster = EQUIPMENT_SHOP.phAdjusters
      .filter((a) => a.type === type)
      .sort((a, b) => b.strength - a.strength)
      .flatMap((config) => get().inventory.filter((i) => i.id === config.id && i.quantity > 0).map((item) => ({ config, item })))[0];
    if (!adjuster) return isChanging;
    const ml = (Math.min(Math.abs(diff), PH_SPEED * seconds) * tankWater) / (adjuster.config.strength * PH_LITERS);
    get().addPHAdjuster(adjuster.config.id, Math.min(ml, adjuster.item.quantity));
    return true;
  };

  return {
    getSolution: () => {
      const { tankNPK, tankPH, tankMicro } = get().selectedEquipment;
      return { npk: tankNPK ?? EMPTY, ph: tankPH ?? TAP_PH, micro: tankMicro ?? 0 };
    },

    refillTank: () => {
      const { tankCapacity, tankWater } = get().selectedEquipment;
      const capacity = tankCapacity ?? 5;
      const left = Math.min(1, (tankWater ?? 0) / capacity);
      const { npk, ph } = get().getSolution();
      const diluted = { n: npk.n * left, p: npk.p * left, k: npk.k * left };
      change({ tankWater: capacity, tankNPK: diluted, tankTDS: getPpm(diluted), tankPH: TAP_PH + (ph - TAP_PH) * left });
    },

    drainTank: () => change({
      tankWater: get().selectedEquipment.tankCapacity ?? 5, tankNPK: EMPTY, tankTDS: 0, tankPH: TAP_PH, tankMicro: 0, tankFertilizerAmount: 0,
    }),

    useWaterFromTank: (volume) => {
      const { tankWater = 0, tankFertilizerAmount = 0 } = get().selectedEquipment;
      if (tankWater < volume) return false;
      change({ tankWater: tankWater - volume, tankFertilizerAmount: tankWater > 0 ? tankFertilizerAmount * (1 - volume / tankWater) : 0 });
      return true;
    },

    addFertilizerToTank: (fertilizerId, amountMl) => {
      const item = get().inventory.find((i) => i.id === fertilizerId && i.type === 'fertilizer');
      const config = EQUIPMENT_SHOP.fertilizers.find((f) => f.id === fertilizerId);
      const { tankWater = 0, tankFertilizerAmount = 0 } = get().selectedEquipment;
      if (!item || !config || item.quantity < amountMl || amountMl <= 0 || tankWater <= 0) return;

      const { npk, ph, micro } = get().getSolution();
      const added = getPpmPerMl(config, tankWater);
      const next = { n: npk.n + added.n * amountMl, p: npk.p + added.p * amountMl, k: npk.k + added.k * amountMl };
      const old = getPpm(npk);
      const total = getPpm(next);
      spend(fertilizerId, 'fertilizer', amountMl);
      change({
        tankFertilizerAmount: tankFertilizerAmount + amountMl,
        tankNPK: next,
        tankTDS: total,
        tankMicro: (micro * old + getMicro(config) * (total - old)) / total,
        // Удобрения немного подкисляют воду
        tankPH: Math.max(0, ph - ((config.phEffect ?? 0) * amountMl) / tankWater),
      });
    },

    addPHAdjuster: (adjusterId, amountMl) => {
      const item = get().inventory.find((i) => i.id === adjusterId && i.type === 'phAdjuster');
      const config = EQUIPMENT_SHOP.phAdjusters.find((p) => p.id === adjusterId);
      const { tankWater = 0 } = get().selectedEquipment;
      if (!item || !config || item.quantity < amountMl || tankWater <= 0) return;
      const delta = (amountMl * config.strength * PH_LITERS) / tankWater;
      spend(adjusterId, 'phAdjuster', amountMl);
      change({ tankPH: Math.min(14, Math.max(0, get().getSolution().ph + (config.type === 'up' ? delta : -delta))) });
    },

    mixTank: (plants) => {
      const plan = getTankPlan(plants);
      if (!plan) return 0;
      get().refillTank();
      // Раствор от прошлой стадии не исправить добавкой: проще налить чистую воду
      const { npk } = get().getSolution();
      if (ELEMENTS.some((el) => npk[el] > plan[el] * 1.25)) get().drainTank();
      let spent = 0;
      // Каждый проход добавляет то удобрение, которого раствору не хватает сильнее всего
      for (let i = 0; i < 30; i++) {
        const dose = chooseDose(get().getSolution().npk, plan, get().selectedEquipment.tankWater, getStock());
        if (!dose) break;
        get().addFertilizerToTank(dose.config.id, dose.ml);
        spent += dose.ml;
      }
      return spent;
    },

    fixTankPH: () => {
      const off = () => PH_BEST - get().getSolution().ph;
      const type = off() > 0 ? 'up' : 'down';
      const configs = EQUIPMENT_SHOP.phAdjusters.filter((a) => a.type === type).sort((a, b) => b.strength - a.strength);
      let spent = 0;
      for (const { id, strength } of configs) {
        const stock = get().inventory.find((i) => i.id === id)?.quantity ?? 0;
        const ml = Math.min(stock, (Math.abs(off()) * (get().selectedEquipment.tankWater ?? 0)) / (strength * PH_LITERS));
        if (ml <= 0.01) continue;
        get().addPHAdjuster(id, ml);
        spent += ml;
      }
      return spent > 0 || Math.abs(off()) < 0.05 ? 'done' : 'empty';
    },

    runDoser: (plants, seconds = 1) => {
      // Дозатор работал и пока игра была закрыта
      const steps = Math.min(MAX_STEPS, Math.max(1, Math.round(seconds)));
      for (let i = 0; i < steps && stepDoser(plants, Math.max(1, seconds / steps)); i++);
    },

    setAutoFertilizerByPlan: (byPlan) => change({ autoFertilizerByPlan: byPlan }),

    setAutoFertilizerPicks: (ids) => change({ autoFertilizerPicks: ids }),
  };
};
