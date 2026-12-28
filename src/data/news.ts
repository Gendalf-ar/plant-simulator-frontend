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
      image: '/images/equipment/real/box-greenhouse-small.webp',
      title: 'Сад на весь экран',
      text: 'Растения стали крупнее и видны все сразу. Подарки, дела и помощники теперь ниже – листайте вниз.',
    },
    {
      image: '/images/seeds/packet-sunflower-yellow.webp',
      title: 'Растения-соседи',
      text: 'Подсолнух зовёт шмелей и прибавляет соседям урожай, базилик отпугивает вредителей. Подсолнух теперь сажают только на улице и в теплице.',
    },
    {
      image: '/images/seeds/packet-strawberry-white.webp',
      title: 'Новогодние подарки',
      text: 'С 31 декабря по 8 января, по одному в день, в разделе «Награды». Пропущенные ждут до 14 января.',
    },
  ],
};
