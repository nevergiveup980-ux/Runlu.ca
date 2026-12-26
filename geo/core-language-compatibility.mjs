// Offline candidate: no DOM, storage writes or network side effects.
export const LANGUAGES=Object.freeze(['en','zh','zh-Hant','fr','es']);
export const LEGACY=Object.freeze(['en','zh','fr','es']);
export const HTML_LANG=Object.freeze({en:'en',zh:'zh-Hans','zh-Hant':'zh-Hant',fr:'fr',es:'es'});
export function normalize(value){
  if(typeof value!=='string')return 'en';
  const v=value.trim().toLowerCase();
  if(['zh-hant','zh-tw','zh-hk','zh-mo'].includes(v))return 'zh-Hant';
  if(['zh','zh-hans','zh-cn','zh-sg'].includes(v))return 'zh';
  return ['en','fr','es'].includes(v)?v:'en';
}
export function resolvePreference(value,supported=LEGACY){
  const requested=normalize(value);
  const available=LANGUAGES.filter(l=>supported.includes(l));
  if(!available.includes('en'))throw new Error('English fallback required');
  const effective=available.includes(requested)?requested:requested==='zh-Hant'&&available.includes('zh')?'zh':'en';
  return {requested,effective,htmlLang:HTML_LANG[effective],fallback:requested!==effective};
}
export function translate(attributes,effective){
  const key=effective==='zh-Hant'?'zh-hant':effective;
  if(typeof attributes[key]==='string'&&attributes[key].trim())return {text:attributes[key],language:effective,missing:false};
  return {text:typeof attributes.en==='string'?attributes.en:'',language:'en',missing:true};
}
export function resolveDestination(routes,requested){
  const supported=LANGUAGES.filter(l=>typeof routes[l]==='string'&&routes[l].length>0);
  const choice=resolvePreference(requested,supported);
  return {...choice,url:routes[choice.effective]};
}
