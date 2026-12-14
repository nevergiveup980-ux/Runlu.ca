// Independent candidate only. Not imported by the production entrypoint.
// Exact preview hostname and verified owner identity precede all reads.
import {createAccessAuthorizer} from './traffic-access.mjs';
import {readTrafficReport} from './traffic-report-reader.mjs';
import {renderDemo,renderLive,demoLocales} from './traffic-preview.mjs';
export function createTrafficPreview({hostname,access,readAnalytics}={}){
 if(typeof hostname!=='string'||!/^ti-preview\.[a-z0-9.-]+$/.test(hostname))throw Error('Invalid preview hostname');
 const authorize=createAccessAuthorizer(access);
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
 const reply=(body,status=200,type='text/plain; charset=utf-8')=>new Response(body,{status,headers:{...headers,'Content-Type':type}});
 return async request=>{
  const url=new URL(request.url);
  if(url.protocol!=='https:'||url.hostname!==hostname||url.port)return reply('Not found',404);
  if(!await authorize(request))return reply('Forbidden',403);
  if(request.method!=='GET')return reply('Method not allowed',405);
  if(url.pathname==='/api/report'){
   const raw=url.searchParams.getAll('days');
   if(raw.length>1||raw.some(x=>!['1','7','30'].includes(x)))return reply('Invalid range',400);
   const report=await readTrafficReport({readAnalytics,days:raw.length?Number(raw[0]):7});
   return reply(JSON.stringify(report),report.status==='observed'?200:503,'application/json; charset=utf-8');
  }
  const locale=url.pathname==='/'?'en':url.pathname.slice(1,-5);
  if(url.pathname!=='/'&&(!url.pathname.endsWith('.html')||!demoLocales.includes(locale)))return reply('Not found',404);
  const modes=url.searchParams.getAll('mode'),ranges=url.searchParams.getAll('days');
  if(modes.length>1||modes.some(x=>!['live','demo'].includes(x))||ranges.length>1||ranges.some(x=>!['1','7','30'].includes(x)))return reply('Invalid range or mode',400);
  if(modes[0]==='live'){
   const days=ranges.length?Number(ranges[0]):7;
   const report=await readTrafficReport({readAnalytics,days});
   return reply(renderLive(locale,report,days),report.status==='observed'?200:503,'text/html; charset=utf-8');
  }
  return reply(renderDemo(locale),200,'text/html; charset=utf-8');
 };
}
