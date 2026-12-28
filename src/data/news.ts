export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 16,
  items: [
    {
      image: '/images/seeds/packet-strawberry-white.webp',
      title: 'Новогодние подарки',
      text: 'С 31 декабря по 8 января, по одному в день, в разделе «Награды». Ёлка, снеговик и семена белой клубники «Снегурочка». Пропущенные ждут до 14 января.',
    },
    {
      image: '/images/equipment/real/box-greenhouse-small.webp',
      title: 'Снег в саду',
      text: 'До 14 января вокруг сада снег и гирлянда. На растения снег не влияет, а за заказы платят на 25% больше.',
    },
    {
      image: '/images/games/yellow.webp',
      title: 'Сообщить об ошибке',
      text: 'Новая кнопка в профиле. Напишите пару слов, а игра добавит всё, что нужно для проверки.',
    },
  ],
};
