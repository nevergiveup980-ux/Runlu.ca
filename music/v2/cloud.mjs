import {requestAuthJSON} from './auth-request.mjs';
import {addTransport} from './transport.mjs';
import {connectMedia} from './media.mjs';
// Explicit account-library login. Tokens stay in memory and never enter URLs/storage.
const ROOT='https://ekrnknlawekeoszzkamd.supabase.co';
const KEY='sb_publishable_Jr12gnQ7UrU6Wv9xz4L1aA_bcTZiGqn';
const $=id=>document.getElementById(id);
let authMode='signin';
let session=null,epoch=0,nextCursor=null,listSequence=0;const urls=new Set(),mediaCleanups=new Set();
function message(text,{reveal=false,error=false}={}){const el=$('cloud-status');el.textContent=text;el.dataset.tone=error?'error':'info';el.setAttribute('role',error?'alert':'status');el.setAttribute('aria-live',error?'assertive':'polite');if(reveal){document.activeElement?.blur?.();el.focus({preventScroll:true});el.scrollIntoView({block:'center'});}}
function clear(){ if(authPending){authInterrupted=true;authAttempt++;authBusy(false);$('cloud-password').value='';$('cloud-confirm').value='';message('页面已切换，请求结果尚未确认。请先检查邮箱，再手动登录；不会自动重发。',{error:true});} $('account-nav').textContent='登录／注册';window.dispatchEvent(new Event('runlu:music-session-ended')); $('cloud-auth-modes').hidden=false;$('cloud-login').hidden=false;$('cloud-help').hidden=false;$('cloud-account').hidden=true;$('cloud-account').textContent='';$('cloud-refresh').disabled=true;$('cloud-logout').disabled=true;epoch++;listSequence++;document.querySelectorAll('#cloud-songs audio').forEach(audio=>{audio.pause();audio.removeAttribute('src');audio.load();});session=null;nextCursor=null;for(const cleanup of mediaCleanups)cleanup();mediaCleanups.clear();for(const url of urls)URL.revokeObjectURL(url);urls.clear();$('cloud-songs').replaceChildren();$('cloud-more').hidden=true;}
async function api(path,options={}){
 if(!session||Date.now()>=session.expires_at){clear();message('会话已过期，请重新登录。');throw Error('会话已过期，请重新登录。');}
 let response;try{response=await fetch('/api/music/'+path,{...options,headers:{Authorization:'Bearer '+session.access_token,...options.headers},cache:'no-store',signal:AbortSignal.timeout(20000)});}catch{throw Error(path.startsWith('jobs')?'任务请求未确认，请稍后手动重试；不会自动提交新任务。':'已登录，但无法连接歌曲服务，请稍后点击刷新。');}
 const data=await response.json().catch(()=>({}));
 if(!response.ok&&path.startsWith('jobs')){const errors={FREE_JOB_LIMIT:'已达到 24 小时内 20 个免费任务上限，请稍后再试。',NOT_FOUND:'任务不存在或无权访问。',FREE_JOBS_NOT_CONFIGURED:'免费任务服务尚待配置，请联系管理员。',PAID_GENERATION_DISABLED:'收费生成保持关闭。',IDEMPOTENCY_CONFLICT:'同一任务的内容发生冲突，请修改后重新提交。',INVALID_REQUEST:'创作内容无效，请重新检查。'};if(response.status!==401)throw Error(errors[data.error_code]||'任务服务暂不可用，请稍后手动重试。');}
 if(response.status===401){clear();message('登录已失效，请重新登录。');throw Error('登录已失效，请重新登录。');}
 if(!response.ok)throw Error(({NOT_FOUND:'歌曲不存在或无权访问。',AUDIO_NOT_READY:'歌曲尚未保存为可播放音频。',BACKEND_UNAVAILABLE:'歌曲服务暂不可用，请在本机验收服务器打开本页。'})[data.error_code]||'请求失败，请重试。');
 return data;
}
function addSong(row){
 const card=document.createElement('article'),heading=document.createElement('h3'),meta=document.createElement('small'),audio=document.createElement('audio'),play=document.createElement('button'),download=document.createElement('button'),saveLink=document.createElement('a'),note=document.createElement('p');
 heading.textContent=`${row.title} · ${row.version}`;
 meta.textContent=`${new Date(row.created_at).toLocaleString()} · ${row.duration?Math.round(row.duration)+' 秒':'等待音频'} · ${row.status}`;
 audio.controls=true;audio.preload='metadata';audio.setAttribute('aria-label',heading.textContent);
 saveLink.hidden=true;saveLink.textContent='未开始下载？点此打开或保存 MP3';saveLink.target='_blank';saveLink.rel='noopener';
 play.textContent='试听 / 刷新播放链接';download.textContent='Download MP3';play.disabled=download.disabled=!row.audio_available;note.setAttribute('role','status');
 mediaCleanups.add(connectMedia(audio,row.title,row.version,()=>{note.textContent='请点击播放器继续播放。';}));
 let playbackURL=null;
 audio.onerror=()=>{note.textContent='播放链接可能已过期，点击“刷新播放链接”重新获取，无需重新生成。';};
 play.onclick=async()=>{
  const ticket=epoch,time=audio.currentTime||0;play.disabled=true;
  try{const data=await api(`songs/${row.id}/access`);if(ticket!==epoch)return;
   const target=new URL(data.url);if(target.origin!==ROOT)throw Error('下载地址无效。');
   const response=await fetch(target,{cache:'no-store',signal:AbortSignal.timeout(60000)});
   if(!response.ok)throw Error('下载失败或链接已过期，请重试。');
   const blob=await response.blob();if(ticket!==epoch)return;
   if(!blob.size||blob.size>50*1024*1024||!/^audio\/mpeg/.test(blob.type))throw Error('未返回有效 MP3。');
   const previous=playbackURL;playbackURL=URL.createObjectURL(blob);urls.add(playbackURL);
   audio.src=playbackURL;if(previous){URL.revokeObjectURL(previous);urls.delete(previous);}
   audio.onloadedmetadata=()=>{if(ticket===epoch&&time<audio.duration)audio.currentTime=time;};audio.load();note.textContent='链接已更新，请点击播放器播放。';
  }catch(error){note.textContent=error.message;}finally{play.disabled=false;}
 };
 audio.preparePlayback=()=>play.onclick();
 download.onclick=async()=>{
  const ticket=epoch;download.disabled=true;
  try{const data=await api(`songs/${row.id}/access?download=1`);if(ticket!==epoch)return;
   const target=new URL(data.url);if(target.origin!==ROOT)throw Error('下载地址无效。');
   const response=await fetch(target,{cache:'no-store',signal:AbortSignal.timeout(60000)});
   if(!response.ok)throw Error('下载失败或链接已过期，请重试。');
   const blob=await response.blob();if(ticket!==epoch)return;if(!blob.size||!/^audio\/mpeg/.test(blob.type))throw Error('未返回有效 MP3。');
   const url=URL.createObjectURL(blob);urls.add(url);const a=document.createElement('a');
   a.href=url;const {filename}=await import('./library.mjs');if(ticket!==epoch){URL.revokeObjectURL(url);urls.delete(url);return;}a.download=filename(row.title,row.version);saveLink.href=url;saveLink.download=a.download;saveLink.hidden=false;document.body.append(a);a.click();a.remove();
   note.textContent='已发起下载。Safari 如显示预览，可分享并存储到“文件”；请确认已保存。';
  }catch(error){note.textContent=error.message;}finally{download.disabled=false;}
 };
 const transport=addTransport(audio,$('cloud-songs'));mediaCleanups.add(transport.cleanup);
 card.append(heading,meta,play,audio,transport.element,download,saveLink,note);$('cloud-songs').append(card);
}
async function load(more=false){
 const ticket=epoch,sequence=++listSequence;$('cloud-more').disabled=true;
 try{const data=await api('library?limit=20'+(more&&nextCursor?'&before='+encodeURIComponent(nextCursor):''));if(ticket!==epoch||sequence!==listSequence)return;
  if(!more){for(const cleanup of mediaCleanups)cleanup();mediaCleanups.clear();for(const url of urls)URL.revokeObjectURL(url);urls.clear();$('cloud-songs').replaceChildren();}data.items.forEach(addSong);nextCursor=data.next_cursor;$('cloud-more').hidden=!data.has_more;
  message(data.items.length?'已读取账号私人歌曲库。':'账号歌曲库暂无已保存歌曲。本机歌曲不会自动上传。');
 }catch(error){if(ticket===epoch&&sequence===listSequence)message(error.message);}finally{if(sequence===listSequence)$('cloud-more').disabled=false;}
}
function setAuthMode(mode){
 authMode=mode;const signup=mode==='signup';
 $('cloud-signin-mode').setAttribute('aria-pressed',String(!signup));$('cloud-signup-mode').setAttribute('aria-pressed',String(signup));
 $('cloud-confirm-field').hidden=!signup;$('cloud-confirm').disabled=!signup;$('cloud-confirm').required=signup;
 $('cloud-signup-help').hidden=!signup;$('cloud-password').minLength=signup?8:0;$('cloud-password').autocomplete=signup?'new-password':'current-password';
 $('cloud-submit').textContent=signup?'创建我的账号':'登录并打开歌曲库';$('cloud-password').value='';$('cloud-confirm').value='';
}
let authPending=false,authAttempt=0,authInterrupted=false;
function authBusy(on,kind='signin'){
 authPending=on;$('cloud-login').setAttribute('aria-busy',String(on));
 for(const id of ['cloud-submit','cloud-signin-mode','cloud-signup-mode','cloud-reset'])$(id).disabled=on;
 $('cloud-submit').textContent=on&&kind!=='reset'?(kind==='signup'?'正在创建账号…':'正在登录…'):(authMode==='signup'?'创建我的账号':'登录并打开歌曲库');
 $('cloud-reset').textContent=on&&kind==='reset'?'正在发送申请…':'忘记密码？发送重置邮件';
}
function beginAuth(){ authInterrupted=false;$('cloud-auth-detail').hidden=true;$('cloud-auth-code').textContent=''; }
const safeAuthCodes=new Set(['invalid_credentials','email_not_confirmed','user_banned','signup_disabled','email_address_not_authorized','over_email_send_rate_limit','email_address_invalid','weak_password','captcha_failed','over_request_rate_limit','unexpected_failure','validation_failed','AUTH_RESPONSE_INVALID']);
function authFailure(text,response,code){const error=Error(text);error.http=response?.status;error.authCode=safeAuthCodes.has(code)?code:'AUTH_RESPONSE_ERROR';return error;}
function showAuthFailure(error){
 const network=error instanceof TypeError||error.name==='TimeoutError';
 message(error.name==='TimeoutError'?'账号请求超时，结果尚未确认。请检查邮箱后再手动登录，勿连续重复注册。':network?'无法连接账号服务，请检查网络后再试。':error.message,{reveal:true,error:true});
 if(error.http||network){$('cloud-auth-code').textContent=error.http?`HTTP ${error.http} · ${error.authCode}`:error.name==='TimeoutError'?'AUTH_TIMEOUT':'AUTH_NETWORK_ERROR';$('cloud-auth-detail').hidden=false;}
}
function emailInput(){const email=$('cloud-email').value.trim();if(!email||!$('cloud-email').validity.valid)throw Error('请填写有效的邮箱地址。');return email;}
$('cloud-signin-mode').onclick=()=>{if(!authPending)setAuthMode('signin');};$('cloud-signup-mode').onclick=()=>{if(!authPending)setAuthMode('signup');};
async function publicAuth(path,body){
 const {response,data}=await requestAuthJSON(ROOT+'/auth/v1/'+path,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!data)throw authFailure('账号服务响应异常，请稍后重试。',response,'AUTH_RESPONSE_INVALID');
 if(!response.ok){const code=data.error_code||data.code;const errors={signup_disabled:'目前暂未开放新用户注册，请稍后再试。',email_address_not_authorized:'邮件服务暂未开放公众投递，请联系管理员。',over_email_send_rate_limit:'邮件发送过于频繁，请稍后再试。',email_address_invalid:'请填写有效的邮箱地址。',weak_password:'密码不符合要求，请至少使用 8 个字符并增强强度。',captcha_failed:'需要完成验证码验证，请前往账号页或联系管理员。'};throw authFailure(response.status===429?'请求过于频繁，请稍后再试。':errors[code]||'申请未完成，请稍后重试或前往账号页。',response,code);}
 return data;
}
$('cloud-reset').onclick=async()=>{
 if(authPending)return;beginAuth();const ticket=epoch,attempt=++authAttempt;
 try{const email=emailInput();authBusy(true,'reset');message('正在发送申请…');await publicAuth('recover?redirect_to='+encodeURIComponent('https://runlu.ca/account.html'),{email});if(ticket!==epoch||attempt!==authAttempt)return;message('如果该邮箱已注册，你会收到重置邮件。完成后请回到工作室登录。',{reveal:true});}
 catch(error){if(attempt===authAttempt)showAuthFailure(error);}finally{if(attempt===authAttempt)authBusy(false);}
};
$('cloud-login').onsubmit=async event=>{
 event.preventDefault();if(authPending)return;
 const mode=authMode,password=$('cloud-password').value,confirmation=$('cloud-confirm').value;
 clear();const ticket=epoch,attempt=++authAttempt;beginAuth();
 try{
  const email=emailInput();if(!password)throw Error('请输入密码。');
  if(mode==='signup'&&password.length<8)throw Error('注册密码至少需要 8 个字符。');
  if(mode==='signup'&&password!==confirmation)throw Error('两次输入的密码不一致。');
  authBusy(true,mode);message(mode==='signup'?'正在创建账号…':'正在登录…');
  if(mode==='signup'){
   const data=await publicAuth('signup?redirect_to='+encodeURIComponent('https://runlu.ca/account.html'),{email,password});
   if(ticket!==epoch||attempt!==authAttempt)return;setAuthMode('signin');
   message(data.access_token?'账号已创建，请使用邮箱和密码登录。':'注册申请已提交。请按邮件提示验证邮箱；如已有账号，请直接登录。',{reveal:true});return;
  }
  const {response,data}=await requestAuthJSON(ROOT+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  if(ticket!==epoch||attempt!==authAttempt)return;
  if(!data)throw authFailure('账号服务响应异常，请稍后重试。',response,'AUTH_RESPONSE_INVALID');
  if(!response.ok){const code=data.error_code||data.code;const errors={invalid_credentials:'邮箱或密码不正确。可以申请重置密码。',email_not_confirmed:'请先完成邮箱验证，再登录。',user_banned:'此账号暂时不可用，请联系 RUNLU 支持。'};throw authFailure(response.status===429?'登录尝试过于频繁，请稍后再试。':errors[code]||'登录未成功，请检查账号状态或申请重置密码。',response,code);}
  if(!data.access_token||data.user?.is_anonymous)throw Error('请先使用自己的邮箱创建账号，再登录。');
  if(data.user?.factors?.some(factor=>factor.status==='verified'))throw Error('此账号需要多因素验证，请使用现有账号页面完成验证后再接入。');
  $('account-nav').textContent='我的账号';session={access_token:data.access_token,expires_at:Date.now()+data.expires_in*1000};$('cloud-auth-modes').hidden=true;$('cloud-login').hidden=true;$('cloud-help').hidden=true;$('cloud-account').textContent='已登录：'+(data.user?.email||email);$('cloud-account').hidden=false;$('cloud-refresh').disabled=false;$('cloud-logout').disabled=false;message('已登录，正在读取私人歌曲库…',{reveal:true});await load();
 }catch(error){if(attempt===authAttempt)showAuthFailure(error);}finally{if(attempt===authAttempt){$('cloud-password').value='';$('cloud-confirm').value='';authBusy(false);}}
};
$('cloud-login').dataset.authReady='true';authBusy(false);message('用自己的邮箱登录；新用户可以创建账号。');
$('cloud-refresh').onclick=()=>load();$('cloud-more').onclick=()=>load(true);
$('cloud-logout').onclick=async()=>{const token=session?.access_token;clear();message('已清除本页会话与私人播放链接。');if(token)try{await fetch(ROOT+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});}catch{message('本页已退出；远端退出请求未确认。');}};
window.addEventListener('pagehide',clear);
window.addEventListener('pageshow',()=>{if(authInterrupted){authInterrupted=false;message($('cloud-status').textContent,{reveal:true,error:true});}});

export function requestMusicJob(path,options={}){if(!/^jobs(?:\/[0-9a-f-]+)?$/i.test(path))throw Error('INVALID_REQUEST');return api(path,options);}
