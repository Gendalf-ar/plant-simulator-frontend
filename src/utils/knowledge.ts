import { STEPS, THEMES } from '../data/knowledge';
import type { Theme } from '../data/knowledge';
import type { KnowledgeState } from '../store/knowledge';

/** Всё, из чего складываются знания */
export interface Learned {
  labBook: { laws: Record<string, [seen: string, proved?: string]> } | null;
  labRescued: string[];
  practice: KnowledgeState['practice'];
}

export interface ThemeKnowledge {
  /** Ступень, 0–3 */
  step: number;
  /** Сколько шагов до следующей. null – выше некуда */
  left: number | null;
}

/** Знание темы: открытый закон, спасённый больной и помощь в саду – по шагу, проверенный закон – два */
export const getKnowledge = ({ labBook, labRescued, practice }: Learned, id: Theme): ThemeKnowledge => {
  const { laws, patients } = THEMES.find((t) => t.id === id)!;
  const points = laws.reduce((sum, law) => sum + (labBook?.laws[law]?.length ?? 0), 0)
    + patients.filter((p) => labRescued.includes(p)).length + (practice[id]?.count ?? 0);
  const step = STEPS.filter((s) => points >= s.from).length - 1;
  const next = STEPS.at(step + 1);
  return { step, left: step < STEPS.length - 1 && next ? next.from - points : null };
};

/** Темы, где игрок поднялся на ступень выше */
export const findGrown = (before: Learned, after: Learned) =>
  THEMES.map(({ id, name }) => ({ id, name, step: getKnowledge(after, id).step, was: getKnowledge(before, id).step })).filter(({ step, was }) => step > was);
