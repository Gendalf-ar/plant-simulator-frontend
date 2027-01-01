export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 44,
  items: [
    {
      image: '/images/equipment/real/substrate-soil-living.webp',
      title: 'Земля живёт дальше',
      text: 'Своя смесь после урожая возвращается к вам. Растения берут из неё силы, а компост восстанавливает. В живой земле удобрений нужно меньше.',
    },
    {
      image: '/icons/plants/sprout.svg',
      title: 'Компост из ботвы',
      text: 'После каждого урожая ботва сама перепревает в компост. Добавьте его в смесь на экране «Замесы», а с микробами он работает вдвое сильнее.',
    },
  ],
};
