import { ACHIEVEMENTS } from '../data/achievements';
import { RECIPES } from '../data/recipes';
import { buildOwnStrain, getStability } from '../config/seeds/breeding';
import type { BreedingState } from '../store/breeding';
import type { DecorState } from '../store/decor';
import type { ProcessingState } from '../store/processing';
import type { KitchenState } from '../store/kitchen';
import type { Achievement } from '../types/game';

/** Блюда без нагрева всегда удаются, поэтому мастерство по ним не считают */
const NO_SKILL = new Set(RECIPES.filter((r) => !r.heat).map((r) => r.id));

type RosinProgress = Pick<ProcessingState, 'rosinStats' | 'pressNotes'> & Partial<Pick<BreedingState, 'ownStrains'>> & Partial<Pick<DecorState, 'decorOwned'>> & Partial<Pick<KitchenState, 'cookNotes'>>;

/** Сколько сделано для каждого достижения. Всё считается из мастерской, поэтому прошлые отжимы тоже идут в зачёт */
const PROGRESS: Record<string, (state: RosinProgress) => number> = {
  rosin_first: ({ rosinStats }) => rosinStats.presses,
  rosin_live: ({ pressNotes }) => pressNotes.filter((n) => n.kind === 'live').length,
  rosin_quality: ({ rosinStats }) => rosinStats.bestQuality,
  rosin_strains: ({ pressNotes }) => new Set(pressNotes.map((n) => n.strainId)).size,
  rosin_grams: ({ rosinStats }) => rosinStats.grams,
  decor_first: ({ decorOwned = [] }) => decorOwned.length,
  decor_many: ({ decorOwned = [] }) => decorOwned.length,
  cook_first: ({ cookNotes = [] }) => cookNotes.reduce((sum, n) => sum + n.cooked, 0),
  cook_many: ({ cookNotes = [] }) => cookNotes.reduce((sum, n) => sum + n.cooked, 0),
  cook_book: ({ cookNotes = [] }) => cookNotes.length,
  cook_exact: ({ cookNotes = [] }) => cookNotes.filter((n) => n.skill >= 98 && !NO_SKILL.has(n.recipeId)).length,
  // Купленные сорта вывел другой игрок
  breed_first: ({ ownStrains = [] }) => ownStrains.filter((s) => !s.isBought).length,
  breed_stable: ({ ownStrains = [] }) => Math.max(0, ...ownStrains.filter((s) => !s.isBought).map((s) => getStability(buildOwnStrain(s)))),
};

export const updateRosinAchievements = (achievements: Achievement[], state: RosinProgress): Achievement[] =>
  achievements.map((ach) => {
    const progress = PROGRESS[ach.id];
    if (!progress || ach.completed) return ach;
    const current = Math.min(ach.condition, progress(state));
    return { ...ach, current, completed: current >= ach.condition };
  });

/** Добавляет в старое сохранение новые достижения и обновляет условия незавершённых */
export const withNewAchievements = (saved: Achievement[]): Achievement[] => [
  ...saved.map((ach) => {
    const actual = ACHIEVEMENTS.find((a) => a.id === ach.id);
    if (!actual) return ach;
    return ach.completed ? { ...ach, name: actual.name, description: actual.description } : { ...actual, current: ach.current };
  }),
  // Заработанные раньше монеты идут в зачёт новой цели
  ...ACHIEVEMENTS.filter((ach) => !saved.some((s) => s.id === ach.id)).map((ach) =>
    (ach.category === 'coins' ? { ...ach, current: Math.max(0, ...saved.filter((s) => s.category === 'coins').map((s) => s.current)) } : ach)),
];
