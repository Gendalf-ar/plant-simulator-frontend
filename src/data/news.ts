export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 12,
  items: [
    {
      image: '/images/dishes/tomato-sauce.webp',
      title: 'Кухня',
      text: 'Урожай теперь можно убрать в кладовую и приготовить из него 12 блюд: от салата до вяленых томатов. Подберите нагрев и время, и блюдо выйдет дороже.',
    },
    {
      image: '/images/dishes/strawberry-jam.webp',
      title: 'Заказы на блюда',
      text: 'Кафе и соседи просят соусы, чай и варенье и платят на 30–50% больше. Кухня открывается на 3 уровне, вход в неё в саду.',
    },
  ],
};
