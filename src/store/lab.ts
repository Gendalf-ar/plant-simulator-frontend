import type { StoreApi } from 'zustand';
import type { LabFactor, LabOutcome } from '../utils/lab';
import { getNow } from '../utils/clock';

/** Запись об опыте: условия и чем кончилось. По ней опыт можно повторить */
export interface LabNote {
  at: number;
  strainId: string;
  factor: LabFactor;
  values: number[];
  /** Планы ухода по этапам, если сравнивали их: см. encodeCare */
  care?: string;
  results: { outcome: LabOutcome; harvest: number; days: number }[];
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
  addLabTry: (week: number, harvest: number, values: LabValues) => void;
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
    labWeek: null,
    addLabTry: (week, harvest, values) => {
      const last = get().labWeek;
      const record = last?.week === week ? last : null;
      const isBetter = !record || harvest > record.harvest;
      set({ labWeek: { week, harvest: isBetter ? harvest : record.harvest, values: isBetter ? values : record.values, tries: (record?.tries ?? 0) + 1 } });
    },
    addRescued: (id) => {
      if (!get().labRescued.includes(id)) set({ labRescued: [...get().labRescued, id] });
    },
    finishLesson: (id) => {
      if (!get().labLessons.includes(id)) set({ labLessons: [...get().labLessons, id] });
    },
    addLabNote: (note) => set({ labNotes: [{ ...note, at: getNow() }, ...get().labNotes].slice(0, MAX_NOTES) }),
  };
};
