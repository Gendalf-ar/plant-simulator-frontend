export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 6,
  items: [
    {
      image: '/images/seeds/seed-weed.webp',
      title: 'Мини-игры',
      text: '«Точный pH» и «Сортировка» – на минуту, пока растения растут. Награду можно забирать три раза в день.',
    },
    {
      image: '/images/equipment/real/pot-flow.webp',
      title: 'Гидропоника',
      text: 'С 7 уровня можно растить без земли: система сама качает раствор из бака. Чем точнее ppm и pH, тем быстрее рост.',
    },
  ],
};
