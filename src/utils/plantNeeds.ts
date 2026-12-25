import type { IconName } from '../config/icons';
import type { PlantState } from '../types/plant';

export type NeedKind = 'harvest' | 'disease' | 'pest' | 'water' | 'feed';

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
};

export const isRipe = (p: PlantState): boolean => p.health > 0 && p.stage === 'fruiting' && p.progress >= 100;

/** Самое важное, что сейчас нужно растению, или null, если всё хорошо */
export const getPlantNeed = (p: PlantState): PlantNeed | null => {
  if (isRipe(p)) return NEEDS.harvest;
  if (p.diseases.includes('phytophthora')) return NEEDS.disease;
  if (p.diseases.includes('aphids')) return NEEDS.pest;
  if (p.waterLevel < 40) return NEEDS.water;
  if (p.stage !== 'seed' && Math.min(p.nutrition, p.nitrogen, p.phosphorus, p.potassium) < 35) return NEEDS.feed;
  return null;
};
