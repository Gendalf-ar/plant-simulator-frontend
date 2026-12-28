import { KITCHEN_LEVEL } from './recipes';
import type { useGameStore } from '../store/gameStore';

type GameState = ReturnType<typeof useGameStore.getState>;

export interface Goal {
  title: string;
  text: string;
  to: string;
  /** С какого уровня это можно сделать */
  level: number;
  isDone: (game: GameState) => boolean;
}

const hasTraces = ({ batches, rosin, rosinStats, prepNotes }: GameState) =>
  batches.length > 0 || rosin.length > 0 || prepNotes.length > 0 || rosinStats.presses > 0;

/** Путь садовода: от первого урожая до своих сортов. Выполнение видно по самой игре, отдельно его не храним */
export const GOALS: Goal[] = [
  { title: 'Поставьте первый опыт', level: 1, text: 'За полминуты увидите, что бывает с растением от перелива и от засухи.', to: '/lab?lesson=water', isDone: (g) => g.labLessons.length > 0 || g.labNotes.length > 0 },
  { title: 'Соберите первый урожай', level: 1, text: 'Посадите скороспелку, поливайте её и подкормите.', to: '/', isDone: (g) => g.profile.totalHarvests > 0 },
  {
    title: 'Заведите второй горшок', level: 1, text: 'Два растения сразу приносят вдвое больше.', to: '/shop?category=pots',
    isDone: (g) => g.inventory.reduce((sum, i) => sum + (i.id.startsWith('pot-') ? i.quantity : 0), 0) >= 2,
  },
  { title: 'Поставьте лампу', level: 1, text: 'С лампой растения быстрее растут.', to: '/shop?category=lights', isDone: (g) => !!g.selectedEquipment.lightId },
  { title: 'Поставьте автополив', level: 4, text: 'Он польёт растения, пока вас нет.', to: '/shop?category=automations', isDone: (g) => !!g.selectedEquipment.autoWaterId },
  { title: 'Высушите или заморозьте канну', level: 2, text: 'Выберите это, когда будете собирать урожай.', to: '/workshop', isDone: hasTraces },
  { title: 'Приготовьте блюдо', level: KITCHEN_LEVEL, text: 'Уберите урожай томатов и огурцов в кладовую и сделайте салат.', to: '/kitchen', isDone: (g) => g.cookNotes.length > 0 },
  { title: 'Отожмите розин', level: 5, text: 'Понадобятся пресс, бумага и мешок.', to: '/workshop?tab=press', isDone: (g) => g.rosinStats.presses > 0 },
  { title: 'Выведите свой сорт', level: 3, text: 'Скрестите два растения одного вида и дайте сорту имя.', to: '/seeds', isDone: (g) => g.ownStrains.some((s) => !s.isBought) },
  { title: 'Украсьте сад', level: 1, text: 'Украшения немного повышают качество урожая.', to: '/decor', isDone: (g) => g.decorOwned.length > 0 },
];
