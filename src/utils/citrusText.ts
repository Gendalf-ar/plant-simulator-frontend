import { findCitrus } from '../data/citrus';
import { canBloom, FRUIT_ORDER, getHoursLeft, needsRest, needsWarmth, WATER_LOW, WATER_WET } from './citrus';
import type { CitrusTree, TreeEvent } from './citrus';

/** 1 лимон, 2 лимона, 5 лимонов */
export const count = (n: number, [one, two, five]: readonly [string, string, string]): string => {
  const d = n % 100;
  const u = n % 10;
  return `${n} ${d > 10 && d < 20 ? five : u === 1 ? one : u > 1 && u < 5 ? two : five}`;
};

export const formatSpan = (hours: number): string => {
  if (hours < 1) return 'меньше часа';
  if (hours < 36) return count(Math.round(hours), ['час', 'часа', 'часов']);
  return count(Math.round(hours / 24), ['день', 'дня', 'дней']);
};

export const formatWeight = (grams: number): string => (grams < 1000 ? `${Math.round(grams)} г` : `${(grams / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} кг`);

const NEXT: Record<CitrusTree['phase'], string> = {
  leaf: 'Бутоны появятся', bud: 'Цветы раскроются', bloom: 'Плоды завяжутся', set: 'Плоды начнут расти', fruit: 'Созреют', ripe: '',
};

const left = (t: CitrusTree): string => {
  const hours = getHoursLeft(t);
  if (hours === null) return 'Сейчас всё остановилось.';
  return hours < 1 ? `${NEXT[t.phase]} меньше чем через час.` : `${NEXT[t.phase]} примерно через ${formatSpan(hours)}.`;
};

/** Заголовок и пояснение: что с деревом сейчас и что будет дальше */
export const describeTree = (t: CitrusTree): { title: string; text: string } => {
  const kind = findCitrus(t.kind);
  if (t.phase === 'bud') return { title: 'Набирает бутоны', text: left(t) };
  if (t.phase === 'bloom') return { title: 'Цветёт', text: left(t) };
  if (t.phase === 'set') return { title: 'Завязались плоды', text: `${t.thinning ? '' : 'Решите, сколько завязи оставить. '}${left(t)}` };
  if (t.phase === 'fruit') return { title: `Зреют плоды: ${t.fruits}`, text: left(t) };
  if (t.phase === 'ripe') return { title: `Созрело: ${count(t.fruits, kind.fruit)}`, text: 'Плоды держатся на ветках и не портятся. Пока они висят, дерево не зацветёт снова.' };
  if (!canBloom(t)) {
    return t.order < FRUIT_ORDER
      ? { title: 'Растит ветки', text: 'Цитрусовые плодоносят на молодых боковых ветках. Обрежьте верхушки, когда отрастут новые побеги.' }
      : { title: 'Ещё маленькое', text: 'Дереву нужно немного подрасти, чтобы зацвести.' };
  }
  if (needsRest(t)) {
    const hours = formatSpan(Math.ceil(kind.restHours - t.rest));
    return t.place === 'cool'
      ? { title: 'Отдыхает в прохладе', text: `До конца отдыха: ${hours}. Потом верните дерево в тепло, и оно зацветёт.` }
      : { title: 'Ждёт прохлады', text: `Перед цветением нужен отдых на веранде: ${hours}.` };
  }
  if (needsWarmth(t)) return { title: kind.restHours ? 'Отдохнуло' : 'Ждёт тепла', text: 'Верните дерево в тёплую комнату, и оно зацветёт.' };
  return { title: 'Готовится цвести', text: left(t) };
};

/** Что мешает дереву. Пусто – всё хорошо */
export const getTroubles = (t: CitrusTree): string[] => [
  ...(t.water < WATER_LOW ? ['Земля сухая. Дерево замерло и ждёт воды.'] : []),
  ...(t.food < 20 ? ['Листья бледнеют: не хватает питания.'] : []),
  ...(t.stress >= 20 ? [`Корни устали от лишней воды. Поливайте, когда воды станет меньше ${WATER_WET}%.`] : []),
  ...(t.adapt > 0 ? [`Привыкает после пересадки или обрезки: ${formatSpan(t.adapt)}. Пока растёт медленнее.`] : []),
  ...(t.place === 'cool' && findCitrus(t.kind).hatesCold ? ['Лайм не любит прохладу и на веранде почти не растёт.'] : []),
];

export const describeEvent = (e: TreeEvent, t: CitrusTree): string => {
  switch (e.kind) {
    case 'planted': return `Дерево поселилось у вас, горшок ${e.n} л`;
    case 'repot': return `Пересадка в кадку ${e.n} л`;
    case 'prune': return `Обрезка: ветки ${e.n}-го порядка`;
    case 'bloom': return 'Первое цветение';
    case 'harvest': return `Урожай: ${count(e.n ?? 0, findCitrus(t.kind).fruit)}, ${formatWeight(e.grams ?? 0)}`;
  }
};
