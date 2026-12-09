// Additive integration. The existing PULSE Worker remains the source for its dashboard and API.
import {handleFootprint} from './server.mjs';
const OVERVIEW_LINK='<p style="margin:0 0 .8rem"><a href="/global-footprint/" style="text-decoration:underline"><span lang="en">Global Footprint</span> · <span lang="zh-CN">全球足迹</span></a></p>';
export async function pulseWithFootprint(request,env,ctx,{legacyFetch,authorize,db,host,deliveryHost,assets}){
 const opts={authorize,db,host,deliveryHost,assets};
 const gf=await handleFootprint(request,opts);
 if(gf)return gf;
 const url=new URL(request.url);
 const overview=request.method==='GET'&&deliveryHost&&url.protocol==='https:'&&url.host===deliveryHost
   &&(url.pathname==='/'||url.pathname==='/index.html');
 const response=await legacyFetch(request,env,ctx);
 if(!overview||response.status!==200||!/^text\/html(?:;|$)/i.test(response.headers.get('content-type')??''))return response;
 try{
   if(typeof authorize!=='function'||!await authorize(request))return response;
 }catch{return response;}
 const html=await response.text();
 const withLink=/<\/header\s*>/i.test(html)?html.replace(/<\/header\s*>/i,m=>OVERVIEW_LINK+m)
   :html.replace(/<body(?:\s[^>]*)?>/i,m=>m+OVERVIEW_LINK);
 const headers=new Headers(response.headers);
 for(const name of ['content-length','content-encoding','etag','content-md5','content-digest','digest','last-modified'])headers.delete(name);
 headers.set('cache-control','private, no-store');
 return new Response(withLink,{status:response.status,statusText:response.statusText,headers});
}
