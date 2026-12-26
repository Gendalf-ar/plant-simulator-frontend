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

export const loadSave = async (): Promise<ServerSave | null> => {
  const { body } = await request('GET', '/save');
  syncClock(body.now);
  return body.save;
};

/** Удаляет с сервера всё об игроке */
export const deletePlayer = async (): Promise<void> => {
  await request('DELETE', '/me');
};

/** Возвращает номер новой записи, более свежую запись с другого устройства или последнюю честную, если этой сервер не поверил */
export const storeSave = async (
  baseRevision: number,
  device: string,
  data: SaveData,
  reminders: HarvestReminder[]
): Promise<{ revision: number } | { newer: ServerSave | null } | { restored: ServerSave }> => {
  const { conflict, refused, body } = await request('PUT', '/save', JSON.stringify({ baseRevision, device, data, reminders }));
  syncClock(body.now);
  if (refused) return { restored: body.save };
  return conflict ? { newer: body.save } : { revision: body.revision };
};
