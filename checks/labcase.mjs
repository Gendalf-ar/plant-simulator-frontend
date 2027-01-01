// «Что пошло не так»: виновата ровно одна запись дневника, остальные – совпадения. Это считает модель, а не автор
import { pathToFileURL } from 'url';

const root = process.argv[2];
globalThis.window = globalThis;
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const s = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/labcase', logLevel: 'error' });
const L = (p) => s.ssrLoadModule(p);
const C = await L('/src/data/labCases.ts');
const U = await L('/src/utils/labCase.ts');
const T = await L('/src/data/labText.ts');
const R = await L('/src/config/seeds/registry.ts');
const K = await L('/src/utils/knowledge.ts');
const { THEMES } = await L('/src/data/knowledge.ts');
const { getFingerprint } = await L('/src/utils/saveSync.ts');
const { useGameStore: G } = await L('/src/store/gameStore.ts');
let bad = 0;
const ok = (c, t, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + t, x); };

for (const task of C.LAB_CASES) {
  const { id, diary } = task;
  const culprit = C.findCulprit(task);
  const was = U.runCase(task);
  const runs = diary.map((_, i) => U.runCase(task, i));
  ok(!!R.findStrain(task.strainId) && was.harvest <= 65 && runs[culprit].harvest >= 95, `${id}: без виновника всё хорошо`, `${was.harvest}% → ${runs[culprit].harvest}%`);
  ok(runs.every((r, i) => i === culprit || Math.abs(r.harvest - was.harvest) <= 5), `${id}: остальное ничего не меняет`, runs.map((r) => r.harvest).join(' '));
  ok(diary.filter((e) => !e.alibi).length === 1 && diary.every((e, i) => e.day < was.days && (i === 0 || e.day > diary[i - 1].day)), `${id}: один виновник, записи по порядку и до конца жизни`);
  ok(diary.every((e) => Object.entries(e.setup).every(([key, v]) => { const f = T.findFactor(key); return v >= f.min && v <= f.max; })), `${id}: условия бывают в лаборатории`);
  ok(was.frames.at(-1).day <= was.days && was.frames.length > 30 && was.days <= 150, `${id}: жизнь видна целиком`, was.days.toFixed(0));
  ok(!/от жары|от холода|гни|соли|от голода|засух|без света|длинный/.test(U.describeFate(was)), `${id}: итог не выдаёт причину`, U.describeFate(was));
}
{
  const places = C.LAB_CASES.map(C.findCulprit);
  ok([0, 1, 2].every((i) => places.includes(i)), 'виновник бывает на любом месте', places.join(''));
  ok(new Set(C.LAB_CASES.map((c) => c.id)).size === C.LAB_CASES.length, 'имена дел разные');
  ok(C.getLabCase(2974).id === 'care' && C.getLabCase(2974 + C.LAB_CASES.length).id === 'care' && !!C.getLabCase(1), 'дела идут по кругу');
  ok(C.getOpenCases(2974).length === 1 && C.getOpenCases(2976).length === 3 && C.getOpenCases(9999).length === C.LAB_CASES.length && C.getOpenCases(1).length === 1, 'прошлые дела остаются');
  for (const week of [2974, 2980, 3100]) ok(C.getOpenCases(week).includes(C.getLabCase(week)), 'дело недели всегда открыто', week);
}
{
  const g = () => G.getState();
  const coins = g().profile.coins, before = getFingerprint(g());
  ok(JSON.stringify(g().labCases) === '{}' && !before.includes('cases'), 'старое сохранение не выглядит изменённым');
  const know = () => K.getKnowledge(g(), 'water').step;
  const was = know();
  g().checkSuspect('care', 0, false); g().checkSuspect('care', 0, false);
  ok(g().labCases.care.wrong.length === 1 && U.getCaseStars(g().labCases.care) === 2 && know() === was, 'одна ошибка считается один раз');
  g().checkSuspect('care', 1, true); g().checkSuspect('care', 2, false);
  ok(g().labCases.care.isSolved && g().labCases.care.wrong.length === 1, 'раскрытое дело не портится');
  ok(know() === was + 1 && g().profile.coins === coins && getFingerprint(g()) !== before, 'раскрытое дело прибавляет знаний, но не монет');
  g().checkSuspect('well', 1, false); g().checkSuspect('well', 2, false); g().checkSuspect('well', 0, true);
  ok(U.getCaseStars(g().labCases.well) === 1, 'меньше одной звезды не бывает');
  const named = THEMES.flatMap((t) => t.cases);
  ok(named.every((id) => C.LAB_CASES.some((c) => c.id === id)) && new Set(named).size === named.length && named.length >= C.LAB_CASES.length - 1, 'дела учат своей теме', named.length);
}
await s.close();
process.exit(bad ? 1 : 0);
