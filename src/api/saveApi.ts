import type { HarvestReminder } from '../utils/reminders';

/** Содержимое одного хранилища в том виде, в каком его пишет zustand/persist */
interface StoredState<T> {
  state: T;
  version: number;
}

/** Та часть прогресса, которую читает обмен с сервером. Остальное он передаёт как есть */
export interface GameProgress {
  profile: { coins: number; experience: number; level: number; totalHarvests: number };
  inventory: { id: string; type: string; quantity: number }[];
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

/** Сервер не принял данные входа: они старше суток */
export class LoginExpiredError extends Error {}

const API_URL = import.meta.env.VITE_API_URL || '/api';
const TIMEOUT_MS = 10_000;
// Браузер не отправит при закрытии страницы тело больше 64 КБ
const KEEPALIVE_LIMIT_BYTES = 60_000;

interface TelegramWindow {
  Telegram?: { WebApp?: { initData?: string; initDataUnsafe?: { user?: { id: number } } } };
}

const getWebApp = () => (window as unknown as TelegramWindow).Telegram?.WebApp;
export const getInitData = (): string => getWebApp()?.initData || '';
/** Номер игрока по данным на устройстве. Сервер ему не верит и проверяет подпись initData */
export const getTelegramUserId = (): number | undefined => getWebApp()?.initDataUnsafe?.user?.id;

const request = async (method: 'GET' | 'PUT', body?: string) => {
  const response = await fetch(`${API_URL}/save`, {
    method,
    headers: { Authorization: `tma ${getInitData()}`, ...(body && { 'Content-Type': 'application/json' }) },
    body,
    keepalive: !!body && new Blob([body]).size < KEEPALIVE_LIMIT_BYTES,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 401) throw new LoginExpiredError();
  // Без сервера хостинг может ответить на любой адрес страницей игры
  const isJson = response.headers.get('content-type')?.includes('application/json');
  if (!isJson || !(response.ok || response.status === 409)) throw new Error(`Сервер ответил ${response.status}`);
  return { conflict: response.status === 409, body: await response.json() };
};

export const loadSave = async (): Promise<ServerSave | null> => (await request('GET')).body.save;

/** Возвращает номер новой записи или более свежую запись с другого устройства */
export const storeSave = async (
  baseRevision: number,
  device: string,
  data: SaveData,
  reminders: HarvestReminder[]
): Promise<{ revision: number } | { newer: ServerSave | null }> => {
  const { conflict, body } = await request('PUT', JSON.stringify({ baseRevision, device, data, reminders }));
  return conflict ? { newer: body.save } : { revision: body.revision };
};
