export interface NewsItem {
  image: string | undefined;
  title: string;
  text: string;
}

/** Главное в последнем обновлении: два-три пункта. Чтобы окно показалось снова, увеличьте id */
export const NEWS: { id: number; items: NewsItem[] } = {
  id: 33,
  items: [
    {
      image: '/icons/status/quality.svg',
      title: 'Прогноз урожая',
      text: 'Игра заранее скажет, сколько монет даст куст и каким будет качество. Чем чаще вы выращивали сорт, тем точнее прогноз. Прошлые урожаи уже засчитаны.',
    },
    {
      image: '/icons/equipment/climate.svg',
      title: 'Климат-контроль стал умнее',
      text: 'Он сам командует кондиционером и не сушит воздух зря. В настройках видно, чем он управляет и чего ему не хватает.',
    },
  ],
};
