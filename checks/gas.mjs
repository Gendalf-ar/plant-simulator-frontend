// CO₂ набирается постепенно, вентиляция его уносит, а автоматика держит цель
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

const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/gas', logLevel: 'error' });
const L = (p) => s.ssrLoadModule('/src/' + p);
const G = (await L('store/gameStore.ts')).useGameStore, P = (await L('store/plantStore.ts')).usePlantStore;
const D = await L('utils/air.ts'), N = await L('utils/nutrition.ts'), H = await L('utils/hydro.ts'), GC = await L('utils/growthCalculator.ts');
const g = () => G.getState(), pl = () => P.getState().plants[0], init = g();


const A = D;
const { EQUIPMENT_SHOP: E } = await L('config/equipment/index.ts');
const all = Object.values(E).flat();
const set = ({ box = 'box-growbox-medium', vent = null, power = null, co2 = 420, target = 1000, mode = 'auto', sensor = true, hour = 12, old = false, gas = 'co2-cylinder' } = {}) => {
  now = new Date(2026, 5, 10, hour).getTime();
  G.setState(init, true);
  const ids = [box, vent, gas, 'climate-basic', 'sensor-co2'].filter(Boolean);
  G.setState((x) => ({
    season: 'spring', day: 3, climate: { temperature: 24, humidity: 60, co2, at: now }, externalTemperature: 23,
    inventory: [...x.inventory, ...ids.map((id) => ({ id, name: id, type: 'equipment', quantity: 1, equipment: { ...all.find((e) => e.id === id), ...(old && id === gas ? { co2Boost: 200 } : {}) } }))],
    selectedEquipment: { ...x.selectedEquipment, boxId: box, co2GeneratorId: gas, co2Remaining: 100, co2Mode: mode, targetCo2: target, climateControllerId: 'climate-basic', sensorCo2Id: sensor ? 'sensor-co2' : null,
      ...(vent?.startsWith('vex') ? { variableExhaustId: vent, exhaustMode: 'on', exhaustManualSpeed: power } : { exhaustId: vent }) },
  }));
};
const c = () => g().climate.co2;
const run = (seconds, step = 1) => { for (let t = 0; t < seconds; t += step) { now += step * 1000; GC.updatePlants([]); } return c(); };

// Вопрос игрока: было 900, поставил 1000
for (const [name, o] of [['малая вытяжка', { vent: 'vent-exhaust-small' }], ['вытяжка Vario', { vent: 'vexhaust-medium', power: 16 }], ['без вытяжки', {}]]) {
  set({ ...o, co2: 900 }); const line = []; let t = 0;
  for (const s of [1, 5, 10, 20, 40, 60, 120, 240]) { run(s - t); t = s; line.push(Math.round(c())); }
  ok(line[0] < 910 && line[2] < 960 && line[4] > 975 && Math.abs(line[7] - 1000) < 3 && line.every((v, i) => !i || v >= line[i - 1] - 0.5) && Math.max(...line) <= 1001, `900 → 1000, ${name}: плавно, без скачка и перелёта`, line.join(' '));
}
set({ vent: 'vent-exhaust-small', co2: 1000, target: 900 }); { const a = run(5), b = run(600); ok(a > 950 && a < 1000 && Math.abs(b - 900) < 3, 'убавили цель: лишнее выветривается тоже не сразу', `${Math.round(a)}, ${Math.round(b)}`); }
set({ vent: 'vent-exhaust-small', co2: 1000, mode: 'off' }); { const a = run(5), b = run(900); ok(a > 950 && b < 425, 'закрытый баллон: воздух возвращается к обычному', `${Math.round(a)}, ${Math.round(b)}`); }

// Сильная вытяжка не даёт дойти до цели, и игра это знает
const peaks = [0, 30, 60, 100].map((power) => { set({ vent: 'vexhaust-large', power, target: 1400 }); const v = run(1500); return [v, g().climate.gasCeiling]; });
ok(peaks.every(([v], i) => !i || v <= peaks[i - 1][0] + 0.01) && peaks[3][0] < 1300, 'чем сильнее вытяжка, тем ниже потолок', peaks.map(([v]) => Math.round(v)).join(' '));
ok(peaks.every(([v, top]) => Math.abs(v - Math.min(1400, top)) < 4), 'обещанный потолок верен', peaks.map(([, t]) => Math.round(t)).join(' '));

// Обычная цель для канны (950) достижима с любой одной вытяжкой
{ const low = []; for (const v of [...E.ventilations.filter((x) => x.type === 'exhaust'), ...E.variableExhausts]) { set({ vent: v.id, power: 100, target: 950 }); if (run(400) < 940) low.push(`${v.id} ${Math.round(c())}`); } ok(!low.length, 'обычная цель достижима с любой вытяжкой', low.join(', ')); }

// Одинаково при любом шаге времени
for (const o of [{ vent: 'vent-exhaust-small' }, { vent: 'vexhaust-large', power: 100 }, { mode: 'on', vent: 'vent-exhaust-medium' }]) { const r = [1, 5, 30, 60].map((step) => { set(o); return run(60, step); }); ok(Math.max(...r) - Math.min(...r) < 3, 'шаг времени не влияет', r.map(Math.round).join(' ')); }

// Каждый бокс: обычная цель достижима
const lines = [];
for (const box of E.boxes.filter((b) => !b.retired)) { set({ box: box.id, vent: 'vent-exhaust-small', target: 950 }); let t = 0; while (c() < 930 && t < 2400) { run(10); t += 10; } lines.push([box, t]); out('INFO', box.id, box.volume, c() >= 930 ? `${t} с` : `не набрал, ${Math.round(c())}`); }
ok(lines.every(([box, t]) => box.type === 'open' || t <= 900), 'в боксах и теплицах газ набирается за разумное время');
set({ sensor: false, vent: 'vent-exhaust-small' }); ok(Math.abs(run(400) - 650) < 5, 'без датчика не больше 650', Math.round(c()));
set({ vent: 'vent-exhaust-small', hour: 1 }); ok(run(300) < 425 && g().climate.gasCeiling === undefined && g().selectedEquipment.co2Remaining === 100, 'ночью газ закрыт и не тратится');
set({ mode: 'on' }); ok(run(600) === 1500, 'вручную без вытяжки – до предела', c());
{ set({ co2: 900, vent: 'vent-exhaust-small' }); const a = run(10); set({ co2: 900, vent: 'vent-exhaust-small', old: true }); ok(run(10) === a, 'старые баллоны работают так же'); }
{ const s2 = ['co2-bag', 'co2-cylinder', 'co2-station'].map((gas) => { set({ gas, vent: 'vent-exhaust-small' }); return Math.round(run(300)); }); ok(s2.every((v) => Math.abs(v - 1000) < 5), 'пакет, баллон и станция справляются', s2.join(' ')); }

// Подпись называет настоящую причину
{
  const { createRequire } = await import('module'); const R = createRequire(root + '/package.json'), React = R('react'), { renderToStaticMarkup } = R('react-dom/server');
  const { GasNote } = await L('/components/Garden/GasNote.tsx'), base = { ...G.getInitialState() };
  // На сервере компонент читает начальное состояние
  const say = (gear = {}) => { const { climate, selectedEquipment } = g(); Object.assign(G.getInitialState(), { climate, selectedEquipment: { ...selectedEquipment, ...gear } }); const t = renderToStaticMarkup(React.createElement(GasNote, { target: 900 })).replace(/<[^>]+>/g, ''); Object.assign(G.getInitialState(), base); return t; };
  const LAMP = { lightId: 'led-t3', timerId: 'timer-basic', timerOnHour: 6, timerOffHour: 18, lightManualOverride: null };
  const check = (o, gear, want, name) => { set({ vent: 'vent-exhaust-small', target: 900, ...o }); run(3); const t = say(gear); ok(want.test(t) && !/или растения/.test(t), name, t); };
  check({ hour: 20, co2: 420 }, LAMP, /^Лампа выключена: ночью газ не нужен\. Клапан откроется, когда она включится в 6:00\. Сейчас \d+ ppm, цель на день 900\.$/, 'ночь по таймеру');
  check({ hour: 1, co2: 420 }, { lightId: null }, /^Сейчас темно/, 'ночь без лампы');
  check({ hour: 12, co2: 420 }, { ...LAMP, lightManualOverride: 'off' }, /выключена вручную/, 'лампа выключена вручную');
  check({ hour: 12, co2: 420 }, LAMP, /^Газ идёт/, 'днём газ идёт');
  check({ hour: 12, co2: 1400 }, LAMP, /^Газа хватает, клапан закрыт/, 'газа больше цели');
}

out(bad ? `ОШИБОК: ${bad}` : 'всё верно');
await s.close();
process.exit(bad ? 1 : 0);
