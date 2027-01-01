import type { StoreApi } from 'zustand';
import type { LabBush } from '../data/labBush';
import type { LabFactor, LabOutcome, LabSetup } from '../utils/lab';
import { getNow } from '../utils/clock';
import type { LabBook } from '../utils/labStudy';
import { getPairKey } from '../utils/graft';

/** Запись об опыте: условия и чем кончилось. По ней опыт можно повторить */
export interface LabNote {
  at: number;
  strainId: string;
  factor: LabFactor;
  values: number[];
  /** Планы ухода по этапам, если сравнивали их: см. encodeCare */
  care?: string;
  /** Кусты с разным характером и условия, в которых их сравнивали */
  bushes?: LabBush[];
  setup?: LabSetup;
  results: { outcome: LabOutcome; harvest: number; days: number; scent?: number }[];
  /** Сравнивали запах, а не урожай */
  isScent?: true;
  /** Угадал ли игрок. null – не пробовал */
  isRight: boolean | null;
}

/** Значения, которые игрок выбрал сам */
export type LabValues = Partial<Record<LabFactor, number>>;

/** Рекорд в опыте недели */
export interface LabWeekRecord {
  week: number;
  harvest: number;
  values: LabValues;
  tries: number;
}

/** Дело о погибшем растении: какие записи дневника проверили зря и найдена ли причина */
export interface CaseResult {
  wrong: number[];
  isSolved?: boolean;
}

/** Столько пар игра помнит: новые вытесняют старые */
const MAX_PAIRS = 150;

/** Больше в журнале не хранится: сохранение должно оставаться небольшим */
const MAX_NOTES = 20;

/** Лаборатория: пройденные уроки и журнал опытов. Монет она не даёт. Часть игрового хранилища */
export interface LabState {
  labLessons: string[];
  labNotes: LabNote[];
  /** Спасённые растения */
  labRescued: string[];
  /** Опыт недели. null – игрок ещё не пробовал */
  labWeek: LabWeekRecord | null;
  /** Дела «Что пошло не так», за которые игрок брался */
  labCases: Record<string, CaseResult>;
  /** Книга открытий. null – ещё не заведена, читать через readBook */
  labBook: LabBook | null;
  /** Прививки, результат которых игрок видел в опыте или в саду */
  graftsKnown: string[];
  learnGrafts: (pairs: string[]) => void;
  addLabTry: (week: number, harvest: number, values: LabValues) => void;
  /** Проверка одной записи дневника. Раскрытое дело уже не меняется */
  checkSuspect: (id: string, index: number, isRight: boolean) => void;
  finishLesson: (id: string) => void;
  addRescued: (id: string) => void;
  /** Книгу открытий считает лаборатория: её законы не должны загружаться вместе со всей игрой */
  addLabNote: (note: Omit<LabNote, 'at'>, book: LabBook) => void;
}

export const createLab = <T extends LabState>(setState: StoreApi<T>['setState'], get: () => T): LabState => {
  const set = (change: Partial<LabState>) => setState(change as Partial<T>);
  return {
    labLessons: [],
    labNotes: [],
    labRescued: [],
    labWeek: null,
    labCases: {},
    labBook: null,
    graftsKnown: [],
    learnGrafts: (pairs) => {
      const fresh = pairs.filter((pair) => !get().graftsKnown.includes(pair));
      if (fresh.length) set({ graftsKnown: [...get().graftsKnown, ...fresh].slice(-MAX_PAIRS) });
    },
    addLabTry: (week, harvest, values) => {
      const last = get().labWeek;
      const record = last?.week === week ? last : null;
      const isBetter = !record || harvest > record.harvest;
      set({ labWeek: { week, harvest: isBetter ? harvest : record.harvest, values: isBetter ? values : record.values, tries: (record?.tries ?? 0) + 1 } });
    },
    checkSuspect: (id, index, isRight) => {
      const { [id]: old = { wrong: [] } } = get().labCases;
      if (old.isSolved || old.wrong.includes(index)) return;
      set({ labCases: { ...get().labCases, [id]: isRight ? { ...old, isSolved: true } : { wrong: [...old.wrong, index] } } });
    },
    addRescued: (id) => {
      if (!get().labRescued.includes(id)) set({ labRescued: [...get().labRescued, id] });
    },
    finishLesson: (id) => {
      if (!get().labLessons.includes(id)) set({ labLessons: [...get().labLessons, id] });
    },
    addLabNote: (note, labBook) => {
      set({ labNotes: [{ ...note, at: getNow() }, ...get().labNotes].slice(0, MAX_NOTES), labBook });
      get().learnGrafts(note.bushes?.flatMap(({ rootId }) => (rootId ? [getPairKey(note.strainId, rootId)] : [])) ?? []);
    },
  };
};
