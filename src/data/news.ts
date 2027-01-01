export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 49,
  items: [
    {
      image: '/icons/equipment/automation.svg',
      title: 'Дозатор льёт понемногу',
      text: 'pH и ppm больше не прыгают: раствор меняется плавно, примерно за минуту. В настройках бака видно, чем дозатор занят сейчас.',
    },
    {
      image: '/icons/equipment/ventilation.svg',
      title: 'Вытяжка не мечется',
      text: 'В режиме «Авто» обороты меняются плавно, а не прыгают с 10% на 99%. Термометр и гигрометр показывают точнее.',
    },
  ],
};
