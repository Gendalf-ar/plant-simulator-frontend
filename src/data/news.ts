export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 46,
  items: [
    {
      image: '/icons/equipment/automation.svg',
      title: 'Дозатор справляется сам',
      text: 'Он добавляет удобрение, разбавляет крепкий раствор и правит pH. Кнопки нажимать больше не нужно. Для pH нужен датчик, а ещё запас удобрений и PH-.',
    },
    {
      image: '/icons/status/nutrition.svg',
      title: 'Показания без путаницы',
      text: 'Азот, фосфор и калий в саду теперь сравниваются с нормой ваших растений, как и в окне бака.',
    },
  ],
};
