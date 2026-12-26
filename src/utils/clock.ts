/**
 * Игровое время. После ответа сервера идёт по его часам, поэтому перевод часов на телефоне
 * не ускоряет рост и не приносит завтрашние подарки. Без сервера – обычные часы устройства
 */
let synced: { server: number; monotonic: number; device: number } | null = null;

/** Расхождение, после которого время пора сверить: перевели часы или телефон спал */
const DOUBT_MS = 30_000;

/** performance.now идёт сам по себе и от часов телефона не зависит */
export const getNow = (): number =>
  synced ? Math.round(synced.server + performance.now() - synced.monotonic) : Date.now();

export const syncClock = (serverTime: unknown) => {
  if (typeof serverTime !== 'number' || !Number.isFinite(serverTime)) return;
  synced = { server: serverTime, monotonic: performance.now(), device: Date.now() };
};

export const isClockDoubtful = (): boolean =>
  !!synced && Math.abs(Date.now() - synced.device - (performance.now() - synced.monotonic)) > DOUBT_MS;
