export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 5,
  items: [
    {
      image: '/images/equipment/real/pot-flow.webp',
      title: 'Гидропоника',
      text: 'С 7 уровня можно растить без земли: система сама качает раствор из бака. Чем точнее ppm и pH, тем быстрее рост.',
    },
    {
      image: '/images/equipment/real/vent-exhaust-medium.webp',
      title: 'Воздух в боксе стал настоящим',
      text: 'Вытяжка уносит CO₂, влагу и жар лампы. Без неё в закрытом боксе сыро. Включайте вытяжку, если влажность растёт.',
    },
  ],
};
