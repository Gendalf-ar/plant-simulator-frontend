// Большая непогода: расписание, укрытия, влияние на растения, закалка и итог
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

const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/storm', logLevel: 'error' });
const L = (p) => s.ssrLoadModule('/src/' + p);
const G = (await L('store/gameStore.ts')).useGameStore, P = (await L('store/plantStore.ts')).usePlantStore;
const S = await L('utils/storm.ts'), { runStorm } = await L('services/storm.ts'), Q = await L('utils/qualityCalculator.ts'), { getStormReminders } = await L('utils/reminders.ts'), T = await L('utils/todo.ts'), GC = await L('utils/growthCalculator.ts');
const g = () => G.getState(), pl = () => P.getState().plants[0], init = g();

const KINDS = ['frost', 'heat', 'rain', 'wind'], MIN = 60_000;
const reset = (o = {}, box = 'box-open') => {
  G.setState(init, true);
  P.setState({ plants: [] });
  G.setState((x) => ({ season: 'spring', day: 1, lastSyncTime: now / 1000, profile: { ...x.profile, level: 12, experience: 1e6, coins: 1e5 }, selectedEquipment: { ...x.selectedEquipment, boxId: box }, inventory: [...x.inventory.filter((i) => i.type !== 'seed'), { id: 'tomato-cherry', name: 'x', type: 'seed', quantity: 9 }], ...o }));
};
const plant = (o = {}) => { if (!P.getState().plantSeed(1, 'tomato-cherry')) throw Error('не сажается'); P.setState((x) => ({ plants: x.plants.map((p) => ({ ...p, stage: 'vegetative', seedDurationDays: 1, sproutDurationDays: 1, vegDurationDays: 60, floweringDurationDays: 9, fruitingDurationDays: 9, growthDays: 10, isPhotoperiod: false, plantedAt: now - 9e6, ...o })) })); };
const storm = (kind, o = {}) => G.setState({ storm: { kind, at: now, until: now + S.STORM_MINUTES * MIN, done: [], ...o }, stormDay: '9999' });
const tick = (seconds) => { now += seconds * 1000; P.setState({ plants: GC.updatePlants(P.getState().plants) }); runStorm(); };
const live = (minutes = S.STORM_MINUTES, feed = true) => { for (let i = 0; i < (minutes * 60) / 20; i++) { tick(20); if (feed) P.setState((x) => ({ plants: x.plants.map((p) => ({ ...p, nutrition: 90, nitrogen: 90, phosphorus: 90, potassium: 90 })) })); } };

// Расписание
{
  const late = [], wrong = [], hours = new Set(); let none = 0, all = 0;
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  for (let i = 0; i < 2000; i++) {
    const t = new Date(2026, 5, 1 + (i % 28), 6 + (i % 15), (i * 7) % 60).getTime(), day = 1 + (i * 13) % 500, calendar = { day, season: seasons[Math.floor(day / 7) % 4], lastSyncTime: t / 1000 - (i % 300) };
    const ground = i % 2 ? 'open' : 'glass', s = S.planStorm(calendar, ground, t);
    all++;
    if (!s) { none++; continue; }
    hours.add(new Date(s.at).getHours());
    if (s.at - t < 40 * MIN || new Date(s.at).getHours() >= 23 || new Date(s.at).getHours() < 10) late.push(new Date(s.at).toString());
    const at = Math.floor((s.at / 1000 - calendar.lastSyncTime) / 300) + day, end = Math.floor((s.until / 1000 - calendar.lastSyncTime) / 300) + day, season = seasons[Math.floor(at / 7) % 4];
    const fits = { spring: 'frost rain wind', summer: 'heat rain wind', autumn: 'frost rain wind', winter: '' }[season].split(' ').includes(s.kind);
    if (!fits || Math.floor(at / 7) !== Math.floor(end / 7) || !S.isThreat(s.kind, ground)) wrong.push(`${season} ${s.kind} ${ground}`);
  }
  ok(!late.length, 'о непогоде известно хотя бы за 40 минут, ночью её нет', late[0] ?? [...hours].sort((a, b) => a - b).join());
  ok(!wrong.length, 'непогода подходит сезону и умещается в него', wrong.slice(0, 3).join('; '));
  ok(none / all < 0.15, 'почти каждый день непогода есть', `без неё ${Math.round((none / all) * 100)}%`);
}
reset({ profile: { ...init.profile, level: 4 } }); runStorm(); ok(!g().storm && !g().stormDay, 'до 5 уровня непогоды нет');
reset({}, 'box-growbox-small'); runStorm(); ok(!g().storm && !g().stormDay, 'в боксе непогоды нет');
reset(); runStorm(); const first = g().storm; runStorm(); ok(!!first && g().storm === first && !!g().stormDay, 'назначается один раз');
G.setState({ storm: null }); runStorm(); ok(!g().storm, 'второй непогоды в тот же день нет'); now += 24 * 3600 * 1000; runStorm(); ok(!!g().storm, 'завтра – новая');

// Защита
reset(); plant();
const ex = (kind, done = [], p = {}, box = 'box-open', gear = {}) => S.getExposure({ kind, done }, { ...pl(), waterLevel: kind === 'rain' ? 80 : 40, ...p }, { boxId: box, ...gear });
for (const k of KINDS) { const full = { frost: ['cover'], heat: ['net', 'mulch'], rain: ['canopy'], wind: ['stakes'] }[k]; ok(ex(k) === 1 && ex(k, full) <= S.SAFE_BELOW && ex(k, [], {}, 'box-growbox-small') === 0, `${k}: без защиты опасно, с защитой нет, бокс не замечает`, ex(k, full)); ok(ex(k, [], { stage: 'seed' }) === 0 && ex(k, [], { health: 0 }) === 0 && ex(k, [], { stage: 'fruiting', progress: 100 }) === 0, `${k}: семя, погибшее и спелое не страдают`); }
ok(ex('heat', ['net'], { waterLevel: 70 }) < 0.01 && ex('rain', ['mulch'], { waterLevel: 40 }) <= 0.35 && ex('frost', ['mulch']) > 0.35, 'полив перед жарой и сухая земля перед ливнем помогают');
ok(ex('wind', [], { stage: 'sprout' }) === 0 && ex('wind', [], { training: { tied: true, crop: 6 } }) === 0, 'росток и подвязанный куст ветра не боятся');
const GH = 'box-greenhouse-small';
ok(ex('wind', [], {}, GH) === 0 && ex('rain', [], {}, GH) === 0 && ex('frost', [], {}, GH) === 0.6 && ex('frost', [], {}, GH, { heaterId: 'h' }) === 0 && ex('heat', [], {}, GH, { exhaustId: 'e' }) === 0 && ex('frost', [], {}, GH, { heaterId: 'h', heaterMode: 'off' }) === 0.6, 'теплица: ветер и ливень не страшны, от мороза и жары спасают приборы');
ok(ex('frost', [], { storms: { hard: 2 } }) === 0.5, 'закалённому вдвое легче');

// Покупка и подготовка
reset(); plant(); storm('frost', { at: now + 60 * MIN, until: now + 85 * MIN });
const c0 = g().profile.coins;
ok(!g().useShelter('cover', 1) && g().buyShelter('cover') && !g().buyShelter('cover') && g().profile.coins === c0 - S.SHELTERS.cover.price, 'укрытие покупают один раз');
ok(g().useShelter('cover', 1) && !g().useShelter('cover', 1) && g().storm.done.join() === 'cover', 'и ставят один раз');
ok(!g().buyShelter('mulch') && g().useShelter('mulch', 2) && g().profile.coins === c0 - S.SHELTERS.cover.price - 30, 'солома за монеты');
storm('heat', { at: now + 60 * MIN, until: now + 85 * MIN }); G.setState({ compost: { raw: 0.45, ready: 0, at: now } });
const c1 = g().profile.coins; ok(g().useShelter('mulch', 2) && g().profile.coins === c1 - 8 && g().compost.raw < 0.01, 'сначала ботва, потом солома', c1 - g().profile.coins);
storm('rain'); G.setState({ profile: { ...g().profile, coins: 3 }, compost: { raw: 0, ready: 0, at: now } }); ok(!g().useShelter('mulch', 2) && !g().buyShelter('canopy') && g().profile.coins === 3, 'в долг не дают');
G.setState({ stormAlert: true }); storm('rain', { at: now + 60 * MIN, until: now + 85 * MIN });
const mail = getStormReminders(g(), P.getState().plants); ok(mail.length === 1 && mail[0].at === now + 30 * MIN && mail[0].storm === 'rain', 'бот предупредит за полчаса');
ok(T.getTodo(g(), P.getState().plants, [], now).some((t) => t.id === 'storm'), 'в делах есть подготовка');
storm('rain', { at: now + 60 * MIN, until: now + 85 * MIN, done: ['canopy', 'mulch'] }); ok(!getStormReminders(g(), P.getState().plants).length && !T.getTodo(g(), P.getState().plants, [], now).some((t) => t.id === 'storm'), 'готовому саду не напоминают'); G.setState({ stormAlert: false }); storm('rain', { at: now + 60 * MIN, until: now + 85 * MIN }); ok(!getStormReminders(g(), P.getState().plants).length, 'без просьбы бот молчит');

// Как проходит
const go = (kind, done, box) => {
  reset({}, box); G.setState({ climate: { temperature: 23, humidity: 60, co2: 700, at: now } }); plant({ waterLevel: 75 }); tick(1);
  if (kind) storm(kind, { done });
  const from = pl().growthDays, water = pl().waterLevel; let low = 99, high = -99, wet = 0;
  for (let i = 0; i < 25; i++) { live(1); low = Math.min(low, g().climate.temperature); high = Math.max(high, g().climate.temperature); wet = Math.max(wet, pl().waterLevel); if (i === 4) P.water5 = pl().waterLevel; }
  tick(1); tick(1);
  const res = { days: +(pl().growthDays - from).toFixed(2), health: Math.round(pl().health), q: S.getStormQuality(pl()), low: Math.round(low), high: Math.round(high), water, water5: Math.round(P.water5), wet: Math.round(wet), storms: pl().storms, report: g().stormReport, after: Math.round(g().climate.temperature), log: pl().climateLog, dead: pl().health <= 0 };
  return res;
};
const calm = go(null, []), base = { frost: [0, 0.1], heat: [0.4, 0.62], rain: [0.6, 0.85], wind: [0.6, 0.85] };
out('INFO спокойно', JSON.stringify({ ...calm, log: undefined }));
for (const k of KINDS) {
  const bare = go(k, []), safe = go(k, { frost: ['cover'], heat: ['net', 'mulch'], rain: ['canopy', 'mulch'], wind: ['stakes'] }[k]);
  out('INFO', k, JSON.stringify({ bare: { ...bare, log: undefined }, safe: { ...safe, log: undefined } }));
  const share = bare.days / calm.days;
  ok(share >= base[k][0] && share <= base[k][1] && !bare.dead && bare.health > 90, `${k}: рост без защиты замедлился, но растение живо`, share.toFixed(2));
  ok(bare.q <= -1 && bare.q >= -4 && bare.report?.hurt === 1 && bare.report.hard === 0, `${k}: качество ниже на несколько единиц`, bare.q);
  ok(safe.days / calm.days > 0.97 && safe.q === 1 && safe.report?.safe === 1 && safe.report.hard === 1, `${k}: под защитой рост обычный, растение закалилось`, (safe.days / calm.days).toFixed(2));
  ok(Math.abs(bare.after - calm.after) <= 2 && !g().climate.calm, `${k}: после непогоды воздух прежний`, `${bare.after}° и ${calm.after}°`);
  if (k === 'frost') ok(bare.low <= 2, 'в заморозок прибор показывает мороз', bare.low);
  if (k === 'heat') ok(bare.high >= 38 && bare.water5 < calm.water5 - 1, 'в жару жарко, и земля сохнет быстрее', `${bare.water5} и ${calm.water5}`);
  if (k === 'rain') ok(bare.wet >= 99, 'ливень наливает воды', bare.wet);
}
const cold = go('frost', [], GH); ok(cold.q < 0 && cold.q >= -3 && cold.low < 15, 'теплица без обогрева страдает меньше', `${cold.q}, ${cold.low}°`);

// Без игрока
const away = (done, o = {}) => { reset(); plant(o); tick(1); storm('frost', { at: now + 60 * MIN, until: now + 85 * MIN, done }); tick(3 * 3600); return { r: g().stormReport, p: pl() }; };
const lost = away([]), ready = away(['cover']);
ok(lost.r?.isAway && lost.r.hurt === 0 && !lost.p.storms?.hit && !lost.p.storms?.hard, 'не заходил: без потерь и без закалки');
ok(ready.r?.hard === 1 && !ready.r.isAway && ready.p.storms.hard === 1, 'приготовился и ушёл: закалка есть');
{ const w = away(['cover'], { growthDays: 40 }), v = away([], { growthDays: 40 }); ok(w.p.stage !== 'vegetative' && w.r.hard === 1 && v.r.hard === 0 && v.r.isAway, 'выросло, пока игрока не было: закалка всё равно считается по тогдашнему возрасту', w.p.stage); }
ok(away(['cover'], { stage: 'flowering', growthDays: 64, fruitingDurationDays: 60 }).r.hard === 0, 'взрослый куст не закаляется');
{ const r = away(['cover'], { storms: { hard: 2 } }); ok(r.p.storms.hard === 2 && S.getStormQuality({ storms: { hard: 2 } }) === 2 && S.getStormQuality({ storms: { hit: 50 } }) === -6, 'у закалки и потерь есть предел'); }
{ reset(); storm('frost'); now += 2 * 3600_000; runStorm(); ok(!g().storm && !g().stormReport, 'пустой сад – без итога'); }
{ reset(); plant(); const calmQ = Q.calculateQuality(pl()); ok(Q.calculateQuality({ ...pl(), storms: { hit: 1 } }) === calmQ - 4 && Q.calculateQuality({ ...pl(), storms: { hard: 1 } }) === Math.min(100, calmQ + 1), 'непогода входит в качество'); }

{ const { repairFutureDates } = await L('services/repairDates.ts'); reset(); runStorm(); const kept = g().storm; repairFutureDates(); ok(!!kept && g().storm === kept, 'вход в игру не отменяет непогоду'); G.setState({ stormDay: '2999-01-01' }); repairFutureDates(); ok(!g().storm && !g().stormDay, 'дата из будущего исправлена'); }

out(bad ? `ОШИБОК: ${bad}` : 'всё верно');
await s.close();
process.exit(bad ? 1 : 0);
