export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 17,
  items: [
    {
      image: '/images/seeds/packet-sunflower-yellow.webp',
      title: 'Растения-соседи',
      text: 'Цветущий подсолнух зовёт шмелей, и томаты, перцы и клубника дают до 10% больше урожая. Базилик отпугивает тлю и белокрылку.',
    },
    {
      image: '/images/equipment/real/box-greenhouse-small.webp',
      title: 'Подсолнуху – простор',
      text: 'Теперь его сажают только в открытом грунте и теплице. Те, что уже растут в гроубоксе, спокойно дозреют.',
    },
    {
      image: '/images/seeds/packet-strawberry-white.webp',
      title: 'Новогодние подарки',
      text: 'С 31 декабря по 8 января, по одному в день, в разделе «Награды». Пропущенные ждут до 14 января.',
    },
  ],
};
