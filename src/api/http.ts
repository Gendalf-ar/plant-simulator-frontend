/** Сервер не принял данные входа: они старше суток */
export class LoginExpiredError extends Error {}

const API_URL = import.meta.env.VITE_API_URL || '/api';
const TIMEOUT_MS = 10_000;
// Браузер не отправит при закрытии страницы тело больше 64 КБ
const KEEPALIVE_LIMIT_BYTES = 60_000;

interface TelegramWebApp {
  initData?: string;
  initDataUnsafe?: { user?: { id: number } };
  openTelegramLink?: (url: string) => void;
}

const getWebApp = () => (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
export const getInitData = (): string => getWebApp()?.initData || '';
/** Номер игрока по данным на устройстве. Сервер ему не верит и проверяет подпись initData */
export const getTelegramUserId = (): number | undefined => getWebApp()?.initDataUnsafe?.user?.id;
export const openTelegramLink = (url: string) => getWebApp()?.openTelegramLink?.(url);

/** Запрос от имени игрока. Ответ 409 не ошибка: на сервере есть запись новее */
export const request = async (method: 'GET' | 'PUT' | 'DELETE', path: string, body?: string) => {
  const response = await fetch(`${API_URL}${path}`, {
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
