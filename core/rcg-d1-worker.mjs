import {handleChat,writeWindow} from "./rcg-d1-api.mjs";
import {scheduledCandidate} from "./rcg-d1-grant-closer.mjs";
// Preview only. No production routes or moderation endpoints.
export default {
 // Await D1 confirmation; rejection is visible as a failed scheduled invocation.
 // Do not swallow failures, change flags, open a grant, or use management credentials.
 async scheduled(controller,env){
  const result=await scheduledCandidate(controller,env);
  console.info("RCG close-only tick",result.closed);
 },
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.protocol!=="https:"||url.origin!==env.RCG_ORIGIN)return new Response("Forbidden",{status:403});
  if(url.pathname==="/api/rcg-preview-ready"){
   if(request.method!=="GET"||url.search)return new Response("Bad request",{status:400});
   const window=await writeWindow(env), enabled=window!==null;
   return new Response(JSON.stringify({enabled,mode:"isolated-preview",...(enabled?{writeUntilUtc:new Date(window.cutoff).toISOString(),serverNowUtc:new Date().toISOString()}: {})}),{headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }
  if(url.pathname==="/api/rcg-chat"){
   if(url.search)return new Response("Bad request",{status:400});
   return handleChat(request,env);
  }
  if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405});
  const allowed=new Set(["/chat.html","/chat.css","/chat-i18n.js","/chat-history.js","/chat-api.js","/chat-rooms.js","/chat-controller.js","/chat.js","/chat-runtime.js","/chat-refresh.js","/chat-preview-bootstrap.js"]);
  if(!allowed.has(url.pathname)||!env.ASSETS)return new Response("Not found",{status:404});
  const response=await env.ASSETS.fetch(request);
  const headers=new Headers(response.headers);
  headers.set("X-Robots-Tag","noindex, nofollow");
  headers.set("X-Content-Type-Options","nosniff");
  headers.set("Referrer-Policy","no-referrer");
  headers.set("X-Frame-Options","DENY");
  return new Response(response.body,{status:response.status,headers});
 }
};
