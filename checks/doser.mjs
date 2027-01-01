// Дозатор сам держит ppm и pH: добавляет, разбавляет, меняет старый раствор и говорит, чего не хватает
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

const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/doser', logLevel: 'error' });
const L = (p) => s.ssrLoadModule('/src/' + p);
const G = (await L('store/gameStore.ts')).useGameStore, P = (await L('store/plantStore.ts')).usePlantStore;
const D = await L('utils/doser.ts'), N = await L('utils/nutrition.ts'), H = await L('utils/hydro.ts'), GC = await L('utils/growthCalculator.ts');
const g = () => G.getState(), pl = () => P.getState().plants[0], init = g();


const { EQUIPMENT_SHOP: E } = await L('config/equipment/index.ts');
const ferts = (tier) => E.fertilizers.filter((f) => f.tier === tier).map((f) => ({ id: f.id, name: f.name, type: 'fertilizer', quantity: 5000 }));
const ACID = [{ id: 'ph-up', name: 'x', type: 'phAdjuster', quantity: 5000 }, { id: 'ph-down', name: 'x', type: 'phAdjuster', quantity: 5000 }];
const PRO = { autoTDSMeterId: 'auto-tds-meter-pro', autoPHMeterId: 'auto-ph-meter-pro' }, BASIC = { autoTDSMeterId: 'auto-tds-meter-basic', autoPHMeterId: 'auto-ph-meter-basic' };
const STRAIN = 'weed-white-widow';
const p = (stage = 'vegetative') => ({ plantId: 'a', stage, strainId: STRAIN, substrateId: 'substrate-soil-universal', progress: 10 });
const set = (eq = {}, stock = [...ferts(2), ...ACID]) => {
  G.setState(init, true);
  G.setState((x) => ({ inventory: [...x.inventory.filter((i) => i.type !== 'fertilizer' && i.type !== 'phAdjuster'), ...stock], selectedEquipment: { ...x.selectedEquipment, autoFertilizerId: 'auto-fertilizer', autoFertilizerEnabled: true, autoFertilizerByPlan: true, tankCapacity: 30, tankWater: 30, tankPH: 7.4, tankNPK: { n: 0, p: 0, k: 0 }, ...eq } }));
};
const sol = () => g().getSolution(), ppm = () => N.getPpm(sol().npk), norm = (...stages) => N.getPpm(N.getTankPlan(stages.map(p)));
const used = (type) => 10000 - g().inventory.filter((i) => i.type === type).reduce((a, i) => a + i.quantity, 0);
const state = (...plants) => D.getDoserState(g().selectedEquipment, g().inventory, plants);

// Снимок игрока: 305 ppm при норме 270, оба датчика PRO
set({ ...PRO, targetPH: 6.2, tankWater: 28, tankPH: 6.25, tankNPK: { n: 144, p: 54, k: 108 } });
for (let i = 0; i < 60; i++) g().runDoser([p()]);
ok(Math.abs(ppm() / norm('vegetative') - 1) < 0.05, 'крепкий раствор со снимка разбавлен до нормы', `${Math.round(ppm())} при норме ${Math.round(norm('vegetative'))}`);
ok(Math.abs(sol().ph - 6.2) < 0.15, 'и pH на месте', sol().ph.toFixed(2));

// Любой бак, любые датчики, с любого начала
for (const [name, gear, low, high, phOff] of [['PRO', PRO, 0.96, 1.06, 0.13], ['базовые', BASIC, 0.9, 1.16, 0.31]]) {
  let worst = [9, 0], ph = 0, slow = 0, tiny = 0;
  for (const water of [1, 5, 10, 30, 60]) for (const stage of ['sprout', 'vegetative', 'flowering', 'fruiting']) for (const k of [0, 0.5, 1.4, 3]) for (const start of [4, 6.2, 9]) {
    const plan = N.getTankPlan([p(stage)]);
    set({ ...gear, tankWater: water, tankPH: start, tankNPK: { n: plan.n * k, p: plan.p * k, k: plan.k * k } });
    let n = 0; for (; n < 400; n++) { const a = JSON.stringify(sol()); g().runDoser([p(stage)]); if (a === JSON.stringify(sol())) break; }
    slow = Math.max(slow, n);
    const share = ppm() / norm(stage); worst = [Math.min(worst[0], share), Math.max(worst[1], share)]; ph = Math.max(ph, Math.abs(sol().ph - 6.2));
    const before = JSON.stringify([sol(), g().inventory]); for (let i = 0; i < 20; i++) g().runDoser([p(stage)]); if (before !== JSON.stringify([sol(), g().inventory])) tiny++;
  }
  ok(worst[0] >= low && worst[1] <= high, `${name}: ppm у нормы`, worst.map((v) => v.toFixed(2)).join('–'));
  ok(ph <= phOff, `${name}: pH у цели`, ph.toFixed(2));
  ok(slow < 320 && tiny === 0, `${name}: выравнивает и останавливается, ничего не льёт зря`, `до ${slow} с`);
}

// Только дозатор, без датчиков
set(); for (let i = 0; i < 200; i++) g().runDoser([p()]);
ok(ppm() / norm('vegetative') > 0.8 && ppm() / norm('vegetative') < 0.9 && sol().ph > 6.5, 'без датчиков ppm на глаз, pH не трогает', `${(ppm() / norm('vegetative')).toFixed(2)}, pH ${sol().ph.toFixed(2)}`);
ok(/pH-датчик/.test(state(p())?.text) && state(p()).to.includes('autoPHMeters'), 'и говорит, что нужен pH-датчик');
{ set({ tankNPK: { n: 400, p: 130, k: 260 } }); for (let i = 0; i < 200; i++) g().runDoser([p()]); ok(ppm() / norm('vegetative') < 1.3, 'но крепкий раствор разбавит'); }

// Смена стадии и чужие удобрения
set(PRO); for (let i = 0; i < 200; i++) g().runDoser([p()]); const veg = { ...sol().npk }; for (let i = 0; i < 200; i++) g().runDoser([p('flowering')]);
const bloom = N.getTankPlan([p('flowering')]); ok(N.ELEMENTS.every((el) => Math.abs(sol().npk[el] / bloom[el] - 1) < 0.35), 'в цветении состав новый', JSON.stringify([veg, sol().npk, bloom].map((v) => N.ELEMENTS.map((e) => Math.round(v[e])).join('/'))));
for (const [name, gear] of [['PRO', PRO], ['базовые', BASIC], ['без датчиков', {}]]) for (const only of ferts(2)) for (const stage of ['vegetative', 'flowering']) {
  set(gear, [{ ...only, quantity: 10000 }, ...ACID]); for (let i = 0; i < 300; i++) g().runDoser([p(stage)]); const first = used('fertilizer'); for (let i = 0; i < 300; i++) g().runDoser([p(stage)]);
  if (used('fertilizer') !== first) ok(false, `одно удобрение: ${name}, ${only.id}, ${stage} – льёт без конца`, used('fertilizer') - first);
}
ok(true, 'с одним неподходящим удобрением раствор не меняется по кругу');
set({ ...PRO, autoFertilizerByPlan: false, autoFertilizerTargetN: 100, autoFertilizerTargetP: 50, autoFertilizerTargetK: 80, tankNPK: { n: 300, p: 150, k: 240 } }); for (let i = 0; i < 300; i++) g().runDoser([p()]); ok(Math.abs(ppm() - 230) < 13, 'свои числа тоже держит', Math.round(ppm()));
set({ ...PRO, tankNPK: { n: 50, p: 20, k: 30 } }); g().runDoser([p('seed')]); ok(ppm() === 100, 'для одних семян крепость не меняет');

// Чего не хватает
set(PRO, ACID); ok(state(p()).to === '/shop?category=fertilizers', 'нет удобрений');
set(PRO, ferts(2)); ok(/PH-/.test(state(p()).text), 'нет PH-'); set({ ...PRO, tankPH: 5 }, ferts(2)); ok(/PH\+/.test(state(p()).text), 'нет PH+');
set({ ...PRO, autoFertilizerEnabled: false }); ok(/выключен/.test(state(p()).text), 'выключен'); { const a = JSON.stringify(sol()); g().runDoser([p()]); ok(a === JSON.stringify(sol()), 'выключенный не вмешивается'); }
set({ ...PRO, tankWater: 0 }); g().runDoser([p()]); ok(/пуст/.test(state(p()).text), 'пустой бак'); set({ autoFertilizerId: null }); ok(state(p()) === null, 'без дозатора молчит');
set(PRO); ok(state(p()).isOk, 'всё есть – сам справляется');
set({ autoFertilizerEnabled: false, autoFertilizerId: null }); G.setState((x) => ({ inventory: [...x.inventory, { id: 'auto-fertilizer', name: 'x', type: 'equipment', quantity: 1, equipment: E.automations.find((a) => a.id === 'auto-fertilizer') }] })); g().equipItem('auto-fertilizer', 'auto-fertilizer'); ok(g().selectedEquipment.autoFertilizerId === 'auto-fertilizer' && g().selectedEquipment.autoFertilizerEnabled, 'поставленный дозатор сразу включён');
set(PRO); g().runDoser([p()], 3600); ok(Math.abs(ppm() / norm('vegetative') - 1) < 0.05 && Math.abs(sol().ph - 6.2) < 0.15, 'после отсутствия раствор уже готов', `${Math.round(ppm())}, ${sol().ph.toFixed(2)}`);

// Как на снимке игрока: выключен, удобрений и PH- нет. Называем сразу всё
set({ ...PRO, autoFertilizerEnabled: false, tankPH: 7.4 }, []); { const st = state(p('flowering')); ok(st.isOff && st.more.length === 2 && /удобрени/.test(st.more[0].text) && /PH-/.test(st.more[1].text), 'выключен и пуст – перечисляем всё', JSON.stringify(st.more.map((m) => m.label))); }
set({ ...PRO, tankPH: 7.4 }, []); ok(state(p('flowering')).more.length === 1, 'включён, но без запасов – два пункта');
set({ ...PRO, tankPH: 7.4, autoFertilizerByPlan: false, autoFertilizerTargetN: 90, autoFertilizerTargetP: 110, autoFertilizerTargetK: 165, tankNPK: { n: 115, p: 43, k: 86 } }); for (let i = 0; i < 12; i++) g().runDoser([p('flowering')], 20); g().runDoser([p('flowering')], 3600); { const q = sol().npk; ok(Math.abs(q.n - 90) < 20 && Math.abs(q.p - 110) < 20 && Math.abs(q.k - 165) < 25 && Math.abs(sol().ph - 6.2) < 0.15, 'его числа с запасами выходят', JSON.stringify(q) + sol().ph.toFixed(2)); }
set({ ...PRO, tankPH: 7.4, autoFertilizerByPlan: false, autoFertilizerTargetN: 90, autoFertilizerTargetP: 110, autoFertilizerTargetK: 165, tankNPK: { n: 0, p: 0, k: 0 } }); g().runDoser([p('flowering')], 3600); out('INFO с чистой воды', JSON.stringify(sol().npk));
// pH выравнивается и без удобрений, и с каплей на дне флакона, в обе стороны и в большом баке
for (const [name, stock] of [['без удобрений', []], ['с каплей удобрения', ferts(2).map((f) => ({ ...f, quantity: 0.4 }))]]) for (const tankPH of [7.4, 4.8]) for (const liters of [10, 60]) {
  set({ ...PRO, tankPH, tankCapacity: liters, tankWater: liters, tankNPK: { n: 115, p: 43, k: 86 } }, [...stock, ...ACID]); for (let i = 0; i < 120; i++) g().runDoser([p('flowering')]);
  ok(Math.abs(sol().ph - 6.2) < 0.15, `pH ${tankPH} ${name}, ${liters} л`, sol().ph.toFixed(2));
}
// Дозатор берёт только отмеченные удобрения
{ const left = () => Object.fromEntries(g().inventory.filter((i) => i.type === 'fertilizer').map((i) => [i.id, i.quantity]));
  const all = [...ferts(1), ...ferts(2), ...ferts(3), ...ACID], only = ['fertilizer-veg-basic', 'fertilizer-bloom-basic'];
  const full = { ...PRO, tankPH: 7.4, tankNPK: { n: 0, p: 0, k: 0 } };
  set(full, all); g().runDoser([p()], 3600); ok(Object.entries(left()).some(([id, ml]) => !only.includes(id) && ml < 5000), 'любые – берёт и улучшенные');
  set(full, all); g().setAutoFertilizerPicks(only); g().runDoser([p()], 3600);
  ok(Object.entries(left()).every(([id, ml]) => only.includes(id) || ml === 5000) && Object.values(left()).some((ml) => ml < 5000) && Math.abs(ppm() / norm('vegetative') - 1) < 0.07 && state(p()).isOk, 'берёт только отмеченные и держит норму', `${Math.round(ppm())}`);
  set(full, [...ferts(2), ...ACID]); g().setAutoFertilizerPicks(only); g().runDoser([p()], 3600); ok(ppm() === 0 && Math.abs(sol().ph - 6.2) < 0.15 && /Выбранные/.test(state(p()).text), 'отмеченные кончились: чужое не берёт, pH правит', state(p()).text);
  set(full, all); g().setAutoFertilizerPicks([]); g().runDoser([p()], 3600); ok(ppm() === 0 && !state(p()).isOk, 'ничего не отмечено – не кормит');
  set(full, ACID); g().setAutoFertilizerPicks(only); ok(/category=fertilizers/.test(state(p()).to), 'нет никаких – в магазин');
  set(full, all); g().setAutoFertilizerPicks(only); g().setAutoFertilizerPicks(undefined); g().runDoser([p()], 3600); ok(ppm() > 0, 'снова любые');
  const K = await L('utils/gearKit.ts'); set(full, all); g().setAutoFertilizerPicks(only); const kit = K.readKit(g().selectedEquipment); ok(JSON.stringify(kit.settings.autoFertilizerPicks) === JSON.stringify(only), 'набор приборов помнит выбор'); }
// Раствор меняется плавно: ни одного прыжка, и скорость не зависит от бака
for (const liters of [5, 30, 120]) for (const [name, eq] of [['снизу', { tankPH: 7.4, tankNPK: { n: 50, p: 17, k: 33 } }], ['сверху', { tankPH: 5, tankNPK: { n: 180, p: 60, k: 120 } }]]) {
  set({ ...PRO, ...eq, tankCapacity: liters, tankWater: liters }); let jump = 0, jumpPh = 0, done = 0;
  for (let i = 1; i <= 300; i++) { const a = ppm(), h = sol().ph; g().runDoser([p()]); jump = Math.max(jump, Math.abs(ppm() - a)); jumpPh = Math.max(jumpPh, Math.abs(sol().ph - h)); if (ppm() !== a || sol().ph !== h) done = i; }
  ok(jump <= 6 && jumpPh <= 0.06 && done >= 30 && done <= 200 && Math.abs(sol().ph - 6.2) < 0.06 && Math.abs(ppm() / norm('vegetative') - 1) < 0.05, `плавно ${name}, ${liters} л`, `за ${done} с, шаг ${jump.toFixed(1)} ppm и ${jumpPh.toFixed(3)} pH, итог ${Math.round(ppm())} и ${sol().ph.toFixed(2)}`);
}
set({ ...PRO, tankPH: 7.4, tankNPK: { n: 105, p: 35, k: 70 } }); { const a = state(p()).text; for (let i = 0; i < 20; i++) g().runDoser([p()]); const b = sol().ph; for (let i = 0; i < 200; i++) g().runDoser([p()]); ok(/опускает pH/.test(a) && b < 7.2 && b > 6.8 && /держит/.test(state(p()).text), 'подпись говорит, чем занят', `${a} через 20 с ${b.toFixed(2)}`); }
// Новая стадия: состав переходит плавно, бак ни разу не пустеет
set(PRO); for (let i = 0; i < 300; i++) g().runDoser([p()]); { let low = 999, jump = 0, done = 0; const aim = N.getTankPlan([p('flowering')]), spent = used('fertilizer'); for (let i = 1; i <= 400; i++) { const a = ppm(); g().runDoser([p('flowering')]); low = Math.min(low, ppm()); jump = Math.max(jump, Math.abs(ppm() - a)); if (!done && N.ELEMENTS.every((el) => Math.abs(sol().npk[el] / aim[el] - 1) < 0.2)) done = i; }
  ok(low > norm('vegetative') * 0.85 && jump < 12 && done > 20 && done < 250, 'смена стадии плавная', `не ниже ${Math.round(low)} ppm, шаг ${jump.toFixed(1)}, за ${done} с, вышло ${N.ELEMENTS.map((el) => Math.round(sol().npk[el])).join('/')} из ${N.ELEMENTS.map((el) => Math.round(aim[el])).join('/')}, ушло ${Math.round(used('fertilizer') - spent)} мл`); }
// Сад считается на всех экранах: дозатор и климат не замирают, пока открыты настройки
{ const fs = await import('node:fs'), read = (f) => fs.readFileSync(root + '/src/' + f, 'utf8'); ok(/const GameClock[^]*usePlantGrowth\(\)[^]*function App/.test(read('App.tsx')) && !/usePlantGrowth/.test(read('pages/Garden.tsx')), 'сад живёт на всех экранах'); }
// Старое сохранение: включаем один раз, потом слушаемся игрока
{ const merge = G.persist.getOptions().merge, eq = { ...init.selectedEquipment, autoFertilizerId: 'auto-fertilizer', autoFertilizerEnabled: false };
  const kit = { id: 'k', gear: { autoFertilizerId: 'auto-fertilizer' }, settings: { autoFertilizerEnabled: false } };
  const { doserChecked, ...old } = init;
  const first = merge({ ...old, selectedEquipment: eq, gearKits: [kit], parkedGarden: { selectedEquipment: eq } }, init);
  ok(first.selectedEquipment.autoFertilizerEnabled && first.parkedGarden.selectedEquipment.autoFertilizerEnabled && first.gearKits[0].settings.autoFertilizerEnabled && first.doserChecked, 'старое сохранение: дозатор включился');
  ok(!merge({ ...first, selectedEquipment: eq }, init).selectedEquipment.autoFertilizerEnabled, 'выключил сам – остаётся выключенным');
  ok(!merge({ ...old, selectedEquipment: { ...eq, autoFertilizerId: null } }, init).selectedEquipment.autoFertilizerEnabled, 'без дозатора ничего не меняется'); }

// Целая жизнь в гидропонике без единого нажатия
const system = E.hydroSystems.at(-1);
for (const [name, gear] of [['PRO', PRO], ['базовые', BASIC]]) {
  set({ ...gear, potId: system.id, tankCapacity: 60, tankWater: 60 });
  G.setState((x) => ({ climate: { temperature: 24, humidity: 60, co2: 800, at: now }, lastSyncTime: now / 1000 }));
  P.setState({ plants: [] });
  const base = { ...p('sprout'), plantId: 'h', potId: system.id, substrateId: system.hydro.parts[0], temperature: 24, humidity: 60, co2: 800, light: 800, ph: 6.2, waterLevel: 90, nutrition: 80, nitrogen: 80, phosphorus: 80, potassium: 80, health: 100, diseases: [], pests: {}, photoperiod: 12, plantedAt: now - 1000, lastGrowthUpdate: now, lastWateredAt: now, lastFertilizedAt: now, seedDurationDays: 0.1, sproutDurationDays: 2, vegDurationDays: 4, floweringDurationDays: 4, fruitingDurationDays: 4, growthDays: 0.2, isPhotoperiod: false };
  let plants = [base], badTime = 0, all = 0, refills = 0, low = 99; const stages = new Set();
  for (let i = 0; i < 4200 && !(plants[0].stage === 'fruiting' && plants[0].progress >= 100); i++) {
    now += 1000; plants = GC.updatePlants(plants); const a = plants[0]; stages.add(a.stage); if (i < 60) continue;
    if (g().selectedEquipment.tankWater < 12) { g().refillTank(); refills++; }
    all++; low = Math.min(low, a.nitrogen, a.phosphorus, a.potassium); if (H.getHydroFit(system, a, sol()).trouble) badTime++;
  }
  ok(stages.size >= 4 && badTime / all < 0.02, `${name}: вся жизнь без ручных кнопок`, `раствор не подходил ${((badTime / all) * 100).toFixed(1)}% времени, стадий ${stages.size}, доливов ${refills}, питание не ниже ${Math.round(low)}, удобрений ${Math.round(used('fertilizer'))} мл`);
}

out(bad ? `ОШИБОК: ${bad}` : 'всё верно');
await s.close();
process.exit(bad ? 1 : 0);
