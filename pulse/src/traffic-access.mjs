// TI-001 candidate: copied from Global Footprint access.mjs at 7949ea08e9f8ca304fc5bbed31cf016096aa5a81.
// Production supplies the existing Access issuer, application AUD and owner email.
function decode(input){
 if(typeof input!=='string'||!input||!/^[a-zA-Z0-9_-]+$/.test(input))throw Error('Invalid base64url');
 return Uint8Array.from(atob(input.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
}
const json=input=>JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(decode(input)));
export function createAccessAuthorizer({issuer,audience,ownerEmail,fetcher=(input,init)=>globalThis.fetch(input,init),now=()=>Date.now()}){
 const origin=new URL(issuer);
 if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(origin.origin)||origin.origin!==issuer
   ||typeof audience!=='string'||!audience||typeof ownerEmail!=='string'||!ownerEmail.includes('@'))throw Error('Invalid Access configuration');
 const endpoint=new URL('/cdn-cgi/access/certs',issuer);
 let cache=new Map(),pending,lastRefresh=-Infinity;
 async function refresh(){
   const r=await fetcher(endpoint,{redirect:'manual',headers:{Accept:'application/json'}});
   if(!r.ok)throw Error('Key set unavailable');
   const {keys}=await r.json();if(!Array.isArray(keys)||keys.length>20)throw Error('Invalid key set');
   const next=new Map(), seen=new Set();
   for(const key of keys){
     if(typeof key?.kid!=='string'||!key.kid||seen.has(key.kid))throw Error('Invalid key identifier');
     seen.add(key.kid);
     if(key.kty==='RSA'&&key.n&&key.e&&(!key.alg||key.alg==='RS256')&&(!key.use||key.use==='sig')){
       next.set(key.kid,await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']));
     }
   }
   if(!next.size)throw Error('No signing keys');
   cache=next;lastRefresh=now();
 }
 return async request=>{
   try {
     const headerToken=request.headers.get('cf-access-jwt-assertion');
     // The browser Access cookie is an app JWT too; it is never trusted without the same verification.
     const cookies=(request.headers.get('cookie')??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith('CF_Authorization='));
     const token=headerToken??(cookies.length===1?cookies[0].slice('CF_Authorization='.length):null);
     if(!token||token.length>16384)return false;
     const seg=token.split('.');if(seg.length!==3)return false;
     const [h,p,sig]=seg,header=json(h),claims=json(p), t=now()/1000;
     if(header.alg!=='RS256'||typeof header.kid!=='string'||header.crit!==undefined
       ||claims.iss!==issuer||claims.type!=='app'||claims.email?.toLowerCase()!==ownerEmail.toLowerCase()
       ||!(claims.aud===audience||(Array.isArray(claims.aud)&&claims.aud.includes(audience)))
       ||!Number.isSafeInteger(claims.exp)||claims.exp<=t||!Number.isSafeInteger(claims.iat)||claims.iat>t+30
       ||(claims.nbf!==undefined&&(!Number.isSafeInteger(claims.nbf)||claims.nbf>t)))return false;
     const age=now()-lastRefresh;
     if(age>=300000||(!cache.has(header.kid)&&age>=15000)){
       pending??=refresh().finally(()=>{pending=null;});
       await pending;
     }
     const key=cache.get(header.kid);
     return !!key&&await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(sig),new TextEncoder().encode(h+'.'+p));
   }catch{return false;}
 };
}
