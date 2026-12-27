import { lazy } from 'react';
import type { ComponentType } from 'react';
import { LoadFailed } from '../components/Layout/LoadFailed';

const RELOAD_KEY = 'reloaded-at';
const RELOAD_PAUSE_MS = 60_000;

/** После обновления игры старых файлов на сервере уже нет: тогда открываем игру заново, но не чаще раза в минуту */
const reloadOnce = (): boolean => {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0;
    if (!navigator.onLine || Date.now() - last < RELOAD_PAUSE_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
};

const loaders: (() => Promise<unknown>)[] = [];

/** Часть игры, которая загружается отдельно от сада */
export const lazyPart = <P extends object>(load: () => Promise<ComponentType<P>>) => {
  loaders.push(load);
  return lazy(() => load().then(
    (part) => ({ default: part }),
    () => (reloadOnce() ? new Promise<never>(() => undefined) : { default: LoadFailed as ComponentType<P> }),
  ));
};

/** Когда сад открыт, по очереди загружаем остальное: потом разделы откроются без ожидания */
export const preloadParts = async () => {
  for (const load of loaders) await load().catch(() => undefined);
};
