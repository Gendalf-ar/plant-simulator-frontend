import { FEED_PRICE, findCitrus, TUBS } from '../data/citrus';
import { CITRUS_LEVEL, TREE_SLOTS } from '../data/citrusLevel';
import type { CitrusKindId } from '../data/citrus';
import { advance, createTree, feed, findCall, getCrop, getPruneProblem, getRepotProblem, harvest, move, prune, repot, thin, water } from '../utils/citrus';
import type { CitrusPlace, CitrusTree, Crop, Thinning } from '../utils/citrus';
import { getNow } from '../utils/clock';
import { useGameStore } from './gameStore';

/** Действия с деревьями. Лежат отдельно от хранилища, чтобы не утяжелять запуск игры */
const get = () => useGameStore.getState();
const save = (trees: CitrusTree[]) => useGameStore.setState({ trees });

const pay = (price: number): boolean => {
  const { profile, devMode } = get();
  if (profile.coins < price && !devMode) return false;
  useGameStore.setState({ profile: { ...profile, coins: Math.max(0, profile.coins - price) } });
  return true;
};

/** Дерево на нынешнее время и его замена после действия */
const change = (id: string, act: (tree: CitrusTree) => CitrusTree | null): boolean => {
  const tree = get().trees.find((t) => t.id === id);
  if (!tree) return false;
  const next = act(advance(tree, getNow()));
  if (!next) return false;
  save(get().trees.map((t) => (t.id === id ? { ...next, acts: (next.acts ?? 0) + 1, call: findCall(next) } : t)));
  return true;
};

export const countSlots = (level: number): number => TREE_SLOTS.filter((l) => level >= l).length;

export const buyTree = (kindId: CitrusKindId): boolean => {
  const kind = findCitrus(kindId);
  const { profile: { level }, trees } = get();
  if (level < Math.max(CITRUS_LEVEL, kind.level) || trees.length >= countSlots(level) || !pay(kind.price)) return false;
  const now = getNow();
  const tree = createTree(kind.id, `tree-${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, now);
  save([...get().trees, { ...tree, call: findCall(tree) }]);
  return true;
};

export const waterTree = (id: string) => change(id, water);
export const feedTree = (id: string) => change(id, (t) => (t.food < 95 && pay(FEED_PRICE) ? feed(t) : null));
export const moveTree = (id: string, place: CitrusPlace) => change(id, (t) => move(t, place));
export const thinTree = (id: string, thinning: Thinning) => change(id, (t) => (t.phase === 'set' ? thin(t, thinning) : null));
export const pruneTree = (id: string) => change(id, (t) => (getPruneProblem(t) ? null : prune(t)));
export const repotTree = (id: string) => change(id, (t) => (!getRepotProblem(t) && pay(TUBS[t.tub + 1].price) ? repot(t) : null));
export const removeTree = (id: string) => save(get().trees.filter((t) => t.id !== id));

export const harvestTree = (id: string): Crop | null => {
  let crop: Crop | null = null;
  change(id, (t) => {
    if (t.phase !== 'ripe') return null;
    crop = getCrop(t);
    return harvest(t);
  });
  const done = crop as Crop | null;
  if (done) {
    get().addCoins(done.coins);
    get().addExperience(done.exp);
  }
  return done;
};
