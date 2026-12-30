// «Продать всё» в инвентаре и «Купить и экипировать» в магазине
import { createRequire } from 'module';
import { pathToFileURL } from 'url';

const root = process.argv[2];
globalThis.window = globalThis;
const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
const out = console.log;
console.log = console.warn = () => {};
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/trade', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const { useGameStore: G } = await L('/src/store/gameStore.ts');
const { usePlantStore: P } = await L('/src/store/plantStore.ts');
const { EQUIPMENT_SHOP } = await L('/src/config/equipment/index.ts');
const { canEquipOnBuy, getEquipSlot } = await L('/src/utils/equipSlot.ts');
const { BuyChoice } = await L('/src/components/Shop/BuyChoice.tsx');
const R = createRequire(root + '/package.json');
const React = R('react');
const { renderToStaticMarkup } = R('react-dom/server');

let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; out((c ? 'ok   ' : 'FAIL ') + t + ' ' + x); };
const g = () => G.getState();
const coins = () => g().profile.coins;
const q = (id) => g().inventory.find((i) => i.id === id)?.quantity ?? 0;
const start = g().selectedEquipment;
const reset = () => { P.setState({ plants: [] }); G.setState((st) => ({ inventory: [], selectedEquipment: { ...start }, profile: { ...st.profile, coins: 1e8, level: 50 } })); };
const TYPES = { pots: 'pot', hydroSystems: 'pot', hydroParts: 'hydroPart', lights: 'light', substrates: 'substrate', boxes: 'box', treatments: 'treatment', sensors: 'sensor', timers: 'timer', fertilizers: 'fertilizer', phAdjusters: 'phAdjuster', pressSupplies: 'pressSupply', ventilations: 'ventilation' };

// Продать всё даёт ровно столько же, сколько продажа по одному, и не больше половины цены
let checked = 0;
const odd = [];
for (const [list, type] of Object.entries(TYPES)) for (const item of EQUIPMENT_SHOP[list]) {
  const sellAll = (isAll) => {
    reset();
    G.setState({ selectedEquipment: Object.fromEntries(Object.entries(start).map(([k, v]) => [k, k.endsWith('Id') ? null : v])) });
    for (let n = 0; n < 3; n++) g().buyEquipment(type, item.id);
    const before = coins();
    if (isAll) g().sellItem(item.id, true); else while (g().sellItem(item.id));
    return [coins() - before, q(item.id)];
  };
  const one = sellAll(false), all = sellAll(true);
  if (one[0] !== all[0] || one[1] !== all[1] || all[0] > item.price * 1.5) odd.push(item.id + ' ' + one + ' / ' + all);
  checked++;
}
ok(!odd.length, 'всё сразу = по одному', checked + ' товаров ' + odd.join('; '));

// Экипированный и занятые растениями остаются
reset();
for (let n = 0; n < 5; n++) g().buyEquipment('pot', 'pot-large');
g().equipItem('pot', 'pot-large');
ok(g().getSellOffer('pot-large').sparePacks === 4, 'свободных четыре');
P.setState({ plants: [{ plantId: 'a', potId: 'pot-large' }, { plantId: 'b', potId: 'pot-large' }] });
const offer = g().getSellOffer('pot-large', true), before = coins();
ok(offer.packs === 3 && g().sellItem('pot-large', true) && q('pot-large') === 2 && coins() - before === offer.coins, 'два занятых горшка остались', q('pot-large'));
ok(!g().sellItem('pot-large', true) && q('pot-large') === 2, 'больше продать нечего');

// Кнопка только там, где вещей две и больше
reset(); g().buyEquipment('timer', EQUIPMENT_SHOP.timers[0].id);
const single = g().getSellOffer(EQUIPMENT_SHOP.timers[0].id);
g().buyEquipment('timer', EQUIPMENT_SHOP.timers[0].id);
ok(single.sparePacks === 1 && g().getSellOffer(EQUIPMENT_SHOP.timers[0].id).sparePacks === 2, 'одна вещь – без «Продать всё», две – с ней');

// Купить и экипировать
const noSlot = ['fertilizers', 'treatments', 'phAdjusters', 'pressSupplies'].flatMap((l) => EQUIPMENT_SHOP[l]);
ok(noSlot.every((i) => !canEquipOnBuy(i.id, start)), 'для удобрений и лечения вопроса нет');
reset();
const led = EQUIPMENT_SHOP.lights.find((l) => l.id !== start.lightId).id;
ok(canEquipOnBuy(led, start), 'для лампы вопрос есть');
g().buyEquipment('light', led); g().equipItem(getEquipSlot(led), led);
ok(g().selectedEquipment.lightId === led && q(led) === 1 && !canEquipOnBuy(led, g().selectedEquipment), 'лампа куплена и стоит, второй раз не спрашивает');
const html = renderToStaticMarkup(React.createElement(BuyChoice, { itemId: led, price: 100, onBuy() {}, onClose() {} }));
ok(html.includes('Купить и экипировать') && html.includes('Просто купить'), 'обе кнопки в окне');

await s.close();
process.exit(bad ? 1 : 0);
