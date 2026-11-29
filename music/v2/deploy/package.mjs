// Explicit deployment source allowlist; never include audio, env, .git or other apps.
import {readFile} from 'node:fs/promises';
const paths=['music-studio-v2.html','runlu-language.js','music/ui-language.js','music/v2/studio.css','music/v2/studio.mjs','music/v2/cloud.mjs','music/v2/auth-request.mjs','music/v2/library.mjs','music/v2/media.mjs','music/v2/transport.mjs','music/v2/create.mjs','music/v2/creation-contract.mjs','music-studio-tools/when-the-lights-go-down-v2.json','music/v2/server/handler.mjs','music/v2/server/router.mjs','music/v2/server/jobs.mjs','music/v2/server/job-store.mjs','music/v2/server/supabase-backend.mjs'];
const files=[];
for(const path of paths)files.push({file:path,data:await readFile(path,'utf8')});
let api=await readFile('music/v2/deploy/api.mjs','utf8');
api=api.replace("'../server/router.mjs'","'../music/v2/server/router.mjs'");
files.push({file:'api/music.mjs',data:api});
const publicPaths=paths.filter(p=>!p.includes('/server/'));
files.push({file:'build.mjs',data:`import {mkdir,copyFile} from 'node:fs/promises';import {dirname} from 'node:path';for(const p of ${JSON.stringify(publicPaths)}){await mkdir(dirname('public/'+p),{recursive:true});await copyFile(p,'public/'+p);}`});
files.push({file:'package.json',data:JSON.stringify({private:true,type:'module',engines:{node:'22.x'}})});
files.push({file:'vercel.json',data:JSON.stringify({version:2,buildCommand:'node build.mjs',outputDirectory:'public',rewrites:[{source:'/api/music/:path*',destination:'/api/music?music_path=:path*'},{source:'/',destination:'/music-studio-v2.html'}],headers:[{source:'/(.*)',headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'}]}]})});
process.stdout.write(JSON.stringify(files));
