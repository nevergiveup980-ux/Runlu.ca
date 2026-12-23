import {validateMovie} from './movie-playback.mjs';
export const movieStorageLimit=1024*1024*1024;
export function maySaveMovie(total,size){return Number.isFinite(total)&&total>=0&&Number.isFinite(size)&&size>0&&total+size<=movieStorageLimit;}
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('runlu-v3-movies',1);let blocked=false;
  req.onupgradeneeded=()=>req.result.createObjectStore('movies',{keyPath:'id'});
  req.onblocked=()=>{blocked=true;reject(Error('Storage blocked'));};
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{if(blocked){req.result.close();return;}const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
 });
}
function transaction(db,mode,operation){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('movies',mode);
  const request=operation(tx.objectStore('movies'));
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error||Error('Movie storage failed'));
 });
}
export const createMovieStorage=async ()=>{
 let db=null,cache=null;
 const entries=new Map(),key=id=>new URL('/__runlu_v3_local_movies__/'+id,location.origin).href;
 try{
  db=await openDB();
  for(const item of await transaction(db,'readonly',s=>s.getAll())){
   const {blob,...meta}=item;entries.set('idb:'+meta.id,{...meta,id:'idb:'+meta.id});
  }
 }catch{db?.close();db=null;}
 try{
  if(!/^https?:$/.test(location.protocol)||!globalThis.caches)throw Error('Cache unavailable');
  cache=await caches.open('runlu-v3-local-movies-1');
  for(const req of await cache.keys()){
   try{
    const response=await cache.match(req);if(!response)continue;
    const name=decodeURIComponent(response.headers.get('x-runlu-name')||'');
    const size=Number(response.headers.get('x-runlu-size'));
    if(!name||!Number.isFinite(size)||size<=0)continue;
    const id='cache:'+new URL(req.url).pathname.split('/').pop();
    entries.set(id,{id,name,size,type:response.headers.get('content-type')||'',added:Number(response.headers.get('x-runlu-added'))||0});
   }catch{}
  }
 }catch{cache=null;}
 return {
  get available(){return !!(db||cache);},
  get bytes(){return [...entries.values()].reduce((n,item)=>n+item.size,0);},
  list(){return [...entries.values()].sort((a,b)=>a.added-b.added);},
  async save(file){
   validateMovie(file);
   if(!maySaveMovie(this.bytes,file.size))throw Error('Movie collection limit');
   const token=globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2);
   const meta={name:file.name,size:file.size,type:file.type||(/\.mov$/i.test(file.name)?'video/quicktime':'video/mp4'),added:Date.now()};
   const blob=file.slice(0,file.size,meta.type);
   if(db)try{
    await transaction(db,'readwrite',s=>s.add({...meta,id:token,blob}));
    const record={...meta,id:'idb:'+token};entries.set(record.id,record);return record;
   }catch{}
   if(cache)try{
    await cache.put(key(token),new Response(blob,{headers:{'content-type':meta.type,'x-runlu-name':encodeURIComponent(meta.name),'x-runlu-size':String(meta.size),'x-runlu-added':String(meta.added)}}));
    const record={...meta,id:'cache:'+token};entries.set(record.id,record);return record;
   }catch{}
   throw Error('Movie storage unavailable');
  },
  async load(id){
   const record=entries.get(id);if(!record)throw Error('Movie missing');
   let blob;
   if(id.startsWith('idb:'))blob=(await transaction(db,'readonly',s=>s.get(id.slice(4))))?.blob;
   else blob=await (await cache.match(key(id.slice(6))))?.blob();
   if(!blob||blob.size!==record.size)throw Error('Movie missing');
   return new File([blob],record.name,{type:record.type});
  },
  async remove(id){
   if(!entries.has(id))return;
   if(id.startsWith('idb:'))await transaction(db,'readwrite',s=>s.delete(id.slice(4)));
   else if(!await cache.delete(key(id.slice(6))))throw Error('Movie missing');
   entries.delete(id);
  }
 };
};
