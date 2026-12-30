// Наборы оборудования: сохранение, включение, пропавшие приборы, бак
import { pathToFileURL } from 'url';

const root = process.argv[2];
globalThis.window = globalThis;
const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
const out = console.log;
console.log = console.warn = () => {};
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/kits', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const { EQUIPMENT_SHOP } = await L('/src/config/equipment/index.ts');
const K = await L('/src/utils/gearKit.ts');
const { getFingerprint } = await L('/src/utils/saveSync.ts');

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };
const J = JSON.stringify;
const eq = () => G.getState().selectedEquipment;
const change = (over) => G.setState((st) => ({ selectedEquipment: { ...st.selectedEquipment, ...over } }));
const kit = (name) => G.getState().gearKits.find((k) => k.name === name);

ok(!G.getState().saveGearKit('Пусто'), 'без приборов сохранять нечего');
const clean = getFingerprint(G.getState());
const [lamp, lamp2] = EQUIPMENT_SHOP.lights;
const timer = EQUIPMENT_SHOP.timers[0], heater = EQUIPMENT_SHOP.heaters[0], cooler = EQUIPMENT_SHOP.coolers[0];
const water = [...EQUIPMENT_SHOP.automations].filter((a) => a.type === 'water').sort((a, b) => b.tankLiters - a.tankLiters)[0];
const own = (item) => ({ id: item.id, type: 'equipment', name: item.name, quantity: 1, equipment: item });
G.setState((st) => ({ inventory: [...st.inventory, ...[lamp, lamp2, timer, heater, cooler, water].map(own)] }));

// Рост: длинный день, обогреватель, автополив с большим баком
for (const [slot, item] of [['light', lamp], ['timer', timer], ['heater', heater], ['auto-water', water]]) G.getState().equipItem(slot, item.id);
change({ timerOnHour: 4, timerOffHour: 22, heaterTargetTemp: 25, tankWater: eq().tankCapacity, co2Remaining: 3, humidifierWater: 2 });
ok(G.getState().saveGearKit('  Рост '), 'набор сохранён'); ok(!!kit('Рост'), 'лишние пробелы убраны');
ok(getFingerprint(G.getState()) !== clean, 'набор попадёт в сохранение на сервере');
ok(!G.getState().turnOnGearKit(kit('Рост').id), 'включённый набор второй раз не включается');

// Цветение: 12 часов света, другая лампа, кондиционер вместо обогревателя, без автополива
G.getState().equipItem('light', lamp2.id); G.getState().equipItem('cooler', cooler.id);
G.getState().unequipItem('heater'); G.getState().unequipItem('auto-water');
change({ timerOnHour: 8, timerOffHour: 20 });
G.getState().saveGearKit('Цветение');
const small = eq().tankWater;
const fixed = J([eq().boxId, eq().potId, eq().substrateId, G.getState().inventory, G.getState().profile.coins]);

G.getState().turnOnGearKit(kit('Рост').id);
ok(eq().lightId === lamp.id && eq().heaterId === heater.id && eq().coolerId === null && eq().timerOffHour === 22, 'приборы и настройки вернулись');
ok(eq().tankCapacity === water.tankLiters && eq().tankWater === small, 'бак вырос, но воды не прибавилось', `${eq().tankWater}/${eq().tankCapacity}`);
ok(eq().co2Remaining === 3 && eq().humidifierWater === 2, 'CO₂ и вода увлажнителя не доливаются');
ok(J([eq().boxId, eq().potId, eq().substrateId, G.getState().inventory, G.getState().profile.coins]) === fixed, 'бокс, горшок, земля, вещи и монеты на месте');

change({ tankWater: water.tankLiters });
ok(K.compareKit(kit('Цветение'), eq(), G.getState().inventory).spill === water.tankLiters - 5, 'игра предупредит о лишней воде');
G.getState().turnOnGearKit(kit('Цветение').id);
ok(eq().tankWater === 5 && eq().tankCapacity === 5 && eq().lightId === lamp2.id && eq().timerOffHour === 20, 'второй набор включился');

// Обогреватель продан: его место не меняется, остальное включается
G.setState((st) => ({ inventory: st.inventory.filter((i) => i.id !== heater.id && i.id !== lamp.id) }));
const lost = K.compareKit(kit('Рост'), eq(), G.getState().inventory);
ok(lost.missing.length === 2, 'видно, чего не хватает', lost.missing.join());
G.getState().turnOnGearKit(kit('Рост').id);
ok(eq().heaterId === null && eq().lightId === lamp2.id && eq().timerOffHour === 22, 'проданное из воздуха не появляется');
ok(K.isKitOn(K.compareKit(kit('Рост'), eq(), G.getState().inventory)), 'набор без проданного считается включённым');
ok(K.compareKit({ ...kit('Рост'), gear: { ...kit('Рост').gear, lightId: cooler.id } }, eq(), G.getState().inventory).missing.includes(cooler.id), 'прибор не встанет на чужое место');

// Названия и число наборов
change({ timerOffHour: 21 }); G.getState().saveGearKit('рост');
ok(G.getState().gearKits.length === 2 && kit('рост').settings.timerOffHour === 21, 'то же название обновляет набор');
for (let i = 0; i < 9; i++) G.getState().saveGearKit('Набор ' + i);
ok(G.getState().gearKits.length === K.MAX_KITS, 'не больше пяти наборов');
ok(!G.getState().saveGearKit('   '), 'без названия не сохраняется');
G.getState().removeGearKit(kit('рост').id); ok(!kit('рост') && eq().timerOffHour === 21, 'удаление набора приборы не трогает');
const old = JSON.parse(J(G.getState())); delete old.gearKits;
ok(typeof getFingerprint(old) === 'string', 'старое сохранение читается');
await s.close(); process.exit(bad ? 1 : 0);
