import {createPreviewRouter} from '../server/router.mjs';
async function forward(request){
 const url=new URL(request.url),path=url.searchParams.get('music_path')||'';
 url.pathname='/api/music/'+path;url.searchParams.delete('music_path');
 if(!/^(?:library|songs\/[0-9a-f-]+(?:\/access)?|jobs(?:\/(?:capabilities|[0-9a-f-]+))?)$/i.test(path))return Response.json({error_code:'NOT_FOUND'},{status:404,headers:{'Cache-Control':'no-store'}});
 if(Number(request.headers.get('content-length')||0)>65536)return Response.json({error_code:'REQUEST_TOO_LARGE'},{status:413});
 const handle=createPreviewRouter({origin:url.origin,serverKey:process.env.RUNLU_MUSIC_SUPABASE_SERVER_KEY,freeJobsEnabled:process.env.RUNLU_MUSIC_FREE_JOBS_ENABLED==='true'});
 return handle(new Request(url,{method:request.method,headers:request.headers,body:request.method==='POST'?await request.arrayBuffer():undefined}));
}
export const GET=forward;
export const POST=forward;
