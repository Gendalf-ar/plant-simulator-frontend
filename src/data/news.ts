export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 20,
  items: [
    {
      image: '/icons/ui/lab.svg',
      title: 'Больные растения и новые уроки',
      text: 'В лаборатории ждут девять больных растений: поймите, что с ними, и спасите. И три новых урока: пересадка, вредители и время сбора. Вход – вкладка «Опыты».',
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
