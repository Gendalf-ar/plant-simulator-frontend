// Второй сад: перенос старых сохранений, покупка, приборы, переход туда и обратно, сделки, помощь друзей, согласие с сервером
import { pathToFileURL } from 'url';

const root = process.argv[2], backend = process.env.BACKEND_DIR ?? root + '/../plant-simulator-backend';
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
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/gardens', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const { usePlantStore: P } = await L('/src/store/plantStore.ts');
const { updatePlants } = await L('/src/utils/growthCalculator.ts');
const { switchGarden } = await L('/src/services/gardens.ts');
const { applyHelps } = await L('/src/services/friendHelp.ts');
const { repairFutureDates } = await L('/src/services/repairDates.ts');
const { getFingerprint } = await L('/src/utils/saveSync.ts');
const { getHarvestReminders } = await L('/src/utils/reminders.ts');
const { getTodo } = await L('/src/utils/todo.ts');
const { getParkedRipe, getOrderBox } = await L('/src/utils/gardens.ts');
const { checkExams } = await L('/src/hooks/useLearning.ts');
const { isRipe } = await L('/src/utils/plantNeeds.ts');
const { GARDEN_STEPS } = await L('/src/data/gardens.ts');
const { getLevelStart } = await L('/src/utils/levels.ts');
const { EQUIPMENT_SHOP: E } = await L('/src/config/equipment/index.ts');
const server = (name) => import(pathToFileURL(`${backend}/src/${name}.ts`).href);
const B = await server('gardens');

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };
const J = JSON.stringify;
const g = () => G.getState();
const p = () => P.getState();
const eq = () => g().selectedEquipment;
const all = Object.values(E).flat();
const init = G.getInitialState();
const LAMP = 'led-t3', TOMATO = 'tomato-cherry', HERB = 'basil-genovese';
const has = (id) => g().inventory.find((i) => i.id === id)?.quantity ?? 0;
const start = (level = 18, coins = 5e6) => {
  now = new RD(2026, 5, 10, 12).getTime();
  G.setState(init, true);
  P.setState(P.getInitialState(), true);
  const own = (id, quantity) => { const e = all.find((i) => i.id === id); return { id, type: 'equipment', name: e.name, quantity, equipment: e }; };
  G.setState((x) => ({
    season: 'spring', day: 3, climate: { temperature: 24, humidity: 60, co2: 420, at: now }, externalTemperature: 22, tutorialDone: ['plant', 'water', 'fertilize', 'harvest'],
    profile: { ...x.profile, coins, level, experience: getLevelStart(level) + 1, totalHarvests: 50 },
    inventory: [own('box-open', 1), own('box-growbox-large', 1), own('box-growbox-medium', 1), own('pot-small', 20), own('substrate-soil-universal', 1), own(LAMP, 1), ...[TOMATO, HERB].map((id) => ({ id, type: 'seed', name: id, quantity: 30 }))],
    selectedEquipment: { ...x.selectedEquipment, boxId: 'box-growbox-large', potId: 'pot-small', substrateId: 'substrate-soil-universal', lightId: LAMP },
  }));
};
const tick = (seconds, step = seconds) => { for (let t = 0; t < seconds; t += step) { now += step * 1000; P.setState({ plants: updatePlants(p().plants) }); } };
const data = () => JSON.parse(J({ game: { state: g(), version: 7 }, plants: { state: p(), version: 1 } }));

// Старые сохранения: сад становится первым и не меняется
{
  start();
  p().plantSeed(3, TOMATO); p().plantSeed(3, HERB); tick(600);
  const before = data();
  for (const k of ['gardenPlaces', 'gardenNow', 'gardenNames', 'parkedGarden']) delete before.game.state[k];
  delete before.plants.state.parked;
  before.game.version = 6;
  const print = getFingerprint(before.game.state);
  G.setState(init, true); P.setState(P.getInitialState(), true);
  saved.set('game-storage', J(before.game)); saved.set('plant-storage', J(before.plants));
  await G.persist.rehydrate(); await P.persist.rehydrate();
  ok(J(p().plants) === J(before.plants.state.plants) && p().parked.length === 0, 'старое сохранение: растения те же');
  ok(J(eq()) === J(before.game.state.selectedEquipment) && J(g().inventory) === J(before.game.state.inventory) && J(g().profile) === J(before.game.state.profile), 'старое сохранение: приборы, вещи и монеты те же');
  ok(g().gardenPlaces === 0 && g().gardenNow === 1 && g().parkedGarden === null, 'старое сохранение: второго сада нет');
  ok(getFingerprint(g()) === print && !print.includes('garden'), 'обновление не выглядит новым прогрессом');
  ok(!switchGarden() && p().plants.length === 2, 'без второго сада переходить некуда');
}

// Покупка по уровням
{
  start(17); ok(!g().buyGardenPlaces(), 'на 17 уровне не купить');
  start(18, 499_999); ok(!g().buyGardenPlaces(), 'без денег не купить');
  start(18, 5e6); ok(g().buyGardenPlaces() && g().profile.coins === 4.5e6 && g().gardenPlaces === 4, 'на 18 уровне: 4 места за 500 000');
  ok(!g().buyGardenPlaces(), 'расширить можно только с 21 уровня');
  G.setState((x) => ({ profile: { ...x.profile, level: 25 } }));
  ok(g().buyGardenPlaces() && g().buyGardenPlaces() && !g().buyGardenPlaces() && g().profile.coins === 1.5e6 && g().gardenPlaces === 8, 'всего 8 мест, больше не купить');
  let paid = 0;
  for (const step of GARDEN_STEPS) {
    paid += step.price;
    const d = data(); d.game.state.gardenPlaces = step.places;
    ok(B.getGardenPaid(d) === paid && B.getGardenShare(d, step.level) === 1 + step.places / 16 && B.getGardenShare(d, step.level - 1) < 1 + step.places / 16, `сервер согласен: ${step.places} мест`);
  }
}

// Новый сад пуст, приборы нужны свои
{
  start(); g().buyGardenPlaces();
  for (let i = 0; i < 3; i++) p().plantSeed(3, TOMATO);
  const first = J([p().plants, eq(), g().climate]);
  switchGarden();
  ok(p().plants.length === 0 && p().parked.length === 3 && !eq().boxId && !eq().lightId && eq().potId === 'pot-small', 'второй сад пуст, приборов нет');
  g().equipItem('light', LAMP); ok(eq().lightId === null, 'лампа из первого сада здесь не встанет');
  g().equipItem('box', 'box-growbox-large'); ok(eq().boxId === null, 'занятый бокс тоже');
  g().equipItem('box', 'box-growbox-medium'); ok(eq().boxId === 'box-growbox-medium' && p().getMaxPlants() === 4, 'в боксе на 6 мест растут четверо');
  const seeds = has(HERB);
  for (let i = 0; i < 6; i++) p().plantSeed(3, HERB);
  ok(p().plants.length === 4 && has(HERB) === seeds - 4, 'пятое не посадить, семя цело');
  ok(g().getSpareQuantity('pot-small') === 13, 'горшки заняты в обоих садах', g().getSpareQuantity('pot-small'));
  ok(g().getSpareQuantity(LAMP) === 0 && !g().sellItem(LAMP) && g().getSpareQuantity('box-growbox-large') === 0, 'вещи другого сада не продать');
  ok(g().getSpareQuantity('box-open') === 1, 'лишнее продать можно');
  g().buyEquipment('light', LAMP, 0); g().equipItem('light', LAMP);
  ok(eq().lightId === LAMP && g().getSpareQuantity(LAMP) === 0, 'вторая такая же лампа встаёт');
  switchGarden();
  ok(J([p().plants, eq(), g().climate]) === first && g().gardenNow === 1, 'первый сад вернулся точно таким же');
  ok(B.listAllPlants(data()).length === 7 && B.listGardens(data())[1].equipment.boxId === 'box-growbox-medium', 'сервер видит оба сада');
}

// Время в другом саду: созревает ровно к обещанному сроку, не теряет здоровья, ничего не удваивается
{
  start(); g().buyGardenPlaces(); switchGarden(); g().equipItem('box', 'box-growbox-medium');
  for (let i = 0; i < 4; i++) p().plantSeed(3, i % 2 ? TOMATO : HERB);
  tick(120, 5); switchGarden();
  const times = g().parkedGarden.ripeAt, at = Math.max(...Object.values(times));
  ok(Object.keys(times).length === 4 && at > now, 'срок урожая известен при уходе');
  const early = Math.min(...Object.values(times));
  ok(getParkedRipe(p().parked, g().parkedGarden, early - 1000).length === 0 && getParkedRipe(p().parked, g().parkedGarden, at).length === 4, 'созревшие считаются по сроку');
  const plan = getHarvestReminders(p().plants, Object.values(times));
  ok(plan.reduce((n, r) => n + r.count, 0) === 4, 'бот напомнит об обоих садах', J(plan.map((r) => r.count)));
  ok(getTodo(g(), [], [], at, p().parked)[0]?.isElsewhere && /4/.test(getTodo(g(), [], [], at, p().parked)[0].text), 'в делах виден урожай другого сада');
  ok(!getTodo(g(), [], [], now, p().parked).some((t) => t.isElsewhere), 'пока всё хорошо, другой сад в делах не мешает');
  const water = eq().tankWater;
  while (now < at + 120_000) tick(60, 5);
  ok(p().parked.every((x) => !isRipe(x)), 'пока игрока нет, растения не пересчитываются');
  switchGarden();
  const coins = g().profile.coins;
  P.setState({ plants: updatePlants(p().plants) });
  ok(p().plants.every((x) => isRipe(x) && x.health > 80) && g().profile.coins === coins && water > 0, 'после возвращения всё созрело и здорово', J(p().plants.map((x) => [Math.round(x.progress), Math.round(x.health)])));
  const ids = [...p().plants, ...p().parked].map((x) => x.plantId);
  for (let i = 0; i < 20; i++) switchGarden();
  ok(J([...p().plants, ...p().parked].map((x) => x.plantId)) === J(ids), 'двадцать переходов ничего не теряют и не удваивают');
}

// Урожай из второго сада, сохранение и загрузка посреди игры
{
  start(); g().buyGardenPlaces(); g().renameGarden(2, '  Томаты для салата '); switchGarden(); g().equipItem('box', 'box-growbox-medium'); p().plantSeed(3, TOMATO);
  ok(g().gardenNames[1] === 'Томаты для сал', 'длинное название укорачивается', g().gardenNames[1]);
  const before = data();
  G.setState(init, true); P.setState(P.getInitialState(), true);
  saved.set('game-storage', J(before.game)); saved.set('plant-storage', J(before.plants));
  await G.persist.rehydrate(); await P.persist.rehydrate();
  ok(g().gardenNow === 2 && p().plants.length === 1 && g().parkedGarden.selectedEquipment.lightId === LAMP, 'сохранение из второго сада открывается в нём же');
  // Игра будущей версии снова прогонит старые сохранения через migrate
  before.game.version = 6; before.game.state.selectedEquipment.boxId = null;
  saved.set('game-storage', J(before.game)); await G.persist.rehydrate();
  ok(eq().boxId === null, 'пустое место во втором саду вещами первого не заполняется');
}

// Сделка с сервера забирает вещь, которая стоит в обоих садах
{
  start(); g().buyGardenPlaces(); switchGarden(); g().buyEquipment('light', LAMP, 0); g().equipItem('light', LAMP);
  const deal = (id, count) => ({ id, kind: 'deal', coins: 0, items: [{ id: LAMP, type: 'light', count }] });
  ok(!g().applyEntry(deal(1, -1), false), 'занятую лампу сделка сама не забирает');
  ok(g().applyEntry(deal(1, -1), true) && has(LAMP) === 1 && eq().lightId === LAMP && g().parkedGarden.selectedEquipment.lightId === null, 'осталась одна: стоит там, где игрок');
  ok(g().applyEntry(deal(2, -1), true) && has(LAMP) === 0 && eq().lightId === null, 'не осталось: снята везде');
  switchGarden(); g().buyEquipment('light', LAMP, 0); g().equipItem('light', LAMP); switchGarden();
  ok(g().applyEntry(deal(3, -1), true) && g().parkedGarden.selectedEquipment.lightId === null, 'последняя стояла в другом саду: снята и там');
}

// Наборы приборов, заказы
{
  start(); g().buyGardenPlaces(); g().saveGearKit('Рост'); switchGarden();
  const kit = g().gearKits[0].id;
  g().turnOnGearKit(kit); ok(eq().lightId === null, 'набор не забирает лампу из другого сада');
  g().buyEquipment('light', LAMP, 0); g().turnOnGearKit(kit); ok(eq().lightId === LAMP, 'со второй лампой набор включается');
  g().equipItem('box', 'box-growbox-medium'); ok(getOrderBox(g()) === 'box-growbox-medium', 'два гроубокса: просят то, что в них растёт');
  switchGarden(); g().equipItem('box', 'box-open'); switchGarden(); ok(getOrderBox(g()) === 'box-open', 'есть открытый грунт: просят и подсолнухи');
}

// Помощь друга, учёба, даты из будущего
{
  start(); g().buyGardenPlaces(); p().plantSeed(3, TOMATO); switchGarden(); g().equipItem('box', 'box-growbox-medium'); p().plantSeed(3, HERB); tick(300, 5);
  P.setState((x) => ({ plants: x.plants.map((q) => ({ ...q, waterLevel: 50 })), parked: x.parked.map((q) => ({ ...q, waterLevel: 50 })) }));
  const age = p().parked[0].growthDays ?? 0;
  now += 1000;
  applyHelps([{ id: now, role: 'host', coins: 10, friendName: 'Маша' }]);
  ok(g().gardenNow === 2 && p().plants[0].waterLevel === 100 && p().parked[0].waterLevel === 100 && p().parked[0].growthDays > age, 'друг полил оба сада, игрок остался где был');
  const sick = p().parked[0].plantId;
  G.setState({ exams: { [`${sick}:dry`]: true } });
  checkExams(p().plants);
  ok(`${sick}:dry` in g().exams, 'осмотр в другом саду ждёт возвращения');
  P.setState((x) => ({ parked: x.parked.map((q) => ({ ...q, lastGrowthUpdate: now + 1e9 })) }));
  repairFutureDates();
  ok(p().parked[0].lastGrowthUpdate === now, 'время из будущего исправляется и во втором саду');
}

out(bad ? `ОШИБОК: ${bad}` : 'всё верно');
await s.close();
process.exit(bad ? 1 : 0);
