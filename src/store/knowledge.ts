import type { StoreApi } from 'zustand';
import type { Theme, TroubleId } from '../data/knowledge';

/** Чему игрок научился в саду. Остальные знания считаются по лаборатории. Часть игрового хранилища */
export interface KnowledgeState {
  /** Сколько раз игрок понял, что с растением, и помог ему. day – когда в последний раз */
  practice: Partial<Record<Theme, { count: number; day: string }>>;
  /** Беды, причина которых уже названа. true – игрок назвал её сам и без ошибок */
  exams: Record<string, boolean>;
  setExam: (plantId: string, trouble: TroubleId, isRight: boolean) => void;
  /** Беда ушла или растения больше нет. theme – чему это научило. Возвращает, стало ли знаний больше */
  closeExam: (key: string, theme?: Theme) => boolean;
  /** Игрок понял, что с растением друга. Возвращает, стало ли знаний больше */
  learnFromFriend: (theme: Theme) => boolean;
  /** Последняя подсказка друга, о которой игроку уже сказали */
  tipSeen: number;
  setTipSeen: (id: number) => void;
}

/** Больше сад по одной теме не учит: дальше нужна лаборатория */
export const MAX_PRACTICE = 3;

export const getExamKey = (plantId: string, trouble: TroubleId): string => `${plantId}:${trouble}`;

export const createKnowledge = <T extends KnowledgeState & { getTodayDate: () => string }>(setState: StoreApi<T>['setState'], get: () => T): KnowledgeState => {
  const set = (change: Partial<KnowledgeState>) => setState(change as Partial<T>);
  /** Запись о практике, если она засчитывается. Не чаще раза в день: устраивать растению беду ради знаний незачем */
  const practise = (theme: Theme): Pick<KnowledgeState, 'practice'> | null => {
    const day = get().getTodayDate();
    const old = get().practice[theme];
    const count = old?.count ?? 0;
    return count < MAX_PRACTICE && old?.day !== day ? { practice: { ...get().practice, [theme]: { count: count + 1, day } } } : null;
  };
  return {
    practice: {},
    exams: {},
    setExam: (plantId, trouble, isRight) => set({ exams: { ...get().exams, [getExamKey(plantId, trouble)]: isRight } }),
    closeExam: (key, theme) => {
      const { [key]: isRight, ...exams } = get().exams;
      const learned = theme && isRight ? practise(theme) : null;
      set({ exams, ...learned });
      return !!learned;
    },
    learnFromFriend: (theme) => {
      const learned = practise(theme);
      if (learned) set(learned);
      return !!learned;
    },
    tipSeen: 0,
    setTipSeen: (tipSeen) => set({ tipSeen }),
  };
};
