import type { SeedStrain } from '../config/seeds/types';
import { isHerb } from '../config/seeds/waves';
import { getCareGain } from '../utils/training';
import type { PlantStage, PlantVariety } from '../types/plant';
import { NEVER_TREAT } from './labLimits';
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

/** Что записать в хронику, если культуре дали её уход и если не дали */
export const CARE_EVENTS: Partial<Record<PlantVariety, [done: string, missed: string]>> = {
  cucumber: ['Плети подвязали к шпалере', 'Плети легли на землю, нижним листьям темно'],
  pepper: ['Сняли первый цветок', 'Первый перец завязался рано и забирает силы'],
  strawberry: ['Обрезали усы', 'Отросли усы и тянут силы из куста'],
  basil: ['Прищипнули верхушку', 'Базилик тянется вверх одним стеблем'],
};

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
  /** Значения, с которых интересно начать: мало, в самый раз, много. Два, если третьего не бывает */
  getStart: (ideal: LabSetup) => number[];
  /** Событие, а не постоянное условие: в чужие опыты не вмешивается */
  isEvent?: boolean;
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
  { key: 'pot', label: 'Пересадка', question: 'Когда пересаживать?', min: 0, max: 2, step: 1, format: (v) => ['остался в маленьком', 'пересадили подросшим', 'сразу в большой'][v], getStart: () => [0, 1, 2], isEvent: true },
  { key: 'treat', label: 'Вредители', question: 'Когда лечить от тли?', min: 0, max: NEVER_TREAT, step: 1, format: (v) => (v >= NEVER_TREAT ? 'не лечили' : v === 0 ? 'лечили сразу' : `через ${v} дн.`), getStart: () => [0, 7, NEVER_TREAT], isEvent: true },
  { key: 'pick', label: 'Время сбора', question: 'Когда собирать урожай?', min: 40, max: 160, step: 10, format: (v) => (v === 100 ? 'спелым' : v < 100 ? `рано, спелость ${v}%` : `поздно, на ${v - 100}% срока`), getStart: () => [60, 100, 150], isEvent: true },
  { key: 'care', label: 'Уход за кустом', question: 'Помогает ли уход за кустом?', min: 0, max: 1, step: 1, format: (v) => (v ? 'с уходом' : 'без ухода'), getStart: () => [0, 1], isEvent: true },
];

/** Длина дня перед цветением важна только сортам, которые цветут по световому дню, а уход за кустом – не всем культурам */
export const getFactors = (strain: SeedStrain): FactorInfo[] =>
  LAB_FACTORS.filter(({ key }) => (key !== 'bloomHours' || strain.floweringType === 'photoperiod') && (key !== 'care' || getCareGain(strain.category) > 0));
export const findFactor = (key: LabFactor): FactorInfo => LAB_FACTORS.find((f) => f.key === key)!;

export const PLANT_NAMES = ['А', 'Б', 'В'];

export const describeRun = ({ outcome, days, harvest, quality, events }: LabRun): string =>
  outcome === 'ripe' ? `Урожай собран на ${Math.round(days)}-й день. Это ${harvest}% от возможного, качество ${quality}%.` : `${events[events.length - 1].text}. День ${Math.max(1, Math.round(days))}.`;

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
  {
    id: 'pot', title: 'Пересадка', strainId: 'tomato-cherny-prince', factor: 'pot', values: [0, 1, 2], winners: [1],
    story: 'Рассаду начинают в маленьких горшках. Можно оставить её там, пересадить позже или сразу посеять в большой.', question: 'Какой томат принесёт больше?',
    answer: 'В маленьком горшке корни скоро упираются в стенки: рост тормозит, вода кончается быстрее. В большом горшке маленькие корни не успевают выпить воду, земля долго стоит сырой, и росток начинает медленно.',
    rule: 'Пересаживайте, когда корни оплели землю, а листьев уже несколько пар.',
  },
  {
    id: 'pests', title: 'Вредители', strainId: 'pepper-california-wonder', factor: 'treat', values: [0, 7, NEVER_TREAT], winners: [0],
    story: 'На все три перца напала тля. Сначала её почти не видно.', question: 'Какой перец даст лучший урожай?',
    answer: 'Тля пьёт сок и быстро размножается: через неделю она уже на всём растении. Чем раньше её заметить, тем меньше потери и тем проще лечить.',
    rule: 'Раз в несколько дней осматривайте листья снизу: вредители прячутся там.',
  },
  {
    id: 'pick', title: 'Время сбора', strainId: 'tomato-cherny-prince', factor: 'pick', values: [60, 100, 150], winners: [1],
    story: 'Плоды уже завязались. Осталось решить, когда их снять.', question: 'Когда урожай будет лучше всего?',
    answer: 'Последние дни плод набирает вес, сахар и аромат. Если снять рано, всего этого в нём нет. Если передержать, он трескается и портится.',
    rule: 'Ждите полного цвета, но не откладывайте: в саду спелое без потерь висит сутки.',
  },
  {
    id: 'trellis', title: 'Шпалера для огурца', strainId: 'cucumber-zozulya-f1', factor: 'care', values: [0, 1], winners: [1],
    story: 'Огурец – лиана. Сам он стоять не умеет и стелется по земле.', question: 'Даст ли подвязанный огурец больше?',
    answer: 'На шпалере свет достаётся и нижним листьям, а плоды висят в воздухе, а не лежат на сырой земле. Поэтому огурцов больше.',
    rule: 'Подвязывайте плети, пока куст растёт: потом они ломаются.',
  },
  {
    id: 'bud', title: 'Первый цветок перца', strainId: 'pepper-california-wonder', factor: 'care', values: [0, 1], winners: [1],
    story: 'На молодом перце раскрылся первый цветок. Снять его вроде бы жалко.', question: 'Какой перец даст больше?',
    answer: 'Первый плод завязывается, когда куст ещё мал, и забирает почти все силы. Без него перец сначала наращивает ветки, а на них потом вырастает больше плодов.',
    rule: 'Снимайте первый цветок, как только он раскрылся.',
  },
  {
    id: 'pinch', title: 'Прищипка базилика', strainId: 'basil-genovese', factor: 'care', values: [0, 1], winners: [1],
    story: 'Базилик вытянулся вверх. Рука не поднимается срезать верхушку.', question: 'С какого куста зелени больше?',
    answer: 'Верхушка не даёт расти боковым побегам. Без неё из каждой пазухи листа вырастает новый стебель, и куст становится гуще.',
    rule: 'Прищипывайте базилик над парой листьев до первой срезки.',
  },
];
