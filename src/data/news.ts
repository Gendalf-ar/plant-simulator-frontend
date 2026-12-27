import { getEquipmentImage } from './imagePaths';

export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 1,
  items: [
    {
      image: '/images/plants/real/fruit-tomato-cherry-red.webp',
      title: 'Сорта стали разными',
      text: 'У томатов, перцев, огурцов и кактусов своя форма. Она передаётся при скрещивании.',
    },
    {
      image: getEquipmentImage('led-t1'),
      title: 'Подарки садоводам',
      text: 'Горшки и семена ждут в саду после первого урожая, лампа и приборы – в «Наградах» за подписку на канал.',
    },
    {
      image: getEquipmentImage('filter-carbon-400'),
      title: 'Угольные фильтры',
      text: 'Ставятся вместе с вытяжкой и помогают растениям. Первый открывается на 6 уровне.',
    },
  ],
};
