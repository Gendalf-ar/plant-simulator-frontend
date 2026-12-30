import { EQUIPMENT_SHOP } from '../config/equipment';
import type { PlantState } from '../types/plant';
import { findSystem } from './hydro';

type Potted = Pick<PlantState, 'potId' | 'variety' | 'isPhotoperiod' | 'stage' | 'progress' | 'potRules'>;

/** Раньше горшок ускорял рост. Растения, посаженные тогда, доживают по старым правилам */
const OLD_SPEED: Record<string, number> = { 'pot-small': 1.05, 'pot-medium': 1.1, 'pot-large': 1.2, 'pot-glazed': 1.23, 'pot-xl': 1.25, 'pot-air': 1.3 };
/** Взрослый куст в этом горшке по сравнению с обычным */
const BUSH_SIZE: Record<string, number> = { 'pot-small': 0.86, 'pot-medium': 0.94, 'pot-xl': 1.04, 'pot-air': 1.07 };
/** Во сколько раз быстрее растёт куст, пока корням есть куда расти */
const FREE_SPEED = 1.07;

export const findPot = (id?: string | null) => EQUIPMENT_SHOP.pots.find((p) => p.id === id);

/** Автоцвет зацветает по возрасту: горшок меняет размер куста, а не срок */
export const isAutoflower = (plant: Pick<PlantState, 'variety' | 'isPhotoperiod'>): boolean => plant.variety === 'weed' && !plant.isPhotoperiod;

/** Насколько растение выросло: 0 – семя, 1 – взрослый куст с урожаем */
export const getGrown = ({ stage, progress }: Pick<PlantState, 'stage' | 'progress'>): number => {
  const p = Math.min(1, Math.max(0, progress / 100));
  const [from, to] = { seed: [0, 0.04], sprout: [0.04, 0.2], vegetative: [0.2, 0.7], flowering: [0.7, 0.9], fruiting: [0.9, 1] }[stage];
  return from + (to - from) * p;
};

/** Какую часть горшка заняли корни. Больше единицы – им тесно. В системах без земли места хватает всегда */
export const getRootFill = (plant: Pick<PlantState, 'potId' | 'stage' | 'progress'>): number =>
  getGrown(plant) / (findSystem(plant.potId) ? 1.3 : findPot(plant.potId)?.volumeMultiplier ?? 1);

export const isCrowded = (plant: Pick<PlantState, 'potId' | 'stage' | 'progress'>): boolean => getRootFill(plant) > 1.001;

/** Как место для корней меняет скорость роста */
export const getPotSpeed = (plant: Potted): number => {
  const system = findSystem(plant.potId);
  if (system) return system.bonusGrowth;
  if (!plant.potRules) return OLD_SPEED[plant.potId ?? ''] ?? 1;
  return isCrowded(plant) && !isAutoflower(plant) ? 1 : FREE_SPEED;
};

/** Во сколько раз больше урожай в просторном горшке */
export const getPotCrop = (plant: Pick<PlantState, 'potId' | 'potRules'>): number =>
  plant.potRules ? 1 + (findPot(plant.potId)?.bonusCrop ?? 0) / 100 : 1;

/** Размер куста: чем он старше, тем заметнее, просторно ему или тесно */
export const getBushSize = (plant: Potted): number =>
  plant.potRules ? 1 + ((BUSH_SIZE[plant.potId ?? ''] ?? 1) - 1) * getGrown(plant) : 1;
