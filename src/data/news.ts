export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 14,
  items: [
    {
      image: '/images/equipment/real/treatment-ladybugs.webp',
      title: 'Полезные помощники',
      text: 'Выпустите в сад божьих коровок, хищных клещей, энкарзию или сенную палочку. Они целый час защищают все растения сразу. Помощники продаются в магазине, в разделе «Лечение».',
    },
    {
      image: '/images/equipment/real/treatment-acaricide.webp',
      title: 'Новые болезни и вредители',
      text: 'С 3 уровня может встретиться мучнистая роса, с 4 – паутинный клещ, с 6 – белокрылка. У каждой своя причина: сад заранее предупредит и подскажет, что исправить.',
    },
    {
      image: '/images/equipment/real/substrate-soil-living.webp',
      title: 'Посадка в свою смесь',
      text: 'Теперь для посадки хватает своего замеса, покупать субстрат не нужно. Нажмите «Посадить» у смеси на странице замесов.',
    },
  ],
};
