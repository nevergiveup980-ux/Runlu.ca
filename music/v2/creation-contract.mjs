// Free, side-effect-free creation draft contract. No provider/credit/job access.
export function prepareCreation(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('创作内容无效，请重新填写。');
 const limits={title:120,prompt:2000,lyrics:10000};
 for(const [key,max] of Object.entries(limits))if(typeof input[key]!=='string'||input[key].length>max)throw Error('创作内容超出长度限制。');
 if(!input.prompt.trim())throw Error('请先描述你想创作的歌曲。');
 if(!['female','male','duet','instrumental'].includes(input.voice)||!['nostalgic','folk','piano','cinematic','blues_pop'].includes(input.style)||!['zh','en','fr','es'].includes(input.language))throw Error('请选择有效的风格、人声和歌曲语言。');
 const project={schema_version:1,kind:'runlu-music-creation-draft',title:input.title.trim(),prompt:input.prompt.trim(),lyrics:input.lyrics,voice:input.voice,style:input.style,language:input.language,lyrics_mode:input.voice==='instrumental'?'none':input.lyrics.trim()?'provided':'from_idea'};
 return Object.freeze({project,status:'draft_checked',generation_enabled:false,audio_available:false,provider_requests:0,job_id:null});
}
