// Separate V3-only browser database. No network, V2 access or shared preference changes.
export function openTrackLibrary(factory=globalThis.indexedDB){
 return new Promise((resolve,reject)=>{
  if(!factory)return reject(Error('Storage unavailable'));
  const request=factory.open('runlu-music-v3-local-tracks',1);
  let blocked=false;
  request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id',autoIncrement:true});
  request.onblocked=()=>{blocked=true;reject(Error('Storage blocked'));};
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{const db=request.result;if(blocked){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
 });
}
function transaction(db,mode,operation){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tracks',mode);
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error||Error('Storage failed'));
  const request=operation(tx.objectStore('tracks'));
 });
}
export function validTrack(file){
 return !!file&&typeof file.name==='string'&&/\.mp3$/i.test(file.name)&&file.size>0&&file.size<=50*1024*1024;
}
export function saveTrack(db,file){
 if(!validTrack(file))throw Error('Invalid MP3');
 return transaction(db,'readwrite',store=>store.add({name:file.name,blob:file.slice(0,file.size,'audio/mpeg'),size:file.size,added:Date.now()}));
}
export function listTracks(db){return transaction(db,'readonly',store=>store.getAll());}
export function removeTrack(db,id){return transaction(db,'readwrite',store=>store.delete(id));}

// Commit each valid file in its own transaction, so one bad file cannot undo earlier saves.
export const importTracks=async (files,write,onProgress=()=>{})=>{
 const result={total:files.length,done:0,saved:0,skipped:0,failed:0,items:[]};
 for(const file of files){
  if(!validTrack(file))result.skipped++;
  else{
   try{const id=await write(file);result.saved++;result.items.push({file,id});}
   catch{result.failed++;}
  }
  result.done++;
  onProgress({...result,items:undefined});
 }
 return result;
}
