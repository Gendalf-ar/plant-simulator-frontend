import { createRequire } from 'module'; import fs from 'fs';
const R = process.argv[2]; const { createServer } = await import('file:///' + createRequire(R + '/package.json').resolve('vite').replace('index.cjs', 'node/index.js'));
const s = await createServer({ root: R, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'silent' });
const { EQUIPMENT_SHOP } = await s.ssrLoadModule('/src/config/equipment/index.ts'); const { getEquipmentImage } = await s.ssrLoadModule('/src/data/imagePaths.ts');
let n = 0; for (const [k, list] of Object.entries(EQUIPMENT_SHOP)) for (const i of list) { n++; const p = getEquipmentImage(i.id); if (!p || !fs.existsSync(R + '/public' + p)) console.log('FAIL', k, i.id, p); }
console.log('items', n); await s.close(); process.exit();
