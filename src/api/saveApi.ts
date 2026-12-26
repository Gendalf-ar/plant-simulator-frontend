import type { HarvestReminder } from '../utils/reminders';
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

export const loadSave = async (): Promise<ServerSave | null> => (await request('GET', '/save')).body.save;

/** Удаляет с сервера всё об игроке */
export const deletePlayer = async (): Promise<void> => {
  await request('DELETE', '/me');
};

/** Возвращает номер новой записи или более свежую запись с другого устройства */
export const storeSave = async (
  baseRevision: number,
  device: string,
  data: SaveData,
  reminders: HarvestReminder[]
): Promise<{ revision: number } | { newer: ServerSave | null }> => {
  const { conflict, body } = await request('PUT', '/save', JSON.stringify({ baseRevision, device, data, reminders }));
  return conflict ? { newer: body.save } : { revision: body.revision };
};
