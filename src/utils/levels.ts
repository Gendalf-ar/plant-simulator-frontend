/** До этого уровня опыт нужен почти как в начале, а дальше каждый следующий заметно дороже */
const EASY_LEVELS = 6;
/** Недостижимый предел: без него испорченное сохранение подвесило бы игру */
const MAX_LEVEL = 500;
/** Сколько опыта нужно всего, чтобы получить уровень. Такая же формула есть на сервере, в fairness.ts */
export const getLevelStart = (level: number): number => Math.round(50 * level * (level - 1) * (1 + ((level - 1) / EASY_LEVELS) ** 2));

export const getLevel = (experience: number): number => {
  let level = 1;
  while (level < MAX_LEVEL && getLevelStart(level + 1) <= experience) level += 1;
  return level;
};

/** Раньше любой уровень стоил 100 опыта. Уровень и заполненная часть полоски остаются прежними */
export const convertOldExperience = (experience: number): number => {
  const level = Math.floor(experience / 100) + 1;
  return Math.round(getLevelStart(level) + (experience % 100) * level);
};

/** До пятой версии сохранений уровни росли ровно. Уровень и заполненная часть полоски остаются прежними */
export const convertEvenExperience = (experience: number): number => {
  const start = (level: number) => 50 * level * (level - 1);
  let level = 1;
  while (start(level + 1) <= experience) level += 1;
  const share = (experience - start(level)) / (100 * level);
  return Math.floor(getLevelStart(level) + share * (getLevelStart(level + 1) - getLevelStart(level)));
};

/** Ежедневные награды растут вместе с уровнем, иначе опытному они ничего не дают */
export const getDailyScale = (level: number): number => 1 + 0.25 * (Math.max(1, level) - 1);
