export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 11,
  items: [
    {
      image: '/images/plants/real/fruit-strawberry-red.webp',
      title: 'Клубника, базилик и мята',
      text: 'Новые семена в магазине. С одного куста собирают три урожая: клубника снова зацветает, а травы отрастают после срезки.',
    },
    {
      image: '/images/plants/real/fruit-sunflower-yellow.webp',
      title: 'Подсолнухи',
      text: 'Шесть сортов, от пушистого карлика до гиганта. Высоким нужен большой горшок. Подсолнухи можно скрещивать и получать новые цвета.',
    },
  ],
};
