import type { SeedStrain } from '../config/seeds/types';
import type { CareStage } from '../types/plant';
import { getIdealSetup } from '../utils/lab';
import type { CareFactor, CarePlan, LabFactor, LabOutcome, LabSetup } from '../utils/lab';
import { NEVER_TREAT } from './labLimits';

/** Одно растение законченного опыта */
export interface LabRow { value: number; harvest: number; days: number; outcome: LabOutcome; scent?: number }

interface Findings {
  strain: SeedStrain;
  ideal: LabSetup;
  rows: LabRow[];
  /** Лучшее растение опыта: с ним сравниваем остальные */
  best: LabRow;
}
interface CareFindings { ideal: CarePlan; plans: CarePlan[]; rows: LabRow[]; best: LabRow }

export interface Discovery {
  id: string;
  page: string;
  /** Что неизвестно, пока закон не открыт */
  question: string;
  /** Какой опыт поставить. Ответа не выдаёт */
  hint: string;
  law: string;
  /** Чем это полезно в саду */
  use: string;
  factor: LabFactor;
  /** Сорт, с которого удобно начать */
  strainId: string;
  isShown?: (findings: Findings) => boolean;
  /** Законы об уходе по этапам */
  isShownByCare?: (findings: CareFindings) => boolean;
  /** Идея из формы ухода, с которой удобно начать */
  idea?: string;
  /** Значения, с которых удобно начать. Нет – обычные для условия */
  values?: number[];
  /** Закон о запахе: проверяют его прогнозом о запахе, а не об урожае */
  isScent?: true;
}

/** Закон виден, только если рядом есть здоровое растение: иначе сравнивать не с чем */
export const HEALTHY = 70;
const CLOSE = 3;
const CLEAR = 15;

const isWorse = (row: LabRow, best: LabRow) => row.harvest <= best.harvest - CLEAR;
const isSlower = (row: LabRow, best: LabRow) => row.outcome === 'ripe' && row.days >= best.days * 1.12;
const isSame = (row: LabRow, best: LabRow) => row.outcome === 'ripe' && row.harvest >= best.harvest - CLOSE && row.days <= best.days * 1.08;
const smellsWeaker = (row: LabRow, best: LabRow) => row.scent !== undefined && best.scent !== undefined && row.scent <= best.scent - 6;
/** Есть растение с таким условием, которому хуже лучшего */
const suffers = ({ rows, best }: Findings, isWrong: (value: number) => boolean) => rows.some((r) => isWrong(r.value) && r !== best && (isWorse(r, best) || isSlower(r, best)));

/** Планы, где ошибка только в одном условии и только на одном этапе */
const findSlips = ({ ideal, plans, rows }: CareFindings, factor: CareFactor) => plans.flatMap((plan, i) => {
  const wrong = (Object.keys(plan) as CareStage[]).flatMap((stage) => (Object.keys(plan[stage]) as CareFactor[]).filter((key) => plan[stage][key] !== ideal[stage][key]).map((key) => ({ stage, key })));
  return wrong.length === 1 && wrong[0].key === factor ? [{ stage: wrong[0].stage, value: plan[wrong[0].stage][factor], row: rows[i] }] : [];
});
/** Одна и та же ошибка: в начале жизни почти не вредит, на цветении стоит урожая */
const isWorseInBloom = (findings: CareFindings, factor: CareFactor) => {
  const slips = findSlips(findings, factor);
  const young = slips.find((s) => s.stage === 'young');
  const bloom = slips.find((s) => s.stage === 'bloom');
  return !!young && !!bloom && young.value === bloom.value && isWorse(bloom.row, young.row);
};

const TOMATO = 'tomato-cherny-prince';

/** Законы, которые игрок открывает сам. Порядок – от простого к тонкому */
export const DISCOVERIES: Discovery[] = [
  {
    id: 'flood', page: 'Вода', factor: 'watering', strainId: TOMATO,
    question: 'Можно ли полить слишком много?', hint: 'Сравните полив каждый день и полив по подсохшей земле.',
    law: 'Вода каждый день губит корни', use: 'Перед поливом проверьте, подсохла ли земля.',
    isShown: ({ rows }) => rows.some((r) => r.value >= 1 && r.value <= 2 && r.outcome === 'dead'),
  },
  {
    id: 'drought', page: 'Вода', factor: 'watering', strainId: 'cucumber-zozulya-f1',
    question: 'Сколько растение протянет без полива?', hint: 'Сравните редкий полив с поливом по подсохшей земле.',
    law: 'Долгая сушь отнимает урожай или губит', use: 'Если уезжаете, поставьте автополив.',
    isShown: (f) => suffers(f, (v) => v >= 6),
  },
  {
    id: 'rhythm', page: 'Вода', factor: 'watering', strainId: 'pepper-california-wonder',
    question: 'Бывает ли удачный полив по расписанию?', hint: 'Подберите такое число дней, чтобы растение не отстало от того, что поливают по подсохшей земле.',
    law: 'Верное расписание не хуже полива на глаз', use: 'Найденный ритм подойдёт и для автополива.',
    isShown: ({ rows, best }) => rows.some((r) => r.value === 0 && isSame(r, best)) && rows.some((r) => r.value > 0 && isSame(r, best)),
  },
  {
    id: 'spare', page: 'Вода', factor: 'watering', strainId: 'cactus-opuntia',
    question: 'Кто переживёт долгую засуху?', hint: 'Испытайте полив раз в 12 дней или реже на том, кто родом из сухих мест.',
    law: 'Кактус пережидает засуху там, где другие гибнут', use: 'Не ставьте кактусы на общий полив с огурцами.',
    isShown: ({ strain, rows }) => strain.category === 'cactus' && rows.some((r) => r.value >= 12 && r.outcome === 'ripe'),
  },
  {
    id: 'dark', page: 'Свет', factor: 'hours', strainId: 'basil-genovese',
    question: 'Что будет, если света мало?', hint: 'Сравните короткий день с обычным.',
    law: 'В темноте растению не из чего расти', use: 'Прежде чем покупать удобрения, проверьте, хватает ли света.',
    isShown: (f) => suffers(f, (v) => v <= 8),
  },
  {
    id: 'enough', page: 'Свет', factor: 'hours', strainId: 'basil-genovese',
    question: 'Бывает ли света слишком много?', hint: 'Сравните привычный сорту день и круглые сутки.',
    law: 'Свет сверх нужного роста не ускоряет', use: 'Не держите лампу включённой круглые сутки.',
    isShown: ({ rows, best, ideal }) => {
      const usual = rows.find((r) => Math.abs(r.value - ideal.hours) <= 1);
      return !!usual && isSame(usual, best) && rows.some((r) => r.value >= ideal.hours + 4);
    },
  },
  {
    id: 'shortday', page: 'Свет', factor: 'bloomHours', strainId: 'weed-blue-dream',
    question: 'Почему фотопериодный сорт не цветёт?', hint: 'Сравните день в 12 часов и длинный день.',
    law: 'Фотопериодный сорт зацветает от короткого дня', use: 'Когда куст подрос, переключите свет на 12 часов.',
    isShown: ({ rows }) => rows.some((r) => r.value <= 13 && r.outcome === 'ripe') && rows.some((r) => r.value >= 16 && r.outcome === 'stuck'),
  },
  {
    id: 'anyday', page: 'Свет', factor: 'hours', strainId: 'tomato-cherny-prince',
    question: 'Всем ли нужен короткий день, чтобы зацвести?', hint: 'Возьмите автоцвет или томат: одному дайте 12 часов света, другому 18 или больше.',
    law: 'Автоцветы и большинство овощей цветут при любом дне', use: 'Растить их можно под одной лампой с зеленью.',
    isShown: ({ strain, rows }) => strain.floweringType !== 'photoperiod' && rows.some((r) => r.value >= 10 && r.value <= 12 && r.outcome === 'ripe') && rows.some((r) => r.value >= 18 && r.outcome === 'ripe'),
  },
  {
    id: 'cold', page: 'Воздух', factor: 'temperature', strainId: 'pepper-california-wonder',
    question: 'Чем опасен холод?', hint: 'Сравните прохладу градусов на десять ниже нормы и привычное тепло.',
    law: 'На холоде рост останавливается', use: 'Зимой теплица без обогрева потеряет урожай.',
    isShown: (f) => suffers(f, (v) => v <= f.strain.idealConditions.tempMin - 4),
  },
  {
    id: 'heat', page: 'Воздух', factor: 'temperature', strainId: 'pepper-california-wonder',
    question: 'Чем теплее, тем лучше?', hint: 'Сравните привычное тепло и сильную жару.',
    law: 'В жару растение тратит силы на защиту, а не на рост', use: 'Летом включайте вытяжку и охлаждение.',
    isShown: (f) => suffers(f, (v) => v >= f.strain.idealConditions.tempMax + 4),
  },
  {
    id: 'mild', page: 'Воздух', factor: 'temperature', strainId: TOMATO,
    question: 'Страшна ли пара лишних градусов?', hint: 'Выйдите за любимое тепло сорта на один-три градуса, не больше.',
    law: 'Небольшое отклонение тепла почти ничего не стоит', use: 'Не гоняйтесь за точным градусом, следите за крайностями.',
    isShown: ({ strain: { idealConditions: { tempMin, tempMax } }, rows, best }) => rows.some((r) => r.value >= tempMin && r.value <= tempMax)
      && rows.some((r) => (r.value < tempMin || r.value > tempMax) && r.harvest >= best.harvest - 5),
  },
  {
    id: 'dryair', page: 'Воздух', factor: 'humidity', strainId: TOMATO,
    question: 'Что делает с листьями сухой воздух?', hint: 'Сравните воздух пустыни и привычный сорту.',
    law: 'В сухом воздухе листья закрывают поры и рост тормозит', use: 'Рядом с обогревателем нужен увлажнитель.',
    isShown: (f) => suffers(f, (v) => v <= f.strain.idealConditions.humidityMin - 10),
  },
  {
    id: 'damp', page: 'Воздух', factor: 'humidity', strainId: TOMATO,
    question: 'Кому на руку сырой воздух?', hint: 'Сравните привычный воздух и очень влажный.',
    law: 'В сырости поселяется грибок', use: 'Вытяжка и вентилятор защищают лучше лекарств.',
    isShown: (f) => suffers(f, (v) => v >= f.strain.idealConditions.humidityMax + 10),
  },
  {
    id: 'hunger', page: 'Питание', factor: 'feed', strainId: 'cucumber-zozulya-f1',
    question: 'Хватит ли того, что уже есть в земле?', hint: 'Сравните чистую воду и норму удобрения.',
    law: 'На одной земле до урожая сил не хватает', use: 'Подкармливайте, когда растение тронулось в рост.',
    isShown: (f) => suffers(f, (v) => v <= 25),
  },
  {
    id: 'burn', page: 'Питание', factor: 'feed', strainId: 'cucumber-zozulya-f1',
    question: 'Больше удобрения – больше урожай?', hint: 'Сравните норму и двойную или тройную дозу.',
    law: 'Лишнее удобрение копится солями и жжёт корни', use: 'Кончики листьев побурели – промойте землю водой.',
    isShown: (f) => suffers(f, (v) => v >= 200),
  },
  {
    id: 'less', page: 'Питание', factor: 'feed', strainId: 'cucumber-zozulya-f1',
    question: 'Что опаснее: недокормить или перекормить?', hint: 'Поставьте рядом половину нормы и двойную дозу или больше, а третьим – норму.',
    law: 'Недокормить безопаснее, чем перекормить', use: 'Сомневаетесь в дозе – берите меньшую.',
    isShown: ({ rows }) => rows.some((low) => low.value < 100 && low.harvest > 0 && rows.some((high) => high.value >= 200 && low.harvest >= high.harvest + CLEAR)),
  },
  {
    id: 'nearly', page: 'Питание', factor: 'feed', strainId: TOMATO,
    question: 'Нужно ли отмерять удобрение по капле?', hint: 'Сравните норму и дозу чуть меньше или чуть больше.',
    law: 'Небольшая неточность в дозе не вредит', use: 'Пропустили или перелили немного – ничего страшного.',
    isShown: ({ rows, best }) => rows.some((r) => r.value === 100 && isSame(r, best)) && rows.some((r) => r.value !== 100 && Math.abs(r.value - 100) <= 50 && isSame(r, best)),
  },
  {
    id: 'acid', page: 'Питание', factor: 'ph', strainId: TOMATO,
    question: 'Что бывает от слишком кислой воды?', hint: 'Сравните pH 4–5 и обычный.',
    law: 'В кислой воде еда есть, но корням она недоступна', use: 'Листья бледные, а удобрений хватает – проверьте pH.',
    isShown: (f) => suffers(f, (v) => v <= 5),
  },
  {
    id: 'alkaline', page: 'Питание', factor: 'ph', strainId: TOMATO,
    question: 'А от щелочной?', hint: 'Сравните pH 8–9 и обычный.',
    law: 'Щелочная вода тоже запирает питание', use: 'Жёсткую воду подкисляйте.',
    isShown: (f) => suffers(f, (v) => v >= 8),
  },
  {
    id: 'window', page: 'Питание', factor: 'ph', strainId: TOMATO,
    question: 'Есть ли одно верное число pH?', hint: 'Найдите два значения с разницей не меньше 0,6, при которых урожай одинаковый.',
    law: 'Корням подходит не одно число, а целый промежуток', use: 'Держите pH около 6–7 и не мучайтесь с десятыми.',
    isShown: ({ rows, best }) => rows.some((a) => a.value >= 5.4 && isSame(a, best) && rows.some((b) => isSame(b, best) && b.value <= 7.6 && b.value - a.value >= 0.59)),
  },
  {
    id: 'tight', page: 'Горшок', factor: 'pot', strainId: TOMATO,
    question: 'Что будет, если не пересаживать?', hint: 'Оставьте одно растение в маленьком горшке, а другое пересадите.',
    law: 'В тесном горшке куст даёт меньше', use: 'Перед посадкой решите, какого размера куст вам нужен.',
    isShown: (f) => suffers(f, (v) => v === 0),
  },
  {
    id: 'early', page: 'Горшок', factor: 'pot', strainId: TOMATO,
    question: 'Почему не посеять сразу в большой?', hint: 'Сравните посев сразу в большой горшок и пересадку. Сорт – не автоцвет.',
    law: 'Ростку в большом горшке сыро, и он отстаёт', use: 'Рассаду начинайте в маленьком горшке.',
    isShown: ({ rows, best }) => best.value === 1 && rows.some((r) => r.value === 2 && !isSame(r, best)),
  },
  {
    id: 'hurry', page: 'Горшок', factor: 'pot', strainId: 'weed-northern-lights-auto',
    question: 'Для кого есть исключение?', hint: 'Повторите опыт с посевом сразу в большой горшок на автоцвете.',
    law: 'Автоцвету большой горшок нужен с первого дня', use: 'Он зацветёт в свой срок, а каким вырастет, зависит от горшка.',
    isShown: ({ strain, rows, best }) => strain.category === 'weed' && strain.floweringType !== 'photoperiod' && rows.some((r) => r.value === 2 && isSame(r, best)) && rows.some((r) => r.value === 0 && isWorse(r, best)),
  },
  {
    id: 'aphids', page: 'Защита и сбор', factor: 'treat', strainId: 'pepper-california-wonder',
    question: 'Пройдёт ли тля сама?', hint: 'Одно растение лечите сразу, другое не лечите совсем.',
    law: 'Сама тля не уходит и забирает урожай', use: 'Осматривайте листья снизу.',
    isShown: (f) => suffers(f, (v) => v >= NEVER_TREAT),
  },
  {
    id: 'delay', page: 'Защита и сбор', factor: 'treat', strainId: 'pepper-california-wonder',
    question: 'Можно ли отложить лечение на неделю?', hint: 'Сравните лечение сразу и через 5–10 дней.',
    law: 'Каждый день промедления стоит урожая', use: 'Держите средство от вредителей под рукой.',
    isShown: ({ rows }) => rows.some((a) => a.value <= 1 && a.harvest >= HEALTHY && rows.some((b) => b.value >= 3 && b.value <= 10 && b.harvest <= a.harvest - 5)),
  },
  {
    id: 'unripe', page: 'Защита и сбор', factor: 'pick', strainId: TOMATO,
    question: 'Много ли теряешь, если поторопиться?', hint: 'Снимите один урожай рано, другой спелым.',
    law: 'В последние дни плод набирает вес и вкус', use: 'Не снимайте урожай раньше срока без нужды.',
    isShown: (f) => suffers(f, (v) => v <= 80),
  },
  {
    id: 'overripe', page: 'Защита и сбор', factor: 'pick', strainId: TOMATO,
    question: 'Если подождать ещё, урожай станет лучше?', hint: 'Сравните спелый урожай и перезрелый.',
    law: 'Перезрелое теряет качество', use: 'Созрело – собирайте. У каждого куста свой лучший момент, в саду его покажет лупа.',
    isShown: ({ rows, best }) => rows.some((r) => r.value >= 120 && r.harvest <= best.harvest - 5),
  },
  {
    id: 'stock', page: 'Возраст', factor: 'feed', strainId: TOMATO, idea: 'feed',
    question: 'В каком возрасте можно обойтись без удобрения?', hint: 'В уходе по этапам оставьте без еды одно растение ростком, а другое на цветении.',
    law: 'Ростку хватает того, что есть в земле, а цветущему нет', use: 'Первую подкормку давайте, когда появились настоящие листья.',
    isShownByCare: (f) => isWorseInBloom(f, 'feed'),
  },
  {
    id: 'thirst', page: 'Возраст', factor: 'watering', strainId: TOMATO, idea: 'watering',
    question: 'Кто дольше терпит жажду?', hint: 'В уходе по этапам дайте редкий полив ростку одного растения и цветению другого.',
    law: 'Чем больше листьев, тем больше растение пьёт', use: 'К цветению поливайте чаще, чем ростки.',
    isShownByCare: (f) => isWorseInBloom(f, 'watering'),
  },
  {
    id: 'bloomdamp', page: 'Возраст', factor: 'humidity', strainId: TOMATO, idea: 'damp',
    question: 'Когда сырость опаснее всего?', hint: 'В уходе по этапам устройте сырой воздух одному ростку и другому растению на цветении.',
    law: 'Сырость страшнее всего на цветении', use: 'Когда появились цветки, снижайте влажность.',
    isShownByCare: (f) => isWorseInBloom(f, 'humidity'),
  },
  {
    id: 'coolscent', page: 'Запах', factor: 'temperature', strainId: 'weed-lemon-haze-auto', values: [22, 25, 28], isScent: true,
    question: 'Почему одинаковые кусты пахнут по-разному?', hint: 'Сравните запах канны при 22° и 28°. Урожай будет один и тот же.',
    law: 'В тепле запах улетает, хотя урожай не меньше', use: 'Пока шишки созревают, держите не теплее 23°.',
    isShown: ({ rows }) => rows.some((a) => a.harvest >= HEALTHY && rows.some((b) => b.value > a.value && Math.abs(b.harvest - a.harvest) <= 5 && smellsWeaker(b, a))),
  },
  {
    id: 'greenscent', page: 'Запах', factor: 'pick', strainId: 'weed-lemon-haze-auto', values: [80, 90, 100], isScent: true,
    question: 'Когда запах сильнее всего?', hint: 'Снимите один куст канны раньше срока, а другой спелым.',
    law: 'Незрелые шишки пахнут слабо', use: 'Запах набирается последним. Лучший момент покажет лупа.',
    isShown: ({ rows }) => rows.some((a) => a.value >= 98 && a.value <= 105 && rows.some((b) => b.value < 95 && smellsWeaker(b, a))),
  },
  {
    id: 'latescent', page: 'Запах', factor: 'temperature', strainId: 'weed-lemon-haze-auto', idea: 'warm', isScent: true,
    question: 'Надо ли беречь прохладу всю жизнь куста?', hint: 'В уходе по этапам дайте канне 28° одному кусту в пору роста, а другому на цветении.',
    law: 'Запах складывается в конце жизни', use: 'Прохлада нужна только к созреванию. Пока куст растёт, тепло запаху не мешает.',
    isShownByCare: (f) => {
      const slips = findSlips(f, 'temperature');
      return slips.some((a) => a.stage === 'growth' && slips.some((b) => b.stage === 'bloom' && b.value === a.value && smellsWeaker(b.row, a.row)));
    },
  },
];

export const PAGES = [...new Set(DISCOVERIES.map((d) => d.page))];
export const findDiscovery = (id: string): Discovery | undefined => DISCOVERIES.find((d) => d.id === id);

/** Что показывает опыт. Пусто – ничего нового о природе он не говорит */
export const findLaws = (strain: SeedStrain, factor: LabFactor, rows: LabRow[], care?: { plans: CarePlan[]; ideal: CarePlan }): string[] => {
  const best = rows.reduce((a, b) => (b.harvest > a.harvest || (b.harvest === a.harvest && b.days < a.days) ? b : a));
  if (best.harvest < HEALTHY) return [];
  if (care) return DISCOVERIES.filter((d) => d.isShownByCare?.({ ...care, rows, best })).map((d) => d.id);
  return DISCOVERIES.filter((d) => d.factor === factor && d.isShown?.({ strain, ideal: getIdealSetup(strain), rows, best })).map((d) => d.id);
};
