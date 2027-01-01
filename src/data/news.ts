export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 50,
  items: [
    {
      image: '/icons/equipment/co2.svg',
      title: 'CO₂ на своём месте',
      text: 'Пакет CO₂ висит в боксе над растениями, а от баллона и станции идёт трубка. В настройках видно, почему клапан закрыт и когда он откроется.',
    },
    {
      image: '/icons/nav/garden.svg',
      title: 'В гостях как дома',
      text: 'Сад друга теперь видно целиком: датчики внутри, бак и приборы в тумбе под садом.',
    },
  ],
};
