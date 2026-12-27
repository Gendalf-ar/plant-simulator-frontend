/** Сервер не принял данные входа: они старше суток */
export class LoginExpiredError extends Error {}

export const API_URL = import.meta.env.VITE_API_URL || '/api';
const TIMEOUT_MS = 10_000;
// Браузер не отправит при закрытии страницы тело больше 64 КБ
const KEEPALIVE_LIMIT_BYTES = 60_000;

interface TelegramWebApp {
  initData?: string;
  initDataUnsafe?: { user?: { id: number } };
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string) => void;
}

const getWebApp = () => (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
export const getInitData = (): string => getWebApp()?.initData || '';
/** Номер игрока по данным на устройстве. Сервер ему не верит и проверяет подпись initData */
export const getTelegramUserId = (): number | undefined => getWebApp()?.initDataUnsafe?.user?.id;
export const openTelegramLink = (url: string) => getWebApp()?.openTelegramLink?.(url);

/** Открывает любой сайт, а ссылки на Telegram – прямо в нём */
export const openLink = (url: string) => {
  const app = getWebApp();
  if (/^https:\/\/t\.me\//i.test(url) && app?.openTelegramLink) app.openTelegramLink(url);
  else if (app?.openLink) app.openLink(url);
  else window.open(url, '_blank', 'noopener');
};

/** Запрос от имени игрока. Не ошибки: 409 – на сервере есть запись новее, 422 – сервер не поверил прогрессу, 423 – в саду нет последних сделок */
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
  if (!isJson || !(response.ok || response.status === 409 || response.status === 422 || response.status === 423)) throw new Error(`Сервер ответил ${response.status}`);
  return { conflict: response.status === 409, refused: response.status === 422, behind: response.status === 423, body: await response.json() };
};
