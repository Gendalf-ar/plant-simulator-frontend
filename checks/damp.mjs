// Климат-контроль держит влажность: вытяжка крутится сколько нужно, кондиционер сушит сырой воздух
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

const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/damp', logLevel: 'error' });
const L = (p) => s.ssrLoadModule('/src/' + p);
const G = (await L('store/gameStore.ts')).useGameStore, P = (await L('store/plantStore.ts')).usePlantStore;
const D = await L('utils/air.ts'), N = await L('utils/nutrition.ts'), H = await L('utils/hydro.ts'), GC = await L('utils/growthCalculator.ts');
const g = () => G.getState(), pl = () => P.getState().plants[0], init = g();


const A = await L('utils/climateAdvice.ts'), W = await L('utils/weather.ts');
const { EQUIPMENT_SHOP: E } = await L('config/equipment/index.ts');
const all = Object.values(E).flat();
const S2 = { climateControllerId: 'climate-basic', sensorTempId: 'sensor-temp', sensorHumidityId: 'sensor-humidity', sensorCo2Id: 'sensor-co2' };
const MINE = { ...S2, lightId: 'led-t6', variableExhaustId: 'vexhaust-medium', humidifierId: 'humidifier-12l', coolerId: 'cooler-split', heaterId: 'heater-gun', co2GeneratorId: 'co2-cylinder' };
const start = ({ gear = MINE, box = 'box-growbox-medium', n = 4, season = 'autumn', day = 15, hour = 14, humidity = 69, set = {}, strain = 'weed-white-widow' } = {}) => {
  now = new Date(2026, 9, 10, hour).getTime();
  G.setState(init, true);
  const ids = [box, ...Object.values(gear)];
  G.setState((x) => ({ season, day, climate: { temperature: 25, humidity, co2: 900, at: now }, externalTemperature: 24, profile: { ...x.profile, level: 25 },
    inventory: [...x.inventory, ...ids.map((id) => { const e = all.find((i) => i.id === id); if (!e) throw Error('нет ' + id); return { id, name: id, type: 'equipment', quantity: 1, equipment: e }; })],
    selectedEquipment: { ...x.selectedEquipment, ...gear, boxId: box, targetTemperature: 25, targetHumidity: 60, targetCo2: 900, co2Remaining: 200, co2Mode: 'auto', exhaustMode: 'auto', humidifierMode: 'auto', humidifierWater: 12, coolerMode: 'on', heaterMode: 'on', lightManualOverride: 'on', ...set } }));
  plants = Array.from({ length: n }, (_, i) => ({ plantId: 'p' + i, stage: 'flowering', strainId: strain, substrateId: 'substrate-soil-universal', progress: 10, temperature: 25, humidity, co2: 900, light: 800, ph: 6.2, waterLevel: 75, nutrition: 80, nitrogen: 80, phosphorus: 80, potassium: 80, health: 100, diseases: [], pests: {}, photoperiod: 12, plantedAt: now - 1000, lastGrowthUpdate: now, lastWateredAt: now, seedDurationDays: 1, sproutDurationDays: 1, vegDurationDays: 9, floweringDurationDays: 90, fruitingDurationDays: 90, growthDays: 20, isPhotoperiod: false }));
};
let plants = [];
const live = (seconds, step = 5) => { const seen = []; for (let t = 0; t < seconds; t += step) { now += step * 1000; plants = GC.updatePlants(plants).map((p) => ({ ...p, waterLevel: 75, diseases: [], pests: {}, health: 100 })); if (t > seconds / 2) seen.push(g().climate.humidity); } const c = g().climate; return { t: c.temperature, h: c.humidity, co2: c.co2, power: g().selectedEquipment.exhaustCurrentPower, swing: Math.max(...seen) - Math.min(...seen) }; };
const text = (r) => `${r.t.toFixed(1)}° ${r.h.toFixed(0)}% CO₂ ${r.co2.toFixed(0)} вытяжка ${r.power}% размах ${r.swing.toFixed(1)}`;

// Самые сырые дни каждого сезона, приборы как у игрока
for (const season of ['spring', 'summer', 'autumn', 'winter']) {
  const days = { spring: 1, summer: 8, autumn: 15, winter: 22 };
  let wet = days[season]; for (let d = wet; d < days[season] + 7; d++) if (W.getWeather(season, d).humidity > W.getWeather(season, wet).humidity) wet = d;
  for (const box of ['box-growbox-small', 'box-growbox-medium', 'box-growbox-xl']) {
    start({ season, day: wet, box }); const r = live(1500);
    ok(Math.abs(r.h - 60) <= 4 && Math.abs(r.t - 25) <= 2.5 && r.swing < 4, `${season}, ${W.getWeather(season, wet).name}, ${box}: держит 60%`, text(r));
  }
}
start(); { const r = live(300); ok(r.h < 65, 'и доходит до цели за несколько минут', text(r)); }
start({ n: 1 }); { const r = live(1500); ok(Math.abs(r.h - 60) < 5, 'одно растение', text(r)); }
start({ n: 6, strain: 'cucumber-greenhouse', set: { targetHumidity: 80 } }); { const r = live(1500); ok(Math.abs(r.h - 80) < 5, 'высокую цель тоже держит, не пересушивает', text(r)); }
start({ gear: { ...MINE, climateControllerId: 'climate-pro' } }); { const r = live(1500); ok(Math.abs(r.h - 50) < 5, 'PRO держит середину для канны', text(r)); }
start({ n: 0 }); { const r = live(1500); ok(r.h > 52 && r.h < 66, 'пустой бокс', text(r)); }
for (const season of ['summer', 'autumn']) { start({ box: 'box-greenhouse-large', season, day: season === 'summer' ? 9 : 16 }); const r = live(3000); ok(r.h < 67, `теплица, ${season}`, text(r)); }

// Как на видео игрока: простой термометр, большой бокс, цель рядом с комнатной. Вытяжка не мечется
for (const box of ['box-growbox-small', 'box-growbox-xl', 'box-greenhouse-large']) for (const sensors of [{}, { sensorTempId: 'sensor-thermometer-basic', sensorHumidityId: 'sensor-hygrometer-basic' }]) for (const targetTemperature of [22, 24, 24.5, 25, 26]) {
  start({ box, n: 3, season: 'summer', day: 8, gear: { ...MINE, ...sensors }, set: { targetTemperature, targetHumidity: 58 } }); live(600, 1);
  let jump = 0, low = 100, high = 0, before = null, turns = 0, way = 0; const temps = [];
  for (let i = 0; i < 90; i++) { const { power, t } = live(1, 1); temps.push(t); low = Math.min(low, power); high = Math.max(high, power); if (before !== null && power !== before) { jump = Math.max(jump, Math.abs(power - before)); const to = Math.sign(power - before); if (way && to !== way) turns++; way = to; } before = power; }
  ok(jump <= 4 && high - low <= 15 && turns < 20 && Math.max(...temps) - Math.min(...temps) < 0.5, `вытяжка спокойна: ${box}, цель ${targetTemperature}, ${sensors.sensorTempId ?? 'хороший датчик'}`, `${low}–${high}%, шаг ${jump}, разворотов ${turns}, ${Math.min(...temps).toFixed(2)}–${Math.max(...temps).toFixed(2)}°`);
}

// Без кондиционера чудес нет, и совет честный
const { coolerId, ...noCooler } = MINE;
start({ gear: noCooler, day: 15 }); { const r = live(1500); out('INFO без кондиционера', text(r)); const say = A.getAirAdvice('damp', g().selectedEquipment, 24, 28); ok(/кондиционер/.test(say), 'совет – поставить кондиционер', say); }
start({ set: { coolerMode: 'off' } }); ok(/Включите кондиционер/.test((live(30), A.getAirAdvice('damp', g().selectedEquipment, 24, 28))), 'выключен – включить');
start(); live(30); ok(/уже сушит/.test(A.getAirAdvice('damp', g().selectedEquipment, 24, 28)), 'всё работает – подождать');
start({ gear: { variableExhaustId: 'vexhaust-medium' }, set: { exhaustMode: 'on', exhaustManualSpeed: 30 } }); live(30); ok(A.getAirAdvice('damp', g().selectedEquipment, 24, 28) === 'Прибавьте вытяжку', 'вручную – прибавить');

// Вытяжка отвечает на влажность и зря не крутится
{ start({ humidity: 85 }); const a = live(5).power; const b = live(1500); ok(a > b.power, 'сыро – быстрее, дошло до цели – тише', `${a}% → ${b.power}%`); }

out(bad ? `ОШИБОК: ${bad}` : 'всё верно');
await s.close();
process.exit(bad ? 1 : 0);
