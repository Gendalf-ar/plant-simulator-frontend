import { repairFutureDates } from './repairDates';
import { getNow, isClockDoubtful } from '../utils/clock';
import { getInitData, getTelegramUserId, LoginExpiredError } from '../api/http';
import { startTrial } from './trialMode';
import type { TrialMode } from './trialMode';
import type { PlantState } from '../types/plant';
import { deletePlayer, loadSave, storeSave, switchTrial } from '../api/saveApi';
import type { MissedDeals, SaveData, ServerSave } from '../api/saveApi';
import { useCloudStore } from '../store/cloudStore';
import type { ProgressSummary } from '../store/cloudStore';
import { useFriendsStore } from '../store/friendsStore';
import { useGameStore } from '../store/gameStore';
import { useNotificationStore } from '../store/notificationStore';
import { useHistoryStore } from '../store/historyStore';
import { usePlantStore } from '../store/plantStore';
import { createNonce } from '../utils/nonce';
import { findTroubles } from '../utils/exam';
import { getHarvestReminders, getStormReminders } from '../utils/reminders';
import { decideSync, getFingerprint, META_KEY } from '../utils/saveSync';
import type { SyncMeta } from '../utils/saveSync';

const parkedKey = (userId: number) => `cloud-parked-${userId}`;

/** Дольше этого вход в игру сервер не ждёт */
const START_TIMEOUT_MS = 4000;
const SAVE_DELAY_MS = 2000;
const PERIODIC_SAVE_MS = 60_000;
const RETRY_MS = 30_000;
/** Столько раз подряд запись может отстать от сделок. Больше – пробуем позже */
const MAX_CATCH_UPS = 5;

let meta: SyncMeta;
/** Игрок что-то нажимал после последней записи. Просто открытая игра не пишет, чтобы не мешать другому устройству */
let touched = false;
let running = false;
let queued = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let conflictSave: ServerSave | null = null;

const setCloud = useCloudStore.setState;
const warn = (message: string) => useNotificationStore.getState().show(message, 'warning');
const localFingerprint = () => getFingerprint(useGameStore.getState());

const setMeta = (changes: Partial<SyncMeta>) => {
  meta = { ...meta, ...changes };
  localStorage.setItem(META_KEY, JSON.stringify(meta));
};

const readJson = <T,>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

const versionOf = (store: typeof useGameStore | typeof usePlantStore) => store.persist.getOptions().version ?? 0;

// Методы хранилищ в JSON не попадают, остаются только данные
const readLocal = (): SaveData => ({
  game: { state: useGameStore.getState(), version: versionOf(useGameStore) },
  plants: { state: usePlantStore.getState(), version: versionOf(usePlantStore) },
});

/** Сад для сервера. Беды растений считаем здесь: друг увидит признаки, а условия в саду ему знать незачем */
const readForServer = (): SaveData => {
  const { game, plants } = readLocal();
  const { selectedEquipment, parkedGarden } = useGameStore.getState();
  const inspect = (list: PlantState[], settings: typeof selectedEquipment) => list.map((p) => ({ ...p, troubles: findTroubles(p, settings) }));
  const { plants: here, parked } = usePlantStore.getState();
  return { game, plants: { ...plants, state: { ...plants.state, plants: inspect(here, selectedEquipment), parked: inspect(parked, parkedGarden?.selectedEquipment ?? selectedEquipment) } } };
};

const resetLocal = () => {
  useGameStore.setState({ ...useGameStore.getInitialState(), lastSyncTime: getNow() / 1000 }, true);
  usePlantStore.setState(usePlantStore.getInitialState(), true);
};

/** Заменяет прогресс устройства. Через rehydrate, чтобы старые сохранения прошли обычное обновление */
const applyLocal = ({ game, plants }: SaveData) => {
  resetLocal();
  localStorage.setItem(useGameStore.persist.getOptions().name!, JSON.stringify(game));
  localStorage.setItem(usePlantStore.persist.getOptions().name!, JSON.stringify(plants));
  void useGameStore.persist.rehydrate();
  void usePlantStore.persist.rehydrate();
};

const newMeta = (userId: number): SyncMeta => ({
  userId,
  device: createNonce(),
  revision: 0,
  fingerprint: getFingerprint(useGameStore.getInitialState()),
});

/** На одном телефоне может быть несколько аккаунтов Telegram, а память браузера у них общая */
const openAccount = (userId: number) => {
  const known = readJson<SyncMeta>(META_KEY);
  if (known?.userId === userId) {
    meta = known;
    return;
  }
  if (known) {
    localStorage.setItem(parkedKey(known.userId), JSON.stringify({ meta: known, data: readLocal() }));
    const parked = readJson<{ meta: SyncMeta; data: SaveData }>(parkedKey(userId));
    if (parked) applyLocal(parked.data);
    else resetLocal();
    useHistoryStore.getState().clear();
    meta = parked?.meta ?? newMeta(userId);
    localStorage.removeItem(parkedKey(userId));
  } else {
    meta = newMeta(userId);
  }
  setMeta({});
};

const summarize = ({ game, plants }: SaveData, savedAt: number | null): ProgressSummary => ({
  level: game.state.profile.level,
  coins: game.state.profile.coins,
  harvests: game.state.profile.totalHarvests,
  plants: plants.state.plants.length + (plants.state.parked?.length ?? 0),
  savedAt,
});

const markSaved = (revision: number, savedAt: number, fingerprint = localFingerprint()) => {
  setMeta({ revision, fingerprint });
  setCloud({ status: 'saved', savedAt, conflict: null });
};

const pull = (save: ServerSave) => {
  applyLocal(save.data);
  touched = false;
  markSaved(save.revision, save.savedAt);
};

/** Сад на сервере записала более новая версия игры: эта его испортит */
const isOutdated = ({ data }: ServerSave): boolean => {
  if (data.game.version <= versionOf(useGameStore) && data.plants.version <= versionOf(usePlantStore)) return false;
  setCloud({ status: 'outdated' });
  warn('Вышла новая версия игры. Закройте игру и откройте её снова');
  return true;
};

/** Применяет к саду сделки, которых в нём нет. false – отдать нечего, сад слишком старый */
const catchUp = ({ entries, rewindTo }: MissedDeals, force: boolean): boolean => {
  if (rewindTo !== undefined) useGameStore.setState({ journal: rewindTo });
  return entries.every((entry) => useGameStore.getState().applyEntry(entry, force));
};

const push = async (baseRevision: number, catchUps = 0, force = false): Promise<void> => {
  const fingerprint = localFingerprint();
  touched = false;
  try {
    const result = await storeSave(baseRevision, meta.device, readForServer(), [
      ...getHarvestReminders(usePlantStore.getState().plants, Object.values(useGameStore.getState().parkedGarden?.ripeAt ?? {})),
      ...getStormReminders(useGameStore.getState(), usePlantStore.getState().plants),
    ], force);
    if ('revision' in result) markSaved(result.revision, Date.now(), fingerprint);
    else if ('missed' in result) {
      if (catchUps >= MAX_CATCH_UPS) throw new Error('Сад не догоняет сделки');
      if (catchUp(result.missed, force)) return await push(baseRevision, catchUps + 1, force);
      // На устройстве старая копия, где проданного ещё нет или оно занято. Берём сад с сервера
      const { save } = await loadSave();
      if (save) {
        if (isOutdated(save)) return;
        pull(save);
        repairFutureDates();
        warn('На этом устройстве была старая копия сада. Загружена последняя, с учётом сделок');
      }
      await push(save?.revision ?? baseRevision, catchUps + 1, true);
    } else if ('restored' in result) {
      pull(result.restored);
      repairFutureDates();
      warn('Столько за это время не заработать, поэтому игра вернулась к последнему сохранению');
    } else await reconcile(result.newer);
  } catch (error) {
    touched = true;
    throw error;
  }
};

const reconcile = async (save: ServerSave | null): Promise<void> => {
  if (save && isOutdated(save)) return;
  const action = decideSync(meta, localFingerprint(), save);
  if (action === 'push') return push(save?.revision ?? 0);
  if (!save) return;
  if (action === 'keep') setCloud({ status: 'saved', savedAt: save.savedAt });
  else if (action === 'pull') pull(save);
  else {
    conflictSave = save;
    setCloud({ status: 'conflict', conflict: { local: summarize(readLocal(), null), server: summarize(save.data, save.savedAt) } });
  }
};

/** Обмен идёт по одному: новый запрос во время старого выполнится сразу после него */
const run = async (task: () => Promise<void>) => {
  const { status } = useCloudStore.getState();
  if (status === 'conflict' || status === 'expired' || status === 'outdated' || status === 'deleted') return;
  if (running) {
    queued = true;
    return;
  }
  running = true;
  clearTimeout(retryTimer);
  try {
    await task();
  } catch (error) {
    if (error instanceof LoginExpiredError) {
      setCloud({ status: 'expired' });
      warn('Вход устарел. Закройте игру и откройте её снова, чтобы прогресс сохранялся на сервере');
    } else {
      setCloud({ status: 'offline' });
      retryTimer = setTimeout(check, RETRY_MS);
    }
  }
  running = false;
  if (queued) {
    queued = false;
    if (useCloudStore.getState().status === 'saved') void save();
  }
};

/** Сверяется с сервером: вдруг играли на другом устройстве */
const check = () => run(async () => {
  const { save, journal, isTester } = await loadSave();
  setCloud({ isTester });
  repairFutureDates();
  await reconcile(save);
  // Пока игра была закрыта, прошла сделка: запись сада вернёт её подробности
  if (journal > useGameStore.getState().journal && useCloudStore.getState().status === 'saved') await push(meta.revision);
  // Сохранение могло прийти с устройства, у которого часы спешили
  repairFutureDates();
});

const save = () => {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  if (!touched && localFingerprint() === meta.fingerprint) return Promise.resolve();
  return run(() => push(meta.revision));
};

/** Сразу записывает сад на сервер и забирает оттуда новые сделки. false – не получилось */
export const syncNow = async (): Promise<boolean> => {
  while (running) await new Promise((done) => setTimeout(done, 50));
  if (useCloudStore.getState().status !== 'saved') return false;
  clearTimeout(saveTimer);
  saveTimer = undefined;
  await run(() => push(meta.revision));
  return useCloudStore.getState().status === 'saved';
};

/** Ответ игрока на вопрос, какой прогресс оставить */
export const resolveConflict = (choice: 'local' | 'server') => {
  const chosen = conflictSave;
  if (!chosen) return;
  conflictSave = null;
  setCloud({ status: 'loading', conflict: null });
  if (choice === 'server') pull(chosen);
  // Выбор запоминаем сразу: если связь пропадёт, второй раз спрашивать не нужно
  else {
    setMeta({ revision: chosen.revision, fingerprint: getFingerprint(chosen.data.game.state) });
    touched = true;
    void run(() => push(chosen.revision));
  }
};

/** Удаляет прогресс на сервере и на этом устройстве. false – не получилось, всё осталось на месте */
export const deleteMyData = async (): Promise<boolean> => {
  // Идущая запись должна закончиться раньше, иначе она вернёт удалённое
  while (running) await new Promise((done) => setTimeout(done, 50));
  running = true;
  try {
    await deletePlayer();
    clearTimeout(saveTimer);
    clearTimeout(retryTimer);
    setCloud({ status: 'deleted', savedAt: null, conflict: null });
    resetLocal();
    useHistoryStore.getState().clear();
    localStorage.removeItem(META_KEY);
    return true;
  } catch {
    return false;
  } finally {
    running = false;
    queued = false;
  }
};

/** Открывает пробный сад и возвращает обычный. false – не получилось, всё осталось как было */
export const setTrialMode = async (mode: TrialMode, on: boolean): Promise<boolean> => {
  while (running) await new Promise((done) => setTimeout(done, 50));
  if (useCloudStore.getState().status !== 'saved') return false;
  running = true;
  clearTimeout(saveTimer);
  saveTimer = undefined;
  try {
    if (on) {
      // Сервер отложит то, что у него записано, поэтому сначала отправляем последние изменения
      await push(meta.revision);
      if (useCloudStore.getState().status !== 'saved') return false;
      await switchTrial(mode, true);
      startTrial(mode);
    } else {
      pull(await switchTrial(mode, false));
      repairFutureDates();
    }
    return true;
  } catch {
    return false;
  } finally {
    running = false;
    queued = false;
  }
};

/** Включает сохранение на сервере. Вне Telegram игрок неизвестен, и прогресс остаётся в браузере */
export const startCloudSave = () => {
  const userId = getTelegramUserId();
  if (!getInitData() || !userId) return;

  try {
    openAccount(userId);
  } catch {
    // Память браузера недоступна или заполнена: ничего не трогаем, чтобы не потерять прогресс
    setCloud({ status: 'offline' });
    return;
  }
  setCloud({ status: 'loading', ready: false });
  const showGame = () => setCloud({ ready: true });
  setTimeout(showGame, START_TIMEOUT_MS);
  // Друзья после сверки: их помощь меняет сад, и на старом сохранении это выглядело бы игрой на двух устройствах
  const refreshFriends = () => void useFriendsStore.getState().refresh();
  void check().then(showGame).then(refreshFriends);

  useGameStore.subscribe(() => {
    if (saveTimer === undefined && useCloudStore.getState().status === 'saved' && localFingerprint() !== meta.fingerprint) {
      saveTimer = setTimeout(save, SAVE_DELAY_MS);
    }
  });
  window.addEventListener('pointerdown', () => { touched = true; }, { capture: true });
  window.addEventListener('keydown', () => { touched = true; }, { capture: true });
  setInterval(() => {
    if (!document.hidden && isClockDoubtful()) void check();
    else if (!document.hidden && touched && useCloudStore.getState().status === 'saved') void save();
  }, PERIODIC_SAVE_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      void check().then(refreshFriends);
    } else if (useCloudStore.getState().status !== 'loading') {
      void save();
    }
  });
  window.addEventListener('online', () => void check());
};
