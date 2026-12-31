// Отъезд: прогноз сверяется с тем, что на самом деле станет с садом, а отсутствие не вредит
import { pathToFileURL } from 'url';

const root = process.argv[2];
globalThis.window = globalThis;
const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
const out = console.log;
console.log = console.warn = () => {};
const RD = Date;
let now = new RD(2026, 5, 10, 12).getTime();
globalThis.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(now); } };
globalThis.Date.now = () => now;
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/leaving', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const { usePlantStore: P } = await L('/src/store/plantStore.ts');
const { updatePlants } = await L('/src/utils/growthCalculator.ts');
const { chooseSeed, getPlantForecast, getSupplies, getTasks, getTips, TRIPS } = await L('/src/utils/leaving.ts');
const { getYieldFactor } = await L('/src/utils/nutrition.ts');
const { isRipe } = await L('/src/utils/plantNeeds.ts');
const { SEED_STRAINS } = await L('/src/data/seedData.ts');
const { EQUIPMENT_SHOP: E } = await L('/src/config/equipment/index.ts');

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };
const init = G.getInitialState();
const g = () => G.getState();
const p0 = () => P.getState().plants[0];
const good = { waterLevel: 80, nutrition: 90, nitrogen: 90, phosphorus: 90, potassium: 90, temperature: 24, humidity: 60, co2: 420, health: 100 };
const all = Object.values(E).flat();
const setup = (id, over = {}, gear = {}) => {
  now = new RD(2026, 5, 10, 12).getTime();
  G.setState(init, true);
  P.setState({ plants: [] });
  G.setState((x) => ({ season: 'spring', day: 3, climate: { temperature: 24, humidity: 60, co2: 420, at: now }, externalTemperature: 22, profile: { ...x.profile, level: 50, experience: 1e7 },
    inventory: [...x.inventory, { id, type: 'seed', name: id, quantity: 9 }, ...Object.values(gear).filter((v) => typeof v === 'string').flatMap((v) => all.find((i) => i.id === v) ?? []).map((e) => ({ id: e.id, type: 'equipment', name: e.name, quantity: 5, equipment: e }))],
    selectedEquipment: { ...x.selectedEquipment, ...gear } }));
  P.getState().plantSeed(3, id);
  P.setState({ plants: updatePlants(P.getState().plants) });
  P.setState((x) => ({ plants: x.plants.map((p) => ({ ...p, ...good, ...(typeof over === 'function' ? over(p) : over) })) }));
  return p0();
};
/** step – как часто игра считает: 5 секунд с открытой игрой или весь срок разом с закрытой */
const go = (seconds, step = seconds) => { for (let t = 0; t < seconds; t += step) { now += step * 1000; P.setState({ plants: updatePlants(P.getState().plants) }); } return p0(); };
const veg = (p) => ({ growthDays: p.seedDurationDays + p.sproutDurationDays + 1, stage: 'vegetative' });
const near = (a, b, part = 0.03) => Math.abs(a - b) <= Math.max(1, b * part);

// Прогноз против сада: каждый сорт, каждый срок
{
  const wrong = [], levels = [], outcomes = new Set();
  for (const strain of SEED_STRAINS) for (const [i, { minutes: trip }] of TRIPS.entries()) {
    const plant = setup(strain.id, i % 2 ? veg : {}, i > 1 ? { autoFertilizerId: 'auto-fertilizer', autoFertilizerEnabled: true } : {});
    const f = getPlantForecast(plant, trip, g());
    outcomes.add(f.outcome);
    const after = go(trip * 60);
    if (isRipe(after) !== (f.outcome === 'ripens')) wrong.push(`${strain.id} ${trip} ${f.outcome} ${f.minutes}`);
    if (!isRipe(after) && after.stage !== 'seed' && (!near(after.waterLevel, f.water) || !near(Math.min(after.nitrogen, after.nutrition), f.food))) levels.push(`${strain.id} ${trip} ${after.waterLevel}/${f.water} ${after.nitrogen}/${f.food}`);
  }
  ok(!wrong.length, 'созреет или нет – как предсказано', wrong.slice(0, 4).join('; '));
  ok(!levels.length, 'вода и питание к возвращению', levels.slice(0, 4).join('; '));
  ok(outcomes.has('ripens') && outcomes.has('grows'), 'были оба исхода', [...outcomes].join());
}
{
  const off = [];
  for (const id of ['weed-skunk-auto', 'tomato-cherny-prince', 'weed-blue-dream', 'cactus-echeveria', 'strawberry-elizabeth'].filter((x) => SEED_STRAINS.some((q) => q.id === x))) {
    const { minutes } = getPlantForecast(setup(id, veg), 0, g());
    const early = isRipe(go(minutes * 60 * 0.98));
    setup(id, veg);
    if (early || !isRipe(go(minutes * 60 * 1.02))) off.push(id);
  }
  ok(!off.length, 'время до урожая верно до пары процентов', off.join());
}

// Залитые корни: вреда столько же, сколько с открытой игрой. Лечиться потом растение будет уже при игроке
for (const flood of [40, 60, 90]) {
  setup('weed-skunk-auto', (p) => ({ ...veg(p), flood, health: 60 })); let open = 60; for (let i = 0; i < 300; i++) open = Math.min(open, go(5).health);
  setup('weed-skunk-auto', (p) => ({ ...veg(p), flood, health: 60 })); const f = getPlantForecast(p0(), 2880, g()); const closed = go(2880 * 60).health;
  ok((open > 0) === (closed > 0) && Math.abs(open - closed) < 2, `залито ${flood}: закрытая игра не губит`, `открыта ${open.toFixed(0)}, закрыта ${closed.toFixed(0)}`);
  ok((f.outcome === 'dies') === (closed <= 0), `залито ${flood}: прогноз верный`, f.outcome);
}
ok(getPlantForecast(setup('weed-skunk-auto', (p) => ({ ...veg(p), flood: 95, health: 10 })), 480, g()).outcome === 'dies' && go(480 * 60).health <= 0, 'безнадёжному честно говорим');

// Ожидание сбора не портит урожай
{
  const late = (p) => ({ growthDays: p.seedDurationDays + p.sproutDurationDays + p.vegDurationDays + p.floweringDurationDays + p.fruitingDurationDays * 0.8, stage: 'fruiting', feedLog: { days: 20, score: 20, burn: 0, micro: 0 } });
  const crop = (hours) => { setup('weed-skunk-auto', late); return getYieldFactor(go(hours * 3600)); };
  const short = crop(2), long = crop(72);
  ok(Math.abs(short - long) < 0.005 && long > 0.97, 'три дня ожидания урожай не уменьшают', `${short.toFixed(3)} и ${long.toFixed(3)}`);
}

// Дела до отъезда
{
  const tasks = (over, gear) => getTasks([setup('weed-skunk-auto', (p) => ({ ...veg(p), ...over }), gear)], g()).map((t) => t.id);
  ok(tasks({}).length === 0, 'у здорового сада дел нет', tasks({}).join());
  ok(tasks({ waterLevel: 0 }).join() === 'water' && tasks({ nitrogen: 10 }).join() === 'feed' && tasks({ flood: 60 }).join() === 'flood', 'сухое, голодное, залитое');
  ok(tasks({ stage: 'fruiting', progress: 100 }).join() === 'harvest', 'спелое предлагаем собрать');
  ok(getPlantForecast(setup('weed-skunk-auto', (p) => ({ ...veg(p), waterLevel: 0 })), 480, g()).outcome === 'sleeps' && go(480 * 60).stage === 'vegetative', 'спящее не растёт');
  const greenhouse = E.boxes.find((b) => b.type === 'greenhouse').id;
  ok(!tasks({ frozen: true, temperature: 2 }, { boxId: greenhouse }).includes('cold'), 'мороз в теплице без игрока не страшен');
  const slept = getPlantForecast(setup('weed-skunk-auto', (p) => ({ ...veg(p), frozen: true, temperature: 2 }), { boxId: greenhouse }), 4320, g()).outcome;
  ok(slept === 'ripens' && isRipe(go(4320 * 60)), 'и растение в ней вырастет', slept);
}

// Советы
{
  const tips = (id, over, gear, trip = 2880, free = 0) => getTips([setup(id, (p) => ({ ...veg(p), ...over }), gear)], trip, g(), free, true);
  const ids = (...a) => tips(...a).map((t) => t.id);
  const lamp = { lightId: E.lights[0].id, timerId: E.timers[0].id, timerOnHour: 4, timerOffHour: 22 };
  const photo = SEED_STRAINS.find((x) => x.floweringType === 'photoperiod').id;
  setup(photo, veg, lamp);
  ok(getPlantForecast(p0(), 4320, g()).outcome === 'waits-light' && ids(photo, {}, lamp).includes('light') && !isRipe(go(4320 * 60)), 'длинный день не даст зацвести');
  ok(!ids(photo, {}, { ...lamp, timerOnHour: 8, timerOffHour: 20 }).includes('light'), 'короткий день – совета нет');
  ok(ids('weed-skunk-auto', { temperature: 40 }).includes('air') && !ids('weed-skunk-auto', {}).includes('air'), 'про плохой воздух');
  const doser = tips('weed-skunk-auto', {}).find((t) => t.id === 'doser');
  ok(doser && !ids('weed-skunk-auto', {}, { autoFertilizerId: 'auto-fertilizer', autoFertilizerEnabled: true }).includes('doser'), 'про дозатор', doser?.text);
  const harvest = (gear) => { setup('weed-skunk-auto', veg, gear); return getYieldFactor(go(2880 * 60)); };
  const real = harvest({ autoFertilizerId: 'auto-fertilizer', autoFertilizerEnabled: true }) / harvest({}) - 1;
  ok(Math.abs(real * 100 - Number(/(\d+)%/.exec(doser.text)[1])) <= 1.5, 'прибавка от дозатора настоящая', (real * 100).toFixed(1));
  const seeds = SEED_STRAINS.filter((x) => x.floweringType !== 'photoperiod');
  const stock = { inventory: seeds.map((x) => ({ id: x.id, type: 'seed', quantity: 1 })), selectedEquipment: { ...init.selectedEquipment, ...lamp } };
  const picks = TRIPS.map((t) => chooseSeed(t.minutes, stock).growthMinutes);
  ok(picks.every((m, i) => m <= TRIPS[i].minutes) && picks[1] > picks[0], 'на долгий срок советуем медленный сорт', picks.map(Math.round).join());
  ok(chooseSeed(480, { ...stock, inventory: [{ id: photo, type: 'seed', quantity: 1 }] }) === null, 'сорт, который не зацветёт, не советуем');
}

// Запасы: сколько на самом деле пьёт сад с открытой игрой
{
  const water = E.automations.find((a) => a.id === 'auto-water');
  const gear = { autoWaterId: water.id, autoWaterEnabled: true, autoWaterMode: 'sensor', sensorSubstrateId: E.sensors.find((x) => x.type === 'substrate')?.id ?? 'x', autoWaterThreshold: 60, tankWater: 10, tankCapacity: 10 };
  setup('weed-skunk-auto', (p) => ({ growthDays: p.seedDurationDays + p.sproutDurationDays + p.vegDurationDays + 0.1, stage: 'flowering', progress: 5 }), gear);
  const [supply] = getSupplies(P.getState().plants, g());
  const minutes = parseFloat(/на ([\d,]+)/.exec(supply.lasts)[1].replace(',', '.')) * (supply.lasts.includes('ч') ? 60 : 1);
  // Держим растение и воздух на месте, чтобы сравнить один расход
  let poured = 0, last = 10;
  for (let t = 0; t < 7200; t += 5) {
    now += 5000;
    G.setState({ climate: { temperature: 24, humidity: 60, co2: 420, at: now - 5000 } });
    const age = p0().growthDays;
    P.setState({ plants: updatePlants(P.getState().plants).map((p) => ({ ...p, growthDays: age, health: 100 })) });
    const left = g().selectedEquipment.tankWater;
    poured += Math.max(0, last - left); last = left;
    if (left < 2) { G.setState((x) => ({ selectedEquipment: { ...x.selectedEquipment, tankWater: 10 } })); last = 10; }
  }
  ok(near(minutes, 10 / (poured / 120), 0.25), 'воды хватает на столько, на сколько сказано', `${supply.lasts}, на деле ${(10 / (poured / 120)).toFixed(0)} мин`);
  setup('weed-skunk-auto', veg, { ...gear, co2GeneratorId: E.co2Generators[0].id, co2Remaining: 5 });
  go(2880 * 60);
  ok(g().selectedEquipment.tankWater >= 9 && g().selectedEquipment.co2Remaining > 4.9, 'с закрытой игрой запасы целы', `${g().selectedEquipment.tankWater} л, CO₂ ${g().selectedEquipment.co2Remaining.toFixed(2)} ч`);
  ok(getSupplies([], g()).every((x) => x.id === 'co2'), 'без растений воду не считаем');
}
await s.close();
out(bad ? `BAD ${bad}` : 'готово');
process.exit(bad ? 1 : 0);
