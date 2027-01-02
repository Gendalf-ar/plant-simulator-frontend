import type { GameProgress, ServerSave } from '../api/saveApi';

export const META_KEY = 'cloud-sync';

/** Что это устройство знает о сохранении на сервере */
export interface SyncMeta {
  userId: number;
  device: string;
  /** Последняя запись, которую видело устройство. 0 – ещё ни одной */
  revision: number;
  /** Отпечаток прогресса на тот момент */
  fingerprint: string;
}

/**
 * Отпечаток того, что меняет сам игрок. Рост растений и расход автополива в него не входят:
 * они идут по часам, и из-за них не нужно считать, что прогресс на устройстве новее.
 */
export const getFingerprint = (game: GameProgress): string => {
  const { coins, experience, totalHarvests } = game.profile;
  const items = game.inventory
    .filter((i) => i.type !== 'fertilizer' && i.quantity > 0)
    .map((i) => `${i.id}:${i.quantity}`)
    .sort();
  const { ownStrains = [], pollen = {}, decorOwned = [], decor = {}, takenDeliveries = [], frame = null, journal = 0, labLessons = [], labRescued = [], labNotes = [], labWeek = null, labCases = {}, clones = [], practice = {}, gearKits = [], gardenPlaces = 0, gardenNames = [], mixes = [], compost, tray, graftsKnown = [], trees = [] } = game;
  // Пока игрок ничего не скрещивал, отпечаток прежний, чтобы обновление игры не выглядело новым прогрессом
  const breeding = ownStrains.length || Object.keys(pollen).length
    ? [[ownStrains.map((s) => [s.id, s.name, s.note]), Object.entries(pollen).sort()]] : [];
  const decoration = decorOwned.length ? [{ decor: [decorOwned, Object.entries(decor).sort()] }] : [];
  const rare = takenDeliveries.length ? [{ rare: [takenDeliveries.length, frame] }] : [];
  const lab = labNotes.length ? [{ lab: [labLessons.length, labNotes[0].at] }] : [];
  const rescued = labRescued.length ? [{ rescued: labRescued.length }] : [];
  const weekly = labWeek ? [{ weekly: [labWeek.week, labWeek.tries] }] : [];
  const cases = Object.keys(labCases).length ? [{ cases: Object.entries(labCases).map(([id, { wrong, isSolved }]) => [id, wrong.length, !!isSolved]).sort() }] : [];
  const nursery = clones.length ? [{ clones: clones.map((c) => [c.id, c.name, c.cuttings]) }] : [];
  const learned = Object.keys(practice).length ? [{ practice: Object.entries(practice).sort() }] : [];
  const kits = gearKits.length ? [{ gearKits: gearKits.map((k) => [k.id, k.at]) }] : [];
  const second = gardenPlaces ? [{ garden: [gardenPlaces, ...gardenNames] }] : [];
  const soil = compost?.at || mixes.some((m) => m.life !== undefined) ? [{ soil: [compost?.at ?? 0, ...mixes.map((m) => [m.id, m.liters, m.life ?? null])] }] : [];
  const sprouts = tray?.seeds.length ? [{ tray: tray.seeds.map((s) => s.id) }] : [];
  const grafts = graftsKnown.length ? [{ grafts: graftsKnown.length }] : [];
  const citrus = trees.length ? [{ trees: trees.map((t) => [t.id, t.acts]) }] : [];
  const deals = journal ? [{ journal }] : [];
  return JSON.stringify([coins, experience, totalHarvests, items, ...breeding, ...decoration, ...rare, ...deals, ...lab, ...rescued, ...weekly, ...cases, ...nursery, ...learned, ...kits, ...second, ...soil, ...sprouts, ...grafts, ...citrus]);
};

/** Новая версия игры пересчитала прогресс: это не ход игрока, и считать устройство изменённым не нужно */
export const keepSyncedAfterUpdate = (before: GameProgress, after: GameProgress) => {
  try {
    const meta: SyncMeta | null = JSON.parse(localStorage.getItem(META_KEY) ?? 'null');
    if (meta?.fingerprint !== getFingerprint(before)) return;
    localStorage.setItem(META_KEY, JSON.stringify({ ...meta, fingerprint: getFingerprint(after) }));
  } catch {
    // Без отметки игра просто отправит прогресс на сервер ещё раз
  }
};

export type SyncAction =
  | 'push' // отправить прогресс устройства
  | 'pull' // взять прогресс с сервера
  | 'keep' // всё совпадает
  | 'ask'; // играли на обоих, решает игрок

export const decideSync = (meta: SyncMeta, local: string, save: ServerSave | null): SyncAction => {
  if (!save) return 'push';
  if (save.revision === meta.revision) return local === meta.fingerprint ? 'keep' : 'push';
  // Последним писало это же устройство, просто ответ сервера до него не дошёл
  if (save.device === meta.device) return 'push';
  if (local === meta.fingerprint || local === getFingerprint(save.data.game.state)) return 'pull';
  return 'ask';
};
