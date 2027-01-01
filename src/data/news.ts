export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 52,
  items: [
    {
      image: '/images/seeds/seed-weed.webp',
      title: 'Семя без названия',
      text: 'С 3 уровня в урожае попадаются семена со стёртой подписью. Посадите такое и узнайте сорт по приметам: кусту, срокам, цвету и запаху.',
    },
    {
      image: '/icons/status/album.svg',
      title: 'Угадали – сорт ваш',
      text: 'За верный ответ вы получите жетон и ещё одно семя этого сорта. Если не угадали, урожай всё равно останется вам.',
    },
  ],
};
