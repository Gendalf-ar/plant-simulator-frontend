import type { PlantStage } from '../types/plant';

export const stageLabels: Record<PlantStage, string> = {
  seed: 'Семя',
  sprout: 'Росток',
  vegetative: 'Вегетация',
  flowering: 'Цветение',
  fruiting: 'Плодоношение',
};

/** Травы не доводят до цветения, а у подсолнуха зреют семена */
const OWN_LABELS: Record<string, Partial<Record<PlantStage, string>>> = {
  basil: { flowering: 'Кущение', fruiting: 'Набирает аромат' },
  mint: { flowering: 'Кущение', fruiting: 'Набирает аромат' },
  sunflower: { fruiting: 'Созревание семян' },
};

export const getStageLabel = (stage: PlantStage, variety?: string): string => OWN_LABELS[variety ?? '']?.[stage] ?? stageLabels[stage] ?? '';
