export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 9,
  items: [
    {
      image: '/images/equipment/real/curing-jars.webp',
      title: 'Выдержка в банках',
      text: 'Сухую канну можно дозреть в банках. Проветривайте их, когда игра подскажет, и за два часа цветы станут лучше и подорожают на пятую часть.',
    },
    {
      image: '/images/equipment/real/drying-cabinet.webp',
      title: 'Сушильный шкаф',
      text: 'В нём вы сами задаёте температуру и влажность. Медленно и прохладно – больше аромата, тепло и сухо – быстрее. Верёвка и сетка сушат как раньше.',
    },
  ],
};
