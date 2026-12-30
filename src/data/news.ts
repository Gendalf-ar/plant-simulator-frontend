export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 31,
  items: [
    {
      image: '/icons/status/quality.svg',
      title: 'Опыты со своими клонами',
      text: 'Возьмите растение из питомника в лабораторию и сравните его с обычным. За полминуты увидите, как оно переносит жару, холод, редкий полив и нехватку удобрений.',
    },
    {
      image: '/icons/action/harvest.svg',
      title: 'Чего стоит характер',
      text: 'После опыта написано, сколько урожая или дней дала каждая черта. Черенки и монеты не тратятся.',
    },
  ],
};
