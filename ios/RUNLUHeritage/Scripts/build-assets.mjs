import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const directory = fileURLToPath(new URL('..', import.meta.url));
const revision = '4d2322ce933734d228960de37b51910c04b8711a';
const scratch = mkdtempSync(join(tmpdir(), 'runlu-heritage-'));
const sources = [
  'three-move-record.mjs','rhg006.mjs','tutorial.mjs','language.mjs','board.mjs','comeback-record.mjs','COMEBACK-REPLAY.md',
  'rhg006.test.mjs','tutorial.test.mjs','comeback.test.mjs',
  'gomoku/engine.mjs','gomoku/lessons.mjs','gomoku/language.mjs','gomoku/board.mjs',
  'gomoku/test.mjs','gomoku/tactical.test.mjs','gomoku/lessons.test.mjs','gomoku/integration.test.mjs',
];
const shared = new Set(['three-move-record.mjs', 'rhg006.mjs', 'tutorial.mjs', 'language.mjs']);
const check = process.argv.includes('--check');
function run(file, args, cwd) {
  const result = spawnSync(file, args, { cwd, maxBuffer: 1024 * 1024 });
  if (result.status !== 0) throw Error(result.stderr?.toString() || file + ' did not complete');
  return result.stdout;
}
const hash = data => createHash('sha256').update(data).digest('hex');
function output(name, data) {
  const target = join(directory, 'Resources', name);
  if (!check) writeFileSync(target, data);
  else if (!readFileSync(target).equals(Buffer.from(data))) throw Error(name + ' is out of date');
}
try {
  const entries = {};
  for (const source of sources) {
    const path = 'heritage-games/' + source;
    const data = shared.has(source) ? readFileSync(join(directory, '../..', path))
      : run('git', ['show', revision + ':' + path], directory);
    entries[path] = hash(data);
    const dest = join(scratch, 'web', source);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, data);
  }
  const logo = 'assets/runlu-rising-drop.svg';
  entries[logo] = hash(run('git', ['show', revision + ':' + logo], directory));
  writeFileSync(join(scratch, 'bridge.mjs'), readFileSync(join(directory, 'Scripts/bridge.mjs')));
  const bundle = run(process.env.ESBUILD || 'esbuild',
    ['bridge.mjs', '--bundle', '--format=iife', '--target=safari13', '--charset=utf8'], scratch);
  output('engine.js', bundle);
  output('source-lock.json', JSON.stringify({ revision, shared: [...shared], algorithm: 'SHA-256', assets: entries, bundle: hash(bundle) }, null, 2) + '\n');
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
