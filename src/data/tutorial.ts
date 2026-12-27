import type { TopicId } from './help';

export const TUTORIAL_STEPS = ['plant', 'water', 'fertilize', 'shop', 'harvest'] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

export const TUTORIAL_TEXT: Record<TutorialStep, { title: string; text: string; topic: TopicId }> = {
  plant: { title: 'Посадите семя', text: 'Нажмите «Посадить семя» и выберите сорт. Скороспелка созреет меньше чем за 20 минут.', topic: 'start' },
  water: { title: 'Полейте растение', text: 'Нажмите «Полив» на карточке. Когда земля подсохнет, над растением появится капля.', topic: 'water' },
  fertilize: { title: 'Подкормите растение', text: 'Нажмите «Удобрить». Сытое растение даёт больше монет.', topic: 'feeding' },
  shop: { title: 'Загляните в магазин', text: 'Каждому растению нужен свой горшок. Купите ещё один и семя к нему, чтобы собирать больше.', topic: 'income' },
  harvest: { title: 'Дождитесь урожая', text: 'Когда плоды созреют, над растением появится корзина. Нажмите на неё, чтобы собрать урожай.', topic: 'harvest' },
};
