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
  decorOwned?: string[];
  decor?: Record<string, string>;
  takenDeliveries?: number[];
  journal?: number;
  frame?: string | null;
}

export interface SaveData {
  game: StoredState<GameProgress>;
  plants: StoredState<{ plants: unknown[] }>;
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
  | { id: number; kind: 'deal'; coins: number; items: { id: string; type: string; count: number }[] };

export interface MissedDeals {
  entries: JournalEntry[];
  /** Сад называет номер, которого на сервере ещё нет: базу восстановили из копии */
  rewindTo?: number;
}

/** journal – номер последней сделки игрока */
export const loadSave = async (): Promise<{ save: ServerSave | null; journal: number }> => {
  const { body } = await request('GET', '/save');
  syncClock(body.now);
  return { save: body.save, journal: body.journal ?? 0 };
};

/** Удаляет с сервера всё об игроке */
export const deletePlayer = async (): Promise<void> => {
  await request('DELETE', '/me');
};

/** Режим разработчика, только для владельца. Сервер откладывает обычный сад и возвращает его при выключении */
export const switchDevMode = async (on: boolean): Promise<ServerSave> => {
  const { conflict, body } = await request(on ? 'PUT' : 'DELETE', '/admin/dev');
  if (conflict) throw new Error('Режим разработчика не переключился');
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
