import { PlantVariety } from '../../types/plant';

/** Сколько урожаев даёт один куст. Остальные культуры собирают один раз */
const WAVES: Partial<Record<PlantVariety, number>> = { [PlantVariety.STRAWBERRY]: 3, [PlantVariety.BASIL]: 3, [PlantVariety.MINT]: 3 };
export const getWaves = (variety: string): number => WAVES[variety as PlantVariety] ?? 1;

/** Каждый сбор меньше обычного: следующий созревает почти вдвое быстрее, и в час выходит столько же */
export const WAVE_SHARE = 0.7;

/** У трав собирают листья, поэтому до цветения их не доводят */
export const isHerb = (variety?: string): boolean => variety === PlantVariety.BASIL || variety === PlantVariety.MINT;
