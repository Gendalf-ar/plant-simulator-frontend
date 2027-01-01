export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 47,
  items: [
    {
      image: '/icons/equipment/co2.svg',
      title: 'CO₂ набирается постепенно',
      text: 'Газ больше не прыгает сразу до цели. Он заполняет бокс, а вытяжка часть уносит. Если она слишком сильная, до высокой цели газ не дойдёт: подсказка есть в настройках CO₂.',
    },
  ],
};
