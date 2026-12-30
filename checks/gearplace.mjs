// Приборы в саду: стоят по местам, не наезжают друг на друга, все нажимаются
import { createRequire } from 'module';
import { pathToFileURL } from 'url';

const root = process.argv[2];
globalThis.window = globalThis;
const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
const out = console.log;
console.log = console.warn = () => {};
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/gearplace', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const Scene = (await L('/src/components/Garden/GardenScene.tsx')).default;
const { getHangingGear, getBenchCells } = await L('/src/utils/gearLayout.ts');
const R = createRequire(root + '/package.json');
const React = R('react');
const { renderToStaticMarkup } = R('react-dom/server');

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };

const GEAR = {
  lightId: 'led-t7', exhaustId: 'vent-exhaust-medium', filterId: 'filter-carbon-800', fanId: 'vent-fan-medium', timerId: 'timer-basic',
  sensorTempId: 'sensor-temp', sensorHumidityId: 'sensor-humidity', sensorCo2Id: 'sensor-co2', coolerId: 'cooler-split', heaterId: 'heater-gun',
  humidifierId: 'humidifier-3l', co2GeneratorId: 'co2-station', autoWaterId: 'auto-water-mains', autoFertilizerId: 'auto-fertilizer',
};
const LABELS = ['Лампа', 'Вытяжка', 'Угольный фильтр', 'Вентилятор', 'Датчики', 'Датчик CO₂', 'Таймер', 'Кондиционер', 'Обогреватель', 'Увлажнитель', 'Бак', 'Углекислый газ'];
const start = G.getInitialState().selectedEquipment;
const draw = (boxId, gear, props = {}, season = 'summer') => {
  G.setState({ selectedEquipment: { ...start, ...gear, boxId }, season });
  // Магазин на сервере отдаёт начальное состояние, поэтому сад передаётся как гостевой
  const { selectedEquipment, decor, climate, inventory, day } = G.getState();
  const visit = { selectedEquipment, decor, climate, inventory, season, day, plants: [], names: {} };
  return renderToStaticMarkup(React.createElement(Scene, { onPlantClick() {}, onNeed() {}, onGear() {}, visit, ...props }));
};
const getHits = (html) => [...html.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*aria-label="([^"]+): настройки"/g)]
  .map(([, x, y, w, h, label]) => ({ x: +x, y: +y, w: +w, h: +h, label }));
const full = { full: { top: 80, bottom: 90 } };

for (const [name, boxId, season] of [['бокс', 'box-growbox-medium'], ['теплица', 'box-greenhouse-small'], ['оранжерея', 'box-greenhouse-orangery'], ['открытый грунт', 'box-open'], ['зимовка у окна', 'box-open', 'winter']]) {
  const html = draw(boxId, GEAR, full, season);
  const hits = getHits(html);
  ok(LABELS.every((l) => hits.some((h) => h.label === l)), `${name}: все приборы нажимаются`, LABELS.filter((l) => !hits.some((h) => h.label === l)).join());
  // Допуск: область нажатия чуть больше прибора
  const clash = hits.flatMap((a, i) => hits.slice(i + 1).filter((b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 12 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 12).map((b) => `${a.label}/${b.label}`));
  ok(clash.length === 0, `${name}: приборы не наезжают друг на друга`, clash.join());
  ok(hits.every((h) => h.x >= 0 && h.x + h.w <= 400), `${name}: ничего не обрезано краем`);
  ok(!/NaN|undefined/.test(html), `${name}: картинка без ошибок`);
  ok(!html.includes('scene/cooler.webp'), `${name}: кондиционера внутри нет`);
  const lamp = hits.find((h) => h.label === 'Лампа');
  const cooler = hits.find((h) => h.label === 'Кондиционер');
  ok(cooler.y > lamp.y + 200, `${name}: кондиционер стоит в тумбе`);
}

for (const isGable of [false, true]) {
  const spots = getHangingGear({ left: 24, right: 376, beam: 100, isGable });
  ok(Object.values(spots).every((p) => p.x > 24 && p.x < 376), 'приборы внутри стен');
}
const cells = getBenchCells(14, 386);
ok(cells.every((c, i) => i === 0 || Math.abs(c.x - cells[i - 1].x - cells[i - 1].width) < 1e-6), 'места в тумбе идут подряд');

ok(draw('box-open', { lightId: 'led-t4' }, full).includes('stroke="#343c52" stroke-width="6.4"'), 'на грунте лампа висит на раме');
ok(draw('box-open', { lightId: 'led-t4' }).includes('stroke="#343c52" stroke-width="4.6"'), 'и на маленькой картинке тоже');
ok(!draw('box-open', {}, full).includes('stroke="#343c52" stroke-width="6.4"'), 'без лампы рамы нет');
ok(getHits(draw('box-growbox-medium', { lightId: 'led-t4' }, full)).length === 1, 'без приборов тумбы нет');
ok(getHits(draw('box-growbox-medium', GEAR)).length === LABELS.length, 'маленькая картинка показывает все приборы');
out(bad ? `FAILED ${bad}` : 'ALL OK');
await s.close();
process.exit(bad ? 1 : 0);
