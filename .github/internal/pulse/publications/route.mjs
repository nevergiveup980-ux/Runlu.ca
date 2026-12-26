// Candidate only. Not imported by the production PULSE Worker.
// The caller must first pass the existing outer Access gate. Inject an independent
// verified authorizer and exact private delivery hostname. No default authorization.
import {project} from './projection.mjs';
import {render} from './render.mjs';
const headers={'cache-control':'private, no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const reject=(status)=>new Response(null,{status,headers});
export async function handlePublications(request,{enabled=false,deliveryHost,authorize,censusBytes}={}){
 const url=new URL(request.url),path=url.pathname;
 if(path!=='/publications/'&&path!=='/api/publications')return null;
 if(enabled!==true||typeof deliveryHost!=='string'||!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(deliveryHost)||url.protocol!=='https:'||url.host!==deliveryHost||url.search||url.hash)return reject(404);
 if(request.method!=='GET')return reject(405);
 if(typeof authorize!=='function')return reject(403);
 try{if(await authorize(request)!==true)return reject(403)}catch{return reject(403)}
 try{
  const snapshot=await project(censusBytes);
  return path==='/api/publications'?new Response(JSON.stringify(snapshot),{headers:{...headers,'content-type':'application/json; charset=utf-8'}}):new Response(render(snapshot),{headers:{...headers,'content-type':'text/html; charset=utf-8'}});
 }catch{return reject(503)}
}
