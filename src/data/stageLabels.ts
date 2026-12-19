import type { PlantStage } from '../types/plant';

export const stageLabels: Record<PlantStage, string> = {
  seed: 'Семя',
  sprout: 'Росток',
  vegetative: 'Вегетация',
  flowering: 'Цветение',
  fruiting: 'Плодоношение',
};
