import type { SeedStrain } from '../config/seeds/types';
import { isHerb } from '../config/seeds/waves';
import type { PlantStage, PlantVariety } from '../types/plant';
import type { LabFactor, LabRun, LabSetup } from '../utils/lab';

/** Стадии для хроники опыта */
const STAGES: Record<PlantStage, string> = {
  seed: 'Семя в земле', sprout: 'Взошло', vegetative: 'Растит листья', flowering: 'Зацвело', fruiting: 'Завязались плоды',
};
const OTHER_FRUITING: Partial<Record<PlantVariety, string>> = { weed: 'Набирает шишки', cactus: 'Цветёт', sunflower: 'Наливаются семечки' };

/** Травы срезают ради листьев, поэтому о плодах для них не говорим */
export const describeStage = (stage: PlantStage, variety: PlantVariety): string =>
  isHerb(variety) && stage === 'flowering' ? 'Кустится' : isHerb(variety) && stage === 'fruiting' ? 'Набирает зелень'
    : stage === 'fruiting' ? OTHER_FRUITING[variety] ?? STAGES.fruiting : STAGES[stage];

const formatEvery = (days: number) => (days === 0 ? 'когда подсохнет' : days === 1 ? 'каждый день' : `раз в ${days} дн.`);

interface FactorInfo {
  key: LabFactor;
  label: string;
  /** Что игрок проверяет */
  question: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  /** Значения, с которых интересно начать: мало, в самый раз, много */
  getStart: (ideal: LabSetup) => [number, number, number];
}

const fit = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const LAB_FACTORS: FactorInfo[] = [
  { key: 'watering', label: 'Полив', question: 'Как часто поливать?', min: 0, max: 20, step: 1, format: formatEvery, getStart: () => [1, 0, 14] },
  { key: 'hours', label: 'Свет в сутки', question: 'Сколько света нужно?', min: 2, max: 24, step: 1, format: (v) => `${v} ч`, getStart: ({ hours }) => [6, hours, 24] },
  { key: 'temperature', label: 'Температура', question: 'Какое тепло подходит?', min: 8, max: 42, step: 1, format: (v) => `${v}°`, getStart: ({ temperature: t }) => [fit(t - 12, 8, 42), t, fit(t + 12, 8, 42)] },
  { key: 'humidity', label: 'Влажность воздуха', question: 'Сухой воздух или влажный?', min: 15, max: 95, step: 5, format: (v) => `${v}%`, getStart: ({ humidity }) => [20, humidity, 95] },
  { key: 'feed', label: 'Удобрение', question: 'Сколько удобрять?', min: 0, max: 300, step: 25, format: (v) => (v === 0 ? 'чистая вода' : v === 100 ? 'по норме' : `${v}% нормы`), getStart: () => [0, 100, 250] },
  { key: 'ph', label: 'Кислотность воды', question: 'Какая вода подходит?', min: 3.6, max: 9.6, step: 0.2, format: (v) => `pH ${v.toLocaleString('ru-RU')}`, getStart: () => [4, 6, 9] },
  { key: 'bloomHours', label: 'Свет для цветения', question: 'Когда сорт зацветёт?', min: 6, max: 24, step: 1, format: (v) => `${v} ч`, getStart: () => [12, 18, 24] },
];

/** Длина дня перед цветением важна только сортам, которые цветут по световому дню */
export const getFactors = (strain: SeedStrain): FactorInfo[] =>
  LAB_FACTORS.filter(({ key }) => key !== 'bloomHours' || strain.floweringType === 'photoperiod');
export const findFactor = (key: LabFactor): FactorInfo => LAB_FACTORS.find((f) => f.key === key)!;

export const PLANT_NAMES = ['А', 'Б', 'В'];

export const describeRun = ({ outcome, days, harvest, quality, events }: LabRun): string =>
  outcome === 'ripe' ? `Созрело за ${Math.round(days)} дн. Урожай ${harvest}%, качество ${quality}%.` : `${events[events.length - 1].text}. День ${Math.max(1, Math.round(days))}.`;

export interface Lesson {
  id: string;
  title: string;
  strainId: string;
  factor: LabFactor;
  values: number[];
  /** Что случилось у новичка */
  story: string;
  question: string;
  /** Номера растений, которые должны победить. Проверяется при сборке игры */
  winners: number[];
  /** Почему так вышло */
  answer: string;
  /** Что с этим делать в саду */
  rule: string;
}

/** Уроки идут от того, что губит растения чаще всего, к тонкостям */
export const LESSONS: Lesson[] = [
  {
    id: 'water', title: 'Полив', strainId: 'tomato-cherny-prince', factor: 'watering', values: [1, 0, 14], winners: [1],
    story: 'Новички чаще губят растения водой, чем засухой. Проверим на томате.', question: 'Какой томат даст лучший урожай?',
    answer: 'Корни дышат. Когда земля всё время мокрая, воздуха в ней нет, и корни гниют. Без воды растение останавливается и засыхает. Между поливами земля должна подсохнуть.',
    rule: 'Поливайте, когда подсохнет верхний слой, а не по расписанию.',
  },
  {
    id: 'light', title: 'Свет', strainId: 'basil-genovese', factor: 'hours', values: [4, 16, 24], winners: [1],
    story: 'Светом растение питается: из него, воды и воздуха оно строит себя.', question: 'Какой базилик вырастет лучше?',
    answer: 'При четырёх часах света растению почти не из чего строить листья. Но и круглые сутки светить незачем: быстрее от этого оно не растёт, а электричество уходит.',
    rule: 'Для зелени и рассады хватает 14–16 часов света. Ночью лампу выключайте.',
  },
  {
    id: 'heat', title: 'Температура', strainId: 'pepper-california-wonder', factor: 'temperature', values: [14, 25, 37], winners: [1],
    story: 'Перец родом из тёплых мест. Кажется, что чем жарче, тем ему лучше.', question: 'При какой температуре перец даст лучший урожай?',
    answer: 'В холоде корни почти не берут воду и еду, рост останавливается. В сильную жару растение тратит силы на то, чтобы не перегреться. Лучше всего ему в середине.',
    rule: 'Следите за градусником у самых листьев: под лампой теплее, чем в комнате.',
  },
  {
    id: 'air', title: 'Влажность воздуха', strainId: 'tomato-cherny-prince', factor: 'humidity', values: [25, 65, 95], winners: [1],
    story: 'Воздух тоже бывает сухим и сырым, и растение это чувствует листьями.', question: 'Какому томату будет лучше?',
    answer: 'В сухом воздухе листья теряют воду быстрее, чем её подают корни. В сыром она почти не испаряется, а на листьях поселяется грибок: у томатов это фитофтора.',
    rule: 'Проветривайте: движение воздуха защищает от грибка лучше любых средств.',
  },
  {
    id: 'food', title: 'Удобрение', strainId: 'cucumber-zozulya-f1', factor: 'feed', values: [0, 100, 300], winners: [1],
    story: 'На бутылке написана норма. Что будет, если налить втрое больше?', question: 'Какой огурец даст лучший урожай?',
    answer: 'Без еды растение живёт на том, что было в земле, и слабеет. Лишнее удобрение остаётся в земле солями, они тянут воду из корней и жгут их.',
    rule: 'Недокормленное растение легко спасти, перекормленное – трудно. Сомневаетесь – берите меньше.',
  },
  {
    id: 'ph', title: 'Кислотность воды', strainId: 'tomato-cherny-prince', factor: 'ph', values: [4, 6, 9], winners: [1],
    story: 'Иногда растение накормлено, а выглядит голодным. Дело может быть в кислотности.', question: 'С какой водой томат вырастет лучше?',
    answer: 'Корни берут еду только из слабокислой воды. В слишком кислой и слишком щелочной она есть, но недоступна.',
    rule: 'Если листья бледнеют, а удобрений хватает, проверьте pH: для земли подходит примерно от 6 до 7.',
  },
];
