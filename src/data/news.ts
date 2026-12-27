export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 13,
  items: [
    {
      image: '/icons/ui/garden.svg',
      title: 'Сад стал понятнее',
      text: 'Под садом появился список «Что сделать сейчас»: до трёх самых полезных дел. Кухня, мастерская, заказы и остальные места собраны ниже, в «Моей усадьбе».',
    },
    {
      image: '/images/dishes/tomato-sauce.webp',
      title: 'Кухня',
      text: 'Уберите урожай в кладовую и приготовьте из него одно из 12 блюд. Кафе и соседи платят за них на 30–50% больше. Кухня открывается на 3 уровне.',
    },
  ],
};
