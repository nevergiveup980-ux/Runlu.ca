// Portable metadata only: no media bytes, browser IDs or network access.
const limit=1000, maxText=1024*1024;
function descriptor(item,max){
 const size=item?.size??item?.file?.size;
 if(typeof item?.name!=='string'||!item.name.trim()||item.name.length>512||!Number.isSafeInteger(size)||size<=0||size>max)return null;
 return {name:item.name,size};
}
const song=item=>descriptor(item,50*1024*1024), film=item=>descriptor(item,512*1024*1024);
const same=(a,b)=>a&&b&&a.name===b.name&&a.size===b.size;
export function createPortableBackup(tracks,films,getLink){
 const links=[];let skipped=0;
 for(const track of tracks){
  const id=getLink(track.id);if(!id)continue;
  const t=song(track),f=film(films.find(x=>x.id===id));
  if(!t||!f||links.length>=limit){skipped++;continue;}
  // An ambiguous export cannot be restored safely.
  if(tracks.filter(x=>same(song(x),t)).length!==1){skipped++;continue;}
  links.push({song:t,film:f});
 }
 return {manifest:{format:'RUNLU-MUSIC-SONG-FILM-LINKS',version:1,links},skipped};
}
export function parsePortableBackup(text){
 if(typeof text!=='string'||text.length>maxText)throw Error('Invalid backup');
 const p=JSON.parse(text);
 if(p?.format!=='RUNLU-MUSIC-SONG-FILM-LINKS'||p.version!==1||!Array.isArray(p.links)||p.links.length>limit)throw Error('Invalid backup');
 const keys=new Set();
 return p.links.map(row=>{
  const t=song(row?.song),f=film(row?.film);
  if(!t||!f)throw Error('Invalid backup');
  const key=JSON.stringify(t);if(keys.has(key))throw Error('Duplicate song');keys.add(key);
  return {song:t,film:f};
 });
}
export function planPortableRestore(links,tracks,films,getLink){
 const matches=[];let missing=0,ambiguous=0,existing=0;
 for(const row of links){
  const ts=tracks.filter(t=>same(song(t),row.song)),fs=films.filter(f=>same(film(f),row.film));
  if(ts.length>1||fs.length>1){ambiguous++;continue;}
  if(!ts.length||!fs.length){missing++;continue;}
  if(getLink(ts[0].id)){existing++;continue;}
  matches.push({track:ts[0].id,movie:fs[0].id});
 }
 return {matches,missing,ambiguous,existing};
}
