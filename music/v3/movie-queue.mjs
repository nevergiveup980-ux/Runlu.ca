import {validateMovie} from './movie-playback.mjs';
// Session-only queue: retain File references rather than copying all movies into memory or storage.
export function appendMovies(queue,files){
 const next=queue.slice();let added=0,skipped=0;
 for(const file of files){
  try{validateMovie(file);next.push(file);added++;}
  catch{skipped++;}
 }
 return {queue:next,added,skipped};
}
export function movieNeighbor(length,index,direction){
 const next=index+direction;
 return Number.isInteger(index)&&Number.isInteger(direction)&&index>=0&&index<length&&next>=0&&next<length?next:null;
}
