import type { StoreApi } from 'zustand';
import type { LabFactor, LabOutcome } from '../utils/lab';
import { getNow } from '../utils/clock';

/** Запись об опыте: условия и чем кончилось. По ней опыт можно повторить */
export interface LabNote {
  at: number;
  strainId: string;
  factor: LabFactor;
  values: number[];
  results: { outcome: LabOutcome; harvest: number; days: number }[];
  /** Угадал ли игрок. null – не пробовал */
  isRight: boolean | null;
}

/** Больше в журнале не хранится: сохранение должно оставаться небольшим */
const MAX_NOTES = 20;

/** Лаборатория: пройденные уроки и журнал опытов. Монет она не даёт. Часть игрового хранилища */
export interface LabState {
  labLessons: string[];
  labNotes: LabNote[];
  /** Спасённые растения */
  labRescued: string[];
  finishLesson: (id: string) => void;
  addRescued: (id: string) => void;
  addLabNote: (note: Omit<LabNote, 'at'>) => void;
}

export const createLab = <T extends LabState>(setState: StoreApi<T>['setState'], get: () => T): LabState => {
  const set = (change: Partial<LabState>) => setState(change as Partial<T>);
  return {
    labLessons: [],
    labNotes: [],
    labRescued: [],
    addRescued: (id) => {
      if (!get().labRescued.includes(id)) set({ labRescued: [...get().labRescued, id] });
    },
    finishLesson: (id) => {
      if (!get().labLessons.includes(id)) set({ labLessons: [...get().labLessons, id] });
    },
    addLabNote: (note) => set({ labNotes: [{ ...note, at: getNow() }, ...get().labNotes].slice(0, MAX_NOTES) }),
  };
};
