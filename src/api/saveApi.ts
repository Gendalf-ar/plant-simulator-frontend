import type { OwnStrain } from '../config/seeds/breeding';
import type { TrialMode } from '../services/trialMode';
import type { HarvestReminder } from '../utils/reminders';
import { syncClock } from '../utils/clock';
import { request } from './http';

/** Содержимое одного хранилища в том виде, в каком его пишет zustand/persist */
interface StoredState<T> {
  state: T;
  version: number;
}

/** Та часть прогресса, которую читает обмен с сервером. Остальное он передаёт как есть */
export interface GameProgress {
  profile: { coins: number; experience: number; level: number; totalHarvests: number };
  inventory: { id: string; type: string; quantity: number }[];
  /** Нет в сохранениях, сделанных до появления скрещивания */
  ownStrains?: { id: string; name: string; note: string }[];
  pollen?: Record<string, number>;
  clones?: { id: string; name: string; cuttings: number }[];
  tray?: { seeds: { id: string }[] };
  graftsKnown?: string[];
  trees?: { id: string; acts: number }[];
  /** Чему игрок научился в саду */
  practice?: Record<string, { count: number; day: string }>;
  decorOwned?: string[];
  decor?: Record<string, string>;
  takenDeliveries?: number[];
  journal?: number;
  labLessons?: string[];
  labRescued?: string[];
  labNotes?: { at: number }[];
  labWeek?: { week: number; tries: number } | null;
  mixes?: { id: string; liters: number; life?: number }[];
  compost?: { at: number };
  labCases?: Record<string, { wrong: number[]; isSolved?: boolean }>;
  frame?: string | null;
  gearKits?: { id: string; at: number }[];
  gardenPlaces?: number;
  gardenNames?: string[];
}

export interface SaveData {
  game: StoredState<GameProgress>;
  /** parked – растения сада, где игрока сейчас нет */
  plants: StoredState<{ plants: unknown[]; parked?: unknown[] }>;
}

export interface ServerSave {
  revision: number;
  /** Устройство, с которого пришла запись */
  device: string;
  savedAt: number;
  data: SaveData;
}

/** Запись в журнале сделок. Положительное число вещей – получить, отрицательное – отдать */
export type JournalEntry =
  | { id: number; kind: 'delivery'; deliveryId: number }
  | { id: number; kind: 'deal'; coins: number; items: { id: string; type: string; count: number; strain?: OwnStrain }[] };

export interface MissedDeals {
  entries: JournalEntry[];
  /** Сад называет номер, которого на сервере ещё нет: базу восстановили из копии */
  rewindTo?: number;
}

/** journal – номер последней сделки игрока, isTester – игрок ввёл код бета-тестера */
export const loadSave = async (): Promise<{ save: ServerSave | null; journal: number; isTester: boolean }> => {
  const { body } = await request('GET', '/save');
  syncClock(body.now);
  return { save: body.save, journal: body.journal ?? 0, isTester: body.isTester === true };
};

/** Удаляет с сервера всё об игроке */
export const deletePlayer = async (): Promise<void> => {
  await request('DELETE', '/me');
};

/** Пробный сад. Сервер откладывает обычный и возвращает его при выключении */
export const switchTrial = async (mode: TrialMode, on: boolean): Promise<ServerSave> => {
  const { conflict, body } = await request(on ? 'PUT' : 'DELETE', mode === 'dev' ? '/admin/dev' : '/beta');
  if (conflict) throw new Error('Пробный сад не переключился');
  return body.save;
};

/** Возвращает номер новой записи, сделки, которых в саду нет, более свежую запись с другого устройства или последнюю честную, если этой сервер не поверил */
export const storeSave = async (
  baseRevision: number,
  device: string,
  data: SaveData,
  reminders: HarvestReminder[],
  forced: boolean
): Promise<{ revision: number } | { missed: MissedDeals } | { newer: ServerSave | null } | { restored: ServerSave }> => {
  const { conflict, refused, behind, body } = await request('PUT', '/save', JSON.stringify({ baseRevision, device, data, reminders, ...(forced && { forced }) }));
  syncClock(body.now);
  if (behind) return { missed: body };
  if (refused) return { restored: body.save };
  return conflict ? { newer: body.save } : { revision: body.revision };
};
