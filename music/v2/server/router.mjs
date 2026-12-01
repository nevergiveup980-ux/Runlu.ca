import {createMusicHandler} from './handler.mjs';
import {createSupabaseBackend} from './supabase-backend.mjs';
import {createJobHandler} from './jobs.mjs';
import {createJobStore} from './job-store.mjs';
const url='https://ekrnknlawekeoszzkamd.supabase.co',publishableKey='sb_publishable_Jr12gnQ7UrU6Wv9xz4L1aA_bcTZiGqn';
export function createPreviewRouter({origin,serverKey,freeJobsEnabled=false,fetchImpl=fetch}){
 const backend=createSupabaseBackend({url,publishableKey,fetchImpl});
 const store=createJobStore({url,publishableKey,serverKey,fetchImpl});
 const jobs=createJobHandler({backend,store,enabled:freeJobsEnabled&&!!serverKey,allowedOrigins:[origin]});
 const library=createMusicHandler({backend,allowedOrigins:[origin]});
 return request=>/^\/api\/music\/jobs(?:\/|$)/.test(new URL(request.url).pathname)?jobs(request):library(request);
}
