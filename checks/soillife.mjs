// Плодородие своих смесей, возврат земли после урожая, компост и микробы
import { pathToFileURL } from 'node:url';

const root = process.argv[2], { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
globalThis.window = globalThis;
const disk = new Map();
globalThis.localStorage = { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) };
const out = console.log;
console.log = console.warn = () => {};
let now = new Date(2026, 5, 10, 12).getTime(), bad = 0;
Date.now = () => now;
const ok = (is, name, info = '') => { if (!is) bad++; out(is ? 'PASS' : 'FAIL', name, info); };
const near = (a, b, e = 0.06) => Math.abs(a - b) < e;

const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/soillife', logLevel: 'error' });
const L = (p) => s.ssrLoadModule('/src/' + p);
const G = (await L('store/gameStore.ts')).useGameStore, P = (await L('store/plantStore.ts')).usePlantStore;
const A = await L('utils/soilLife.ts'), O = await L('utils/soil.ts'), N = await L('utils/nutrition.ts'), GC = await L('utils/growthCalculator.ts'), PN = await L('utils/plantNeeds.ts'), Sync = await L('utils/saveSync.ts'), { getMixLife } = await L('store/soil.ts'), { SOIL_TASTES } = await L('data/soil.ts'), { repairFutureDates } = await L('services/repairDates.ts');
const g = () => G.getState(), pl = () => P.getState().plants[0], init = g();
const MIX = SOIL_TASTES.tomato.recipe;
const reset = (extra = {}) => {
  G.setState(init, true);
  P.setState({ plants: [] });
  G.setState((x) => ({ profile: { ...x.profile, level: 12, experience: 1e6, coins: 1e6 }, inventory: [...x.inventory.filter((i) => i.type !== 'seed' && i.type !== 'fertilizer'), { id: 'tomato-cherry', name: 'x', type: 'seed', quantity: 9 }, { id: 'weed-critical', name: 'x', type: 'seed', quantity: 9 }, { id: 'strawberry-snow-maiden', name: 'x', type: 'seed', quantity: 9 }], ...extra }));
};
const ripe = (o = {}) => P.setState((x) => ({ plants: x.plants.map((p) => ({ ...p, stage: 'fruiting', progress: 100, growthDays: 60, wavesDone: 9, ...o })) }));

// Расчёт
ok(A.getLifeNeed() === 1 && A.getLifeNeed(50) === 1 && near(A.getLifeNeed(100), 0.6) && near(A.getLifeNeed(0), 1.2), 'обычная земля ничего не меняет, живая просит на 40% меньше, пустая на 20% больше');
for (let life = 1, last = A.getLifeNeed(0); life <= 100; life++) { const need = A.getLifeNeed(life); if (need >= last) ok(false, 'чем живее, тем меньше удобрений', life); last = need; }
ok(A.getSoilLoss({ growthDays: 0 }) === 0 && A.getLeaves({ growthDays: 0.5 }, 10) === 0, 'посадил и убрал: ни потери, ни ботвы');
ok(near(A.getSoilLoss({ growthDays: 60, boosters: { organic: 1 } }) * 2, A.getSoilLoss({ growthDays: 60 })), 'биогумус вдвое бережёт землю');
ok(A.getSoilLoss({ growthDays: 60, feedLog: { days: 10, score: 9, burn: 3, micro: 0 } }) === A.getSoilLoss({ growthDays: 60 }) + 8, 'соли обедняют землю');
for (const days of [3, 20, 60, 200]) {
  const loss = A.getSoilLoss({ growthDays: days }), leaves = A.getLeaves({ growthDays: days }, 10), back = A.planCompost({ liters: 10, life: 50 - loss }, leaves, false);
  ok(Math.abs(back.life - 50) < 1, 'ботва возвращает земле столько, сколько взял куст', `${days} дн.: −${loss.toFixed(1)}%, ${leaves} л, стало ${back.life}%`);
}
const half = A.settleCompost({ raw: 2, ready: 0, at: now - 3_600_000 }, now), done = A.settleCompost({ raw: 2, ready: 0, at: 0 }, now);
ok(near(half.ready, 0.5) && near(half.raw, 1.5) && done.ready === 2 && done.raw === 0, 'перепревает по пол-литра в час и само');
ok(A.settleCompost({ raw: 2, ready: 1, at: now + 9e6 }, now).ready === 1, 'часы назад компост не портят');
ok(A.settleCompost({ raw: 9, ready: 39, at: 0 }, now).ready === A.MAX_COMPOST, 'у кучи есть предел');
for (const c of [{ liters: 0, life: 20 }, { liters: 10, life: 100 }]) ok(A.planCompost(c, 9, true) === null, 'компост не тратится зря', JSON.stringify(c));
ok(A.planCompost({ liters: 10, life: 40 }, 0, false) === null && A.planCompost({ liters: 10, life: 95 }, 40, false).liters < 0.5, 'берёт только сколько нужно');

// Посадка, урожай, возврат
reset();
g().mixSoil(O.parseMix(MIX), 30, 'Томатная');
ok(getMixLife(g().mixes[0]) === 50 && A.getStartLife({ l: 5 }) === 65, 'новая смесь обычная, с «Живой землёй» богаче');
const liters = O.getPotLiters(g().selectedEquipment.potId);
ok(P.getState().plantSeed(1, 'tomato-cherry', MIX) && pl().soilLife === 50 && g().mixes[0].liters === 30 - liters, 'посадили в смесь');
ripe();
const loss = A.getSoilLoss(pl()), res = P.getState().harvest(pl().plantId);
ok(res?.soil?.mix?.name === 'Томатная' && g().mixes[0].liters === 30 && near(g().mixes[0].life, 50 - (loss * liters) / 30), 'после урожая земля вернулась и стала беднее', g().mixes[0].life);
ok(res.soil.leaves > 0 && near(g().compost.raw, res.soil.leaves), 'ботва в куче', res.soil.leaves);
now += 24 * 3_600_000;
const coins = g().profile.coins, before = Sync.getFingerprint(g()), was = g().mixes[0].life;
ok(g().feedMix(MIX, false) && g().profile.coins === coins && g().mixes[0].life > was && g().compost.ready < 0.1, 'компост без монет', g().mixes[0].life);
ok(Sync.getFingerprint(g()) !== before, 'сохранение замечает компост');
ok(!g().feedMix(MIX, false) && !g().feedMix('mix-u9-p1', true), 'без компоста и без смеси не кормит');
G.setState({ compost: { raw: 0, ready: 5, at: now }, profile: { ...g().profile, coins: 3 } });
ok(!g().feedMix(MIX, true) && g().compost.ready === 5, 'не хватает монет: компост цел');
G.setState({ profile: { ...g().profile, coins: 1000 } });
const poor = g().mixes[0].life;
ok(g().feedMix(MIX, true) && g().profile.coins < 1000 && near(g().mixes[0].life, Math.min(100, poor + (5 * A.MICROBE_POWER) / 30)), 'с микробами вдвое сильнее и за монеты', g().mixes[0].life);

// Смешивание и старые смеси
reset({ mixes: [{ id: MIX, name: 'Моя', liters: 10, life: 90 }] });
g().mixSoil(O.parseMix(MIX), 10, '');
ok(g().mixes[0].life === 70, 'свежая и старая земля перемешались');
reset({ mixes: [{ id: MIX, name: 'Старая', liters: 20 }] });
ok(P.getState().plantSeed(1, 'tomato-cherry', MIX), 'старая смесь годится');
P.setState({ plants: [{ ...pl(), soilLife: undefined }] });
ripe();
ok(P.getState().harvest(pl().plantId).soil.mix.life < 50 && g().mixes[0].liters === 20, 'растение из прежней версии тоже отдаёт землю');
P.getState().plantSeed(1, 'tomato-cherry', MIX);
g().deleteMix(MIX);
P.getState().removePlant(pl().plantId);
ok(g().mixes.length === 1 && g().mixes[0].liters === liters && g().compost.raw >= 0, 'убранное растение возвращает землю, даже если рецепт удалили');
reset();
P.getState().plantSeed(1, 'strawberry-snow-maiden');
ok(pl().soilLife === undefined, 'обычная земля без плодородия');
ripe({ wavesDone: 0 });
const wave = P.getState().harvest(pl().plantId);
ok(wave.soil === null && g().compost.raw === 0, 'куст остался: земля и ботва ещё в горшке');
ripe();
const plain = P.getState().harvest(pl().plantId);
ok(!plain.soil.mix && plain.soil.leaves > 0 && g().mixes.length === 0, 'из обычной земли только ботва');
G.setState({ compost: { raw: 3, ready: 0, at: now + 9e7 } });
repairFutureDates();
ok(g().compost.at === now, 'дата из будущего исправлена');
{
  const { compost, ...old } = JSON.parse(JSON.stringify({ ...g(), mixes: [{ id: MIX, name: 'x', liters: 9 }] }));
  const mark = Sync.getFingerprint(old);
  localStorage.setItem('game-storage', JSON.stringify({ state: old, version: G.persist.getOptions().version }));
  G.setState(init, true);
  localStorage.setItem('game-storage', JSON.stringify({ state: old, version: G.persist.getOptions().version }));
  await G.persist.rehydrate();
  ok(g().compost?.raw === 0 && Sync.getFingerprint(g()) === mark, 'старое сохранение открывается и не выглядит новым');
}

// Пережог и расход удобрений за целую жизнь куста
const eater = { stage: 'vegetative', strainId: 'weed-critical', substrateId: MIX, waterLevel: 40, nutrition: 50, nitrogen: 50, phosphorus: 50, potassium: 50, salts: 0, micro: 0 };
const common = { npk: N.getFeedPlan(eater), ph: 6.2, micro: 0 };
ok(N.applyWatering({ ...eater, soilLife: 100 }, 0.5, common).salts === 0, 'обычный раствор живую землю не пережигает');
const grow = (life) => {
  reset();
  G.setState((x) => ({ mixes: [{ id: SOIL_TASTES.weed.recipe, name: 'm', liters: 50, life }], selectedEquipment: { ...x.selectedEquipment, tankCapacity: 10, tankWater: 10, tankPH: 6.2 }, inventory: [...x.inventory, ...['veg', 'bloom'].map((k) => ({ id: `fertilizer-${k}-basic`, name: k, type: 'fertilizer', quantity: 3000 }))] }));
  P.getState().plantSeed(1, 'weed-critical', SOIL_TASTES.weed.recipe);
  for (let i = 0; i < 2500 && !PN.isRipe(pl()); i++) {
    now += 30_000;
    G.setState({ climate: { temperature: 24, humidity: 60, co2: 700 } });
    P.setState({ plants: GC.updatePlants(P.getState().plants) });
    if (pl().waterLevel < 50) {
      g().mixTank(P.getState().plants);
      if (g().selectedEquipment.tankWater < 2) g().refillTank();
      P.getState().waterPlant(pl().plantId);
    }
  }
  const used = 6000 - g().inventory.filter((i) => i.type === 'fertilizer').reduce((sum, i) => sum + i.quantity, 0), look = P.getState().estimateHarvest(pl());
  return { used: Math.round(used), quality: look.quality, coins: look.reward.coins, salts: Math.round(pl().salts ?? 0), feed: +look.feeding.toFixed(3), stage: pl().stage };
};
const [dead, usual, alive] = [0, 50, 100].map(grow);
out('INFO', JSON.stringify({ dead, usual, alive }));
ok(alive.used < usual.used * 0.72 && dead.used > usual.used * 1.08 && dead.used < usual.used * 1.35, 'живая земля бережёт удобрения, пустая просит больше', `${dead.used} / ${usual.used} / ${alive.used} мл`);
ok(alive.feed > usual.feed - 0.02 && dead.feed > usual.feed - 0.04 && alive.quality >= usual.quality && alive.quality <= usual.quality + 3, 'растение при этом так же сыто');
ok(alive.salts < 30, 'соли не копятся', alive.salts);

out(bad ? `ОШИБОК: ${bad}` : 'всё верно');
await s.close();
process.exit(bad ? 1 : 0);
