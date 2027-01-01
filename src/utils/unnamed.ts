import { SEED_STRAINS } from '../config/seeds';
import { FORM_NAMES } from '../config/seeds/forms';
import type { FruitColor } from '../config/seeds/genetics';
import { getLook } from '../config/seeds/look';
import { describeAroma } from '../config/seeds/scents';
import type { SeedStrain } from '../config/seeds/types';
import { canBeUnnamed, toNamed } from '../config/seeds/unnamed';
import type { PlantState } from '../types/plant';
import { PlantVariety } from '../types/plant';

/** Из стольких названий выбирает игрок */
const OPTIONS = 4;

const COLORS: Record<FruitColor, string> = { red: 'красные', purple: 'фиолетовые', green: 'зелёные', orange: 'оранжевые', yellow: 'жёлтые', pink: 'розовые', white: 'белые' };
/** Верхняя граница в минутах и слова */
const PACES: [number, string][] = [[100, 'до полутора часов'], [300, 'около трёх часов'], [900, 'около восьми часов'], [Infinity, 'около суток']];

type ClueId = 'habit' | 'pace' | 'type' | 'color' | 'form' | 'aroma';

/** С какой стадии примета видна и что написано, пока её нет */
const CLUES: Record<ClueId, { label: string; from: number; wait: string }> = {
  habit: { label: 'Куст', from: 2, wait: 'станет видно, когда подрастёт' },
  pace: { label: 'Растёт', from: 2, wait: 'станет понятно, когда подрастёт' },
  type: { label: 'Цветение', from: 3, wait: 'станет понятно в цветении' },
  color: { label: 'Цвет', from: 4, wait: 'станет виден при созревании' },
  form: { label: 'Форма', from: 4, wait: 'станет видна при созревании' },
  aroma: { label: 'Запах', from: 4, wait: 'появится при созревании' },
};
const STAGES = ['seed', 'sprout', 'vegetative', 'flowering', 'fruiting'];

/** Приметы сорта. Одинаковые слова и у растения, и у кандидатов, чтобы их можно было сравнить */
export const getClues = (strain: SeedStrain): { id: ClueId; text: string }[] => {
  const look = getLook(strain);
  const isWeed = strain.category === PlantVariety.WEED;
  return [
    ...(look.habit ? [{ id: 'habit' as const, text: { indica: 'низкий, широкие листья', sativa: 'высокий, узкие листья', hybrid: 'средний, листья обычные' }[look.habit] }] : []),
    { id: 'pace', text: PACES.find(([to]) => strain.growthMinutes < to)![1] },
    ...(isWeed ? [{ id: 'type' as const, text: strain.floweringType === 'photoperiod' ? 'только при коротком дне' : 'само, день не важен' }] : []),
    { id: 'color', text: COLORS[look.fruit] },
    ...(look.form && !isWeed ? [{ id: 'form' as const, text: FORM_NAMES[look.form].toLowerCase() }] : []),
    ...(strain.aroma ? [{ id: 'aroma' as const, text: describeAroma(strain.aroma).toLowerCase() }] : []),
  ];
};

/** Что видно на растении сейчас. text null – примета ещё не проявилась */
export const getSeenClues = (plant: PlantState, strain: SeedStrain) => {
  const stage = plant.wavesDone ? 4 : STAGES.indexOf(plant.stage);
  return getClues(strain).map(({ id, text }) => ({ ...CLUES[id], id, text: stage >= CLUES[id].from ? text : null }));
};

const countCommon = (a: SeedStrain, b: SeedStrain): number => {
  const other = getClues(b);
  return getClues(a).filter(({ id, text }) => other.some((c) => c.id === id && c.text === text)).length;
};

/** Верное название и самые похожие. Сорта, которые по приметам не отличить, вместе не попадают */
export const getNameOptions = (plantId: string, strainId: string): SeedStrain[] => {
  const real = SEED_STRAINS.find((s) => s.id === toNamed(strainId));
  if (!real) return [];
  const total = getClues(real).length;
  const similar = SEED_STRAINS
    .filter((s) => s.category === real.category && s !== real)
    .map((strain) => ({ strain, common: countCommon(real, strain) }))
    .filter(({ common }) => common < total)
    .sort((a, b) => b.common - a.common || (a.strain.id < b.strain.id ? -1 : 1));
  const options = [real, ...similar.slice(0, OPTIONS - 1).map(({ strain }) => strain)];
  const getOrder = (id: string) => [...plantId, ...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
  return options.sort((a, b) => getOrder(a.id) - getOrder(b.id));
};

/** Сорт для нового семени: по уровню и, если можно, ещё не собранный */
export const chooseUnnamed = (level: number, album: Record<string, unknown>, random = Math.random): SeedStrain => {
  const fit = SEED_STRAINS.filter((s) => canBeUnnamed(s) && s.requiredLevel <= level);
  const fresh = fit.filter((s) => !album[s.id]);
  const list = fresh.length > 0 ? fresh : fit;
  // Канны в игре больше всего, но пусть попадается и остальное
  const kinds = [...new Set(list.map((s) => s.category))];
  const isWeed = kinds.includes(PlantVariety.WEED) && (kinds.length === 1 || random() < 0.5);
  const others = kinds.filter((k) => k !== PlantVariety.WEED);
  const kind = isWeed ? PlantVariety.WEED : others[Math.floor(random() * others.length)];
  const pool = list.filter((s) => s.category === kind);
  return pool[Math.floor(random() * pool.length)];
};
