/** Сколько опыта нужно всего, чтобы получить уровень: каждый следующий требует на 100 больше */
export const getLevelStart = (level: number): number => 50 * level * (level - 1);

export const getLevel = (experience: number): number => {
  let level = Math.max(1, Math.floor((1 + Math.sqrt(1 + experience / 12.5)) / 2));
  // Корень может ошибиться на границе уровня
  while (getLevelStart(level + 1) <= experience) level += 1;
  while (level > 1 && getLevelStart(level) > experience) level -= 1;
  return level;
};

/** Раньше любой уровень стоил 100 опыта. Уровень и заполненная часть полоски остаются прежними */
export const convertOldExperience = (experience: number): number => {
  const level = Math.floor(experience / 100) + 1;
  return Math.round(getLevelStart(level) + (experience % 100) * level);
};
