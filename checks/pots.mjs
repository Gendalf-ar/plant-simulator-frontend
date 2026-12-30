// Горшки, признаки на листьях и корни
import { pathToFileURL } from 'url';
import fs from 'fs';

const root = process.argv[2];
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
globalThis.window = globalThis;
const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
const out = console.log;
console.log = console.warn = () => {};
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/pots', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { usePlantStore: P } = await L('/src/store/plantStore.ts');
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const { EQUIPMENT_SHOP: E } = await L('/src/config/equipment/index.ts');
const T = await L('/src/utils/pots.ts');
const { getLeafSign, getPlantLook } = await L('/src/utils/plantLook.ts');
const { getRootState, describeRoots } = await L('/src/utils/roots.ts');
const { getPlantFrame, getShotBox } = await L('/src/components/Art/plantFrames.ts');
const { getGrowthSpeed } = await L('/src/utils/growthTime.ts');

const { findStrain } = await L('/src/config/seeds/registry.ts');
const { runLab, getIdealSetup } = await L('/src/utils/lab.ts');

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };
const AUTO = 'weed-skunk-auto';
const PHOTO = 'weed-blue-dream';
const VEG = 'tomato-de-barao';

// Посадка в каждый горшок
const plantIn = (potId, strain, extra = {}) => {
  P.setState({ plants: [] });
  const pot = [...E.pots, ...E.hydroSystems].find((p) => p.id === potId);
  G.setState((x) => ({ profile: { ...x.profile, level: 50 }, inventory: [{ id: strain, name: 'x', type: 'seed', quantity: 5 }, { id: potId, name: 'p', type: 'equipment', quantity: 5, equipment: pot }], selectedEquipment: { ...x.selectedEquipment, boxId: 'box-growbox-medium', potId, substrateId: 'substrate-soil-universal' } }));
  P.getState().plantSeed(1, strain);
  return { ...P.getState().plants[0], ...extra };
};
const lifeTime = (potId, strain) => {
  const plant = plantIn(potId, strain);
  let days = 0;
  for (const [stage, share] of [['sprout', 0.1], ['vegetative', 0.4], ['flowering', 0.25], ['fruiting', 0.25]]) {
    for (let progress = 5; progress < 100; progress += 10) days += share / 10 / getGrowthSpeed({ ...plant, stage, progress });
  }
  return days;
};
const potIds = E.pots.map((p) => p.id);
const auto = potIds.map((id) => lifeTime(id, AUTO));
ok(auto.every((d) => Math.abs(d - auto[0]) < 1e-9), 'autoflower takes the same time in every pot');
const photo = potIds.map((id) => lifeTime(id, PHOTO));
ok(photo[0] > photo[2] * 1.01, 'photoperiod slows down in a small pot', (photo[0] / photo[2]).toFixed(3));

// Доход за время жизни против старых правил
const OLD = { 'pot-small': 1.05, 'pot-medium': 1.1, 'pot-large': 1.2, 'pot-glazed': 1.23, 'pot-xl': 1.25, 'pot-air': 1.3 };
for (const strain of [AUTO, PHOTO, VEG]) {
  const ratios = potIds.map((id) => {
    const plant = plantIn(id, strain);
    const old = getGrowthSpeed({ ...plant, potRules: undefined, stage: 'vegetative' }) / OLD[id];
    return T.getPotCrop(plant) / (lifeTime(id, strain) * old) / OLD[id];
  });
  ok(ratios.every((r) => r > 0.95 && r < 1.04), `${strain}: income per hour stays`, ratios.map((r) => r.toFixed(3)).join(' '));
}
const ripe = { stage: 'fruiting', progress: 100, health: 100 };
const rewards = ['pot-small', 'pot-xl'].map((id) => { const p = plantIn(id, AUTO, ripe); P.setState({ plants: [p] }); return P.getState().previewHarvest(p.plantId); });
ok(rewards[1].reward.coins > rewards[0].reward.coins && rewards[1].grams > rewards[0].grams, 'bigger pot – heavier harvest', `${rewards.map((r) => r.grams).join(' → ')} g`);
const old = plantIn('pot-xl', AUTO, { potRules: undefined });
ok(T.getPotSpeed(old) === 1.25 && T.getPotCrop(old) === 1 && T.getBushSize({ ...old, ...ripe }) === 1, 'old plants keep old rules');
ok(T.getBushSize(plantIn('pot-small', AUTO, ripe)) < T.getBushSize(plantIn('pot-air', AUTO, ripe)), 'bush is smaller in a small pot');
ok(T.getPotSpeed({ ...plantIn('pot-small', VEG), potId: 'pot-dwc' }) === 1.25, 'hydro still speeds up');

// Признаки
const fed = { ...plantIn('pot-medium', VEG), stage: 'vegetative', progress: 60, waterLevel: 60, nitrogen: 80, phosphorus: 80, potassium: 80 };
const sign = (o) => getLeafSign({ ...fed, ...o })?.sign ?? null;
ok(sign({}) === null && sign({ nitrogen: 36 }) === null, 'a fed plant has clean leaves');
ok(sign({ nitrogen: 20 }) === 'n' && sign({ potassium: 20 }) === 'k' && sign({ phosphorus: 20 }) === 'p', 'N, K, P are told apart');
ok(sign({ nitrogen: 20, phosphorus: 20, potassium: 20 }) === 'n' && sign({ salts: 50, nitrogen: 5 }) === 'b', 'nitrogen first, burn above all');
ok(sign({ stage: 'seed', nitrogen: 0 }) === null && sign({ health: 0, nitrogen: 0 }) === null, 'no signs on seed and dead');
const layers = (o) => getPlantFrame({ ...fed, ...o, water: 60, ...getPlantLook({ ...fed, ...o }) }).layers.map((l) => l.name);
ok(layers({ nitrogen: 10 }).some((n) => n.endsWith('-n')) && !layers({}).some((n) => /-[nkpb]$/.test(n)), 'sign gets its own layer');
const shots = fs.readdirSync(`${root}/public/images/plants/real`).map((n) => n.replace('.webp', ''));
const bases = shots.filter((n) => /(?<!-[ed])-y$/.test(n)).map((n) => n.slice(0, -2));
const lost = bases.flatMap((b) => ['n', 'k', 'p', 'b'].map((x) => `${b}-${x}`)).filter((n) => !getShotBox(n) || !fs.existsSync(`${root}/public/images/plants/real/${n}.webp`));
ok(bases.length > 100 && lost.length === 0, 'every bush has all four signs', `${bases.length} ${lost.slice(0, 3)}`);

// Корни
const roots = (o) => getRootState({ ...fed, ...o });
ok(roots({}) === 'fine' && roots({ flood: 50 }) === 'wet' && roots({ flood: 90 }) === 'rot' && roots({ salts: 60 }) === 'burn' && roots({ waterLevel: 5 }) === 'dry' && roots({ health: 0 }) === 'dead', 'root states');
ok(roots({ potId: 'pot-small', ...ripe }) === 'crowded' && roots({ potId: 'pot-large', ...ripe }) === 'fine' && roots({ potId: 'pot-medium', ...ripe }) === 'fine', 'only a small pot gets crowded');
ok(['fine', 'x'].every(() => describeRoots(fed).text.length > 10) && /срок/.test(describeRoots(plantIn('pot-small', AUTO, { ...ripe, waterLevel: 60 })).text), 'autoflower has its own advice');

// Лаборатория: автоцвет в тесном горшке созревает в срок, но урожай меньше
const lab = (id, pot) => runLab(findStrain(id), { ...getIdealSetup(findStrain(id)), pot });
const [small, big] = [lab(AUTO, 0), lab(AUTO, 2)];
ok(small.outcome === 'ripe' && Math.abs(small.days / big.days - 1) < 0.08 && small.harvest < big.harvest - 10, 'lab: autoflower', `${small.days.toFixed(0)}/${big.days.toFixed(0)} days, ${small.harvest}/${big.harvest}%`);
const [tight, right] = [lab(VEG, 0), lab(VEG, 1)];
ok(tight.days > right.days * 1.1 && tight.harvest < right.harvest, 'lab: tomato is late in a small pot');

out(bad ? `FAILED ${bad}` : 'ALL OK');
await s.close();
process.exit(bad ? 1 : 0);
