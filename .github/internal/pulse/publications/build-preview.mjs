import {readFile,writeFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {project} from './projection.mjs';
import {render} from './render.mjs';
const [source,output]=process.argv.slice(2);
if(!source||!output||basename(output)!=='RDE-005D-PULSE-Publications-Preview.html')throw Error('Independent preview filename required');
const snapshot=await project(await readFile(source));
await writeFile(output,render(snapshot));
console.log(JSON.stringify(snapshot.metrics,null,2));
