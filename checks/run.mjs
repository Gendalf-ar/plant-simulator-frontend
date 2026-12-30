// Запускает проверки игры: npm run checks            — все
//                          npm run checks logic soil — только названные
// Рядом с папкой игры должна лежать папка сервера plant-simulator-backend (или путь к ней в BACKEND_DIR).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const here = import.meta.dirname, root = path.resolve(here, '..');
const backend = path.resolve(process.env.BACKEND_DIR ?? path.join(root, '../plant-simulator-backend'));
const logs = path.join(root, 'node_modules/.checks/logs');
const TIMEOUT = 5 * 60_000;
// Эти проверки состоят из нескольких частей
const PARTS = { soil: 'abcd', hydro: 'abcdefghij', crop: '01234' };

if (!existsSync(path.join(root, 'node_modules/vite'))) { console.error('Сначала выполните npm ci'); process.exit(2); }
if (!existsSync(path.join(backend, 'src'))) { console.error('Не найдена папка сервера: ' + backend); process.exit(2); }
mkdirSync(logs, { recursive: true });

const names = readdirSync(here).filter(f => f.endsWith('.mjs') && f !== 'run.mjs').map(f => f.slice(0, -4));
const wanted = process.argv.slice(2), unknown = wanted.filter(n => !names.includes(n));
if (unknown.length) { console.error('Нет такой проверки: ' + unknown.join(', ')); process.exit(2); }
const queue = names.filter(n => !wanted.length || wanted.includes(n)).flatMap(n => PARTS[n] ? [...PARTS[n]].map(p => [n, p]) : [[n]]);
const total = queue.length, failed = [];

/** Windows иногда на миг запрещает запуск, поэтому пробуем ещё несколько раз */
const launch = async (args, options) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return spawn(process.execPath, args, options);
    } catch (error) {
      if (error.code !== 'EPERM' || attempt === 5) throw error;
      await new Promise(next => setTimeout(next, attempt * 1000));
    }
  }
};

const run = async ([name, part]) => {
  const title = part ? `${name}-${part}` : name, started = Date.now();
  // Самому характеру семян нужен настоящий бросок
  const plain = name === 'nature' || name === 'select' ? [] : ['--import', pathToFileURL(path.join(here, 'lib/plain-seeds.mjs')).href];
  const child = await launch([...plain, path.join(here, name + '.mjs'), root.replaceAll('\\', '/'), ...(part ? [part] : [])],
    { cwd: root, env: { ...process.env, BACKEND_DIR: backend.replaceAll('\\', '/') }, stdio: ['ignore', 'pipe', 'pipe'], timeout: TIMEOUT });
  let text = '';
  child.stdout.setEncoding('utf8').on('data', d => { text += d; });
  child.stderr.setEncoding('utf8').on('data', d => { text += d; });
  await new Promise(done => child.on('close', (code, signal) => {
    writeFileSync(path.join(logs, title + '.txt'), text);
    // Часть проверок пишет FAIL, но завершается с кодом 0, поэтому смотрим и на текст
    const bad = text.split('\n').filter(l => /^\s*(FAIL|BAD|not ok)\b/.test(l));
    const isOk = code === 0 && !bad.length;
    if (!isOk) failed.push(title);
    console.log(`${isOk ? 'ok  ' : 'FAIL'} ${title} (${((Date.now() - started) / 1000).toFixed(0)} с)${signal ? ' — не уложилась во время' : ''}`);
    if (!isOk) console.log((bad.length ? bad : text.trim().split('\n').slice(-5)).slice(0, 10).map(l => '       ' + l).join('\n'));
    done();
  }));
};

await Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism() - 1)) }, async () => { while (queue.length) await run(queue.shift()); }));
console.log(failed.length ? `\nНе прошли ${failed.length} из ${total}: ${failed.join(', ')}` : `\nВсе проверки прошли: ${total}`);
process.exit(failed.length ? 1 : 0);
