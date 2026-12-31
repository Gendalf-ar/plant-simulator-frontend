import { findStrain } from '../config/seeds/registry';
import { DISCOVERIES, findDiscovery, findLaws } from '../data/labBook';
import { LESSONS } from '../data/labText';
import type { LabNote } from '../store/lab';
import { getIdealCare } from './lab';
import { decodeCare } from './labShare';

/** Книга открытий. Для каждого закона – сорт, на котором его увидели, и сорт, на котором его предсказали */
export interface LabBook {
  laws: Record<string, [seen: string, proved?: string]>;
  /** Сбывшиеся прогнозы и все прогнозы. Повтор того же опыта не считается: ответ уже известен */
  right: number;
  total: number;
}

type NewNote = Omit<LabNote, 'at'>;

export interface Study {
  book: LabBook;
  opened: string[];
  proved: string[];
  /** Такой опыт уже есть в журнале */
  isRepeat: boolean;
}

/** Какие законы показывает урок. Сверяется с расчётом при сборке игры */
export const LESSON_LAWS: Record<string, string[]> = {
  water: ['flood', 'drought'], light: ['dark', 'enough'], heat: ['cold', 'heat'], air: ['dryair', 'damp'], food: ['hunger', 'burn'],
  ph: ['acid', 'alkaline'], pot: ['tight', 'early'], pests: ['aphids', 'delay'], pick: ['unripe', 'overripe'],
};

const getKey = ({ strainId, factor, values, care, isScent }: NewNote) => [strainId, ...(isScent ? ['scent'] : []), care ?? factor, ...[...values].sort((a, b) => a - b)].join();

const findNoteLaws = ({ strainId, factor, values, care, results }: NewNote): string[] => {
  const strain = findStrain(strainId);
  if (!strain) return [];
  const rows = results.map((r, i) => ({ ...r, value: values[i] ?? 0 }));
  if (!care) return findLaws(strain, factor, rows);
  const plans = decodeCare(strain, care);
  return plans ? findLaws(strain, factor, rows, { plans, ideal: getIdealCare(strain) }) : [];
};

/** Что нового игрок узнал из опыта. Закон открыт, когда его увидели, и проверен, когда прогноз сбылся на другом сорте */
export const studyNote = (book: LabBook, notes: NewNote[], note: NewNote): Study => {
  // Кусты сравнивают по их характеру, законов о растениях такой опыт не открывает
  if (note.bushes) return { book, opened: [], proved: [], isRepeat: false };
  const key = getKey(note);
  const isRepeat = notes.some((n) => getKey(n) === key);
  const laws = { ...book.laws };
  const opened: string[] = [];
  const proved: string[] = [];
  for (const id of findNoteLaws(note)) {
    const [seen, proof] = laws[id] ?? [];
    if (!seen) {
      laws[id] = [note.strainId];
      opened.push(id);
    } else if (!proof && note.isRight && !!findDiscovery(id)?.isScent === !!note.isScent && !isRepeat && seen !== note.strainId) {
      laws[id] = [seen, note.strainId];
      proved.push(id);
    }
  }
  const isCounted = note.isRight !== null && !isRepeat;
  return { book: { laws, right: book.right + (isCounted && note.isRight ? 1 : 0), total: book.total + (isCounted ? 1 : 0) }, opened, proved, isRepeat };
};

/** Книга того, кто ставил опыты до её появления: собираем из уроков и журнала */
export const buildBook = (lessons: string[], notes: LabNote[]): LabBook => {
  const start: LabBook = { laws: {}, right: 0, total: 0 };
  for (const lesson of LESSONS) if (lessons.includes(lesson.id)) for (const id of LESSON_LAWS[lesson.id] ?? []) start.laws[id] ??= [lesson.strainId];
  const old = [...notes].reverse();
  return old.reduce((book, note, i) => studyNote(book, old.slice(0, i), note).book, start);
};

export const readBook = ({ labBook, labLessons, labNotes }: { labBook: LabBook | null; labLessons: string[]; labNotes: LabNote[] }): LabBook => labBook ?? buildBook(labLessons, labNotes);

export interface LabRank { name: string; opened: number; proved: number }
export const LAB_RANKS: LabRank[] = [
  { name: 'Наблюдатель', opened: 6, proved: 0 },
  { name: 'Исследователь', opened: 18, proved: 6 },
  { name: 'Агроном', opened: 27, proved: 18 },
];

/** Сколько законов открыто и проверено, какое звание и что нужно для следующего */
export const getBookStatus = ({ laws }: LabBook) => {
  const known = DISCOVERIES.filter((d) => laws[d.id]);
  const opened = known.length;
  const proved = known.filter((d) => laws[d.id][1]).length;
  const rank = [...LAB_RANKS].reverse().find((r) => opened >= r.opened && proved >= r.proved);
  return { opened, proved, rank, next: LAB_RANKS[rank ? LAB_RANKS.indexOf(rank) + 1 : 0] as LabRank | undefined };
};
