export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 10,
  items: [
    {
      image: '/icons/plants/young.svg',
      title: 'Формировка куста',
      text: 'Канну можно прищипнуть и подвязать, а у томатов убрать лишние побеги. Урожая станет больше. Кнопки появятся в окне растения с 3 уровня.',
    },
    {
      image: '/images/equipment/real/curing-jars.webp',
      title: 'Выдержка в банках',
      text: 'Сухую канну можно дозреть в банках. За два часа цветы станут лучше и подорожают на пятую часть.',
    },
  ],
};
