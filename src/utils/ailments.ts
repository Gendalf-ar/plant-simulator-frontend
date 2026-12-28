import { AILMENTS, findHelper } from '../data/ailments';
import type { AilmentId, Surroundings } from '../data/ailments';
import { SIMULATION } from '../config/simulation';
import type { HelperKind } from '../types/equipment';
import type { PlantState } from '../types/plant';
import { DAY_DURATION_SECONDS } from './constants';
import { BASIL_SLOWDOWN } from './neighbors';

const rules = SIMULATION.diseases;

export type Helpers = Partial<Record<HelperKind, number>>;

interface Step {
  /** Сколько игровых дней прошло */
  days: number;
  /** Возраст растения: до него действует защита после лечения */
  age: number;
  level: number;
  /** Защита бокса, 0–100 */
  protection: number;
  helpers: Helpers;
  /** Насколько сад закрыт запахом базилика, 0–1 */
  basil?: number;
  /** Игрока не было или растение уже созрело: новые напасти не заводятся */
  isCalm: boolean;
}

/** Одни растения сдаются раньше, другие позже, чтобы весь сад не заболевал в одну секунду */
const getStrength = (plantId: string): number => {
  let sum = 7;
  for (const char of plantId) sum = (sum * 31 + char.charCodeAt(0)) % 997;
  return 0.75 + (sum / 997) * 0.5;
};

export interface AilmentState {
  diseases: string[];
  pests: PlantState['pests'];
  /** С чем уже справляются помощники */
  helped: AilmentId[];
}

/**
 * Напасть копится, пока для неё подходящие условия, и отступает, когда их нет.
 * 1 – растение болеет, 0 – здорово, между ними – первые признаки
 */
export const stepAilments = (around: Surroundings, step: Step): AilmentState => {
  const { plant } = around;
  const diseases: string[] = [];
  const pests: Partial<Record<string, number>> = {};
  const helped: AilmentId[] = [];
  for (const ailment of AILMENTS) {
    const { id } = ailment;
    const wasIll = plant.diseases.includes(id);
    let level = plant.pests?.[id] ?? (wasIll ? 1 : 0);
    const isHelped = !!ailment.helper && (step.helpers[ailment.helper] ?? 0) > 0;
    const isProtected = step.age < (plant.diseaseProtection?.[id] ?? 0);
    const isLikely = step.level >= ailment.level && !isProtected && ailment.isLikely(around);
    if (isHelped) {
      const uneasy = findHelper(ailment.helper)?.isUneasy(around.temperature, around.humidity);
      level -= step.days / (rules.helperDays * (uneasy ? 2 : 1));
    } else if (!isLikely) level -= step.days / rules.retreatDays;
    else if (wasIll) level = 1;
    else if (!step.isCalm) level += (step.days / (ailment.startDays * getStrength(plant.plantId))) * (1 - step.protection / 200)
      * (ailment.hatesBasil ? 1 - (1 - 1 / BASIL_SLOWDOWN) * (step.basil ?? 0) : 1);
    level = Math.min(1, level);
    if (level <= 1e-6) continue;
    pests[id] = level;
    if (wasIll || level >= 1) {
      diseases.push(id);
      if (isHelped) helped.push(id);
    }
  }
  return { diseases, pests: Object.keys(pests).length > 0 ? pests : undefined, helped };
};

export const getAilmentDrain = (diseases: string[]): number =>
  AILMENTS.reduce((sum, a) => sum + (diseases.includes(a.id) ? a.drain : 0), 0);

/** Через сколько минут напасть уйдёт сама или с помощниками */
export const getHealMinutes = (plant: PlantState, id: string, isUneasy: boolean): number =>
  Math.max(1, Math.ceil(((plant.pests?.[id] ?? 1) * rules.helperDays * (isUneasy ? 2 : 1) * DAY_DURATION_SECONDS) / 60));

/** Помощники тратят силы, только пока игрок в саду: за время отсутствия они не пропадут */
export const tireHelpers = (helpers: Helpers, days: number): Helpers => {
  const left = Object.entries(helpers).map(([kind, value]) => [kind, value - days] as const).filter(([, value]) => value > 0);
  return Object.fromEntries(left);
};

/** Кто погибнет от этого средства */
export const getVictims = (type: string | undefined): HelperKind[] =>
  type === 'insecticide' ? ['ladybugs', 'phytoseiulus', 'encarsia'] : type === 'acaricide' ? ['phytoseiulus'] : [];

export const HELPER_DAYS = rules.helperLife;
export const formatHelperTime = (days: number): string => {
  const minutes = Math.max(1, Math.round((days * DAY_DURATION_SECONDS) / 60));
  return minutes >= 60 ? `${Math.floor(minutes / 60)} ч${minutes % 60 ? ` ${minutes % 60} мин` : ''}` : `${minutes} мин`;
};
