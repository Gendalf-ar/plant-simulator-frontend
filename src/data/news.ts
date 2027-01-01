export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 43,
  items: [
    {
      image: '/icons/ui/lab.svg',
      title: 'Что пошло не так?',
      text: 'Каждую неделю в лаборатории новое дело: дневник растения, с которым случилась беда. Найдите запись, которая его сгубила.',
    },
    {
      image: '/icons/plants/mature.svg',
      title: 'Проверка опытом',
      text: 'Выберите подозреваемого, и рядом вырастет такой же куст без этого события. Сразу видно, причина это или совпадение.',
    },
  ],
};
