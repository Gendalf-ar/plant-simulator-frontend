import { PLANT_NAMES } from '../../data/labText';
import { BADGE_COLORS } from './labColors';

export const PlantBadge = ({ index }: { index: number }) => (
  <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${BADGE_COLORS[index]}`}>{PLANT_NAMES[index]}</span>
);
