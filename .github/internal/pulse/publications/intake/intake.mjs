// Command-line review. A successful check means structurally ready for review only.
import {readFile,writeFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {project,SOURCE_BLOB} from '../projection.mjs';
import {makeIndex,review} from './gate.mjs';
const [source,proposalFile,output]=process.argv.slice(2);
if(!source||!proposalFile||!output||basename(output)!=='RDE-005E-Review-Report.json')throw Error('Usage: census.json proposal.json RDE-005E-Review-Report.json');
const raw=await readFile(source);await project(raw);
const result=review(makeIndex(JSON.parse(raw),SOURCE_BLOB),JSON.parse(await readFile(proposalFile,'utf8')));
await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({structural_check:result.structural_check,errors:result.errors,warnings:result.warnings,publication_allowed:false},null,2));
if(result.errors.length)process.exitCode=2;
