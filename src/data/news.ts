export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 41,
  items: [
    {
      image: '/icons/equipment/box.svg',
      title: 'Второй сад',
      text: 'С 18 уровня можно завести ещё один сад со своим боксом, климатом и поливом. Канну – в один, томаты – в другой.',
    },
    {
      image: '/icons/ui/garden.svg',
      title: 'Сады не мешают друг другу',
      text: 'Переключатель стоит вверху сада. Пока вы в одном, другой растёт как с закрытой игрой, а спелый урожай ждёт.',
    },
    {
      image: '/icons/ui/shop.svg',
      title: 'Где купить',
      text: 'Под садом, в «Моей усадьбе», кнопка «Второй сад». Бокс и приборы для него нужны свои.',
    },
  ],
};
