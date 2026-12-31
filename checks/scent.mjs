// Запах канны: сорта, наследование, сила от сада до розина, опыты, старые сохранения и дегустатор
import { pathToFileURL } from 'url';

const root = process.argv[2], backend = process.env.BACKEND_DIR ?? root + '/../plant-simulator-backend';
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const out = console.log;
console.log = console.warn = () => {};
const RD = Date;
let now = new RD(2026, 5, 10, 12).getTime();
globalThis.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(now); } };
globalThis.Date.now = () => now;
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/scent', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const { usePlantStore: P } = await L('/src/store/plantStore.ts');
const S = await L('/src/utils/scent.ts');
const { ALL_SCENTS, expressScent } = await L('/src/config/seeds/scents.ts');
const B = await L('/src/config/seeds/breeding.ts');
const R = await L('/src/config/seeds/registry.ts');
const A = await L('/src/utils/lab.ts');
const Book = await L('/src/data/labBook.ts');
const Study = await L('/src/utils/labStudy.ts');
const { createBookPlan } = await L('/src/utils/labPlan.ts');
const { updatePlants } = await L('/src/utils/growthCalculator.ts');
const { getWeek } = await L('/src/data/events.ts');
const { calculatePress, getDryValue } = await L('/src/utils/rosin.ts');
const { checkStrain } = await import(pathToFileURL(backend + '/src/strains.ts').href);

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };
const J = JSON.stringify;
const init = G.getInitialState();
const g = () => G.getState();
const all = R.getAllStrains();
const weed = all.filter((x) => x.category === 'weed');

// Сорта
ok(weed.every((x) => x.aroma?.length === 2) && all.every((x) => x.category === 'weed' || !x.aroma), 'запах есть у каждой канны и только у неё', weed.length);
ok(weed.filter((x) => B.getStability(x) === 100).length > 25, 'чистые сорта остались чистыми');
{
  const weeks = Array.from({ length: 8 }, (_, i) => S.getWeekScent(2900 + i));
  ok(new Set(weeks).size === 8, 'за восемь недель дегустатор просит все запахи');
  const levels = ALL_SCENTS.map((x) => Math.min(...weed.filter((w) => w.aroma.includes(x) && !w.id.includes('am')).map((w) => w.requiredLevel)));
  ok(Math.max(...levels) <= 9, 'любой запах доступен к 9 уровню', J(levels));
}

// Наследование
{
  const a = R.findStrain('weed-sour-diesel'), b = R.findStrain('weed-blueberry-auto');
  const own = (dna, m = a, f = b, id = 'weed-own-abc123def456') => ({ id, name: 'Сорт', category: 'weed', dna, ideal: B.mixIdeal(m.idealConditions, f.idealConditions), motherId: m.id, fatherId: f.id, motherName: m.name, fatherName: f.name, ...B.getDescent(m, f), note: '', createdAt: 1 });
  const f1 = own(B.breedSeeds(a, b, 100)[0].dna);
  const built = B.buildOwnStrain(f1);
  ok(J(built.aroma) === J([expressScent(['fuel', 'berry']), expressScent(['citrus', 'berry'])]) && built.aroma[0] === 'fuel', 'сильный запах перебивает слабый', J(built.aroma));
  const seen = new Set();
  for (let i = 0; i < 80; i++) for (const { dna } of B.breedSeeds(built, built, 100)) seen.add(B.buildOwnStrain(own(dna)).aroma.join());
  ok(seen.has('berry,berry') && seen.size === 4, 'во втором поколении проявляется слабый', [...seen].join(' '));
  const forecast = B.getAromaForecast(built, built);
  ok([...seen].every((x) => forecast.main.includes(x.split(',')[0]) && forecast.note.includes(x.split(',')[1])), 'прогноз перед опылением верен');
  const { scent, note, ...old } = f1.dna;
  const oldStrain = B.buildOwnStrain(own(old));
  ok(J(oldStrain.aroma) === J(a.aroma) && oldStrain.price === built.price && B.isSameDna(old, f1.dna), 'старый сорт пахнет как мать, остальное прежнее');
  ok(J(B.buildOwnStrain(checkStrain(own(f1.dna))).aroma) === J(built.aroma), 'покупатель на барахолке получит тот же запах');
  ok(typeof checkStrain(own(old)) === 'object' && checkStrain(own({ ...f1.dna, scent: ['rose', 'fuel'] })) === 'bad_strain', 'сервер принимает старые сорта и не принимает выдуманные запахи');
  G.setState({ ownStrains: [own(old)] });
  g().settleForm('weed-own-abc123def456');
  ok(J(g().ownStrains[0].dna.scent) === '["fuel","fuel"]', 'перед продажей запах записывается');
  const t = R.findStrain('basil-genovese'), herb = { ...own(B.getDna(t), t, t, 'basil-own-abc123def456'), category: 'basil' };
  G.setState({ ownStrains: [herb] }); const before = g().ownStrains; g().settleForm(herb.id);
  ok(g().ownStrains === before && !R.findStrain(herb.id).aroma, 'у трав запаха нет, карточка не меняется');
  G.setState(init, true);
}

// Сила запаха: сад, сушка, выдержка, пресс
const plant = (over = {}) => ({ plantId: 'p', strainId: 'weed-white-widow', variety: 'weed', stage: 'fruiting', temperature: 22, fruitingDurationDays: 20, ...over });
const rate = (heat, quality = 90, unripe = 0, late = false) => S.rateScent(plant({ scentLog: [10, heat * 10] }), quality, unripe, late).strength;
ok(rate(0) > rate(2) && rate(2) > rate(5) && rate(30) === rate(50), 'чем теплее созревание, тем слабее запах, но потеря не бесконечна', [0, 2, 5, 30].map((x) => rate(x)).join(' '));
ok(rate(0, 90, 0.2) < rate(0) - 15 && rate(0, 90, 0, true) === rate(0) - 8, 'ранний сбор и пропущенный момент ослабляют');
ok(J(S.addScentLog(undefined, 1, plant({ stage: 'flowering', temperature: 35 }))) === undefined && J(S.addScentLog([1, 2], 1, plant({ temperature: 26 }))) === '[2,5]', 'тепло считается только на созревании');
ok(S.getDryScentLoss({ temperature: 18, humidity: 55 }) === 0 && S.getDryScentLoss({ temperature: 21, humidity: 50 }) === 8, 'в шкафу запах можно сохранить полностью');
{
  const batch = { kind: 'flower', strainId: 'weed-white-widow', quality: 90, grams: 20, value: 1000, scent: 90 };
  const press = (t, heat) => calculatePress({ ...batch, ...t }, 10, { temperature: heat, seconds: 90, tons: 2.6, micron: 75 }, heat);
  ok(press({}, 80).scent === 90 && press({}, 100).scent === 74, 'холодный отжим ароматнее');
  const { scent, ...rest } = press({}, 90), { scent: none, ...plain } = press({ scent: undefined }, 90);
  ok(J(rest) === J(plain) && none === undefined, 'цена и выход розина от запаха не зависят');
}

// Весь путь в игре: выращиваем, сушим, выдерживаем, отдаём
const grow = (temperature, over = {}, id = 'weed-critical') => {
  now = new RD(2026, 5, 10, 12).getTime();
  G.setState(init, true);
  P.setState({ plants: [], parked: [] });
  G.setState((x) => ({ season: 'spring', day: 3, tutorialDone: ['plant', 'water', 'fertilize', 'harvest'], profile: { ...x.profile, level: 10, coins: 5000 }, inventory: [...x.inventory, { id, type: 'seed', name: id, quantity: 9 }, { id: 'curing-jars', type: 'equipment', quantity: 1 }] }));
  P.getState().plantSeed(3, id);
  const [p] = P.getState().plants;
  const age = p.seedDurationDays + p.sproutDurationDays + 40;
  P.setState({ plants: [{ ...p, stage: 'fruiting', vegDurationDays: 20, floweringDurationDays: 10, fruitingDurationDays: 10, growthDays: age, progress: 100, ripeDays: 1, health: 100, waterLevel: 80, nutrition: 95, nitrogen: 95, phosphorus: 95, potassium: 95, humidity: 50, co2: 900, temperature, scentLog: [10, Math.max(0, temperature - S.COOL) * 10], ...over }] });
  return P.getState().plants[0];
};
{
  const cool = P.getState().previewHarvest(grow(22).plantId), hot = P.getState().previewHarvest(grow(28).plantId);
  ok(cool.scent.strength >= hot.scent.strength + 14, 'урожай из прохлады пахнет сильнее', `${cool.scent.strength} ${hot.scent.strength} ${hot.scent.losses[0].text}`);
  const p = grow(22), result = P.getState().harvest(p.plantId, 'dry');
  const [batch] = g().batches;
  ok(result.scent.strength - 8 === batch.scent && g().scentBook.earth.strainId === 'weed-critical' && g().scentBook.citrus.strength === result.scent.strength, 'запах записан в сырьё и в книгу', J(batch.scent));
  now = batch.readyAt; const start = batch.scent;
  g().cureBatch(batch.id);
  for (let i = 0; i < 4; i++) { now += 31 * 60_000; g().airBatch(batch.id); }
  ok(g().batches[0].scent === Math.min(100, start + 16) && g().scentBook.earth.strength === Math.max(result.scent.strength, start + 16), 'четыре недели в банке усиливают запах', g().batches[0].scent);
  while (!['earth', 'citrus'].includes(S.getWeekScent(getWeek()))) now += 7 * 86400_000;
  const coins = g().profile.coins, price = getDryValue(g().batches[0]), id = g().batches[0].id;
  const keep = g().batches;
  G.setState({ batches: [{ ...keep[0], scent: 69 }] }); ok(g().sendScent(id) === 0, 'слабый запах дегустатор не берёт');
  G.setState({ batches: [{ ...keep[0], scent: undefined }] }); ok(g().sendScent(id) === 0, 'урожай без отметки тоже');
  G.setState({ batches: [...keep, { ...keep[0], id: 'x2' }] });
  const paid = g().sendScent(id);
  ok(paid === Math.round(price * 1.5) && g().profile.coins === coins + paid && g().batches.length === 1, 'партия куплена в полтора раза дороже', `${price} → ${paid}`);
  ok(g().sendScent('x2') === 0 && g().batches.length === 1, 'вторую на этой неделе не возьмёт');
  let days = 0; do { now += 86400_000; days++; } while (S.getWeekScent(getWeek()) === undefined || g().scentOrderWeek === getWeek());
  ok(days <= 7, 'в понедельник новый запах', days);
}
{
  // Дневник запаха ведёт сама игра
  const p = grow(22, { progress: 20, ripeDays: undefined, scentLog: undefined }, 'weed-skunk-auto');
  P.setState({ plants: [{ ...p, vegDurationDays: 20, growthDays: p.seedDurationDays + p.sproutDurationDays + 32, lastGrowthUpdate: now }] });
  for (let i = 0; i < 10; i++) { now += 30_000; P.setState({ plants: updatePlants(P.getState().plants) }); }
  const log = P.getState().plants[0].scentLog;
  ok(log && log[0] > 0.3, 'дни созревания попадают в дневник запаха', J(log));
}

// Лаборатория
{
  const strain = R.findStrain('weed-lemon-haze-auto'), base = A.getIdealSetup(strain);
  const at = (t) => A.runLab(strain, { ...base, temperature: t });
  const [c, h] = [at(22), at(28)];
  ok(c.scent >= h.scent + 12 && Math.abs(c.harvest - h.harvest) <= 5, 'опыт: в прохладе запах сильнее при том же урожае', `${c.scent}/${h.scent}, ${c.harvest}/${h.harvest}`);
  ok(A.runLab(R.findStrain('tomato-cherry'), A.getIdealSetup(R.findStrain('tomato-cherry'))).scent === undefined, 'у томата запаха нет');
  const lost = [];
  for (const d of Book.DISCOVERIES.filter((x) => x.isScent)) for (const seen of [undefined, d.strainId]) {
    const plan = createBookPlan(d, seen);
    const runs = plan.plans ? plan.plans.map((x) => A.runCare(plan.strain, x)) : plan.values.map((v) => A.runLab(plan.strain, { ...plan.base, [plan.factor]: v }));
    const rows = runs.map((r, i) => ({ value: plan.values[i] ?? 0, harvest: r.harvest, days: r.days, outcome: r.outcome, scent: r.scent }));
    if (!plan.isScent || !Book.findLaws(plan.strain, plan.factor, rows, plan.plans && { plans: plan.plans, ideal: A.getIdealCare(plan.strain) }).includes(d.id)) lost.push(`${d.id} ${plan.strain.id} ${rows.map((r) => r.scent)}`);
    if (A.findScentWinners(runs).length === runs.length) lost.push(`${d.id}: гадать нечего`);
  }
  ok(!lost.length, 'каждый закон о запахе открывается сразу и проверяется на другом сорте', lost.join('; '));
  const note = (id, isScent) => { const st = R.findStrain(id), b = A.getIdealSetup(st); return { strainId: id, factor: 'temperature', values: [22, 28], isRight: true, ...(isScent && { isScent }), results: [22, 28].map((t) => { const r = A.runLab(st, { ...b, temperature: t }); return { outcome: r.outcome, harvest: r.harvest, days: r.days, scent: r.scent }; }) }; };
  const first = Study.studyNote({ laws: {}, right: 0, total: 0 }, [], note(strain.id, true));
  const byHarvest = Study.studyNote(first.book, [], note('weed-northern-lights-auto')), byScent = Study.studyNote(first.book, [], note('weed-northern-lights-auto', true));
  ok(first.opened.includes('coolscent') && !byHarvest.proved.includes('coolscent') && byScent.proved.includes('coolscent'), 'закон о запахе проверяют прогнозом о запахе');
}

out(bad ? `ОШИБОК: ${bad}` : 'всё верно');
await s.close();
process.exit(bad ? 1 : 0);
