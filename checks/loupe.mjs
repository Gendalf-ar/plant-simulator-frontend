// Лупа: лучший момент сбора, ранний сбор и то, что пропустивший ничего не теряет
import { pathToFileURL } from 'url';

const root = process.argv[2];
globalThis.window = globalThis;
const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
const out = console.log;
console.log = console.warn = () => {};
let now = 1.8e12;
Date.now = () => now;
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/loupe', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const { usePlantStore: P } = await L('/src/store/plantStore.ts');
const { EARLIEST, getGrains, getRipeness, GRAINS } = await L('/src/utils/ripeness.ts');
const { describeRipeness, describeTiming, getGrainNames } = await L('/src/utils/ripenessText.ts');
const { getLifeStage } = await L('/src/utils/lifeStage.ts');
const { findStrain } = await L('/src/config/seeds/registry.ts');
const { SEED_STRAINS } = await L('/src/data/seedData.ts');
const { startNextWave } = await L('/src/utils/waves.ts');

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };
const plant = (id, over = {}) => ({ plantId: 'p-' + id, stage: 'fruiting', health: 100, progress: 100, fruitingDurationDays: 20, ...over });
/** Кусты в день x от полной спелости */
const at = (id, x, total = 20) => plant(id, x < 0 ? { progress: 100 * (1 + x / total), fruitingDurationDays: total } : { ripeDays: x, fruitingDurationDays: total });

// Сами правила: 60 кустов, все сроки, долгие и быстрые сорта
const peaks = [];
let never = true, bounded = true, tailed = true, reached = true, smooth = true, honest = true;
for (const total of [0.7, 3, 20, 70]) for (let i = 0; i < 60; i++) {
  let best = 0, bestDay = null, last = null;
  for (let k = -25; k <= 200; k += 0.5) {
    const x = (k / 100) * total, r = getRipeness(at(i, x, total)), full = getGrains(r).filter((g) => g === 'full').length;
    if (x >= 0 && (r.crop < 1 || r.quality !== 1)) never = false;
    if (r.crop > 1.0601 || r.crop < 0.6 || r.quality > 1 || r.quality < 0.6) bounded = false;
    if (last && Math.abs(r.crop - last.crop) > 0.045) smooth = false;
    if (r.phase === 'best' && full !== GRAINS) honest = false;
    if (r.crop > best) { best = r.crop; bestDay = x; }
    last = r;
  }
  if (getRipeness(at(i, 1000, total)).crop !== 1) tailed = false;
  if (best < 1.0599 && total > 1) reached = false;
  if (total === 20) peaks.push(bestDay / total);
}
ok(never, 'спелое никогда не хуже обычного');
ok(bounded, 'прибавка не больше 6%');
ok(tailed, 'кто не успел, получает обычный урожай');
ok(reached, 'лучший момент есть у каждого куста');
ok(smooth, 'без скачков');
ok(honest, 'в лучший момент все зёрна полные');
ok(peaks.some((p) => p < -0.05) && peaks.some((p) => p > 0.02), 'у кустов разный срок', `${Math.min(...peaks).toFixed(2)}…${Math.max(...peaks).toFixed(2)}`);
const share = (x) => getGrains(getRipeness(at(5, x))).filter((g) => g === 'full').length;
ok(share(-5) < share(-3) && share(-3) < GRAINS && share(3) > share(6) && share(30) === 0, 'полных зёрен прибывает, потом убывает', [-5, -3, 0, 3, 6, 30].map(share).join(' '));
ok(getRipeness(plant('old')).crop === 1, 'урожай из старого сохранения обычный');

// Настоящий рост: ожидание считается, отсутствие не вредит
const strain = findStrain('weed-skunk-auto');
const base = { plantId: 'g', isPhotoperiod: false, seedDurationDays: strain.seedDurationDays, sproutDurationDays: strain.sproutDurationDays, vegDurationDays: strain.autoflowerTransitionDays, floweringDurationDays: strain.floweringDurationDays, fruitingDurationDays: strain.fruitingDurationDays, floweringTriggerDay: null, stage: 'fruiting' };
const end = base.seedDurationDays + base.sproutDurationDays + base.vegDurationDays + base.floweringDurationDays + base.fruitingDurationDays;
const life = (age) => getLifeStage(base, strain, age, false);
ok(life(end - 1).ripeDays === undefined && life(end - 1).progress < 100 && Math.abs(life(end + 3).ripeDays - 3) < 1e-9 && life(end + 3).progress === 100, 'дни после спелости считаются');

// Сбор
G.setState((st) => ({ profile: { ...st.profile, level: 10 }, orders: [], season: 'winter' }));
const setPlant = (id, over) => {
  const st = findStrain(id);
  G.getState().addSeed(id);
  P.setState({ plants: [] });
  P.getState().plantSeed(1, id);
  P.setState((x) => ({ plants: x.plants.map((p) => ({ ...p, stage: 'fruiting', health: 100, progress: 100, nitrogen: 90, phosphorus: 90, potassium: 90, temperature: 24, humidity: 60, co2: 900, fruitingDurationDays: st.fruitingDurationDays, ...over })) }));
  return P.getState().plants[0];
};
const pre = (id, over) => { const p = setPlant(id, over); return P.getState().previewHarvest(p.plantId); };
const T = 'tomato-cherny-prince';
ok(pre(T, { progress: EARLIEST - 1 }) === null && pre(T, { stage: 'flowering', progress: 99 }) === null && pre(T, { health: 0 }) === null, 'слишком рано не снять');
const normal = pre(T, { plantId: 'x1' }), early = pre(T, { plantId: 'x1', progress: 80 });
ok(early.reward.coins < normal.reward.coins * 0.95 && early.quality < normal.quality && early.reward.exp < normal.reward.exp, 'рано – меньше монет, опыта и качества', `${early.reward.coins} из ${normal.reward.coins}`);
const total = findStrain(T).fruitingDurationDays;
const days = Array.from({ length: 60 }, (_, i) => pre(T, { plantId: 'x1', ripeDays: (i / 100) * total }).reward.coins / normal.reward.coins);
ok(Math.max(...days) > 1.03 && Math.max(...days) < 1.065 && Math.min(...days) >= 0.999, 'в свой момент дороже', Math.max(...days).toFixed(3));
let p = setPlant(T, { plantId: 'x1', progress: 80 });
const shown = P.getState().previewHarvest('x1'), coins = G.getState().profile.coins, res = P.getState().harvest('x1');
ok(res && G.getState().profile.coins === coins + shown.reward.coins && res.quality === shown.quality && res.report.quality === res.quality, 'дали столько, сколько показали');
ok(res.report.lines.some((l) => l.key === 'early' && l.points < 0) && describeTiming(res.ripeness).startsWith('Сняли раньше'), 'в разборе сказано, что сняли рано');
ok(P.getState().harvest('x1') === null, 'второй раз не собрать');
const wave = startNextWave({ ...setPlant('strawberry-elizabeth', { plantId: 'w', ripeDays: 4 }) });
ok(wave.ripeDays === undefined && getRipeness({ ...wave, stage: 'fruiting', progress: 100, ripeDays: 0 }).shift !== getRipeness({ ...wave, wavesDone: 0, stage: 'fruiting', progress: 100, ripeDays: 0 }).shift, 'у следующего сбора свой срок');

// Тексты: чем лучше знаком сорт, тем больше подсказок
const r = getRipeness(at(5, -4)), g = getGrains(r);
ok([0, 1, 2, 3].map((step) => describeRipeness(r, g, step, 1).length).join() === '0,1,2,3', 'знания открывают подсказки');
ok(describeRipeness(r, g, 3, 0).length === 2, 'спящему времени не обещаем');
ok(SEED_STRAINS.every((x) => Object.keys(getGrainNames(x.category).samples).length === 3), 'названия есть для всех культур');
await s.close();
out(bad ? `BAD ${bad}` : 'готово');
process.exit(bad ? 1 : 0);
