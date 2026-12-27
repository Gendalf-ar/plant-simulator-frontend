export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 7,
  items: [
    {
      image: '/icons/status/water.svg',
      title: 'Осторожно, перелив',
      text: 'Поливайте, когда над растением появится капля. От лишней воды листья желтеют и повисают, а корни гниют. Если лить дальше, растение погибнет.',
    },
    {
      image: '/images/equipment/real/vent-exhaust-medium.webp',
      title: 'Воздух и вода',
      text: 'В сухом и тёплом воздухе растения пьют больше, в сыром – меньше. Кактусам хватает малого. CO₂ помогает только на свету, поэтому в режиме «Авто» генератор ночью отдыхает.',
    },
    {
      image: '/images/equipment/real/fertilizer-bloom-basic.webp',
      title: 'Калий для плодов',
      text: 'В удобрении для цветения теперь больше калия: он нужен плодам сильнее всего. А качество урожая учитывает климат за всю жизнь растения.',
    },
  ],
};
