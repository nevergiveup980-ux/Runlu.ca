import {createWindowClock,createWriteFence,grantWindow,grantEligible,sameGrant} from "./rcg-d1-write-window.mjs";
import {createMessageStore} from "./rcg-d1-messages.mjs";
import {createIdentityStore,credentialHash} from "./rcg-d1-identities.mjs";
import {createCommunityStore} from "./rcg-d1-community.mjs";
import {readSessionCookie,issueSessionCookie,clearSessionCookie} from "./rcg-session-cookie.js";
// Shared readiness and mutation gate. Configuration values must be explicit strings.
function validD1(db){return !!db&&typeof db.prepare==="function"&&typeof db.batch==="function";}
const windowClock=createWindowClock();
function configuredGrant(env){
 if(!(env?.RCG_PREVIEW_ACTIVE==="true"&&env.RCG_ENABLE_WRITES==="true"&&validD1(env.RCG_DB)&&typeof env.RCG_ABUSE_SECRET==="string"&&env.RCG_ABUSE_SECRET.length>=32&&!/\s/.test(env.RCG_ABUSE_SECRET)))return null;
 const window=grantWindow(env);
 if(!windowClock(env)||!window)return null;
 return window;
}
export async function writeWindow(env){
 const window=configuredGrant(env);
 if(!window||!await grantEligible(env.RCG_DB,window)||!sameGrant(window,configuredGrant(env)))return null;
 return window;
}
export async function writesEnabled(env){return await writeWindow(env)!==null;}
const readActions=new Set(["history","status","message_state"]);
const json=(data,status=200,cookie)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(cookie?{"Set-Cookie":cookie}:{})}});
async function readBody(request){
 const reader=request.body?.getReader();if(!reader)throw Error("invalid_input");
 const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw Error("too_large");}body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}finally{reader.releaseLock();}
}
async function abuseKey(request,secret){
 const ip=request.headers.get("CF-Connecting-IP");
 if(!ip||typeof secret!=="string"||secret.length<32)throw Error("unavailable");
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(ip))),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function handleChat(request,env){
 if(request.method!=="POST")return json({error:"method_not_allowed"},405);
 if(!env.RCG_ORIGIN||new URL(request.url).origin!==env.RCG_ORIGIN||request.headers.get("Origin")!==env.RCG_ORIGIN)return json({error:"forbidden"},403);
 if(request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="application/json")return json({error:"invalid_input"},415);
 try{
 const p=await readBody(request);if(!p||typeof p!=="object"||Array.isArray(p))throw Error("invalid_input");
 // Fail closed before business database operations; only grant eligibility is read.
 const window=readActions.has(p.action)?null:await writeWindow(env);
 if(!readActions.has(p.action)&&!window)return json({error:"preview_read_only"},503);
 if(!validD1(env.RCG_DB))return json({error:"forbidden"},403);
 const fence=createWriteFence(env.RCG_DB,window,()=>sameGrant(window,configuredGrant(env)));
 const messages=createMessageStore(env.RCG_DB,fence), identities=createIdentityStore(env.RCG_DB,fence), community=createCommunityStore(env.RCG_DB,fence);
 const token=readSessionCookie(request.headers.get("Cookie")),hash=token?await credentialHash(token):null;
 if(p.action==="history"){
 let before=null;if(p.before!=null){if(typeof p.before.time!=="string")throw Error("invalid_cursor");const time=Date.parse(p.before.time);if(!Number.isSafeInteger(time)||new Date(time).toISOString()!==p.before.time)throw Error("invalid_cursor");before={time,id:p.before.id};}
 return json({messages:await messages.history(p.room,before)});
 }
 if(p.action==="status"){const status=hash?await identities.status(hash):{valid:false};return json(status,200,status.valid?undefined:clearSessionCookie());}
 if(p.action==="message_state"){
 if(!hash||!(await identities.status(hash)).valid)return json({error:"invalid_session"},401);
 if(!Array.isArray(p.ids)||p.ids.length>30||p.ids.some(id=>typeof id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))throw Error("invalid_input");
 const ids=[...new Set(p.ids)];if(!ids.length)return json({states:[]});
 const r=await env.RCG_DB.prepare("SELECT m.id AS message_id,m.author_id=i.id AS owned,EXISTS(SELECT 1 FROM reactions x WHERE x.message_id=m.id AND x.identity_id=i.id) AS reacted FROM messages m CROSS JOIN identities i WHERE i.token_hash=? AND i.revoked_at IS NULL AND i.expires_at>? AND m.deleted_at IS NULL AND m.id IN ("+ids.map(()=>"?").join(",")+")").bind(hash,Date.now(),...ids).all();
 return json({states:r.results.map(x=>({message_id:x.message_id,owned:!!x.owned,reacted:!!x.reacted}))});
 }
 if(p.action==="issue"){if(hash&&(await identities.status(hash)).valid)return json({error:"session_exists"},409);const r=await identities.issue(p.nickname,await abuseKey(request,env.RCG_ABUSE_SECRET));return json({created:true,nickname:r.nickname},200,issueSessionCookie(r.token,89*86400));}
 if(!hash)return json({error:"invalid_session"},401);
 if(p.action==="revoke"){await identities.revoke(hash);return json({revoked:true},200,clearSessionCookie());}
 const status=await identities.status(hash);if(!status.valid)return json({error:"invalid_session"},401,clearSessionCookie());
 if(status.blocked&&p.action!=="delete")return json({error:"blocked"},403);
 switch(p.action){
 case "publish":return json({id:await messages.publish(hash,p.room,p.body,p.reply_to??null)});
 case "delete":await messages.remove(hash,p.message);return json({deleted:true});
 case "react":{
 await community.react(hash,p.message,p.active);
 const row=await env.RCG_DB.prepare("SELECT EXISTS(SELECT 1 FROM reactions r WHERE r.message_id=m.id AND r.identity_id=i.id) AS active FROM messages m CROSS JOIN identities i WHERE m.id=? AND m.deleted_at IS NULL AND i.token_hash=? AND i.blocked=0 AND i.revoked_at IS NULL AND i.expires_at>?").bind(p.message,hash,Date.now()).first();
 return row?json({active:!!row.active}):json({error:"reaction_denied"},403);
 }
 case "report":{
 const r=await community.report(hash,p.message,p.reason);
 return r.accepted?json({reported:true}):json({error:"report_denied"},409);
 }
 default:return json({error:"invalid_action"},400);
 }
 }catch(e){
 const code=e instanceof Error?e.message:"";
 if(code==="preview_read_only")return json({error:code},503);
 if(code==="too_large")return json({error:"too_large"},413);
 if(["invalid_input","invalid_cursor","invalid_body","invalid_reason"].includes(code)||e instanceof SyntaxError)return json({error:"invalid_input"},400);
 if(["publish_denied","delete_denied","invalid_session"].includes(code))return json({error:code},403);
 return json({error:"request_failed"},503);
 }
}
