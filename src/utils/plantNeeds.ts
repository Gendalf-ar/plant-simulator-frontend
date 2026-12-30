import type { IconName } from '../config/icons';
import { AILMENTS } from '../data/ailments';
import type { PlantState } from '../types/plant';
import { getFeedState } from './nutrition';
import { getFloodState, isDead } from './flooding';

export type NeedKind = 'harvest' | 'disease' | 'pest' | 'water' | 'feed' | 'flush' | 'flood' | 'dead' | 'exam' | 'cold';

export interface PlantNeed {
  kind: NeedKind;
  icon: IconName;
  label: string;
}

const NEEDS: Record<NeedKind, PlantNeed> = {
  harvest: { kind: 'harvest', icon: 'action.harvest', label: 'Пора собирать' },
  disease: { kind: 'disease', icon: 'status.disease', label: 'Нужен фунгицид' },
  pest: { kind: 'pest', icon: 'status.pest', label: 'Нужен инсектицид' },
  water: { kind: 'water', icon: 'status.water', label: 'Хочет пить' },
  feed: { kind: 'feed', icon: 'action.fertilize', label: 'Нужна подкормка' },
  flood: { kind: 'flood', icon: 'status.critical', label: 'Залито, не поливайте' },
  dead: { kind: 'dead', icon: 'action.remove', label: 'Погибло от перелива' },
  cold: { kind: 'cold', icon: 'equipment.heater', label: 'Замёрзло, не растёт' },
  exam: { kind: 'exam', icon: 'status.critical', label: 'Осмотрите растение' },
  flush: { kind: 'flush', icon: 'action.water', label: 'Перекормлено, промойте' },
};

export const isRipe = (p: PlantState): boolean => p.health > 0 && p.stage === 'fruiting' && p.progress >= 100;

/** Без воды, питания или тепла растение засыпает: не растёт, пока его не польют, не подкормят или не согреют */
export const isAsleep = (p: PlantState): boolean =>
  !isDead(p) && !isRipe(p) && (!!p.frozen || p.waterLevel <= 0 || (p.stage !== 'seed' && p.nutrition <= 0));

/** Самое важное, что сейчас нужно растению, или null, если всё хорошо */
export const getPlantNeed = (p: PlantState): PlantNeed | null => {
  if (isDead(p)) return NEEDS.dead;
  if (isRipe(p)) return NEEDS.harvest;
  if (p.frozen) return NEEDS.cold;
  if (isAsleep(p)) return p.waterLevel <= 0 ? { ...NEEDS.water, label: 'Спит, полейте' } : { ...NEEDS.feed, label: 'Спит, подкормите' };
  const flood = getFloodState(p);
  if (flood === 'rot') return { ...NEEDS.flood, label: 'Корни гниют, не поливайте' };
  // С чем уже справляются полезные насекомые, о том не напоминаем
  const ailment = AILMENTS.find((a) => p.diseases.includes(a.id) && !p.helped?.includes(a.id));
  if (ailment) return { ...(ailment.kind === 'mold' ? NEEDS.disease : NEEDS.pest), label: ailment.name };
  if (getFeedState(p) === 'burn') return NEEDS.flush;
  if (flood === 'wet') return NEEDS.flood;
  if (p.waterLevel < 40) return NEEDS.water;
  if (p.stage !== 'seed' && Math.min(p.nutrition, p.nitrogen, p.phosphorus, p.potassium) < 35) return NEEDS.feed;
  return null;
};
