import { ICONS } from '../config/icons';

export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 3,
  items: [
    {
      image: '/images/equipment/real/can-copper.webp',
      title: 'Лавка редкостей',
      text: 'Редкие семена, оборудование и украшения, которых нет в магазине. Ищите её в «Наградах».',
    },
    {
      image: ICONS['common.token'],
      title: 'Жетоны за активность',
      text: 'Их дают за события, турниры, заказы и помощь друзьям. Жетоны не сгорают.',
    },
    {
      image: ICONS['nav.rewards'],
      title: 'Подарочные коды',
      text: 'За хорошую идею или найденную ошибку можно получить код. Вводят его в лавке.',
    },
  ],
};
