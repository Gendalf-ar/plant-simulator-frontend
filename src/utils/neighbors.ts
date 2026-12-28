import { EQUIPMENT_SHOP } from '../config/equipment';
import { PlantVariety } from '../types/plant';
import type { PlantState } from '../types/plant';
import type { Season } from '../types/game';

/** На сколько соседей хватает одного подсолнуха или куста базилика */
export const NEIGHBORS_PER_PLANT = 4;
/** Прибавка к урожаю, если шмели навещали цветы */
export const POLLINATOR_BONUS = 0.1;
/** Во сколько раз базилик замедляет появление тли и белокрылки */
export const BASIL_SLOWDOWN = 2;
/** Больше прибавка не растёт, если шмели летали хотя бы столько цветения */
const ENOUGH_BLOOM = 0.5;
/** Слабому растению не до соседей */
const MIN_HEALTH = 30;

/** Шмели помогают этим культурам. Канну опыляет ветер, травы срезают до цветения, а тепличным огурцам опылители не нужны */
const NEEDS_BEES: string[] = [PlantVariety.TOMATO, PlantVariety.PEPPER, PlantVariety.STRAWBERRY, PlantVariety.CACTUS];

type Neighbor = Pick<PlantState, 'variety' | 'stage' | 'health'>;

/** Подсолнуху нужны солнце и высота, поэтому в гроубокс его не сажают */
export const isOutdoorOnly = (variety: string | undefined): boolean => variety === PlantVariety.SUNFLOWER;

export const isGrowbox = (boxId: string | null | undefined): boolean =>
  EQUIPMENT_SHOP.boxes.find((b) => b.id === boxId)?.type === 'growbox';

export const canGrowIn = (variety: string | undefined, boxId: string | null | undefined): boolean =>
  !isOutdoorOnly(variety) || !isGrowbox(boxId);

/** Мешают ли растения переехать в этот бокс */
export const blocksBox = (plants: Pick<PlantState, 'variety'>[], boxId: string): boolean =>
  plants.some((p) => !canGrowIn(p.variety, boxId));

export const needsBees = (variety: string): boolean => NEEDS_BEES.includes(variety);

const isBlooming = (p: Neighbor) => p.variety === PlantVariety.SUNFLOWER && p.stage === 'flowering' && p.health >= MIN_HEALTH;
const isScented = (p: Neighbor) => p.variety === PlantVariety.BASIL && p.stage !== 'seed' && p.stage !== 'sprout' && p.health >= MIN_HEALTH;

const getShare = (helpers: number, others: number) => (helpers === 0 || others === 0 ? 0 : Math.min(1, (helpers * NEIGHBORS_PER_PLANT) / others));

/** Хватает ли шмелей на всех, 0–1. В закрытый бокс они не попадут, а зимой спят */
export const getPollinatorShare = (plants: Neighbor[], boxId: string | null | undefined, season: Season): number =>
  isGrowbox(boxId) || season === 'winter' ? 0 : getShare(plants.filter(isBlooming).length, plants.filter((p) => needsBees(p.variety)).length);

/** Насколько запах базилика закрывает сад, 0–1 */
export const getBasilShare = (plants: Neighbor[]): number =>
  getShare(plants.filter(isScented).length, plants.filter((p) => p.variety !== PlantVariety.BASIL).length);

/** Прибавка к урожаю от шмелей: 1 – её нет */
export const getBeeFactor = ({ beeDays, floweringDurationDays }: Pick<PlantState, 'beeDays' | 'floweringDurationDays'>): number =>
  1 + POLLINATOR_BONUS * Math.min(1, (beeDays ?? 0) / (floweringDurationDays * ENOUGH_BLOOM || 1));
