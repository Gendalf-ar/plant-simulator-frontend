// Растение меняется плавно: снимки есть на любой случай, размер не прыгает, болезнь развивается постепенно
import { pathToFileURL } from 'url';
import fs from 'fs';

const root = process.argv[2];
const { createServer } = await import(pathToFileURL(root + '/node_modules/vite/dist/node/index.js').href);
const server = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, cacheDir: root + '/node_modules/.checks/morph', logLevel: 'silent' });
const L = (path) => server.ssrLoadModule(path);
const { SEED_STRAINS } = await L('/src/config/seeds/index.ts');
const { getPlantFrame, getPlantTop, getShotBox } = await L('/src/components/Art/plantFrames.ts');
const { AILMENTS } = await L('/src/data/ailments.ts');

const misses = new Set();
let bad = 0;
const ok = (isTrue, name, ...more) => { if (!isTrue) bad++; console.log((isTrue ? 'ok   ' : 'FAIL ') + name, ...more); };
const files = new Set(fs.readdirSync(`${root}/public/images/plants/real`).map((name) => name.replace('.webp', '')));
const look = (frame) => { for (const { name } of frame.layers) if (!files.has(name) || !getShotBox(name)) misses.add(name); return frame; };

// Сорта, у которых один и тот же куст, проверяем один раз
const seen = new Set();
const strains = SEED_STRAINS.filter((s) => {
  const key = ['vegetative', 'flowering', 'fruiting'].map((stage) => getPlantFrame({ variety: s.category, strainId: s.id, stage, progress: 70 }).key).join();
  return !seen.has(key) && seen.add(key);
});
const STAGES = ['sprout', 'vegetative', 'flowering', 'fruiting'];
const ills = AILMENTS.map(({ id }) => id);
const jumps = [];
let frames = 0;
for (const { category: variety, id: strainId } of strains) {
  let last = 0;
  const keys = new Set();
  for (const stage of STAGES) {
    for (let progress = 0; progress <= 100; progress += 1) {
      const plant = { variety, strainId, stage, progress };
      keys.add(look(getPlantFrame(plant)).key);
      look(getPlantFrame({ ...plant, health: 40, diseases: ills }));
      look(getPlantFrame({ ...plant, health: 30, water: 5, diseases: ills }));
      for (const sign of 'nkpb') look(getPlantFrame({ ...plant, sign }));
      const top = getPlantTop(plant);
      // Внутри стадии куст растёт ровно. На границе стадий распускаются цветы, там высота может измениться сразу
      if (progress && Math.abs(top - last) > Math.max(2.5, last * 0.06) && !['cactus', 'sunflower'].includes(variety)) jumps.push(`${strainId} ${stage} ${progress}: ${last.toFixed(1)} → ${top.toFixed(1)}`);
      last = top;
    }
  }
  frames = Math.max(frames, keys.size);
}
ok(strains.length > 15, 'разных кустов проверено', strains.length);
ok(misses.size === 0, 'для каждого случая есть снимок', misses.size, [...misses].slice(0, 5));
ok(jumps.length === 0, 'куст растёт без скачков', jumps.length, jumps.slice(0, 20));
ok(frames >= 20, 'от всходов до урожая больше двадцати снимков', frames);

// Болезнь: чем слабее растение, тем заметнее следы
const plant = { variety: 'tomato', stage: 'vegetative', progress: 60 };
const power = (health, id, more) => getPlantFrame({ ...plant, health, diseases: id ? [id] : [], ...more }).layers.filter(({ name }) => name.includes('-ill-')).reduce((sum, { opacity }) => sum + opacity, 0);
ok(power(100) === 0, 'здоровые листья чистые');
for (const id of ills) {
  const row = [100, 80, 60, 40].map((health) => power(health, id));
  ok(row[0] > 0 && row.every((value, i) => !i || value > row[i - 1]), `${id}: следы видны сразу и разрастаются`, row);
}
ok(power(60, 'mildew', { water: 5 }) > 0, 'на повисших листьях болезнь тоже видна');
ok(power(60, 'mildew', { sign: 'n' }) > 0 && getPlantFrame({ ...plant, health: 60, diseases: ['mildew'], sign: 'n' }).layers.some(({ name }) => name.endsWith('-n')), 'болезнь и нехватка питания видны вместе');
ok(getPlantFrame({ ...plant, diseases: ['mites'], health: 50 }).key === getPlantFrame(plant).key, 'болезнь не меняет форму куста');
console.log(bad ? `FAILED ${bad}` : 'ALL OK');
await server.close();
process.exit(bad ? 1 : 0);
