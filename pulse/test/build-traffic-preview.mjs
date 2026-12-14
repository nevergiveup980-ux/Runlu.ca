// Explicit local build only. No deploy command, no public output path.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtemp} from 'node:fs/promises';
import {renderDemo,demoLocales} from '../src/traffic-preview.mjs';
const dir=await mkdtemp(join(tmpdir(),'runlu-ti001-preview-'));
await Promise.all(demoLocales.map(locale=>writeFile(join(dir,locale+'.html'),renderDemo(locale),'utf8')));
console.log(dir);
