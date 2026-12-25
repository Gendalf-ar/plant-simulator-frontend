export const TUTORIAL_STEPS = ['plant', 'water', 'fertilize', 'shop', 'harvest'] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

export const TUTORIAL_TEXT: Record<TutorialStep, { title: string; text: string }> = {
  plant: { title: 'Посадите семя', text: 'Нажмите «Посадить семя» и выберите сорт. Скороспелка созреет меньше чем за 20 минут.' },
  water: { title: 'Полейте растение', text: 'Нажмите «Полив» на карточке. Когда земля подсохнет, над растением появится капля.' },
  fertilize: { title: 'Подкормите растение', text: 'Нажмите «Удобрить». Сытое растение даёт больше монет.' },
  shop: { title: 'Загляните в магазин', text: 'Каждому растению нужен свой горшок. Купите ещё один и семя к нему, чтобы собирать больше.' },
  harvest: { title: 'Дождитесь урожая', text: 'Когда плоды созреют, над растением появится корзина. Нажмите на неё, чтобы собрать урожай.' },
};
