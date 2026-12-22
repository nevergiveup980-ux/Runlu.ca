import {validateTimeline} from './lyric-timeline.mjs';
export function validateRecord(songId,data){
 if(typeof songId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(songId))throw Error('Invalid song ID');
 if(!data||typeof data.lyrics!=='string'||data.lyrics.length>100000)throw Error('Invalid lyrics');
 const timeline=validateTimeline(data.timeline??[]);
 const visual=data.visual??'waves';
 if(!['waves','particles'].includes(visual))throw Error('Invalid visual mode');
 return {songId,lyrics:data.lyrics,timeline,visual,updatedAt:new Date().toISOString()};
}
export function openLyricLibrary(factory=globalThis.indexedDB){
 return new Promise((resolve,reject)=>{
  if(!factory){reject(Error('Local storage unavailable'));return;}
  const req=factory.open('runlu-music-v3',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('lyrics'))req.result.createObjectStore('lyrics',{keyPath:'songId'});};
  req.onerror=()=>reject(req.error||Error('Cannot open lyric library'));
  req.onblocked=()=>reject(Error('Lyric library blocked'));
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
 });
}
function transact(db,mode,fn){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('lyrics',mode),req=fn(tx.objectStore('lyrics'));
  tx.oncomplete=()=>resolve(req.result);
  tx.onabort=tx.onerror=()=>reject(tx.error||Error('Lyric storage failed'));
 });
}
export function loadLyrics(db,songId){return transact(db,'readonly',s=>s.get(songId));}
export function saveLyrics(db,songId,data){const record=validateRecord(songId,data);return transact(db,'readwrite',s=>s.put(record));}
export function exportLyrics(songId,data){return JSON.stringify({format:'RUNLU-LYRICS',version:1,...validateRecord(songId,data)},null,2);}
export function importLyrics(songId,text){
 if(typeof text!=='string'||text.length>5000000)throw Error('Invalid backup size');
 const data=JSON.parse(text);
 if(data.format!=='RUNLU-LYRICS'||data.version!==1||data.songId!==songId)throw Error('Backup song mismatch');
 return validateRecord(songId,data);
}
