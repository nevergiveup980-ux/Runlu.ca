// Bound the entire Auth fetch + body read, independently of network abort behavior.
export async function requestAuthJSON(url,options,{fetchImpl=fetch,timeoutMs=20000}={}){
 const controller=new AbortController();let timer;
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{const error=Error('AUTH_TIMEOUT');error.name='TimeoutError';reject(error);controller.abort();},timeoutMs);});
 try{return await Promise.race([(async()=>{const response=await fetchImpl(url,{...options,signal:controller.signal});const data=await response.json().catch(()=>null);return {response,data};})(),deadline]);}
 finally{clearTimeout(timer);}
}
