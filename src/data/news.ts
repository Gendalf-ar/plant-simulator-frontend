export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 4,
  items: [
    {
      image: '/images/equipment/real/substrate-perlite.webp',
      title: 'Свои смеси земли',
      text: 'С 3 уровня мешайте землю с перлитом, торфом и керамзитом. Растения в удачной смеси растут быстрее.',
    },
    {
      image: '/images/equipment/real/substrate-soil-universal.webp',
      title: 'Есть готовые рецепты',
      text: 'Для каждой культуры свой. Ищите «Замесы земли» в инвентаре или при посадке.',
    },
  ],
};
