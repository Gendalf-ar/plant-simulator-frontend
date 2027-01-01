import type { AilmentId } from './ailments';

export type Theme = 'water' | 'food' | 'air' | 'light' | 'pests';

/** Темы знаний. laws – законы из книги открытий, patients – больные из лаборатории, cases – раскрытые дела. Здесь только их имена: сами законы загружаются вместе с лабораторией */
export const THEMES: { id: Theme; name: string; laws: string[]; patients: string[]; cases: string[] }[] = [
  { id: 'water', name: 'Вода', laws: ['flood', 'drought', 'rhythm', 'spare', 'thirst'], patients: ['flood', 'drought'], cases: ['care', 'holiday'] },
  { id: 'food', name: 'Питание', laws: ['hunger', 'burn', 'less', 'nearly', 'acid', 'alkaline', 'window', 'stock'], patients: ['burn', 'hunger', 'ph'], cases: ['well', 'triple', 'bottle'] },
  { id: 'air', name: 'Воздух', laws: ['cold', 'heat', 'mild', 'dryair', 'damp'], patients: ['cold'], cases: ['balcony', 'heater'] },
  { id: 'light', name: 'Свет', laws: ['dark', 'enough', 'shortday', 'anyday'], patients: ['dark'], cases: ['lamp', 'corner'] },
  { id: 'pests', name: 'Болезни и вредители', laws: ['aphids', 'delay', 'bloomdamp'], patients: ['mold', 'aphids'], cases: ['bouquet', 'window'] },
];

/** Ступени знания: сколько шагов нужно для каждой и что она даёт */
export const STEPS = [
  { from: 0, name: 'Не знаете', gives: 'видите признаки, а причину ищете сами' },
  { from: 1, name: 'Узнаёте', gives: 'сразу видите причину и что делать' },
  { from: 3, name: 'Понимаете', gives: 'видите, отчего это случилось и как не повторить' },
  { from: 6, name: 'Предвидите', gives: 'знаете заранее, что будет дальше' },
];

export type TroubleId = 'flood' | 'dry' | 'hungry' | 'salty' | 'ph' | 'hot' | 'cold' | 'damp' | 'arid' | 'dark' | 'longday' | AilmentId;

export interface Trouble {
  theme: Theme;
  /** Что видно со стороны. Причину не выдаёт */
  sign: string;
  cause: string;
  /** Видно всем и сразу: гадать, пока растение гибнет, незачем */
  isUrgent?: boolean;
}

/** Коротко о каждой беде. Подробности – в troubles.ts, они нужны только в окне растения */
export const TROUBLES: Record<TroubleId, Trouble> = {
  flood: { theme: 'water', sign: 'Листья повисли, земля мокрая', cause: 'Корни залиты', isUrgent: true },
  dry: { theme: 'water', sign: 'Листья поникли, земля сухая', cause: 'Не хватает воды', isUrgent: true },
  hungry: { theme: 'food', sign: 'Листья бледнеют', cause: 'Не хватает питания', isUrgent: true },
  salty: { theme: 'food', sign: 'Кончики листьев буреют', cause: 'Корни обожжены удобрением' },
  ph: { theme: 'food', sign: 'Кормите, а листья бледные', cause: 'Кислотность воды не подходит' },
  hot: { theme: 'air', sign: 'Листья сворачиваются лодочкой', cause: 'Растению жарко' },
  cold: { theme: 'air', sign: 'Рост замер, листья тёмные', cause: 'Растению холодно' },
  damp: { theme: 'air', sign: 'На листьях капли', cause: 'Воздух слишком сырой' },
  arid: { theme: 'air', sign: 'Края листьев сухие', cause: 'Воздух слишком сухой' },
  dark: { theme: 'light', sign: 'Стебель вытягивается', cause: 'Не хватает света' },
  longday: { theme: 'light', sign: 'Куст большой, а бутонов нет', cause: 'День слишком длинный' },
  phytophthora: { theme: 'pests', sign: 'Пятна на листьях', cause: 'Фитофтора' },
  mildew: { theme: 'pests', sign: 'Белый налёт на листьях', cause: 'Мучнистая роса' },
  aphids: { theme: 'pests', sign: 'Листья липкие и скручены', cause: 'Тля' },
  mites: { theme: 'pests', sign: 'Светлые точки на листьях', cause: 'Паутинный клещ' },
  whitefly: { theme: 'pests', sign: 'С листьев кто-то взлетает', cause: 'Белокрылка' },
};
