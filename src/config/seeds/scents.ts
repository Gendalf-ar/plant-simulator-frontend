export type Scent = 'fuel' | 'citrus' | 'spice' | 'pine' | 'berry' | 'fruit' | 'earth' | 'sweet';

/** of – для слов «нотка чего» */
export const SCENTS: Record<Scent, { name: string; of: string }> = {
  fuel: { name: 'Топливо', of: 'топлива' },
  citrus: { name: 'Цитрус', of: 'цитруса' },
  spice: { name: 'Пряности', of: 'пряностей' },
  pine: { name: 'Хвоя', of: 'хвои' },
  berry: { name: 'Ягоды', of: 'ягод' },
  fruit: { name: 'Фрукты', of: 'фруктов' },
  earth: { name: 'Земля', of: 'сырой земли' },
  sweet: { name: 'Сладости', of: 'сладостей' },
};

// Чем раньше запах в списке, тем он сильнее: перебивает другой, если достались оба
export const ALL_SCENTS = Object.keys(SCENTS) as Scent[];

export const expressScent = ([a, b]: [Scent, Scent]): Scent => (ALL_SCENTS.indexOf(a) <= ALL_SCENTS.indexOf(b) ? a : b);

/** Главный запах и нотка */
export type Aroma = [main: Scent, note: Scent];

export const describeAroma = ([main, note]: Aroma): string =>
  main === note ? `${SCENTS[main].name}, чистый запах` : `${SCENTS[main].name} с ноткой ${SCENTS[note].of}`;
