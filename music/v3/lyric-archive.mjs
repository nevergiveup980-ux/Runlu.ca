import {validateTimeline} from './lyric-timeline.mjs';
const prefix='runlu-v3-lyric-archive-1:';
const max=1024*1024;
function trackKey(track){
 if(!track||typeof track.id!=='string'||!/^(idb|cache|session):[\w-]+$/.test(track.id)||typeof track.name!=='string'||!Number.isSafeInteger(track.size)||track.size<=0)throw Error('Invalid song identity');
 return prefix+track.id;
}
function clean(track,record){
 if(!record||record.name!==track.name||record.size!==track.size||!Number.isFinite(record.duration)||record.duration<=0||record.duration>86400||!Number.isFinite(record.offset)||Math.abs(record.offset)>10||typeof record.source!=='string'||record.source.length>250000)throw Error('Invalid lyric archive');
 const timeline=validateTimeline(record.timeline);
 if(!timeline.length||timeline.at(-1).end>record.duration||!Number.isInteger(record.exact)||record.exact<0||record.exact>timeline.length)throw Error('Invalid lyric archive');
 return {version:1,name:track.name,size:track.size,duration:record.duration,offset:record.offset,source:record.source,exact:record.exact,timeline};
}
export function createLyricArchive(storage){
 const memory=new Map();
 return {
  get(track){
   if(!track)return null;
   try{
    const key=trackKey(track);
    if(memory.has(key)){
     const item=memory.get(key);if(!item)return null;
     return {record:clean(track,item.record),persistent:item.persistent};
    }
    if(!track.persistent)return null;
    const text=storage.getItem(key);
    if(!text||text.length>max)return null;
    const raw=JSON.parse(text);if(raw.version!==1)return null;
    const record=clean(track,raw);
    return {record,persistent:true};
   }catch{return null;}
  },
  save(track,record){
   const key=trackKey(track),safe=clean(track,{...record,name:track.name,size:track.size});
   const text=JSON.stringify(safe);
   if(text.length>max)throw Error('Lyric archive too large');
   let persistent=false;
   if(track.persistent)try{storage.setItem(key,text);persistent=true;}catch{}
   memory.set(key,{record:safe,persistent});
   return persistent;
  },
  remove(track){
   const key=trackKey(track);memory.set(key,null);
   if(track.persistent)try{storage.removeItem(key);}catch{return false;}
   return true;
  }
 };
}
