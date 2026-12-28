export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 15,
  items: [
    {
      image: '/images/games/bumblebee.webp',
      title: 'Мини-игра «Опыление»',
      text: 'Проведите шмеля по цветам одной линией и не заденьте чужие. За три звезды дают порцию пыльцы для скрещивания.',
    },
    {
      image: '/images/games/shoot.webp',
      title: 'Мини-игра «Подрезка»',
      text: 'Уберите с томатов жёлтые листья и лишние побеги, а плоды и цветы сберегите. За три звезды дают удобрение.',
    },
    {
      image: '/images/equipment/real/sensor-temp.webp',
      title: 'Датчики стало видно',
      text: 'В настройках у каждого датчика теперь крупный снимок и его показание.',
    },
  ],
};
