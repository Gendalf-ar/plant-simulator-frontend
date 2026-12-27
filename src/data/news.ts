import { ICONS } from '../config/icons';

export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 2,
  items: [
    {
      image: ICONS['nav.rewards'],
      title: 'Награды сразу видно',
      text: 'Раздел, где вас ждёт награда, мигает, а строка «Можно забрать» ведёт прямо к ней.',
    },
    {
      image: ICONS['common.coins'],
      title: 'Достижение «Миллионер»',
      text: 'Заработайте миллион монет. Всё, что накоплено раньше, идёт в зачёт.',
    },
    {
      image: '/images/plants/real/fruit-tomato-cherry-red.webp',
      title: 'Названия на пакетах',
      text: 'На каждом пакете семян теперь имя сорта, и на пакетах ваших собственных сортов тоже.',
    },
  ],
};
