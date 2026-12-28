export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 19,
  items: [
    {
      image: '/icons/ui/lab.svg',
      title: 'Лаборатория',
      text: 'Проверьте догадку за полминуты: растения проживут всю жизнь у вас на глазах. Шесть уроков для начинающих и свои опыты с любым сортом. Вход – вкладка «Опыты».',
    },
    {
      image: '/images/seeds/packet-strawberry-red.webp',
      title: 'Новые события недели',
      text: 'Неделя кухни начнётся 4 января, потом придут клубничная и неделя трав. Призы – самовар, клубничный домик и лейка с травами.',
    },
    {
      image: '/images/seeds/packet-strawberry-white.webp',
      title: 'Новогодние подарки',
      text: 'С 31 декабря по 8 января, по одному в день, в разделе «Награды». Пропущенные ждут до 14 января.',
    },
  ],
};
