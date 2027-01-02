export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 53,
  items: [
    {
      image: '/images/citrus/fruit-lemon.webp',
      title: 'Зимний сад',
      text: 'С 6 уровня можно завести своё цитрусовое дерево: лимон, мандарин, кумкват, лайм, апельсин или грейпфрут. Оно живёт месяцами и плодоносит снова и снова.',
    },
    {
      image: '/images/citrus/fruit-orange.webp',
      title: 'Уход без спешки',
      text: 'Поливайте раз в два-три дня, подрезайте и пересаживайте. Если пропадёте на неделю, дерево подождёт. Вход в «Моей усадьбе».',
    },
  ],
};
