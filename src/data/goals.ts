import type { useGameStore } from '../store/gameStore';

type GameState = ReturnType<typeof useGameStore.getState>;

export interface Goal {
  title: string;
  text: string;
  to: string;
  isDone: (game: GameState) => boolean;
}

const hasTraces = ({ batches, rosin, rosinStats, prepNotes }: GameState) =>
  batches.length > 0 || rosin.length > 0 || prepNotes.length > 0 || rosinStats.presses > 0;

/** Путь садовода: от первого урожая до своих сортов. Выполнение видно по самой игре, отдельно его не храним */
export const GOALS: Goal[] = [
  { title: 'Соберите первый урожай', text: 'Посадите скороспелку, поливайте её и подкормите.', to: '/', isDone: (g) => g.profile.totalHarvests > 0 },
  {
    title: 'Заведите второй горшок', text: 'Два растения сразу приносят вдвое больше.', to: '/shop?category=pots',
    isDone: (g) => g.inventory.reduce((sum, i) => sum + (i.id.startsWith('pot-') ? i.quantity : 0), 0) >= 2,
  },
  { title: 'Поставьте лампу', text: 'С лампой растения быстрее растут.', to: '/shop?category=lights', isDone: (g) => !!g.selectedEquipment.lightId },
  { title: 'Поставьте автополив', text: 'Он польёт растения, пока вас нет.', to: '/shop?category=automations', isDone: (g) => !!g.selectedEquipment.autoWaterId },
  { title: 'Высушите или заморозьте канну', text: 'Выберите это, когда будете собирать урожай.', to: '/workshop', isDone: hasTraces },
  { title: 'Приготовьте блюдо', text: 'Уберите урожай томатов и огурцов в кладовую и сделайте салат.', to: '/kitchen', isDone: (g) => g.cookNotes.length > 0 },
  { title: 'Отожмите розин', text: 'Понадобятся пресс, бумага и мешок.', to: '/workshop?tab=press', isDone: (g) => g.rosinStats.presses > 0 },
  { title: 'Выведите свой сорт', text: 'Скрестите два растения одного вида и дайте сорту имя.', to: '/seeds', isDone: (g) => g.ownStrains.length > 0 },
  { title: 'Украсьте сад', text: 'Украшения немного повышают качество урожая.', to: '/decor', isDone: (g) => g.decorOwned.length > 0 },
];
