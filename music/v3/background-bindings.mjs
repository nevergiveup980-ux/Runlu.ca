// Only stable, origin-local IDs are stored; no media bytes or names are copied.
export function createBackgroundBindings(storage){
 const key='runlu-v3-background-bindings-1';
 const entries=new Map();
 let durable=false;
 const stable=id=>typeof id==='string'&&/^(idb|cache):[\w-]+$/.test(id);
 try{
  const data=JSON.parse(storage.getItem(key)||'[]');
  if(Array.isArray(data))for(const item of data)if(Array.isArray(item)&&stable(item[0])&&stable(item[1]))entries.set(item[0],item[1]);
  durable=true;
 }catch{}
 const valid=id=>stable(id)||(typeof id==='string'&&/^session:[\w-]+$/.test(id));
 function persist(){
  try{storage.setItem(key,JSON.stringify([...entries].filter(([t,m])=>stable(t)&&stable(m))));durable=true;}catch{durable=false;}
  return durable;
 }
 return {
  get durable(){return durable;},
  get(track){return entries.get(track)||null;},
  isSaved(track){return durable&&stable(track)&&stable(entries.get(track));},
  set(track,movie){if(!valid(track)||!valid(movie))throw Error('Track and movie required');entries.set(track,movie);const ok=persist();return ok&&stable(track)&&stable(movie);},
  removeTrack(track){entries.delete(track);return persist();},
  removeMovie(movie){for(const [track,id] of entries)if(id===movie)entries.delete(track);return persist();}
 };
}
