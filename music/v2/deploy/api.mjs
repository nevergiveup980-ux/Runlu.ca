import {createMusicHandler} from '../server/handler.mjs';
import {createSupabaseBackend} from '../server/supabase-backend.mjs';
const backend=createSupabaseBackend({url:'https://ekrnknlawekeoszzkamd.supabase.co',publishableKey:'sb_publishable_Jr12gnQ7UrU6Wv9xz4L1aA_bcTZiGqn'});
// Deployment passes the original API path through an internal rewrite parameter.
export async function GET(request) {
 const url=new URL(request.url),path=url.searchParams.get('music_path')||'';
 url.pathname='/api/music/'+path;url.searchParams.delete('music_path');
 // Only library metadata and short-lived access tickets. MP3 bytes go directly
 // from private Storage to the authorized browser, avoiding function body limits.
 if(!/^(?:library|songs\/[0-9a-f-]+(?:\/access)?)$/i.test(path))return Response.json({error_code:'NOT_FOUND'},{status:404,headers:{'Cache-Control':'no-store'}});
 const handler=createMusicHandler({backend,allowedOrigins:[url.origin]});
 return handler(new Request(url,{method:'GET',headers:request.headers}));
}
export function POST(){return Response.json({error_code:'METHOD_NOT_ALLOWED'},{status:405,headers:{'Cache-Control':'no-store'}});}
