import {openTrackLibrary,saveTrack,listTracks,removeTrack} from './local-track-library.mjs';
// All stores are origin-local. The cache uses synthetic request keys; it never fetches a URL.
export const createTrackStorage=async ()=>{
 let db=null,cache=null,sequence=0;
 const entries=new Map();
 const fresh=()=>globalThis.crypto?.randomUUID?.()??Date.now()+'-'+(++sequence)+'-'+Math.random().toString(36).slice(2);
 const key=id=>new URL('/__runlu_v3_local_media__/'+id,location.origin).href;
 try{
  db=await openTrackLibrary();
  for(const track of await listTracks(db))entries.set('idb:'+track.id,{...track,id:'idb:'+track.id,persistent:true});
 }catch{db?.close();db=null;}
 try{
  if(!/^https?:$/.test(location.protocol)||!globalThis.caches)throw Error('Cache storage unavailable');
  cache=await caches.open('runlu-v3-local-audio-1');
  for(const request of await cache.keys()){
   try{
    const response=await cache.match(request);if(!response)continue;
    const name=decodeURIComponent(response.headers.get('x-runlu-name')||'');
    const id='cache:'+new URL(request.url).pathname.split('/').pop();
    if(!name)continue;
    const blob=await response.blob();
    entries.set(id,{id,name,blob,size:blob.size,added:Number(response.headers.get('x-runlu-added'))||0,persistent:true});
   }catch{/* A damaged item does not hide the rest of the library. */}
  }
 }catch{cache=null;}
 return {
  get persistentAvailable(){return !!(db||cache);},
  list(){return [...entries.values()].sort((a,b)=>a.added-b.added);},
  async save(file){
   // Materialize bytes rather than retaining an iOS Files provider's temporary file handle.
   let blob;
   try{blob=new Blob([await file.arrayBuffer()],{type:'audio/mpeg'});}catch{blob=file;}
   const record={name:file.name,blob,size:file.size,added:Date.now()};
   if(db){
    try{
     const value=await saveTrack(db,new File([blob],file.name,{type:'audio/mpeg'}));
     const id='idb:'+value;entries.set(id,{...record,id,persistent:true});return {id,persistent:true};
    }catch{/* Try another persistent backend without touching already saved items. */}
   }
   if(cache){
    try{
     const token=fresh(),id='cache:'+token;
     await cache.put(key(token),new Response(blob,{headers:{'Content-Type':'audio/mpeg','x-runlu-name':encodeURIComponent(file.name),'x-runlu-added':String(record.added)}}));
     entries.set(id,{...record,id,persistent:true});return {id,persistent:true};
    }catch{/* Continue in memory; do not pretend this has survived a reload. */}
   }
   const id='session:'+fresh();
   entries.set(id,{...record,id,persistent:false});return {id,persistent:false};
  },
  async remove(id){
   if(!entries.has(id))return;
   if(id.startsWith('idb:'))await removeTrack(db,Number(id.slice(4)));
   if(id.startsWith('cache:'))await cache.delete(key(id.slice(6)));
   entries.delete(id);
  }
 };
};
