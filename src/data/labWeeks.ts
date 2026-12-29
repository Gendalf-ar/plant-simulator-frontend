import type { LabFactor, LabSetup } from '../utils/lab';
import { getWeek } from './events';

/** Задача недели: одно условие плохое и не меняется, остальные игрок подбирает сам */
export interface LabWeek {
  id: string;
  title: string;
  story: string;
  strainId: string;
  /** Что нельзя изменить */
  trouble: Partial<LabSetup>;
  /** Что можно подобрать и с чего игрок начинает */
  start: Partial<Record<LabFactor, number>>;
  /** Лучший урожай, который здесь возможен. Его пересчитывает проверка labweek */
  best: number;
  /** Подсказка после нескольких неудач */
  hint: string;
}

export const LAB_WEEKS: LabWeek[] = [
  { id: 'damp', title: 'Сырая теплица', strainId: 'tomato-cherny-prince', trouble: { humidity: 95 }, start: { watering: 3, temperature: 22, feed: 100 }, best: 77,
    story: 'Дожди, вытяжка сломалась, влажность 95%. Томату в такой сырости грозит грибок.', hint: 'Грибок любит прохладную сырость. И пьёт растение в сыром воздухе медленнее.' },
  { id: 'heat', title: 'Жара', strainId: 'tomato-cherny-prince', trouble: { temperature: 32 }, start: { watering: 7, humidity: 35, hours: 20 }, best: 75,
    story: 'В теплице 32°, и остудить её нечем. Помогите томату дожить до урожая.', hint: 'В жару и в сухом воздухе вода уходит быстрее. Но и мокрая земля губит.' },
  { id: 'water', title: 'Жёсткая вода', strainId: 'pepper-california-wonder', trouble: { ph: 8.6 }, start: { watering: 8, temperature: 20, feed: 50 }, best: 81,
    story: 'Из крана течёт щелочная вода, pH 8,6. Корни перца почти не берут из неё питание.', hint: 'Еда есть, но берётся плохо: её нужно чуть больше, а поливать чаще.' },
  { id: 'pot', title: 'Тесный горшок', strainId: 'cucumber-zozulya-f1', trouble: { pot: 0 }, start: { watering: 2, humidity: 50, feed: 100 }, best: 47,
    story: 'Больших горшков не осталось, и огурец всю жизнь проведёт в маленьком. Большого урожая не ждите, но что-то вырастить можно.', hint: 'Огурец любит влажный воздух. Поливайте не каждый день: маленькие корни задыхаются быстро.' },
  { id: 'salt', title: 'Крепкий раствор', strainId: 'basil-genovese', trouble: { feed: 250 }, start: { watering: 2, temperature: 30, humidity: 40 }, best: 99,
    story: 'Удобрение развели в два с половиной раза крепче нормы, другого нет. Базилик может сгореть.', hint: 'Каждый полив приносит соль. Чем спокойнее растение пьёт, тем её меньше.' },
  { id: 'cold', title: 'Холодная весна', strainId: 'tomato-cherny-prince', trouble: { temperature: 16 }, start: { watering: 3, humidity: 90, feed: 50 }, best: 86,
    story: 'Отопление выключили, в теплице 16°. Томат растёт медленно, но ещё не сдался.', hint: 'В холоде растение пьёт мало, и земля долго не сохнет.' },
  { id: 'poor', title: 'Скудный паёк', strainId: 'tomato-cherny-prince', trouble: { feed: 50, ph: 7.6 }, start: { watering: 7, temperature: 19, hours: 10 }, best: 93,
    story: 'Удобрений осталась половина, а вода щелочная. Томату достаётся совсем мало еды.', hint: 'Еда приходит с поливом. Найдите самый частый полив, который корни выдержат.' },
  { id: 'aphids', title: 'Поздно заметили', strainId: 'pepper-california-wonder', trouble: { treat: 14 }, start: { watering: 3, temperature: 20, pick: 70 }, best: 86,
    story: 'Тлю на перце нашли только через две недели. Вылечить её вы вылечите, а потерянное придётся навёрстывать.', hint: 'В тепле растение быстрее навёрстывает рост. И не торопитесь собирать.' },
  { id: 'dusk', title: 'Мало света', strainId: 'basil-genovese', trouble: { hours: 9, bloomHours: 9 }, start: { watering: 1, temperature: 28, humidity: 75 }, best: 66,
    story: 'Лампа горит только девять часов в сутки. Базилику этого мало.', hint: 'Растение слабое, и вредит ему всё лишнее: и вода, и сырой воздух.' },
];

/** С этой недели начался круг задач */
const FIRST_WEEK = 2974;
export const getLabWeek = (week = getWeek()): LabWeek => {
  const { length } = LAB_WEEKS;
  return LAB_WEEKS[(((week - FIRST_WEEK) % length) + length) % length];
};

/** Звёзды: любой урожай, хороший, почти лучший из возможных */
export const MAX_STARS = 3;
export const getLabStars = (harvest: number, { best }: LabWeek): number => (harvest <= 0 ? 0 : harvest < best * 0.7 ? 1 : harvest < best - 3 ? 2 : MAX_STARS);
