import world, {continents} from './world.mjs';
import { L } from './strings.mjs';
const $=id=>document.getElementById(id), wsel=$('window'), lsel=$('locale');
const SVG='http://www.w3.org/2000/svg';
const locales={en:'en-CA',zh:'zh-CN','zh-Hant':'zh-TW',fr:'fr-CA',es:'es'};
let language='en', current=null, token=0, failed=false, archive=null;
try{language=localStorage.getItem('runlu-pulse-footprint-language')||'en';}catch{}
if(!Object.hasOwn(L,language))language='en';
const t=k=>L[language][k];
const display=(code)=>{try{return new Intl.DisplayNames([locales[language]],{type:'region'}).of(code)||code;}catch{return code;}};
const fmt=n=>n==null?t('unavailable'):new Intl.NumberFormat(locales[language]).format(n);
const date=x=>x==null?t('unavailable'):new Intl.DateTimeFormat(locales[language],{dateStyle:'medium',timeZone:'UTC'}).format(new Date(x+'T00:00:00Z'));
const share=x=>x==null?'—':new Intl.NumberFormat(locales[language],{style:'percent',maximumFractionDigits:2}).format(x/100);
const o=(tag,value)=>Object.assign(document.createElement(tag),{textContent:value});
const group=(code,views)=>views===0?0:views<5?1:views<25?2:3;
function map(s){
 const m=$('map');m.replaceChildren();
 m.setAttribute('aria-label',t('availability'));
 const counts=new Map((s?.countries??[]).map(r=>[r.code,r]));
 for(const [code,d] of world){
  const r=counts.get(code), p=document.createElementNS(SVG,'path');
  p.setAttribute('d',d);p.setAttribute('class','level'+group(code,r?.views||0));
  if(r){const title=document.createElementNS(SVG,'title');title.textContent=display(code)+': '+fmt(r.views);p.append(title);}
  m.append(p);
 }
}
function repaint(){
 document.documentElement.lang=locales[language];document.title='RUNLU PULSE · '+t('title');lsel.value=language;
 document.querySelectorAll('[data-word]').forEach(x=>x.textContent=t(x.dataset.word));
 for(const opt of wsel.options)opt.textContent=opt.value==='total'?t('total'):opt.value+(language.startsWith('zh')?'':' ')+t('pt')+(language==='en'?'s':'');
 const s=current?.snapshot, total=wsel.value==='total';
 $('sNotice').textContent=failed?t('error'):!current?t('loading'):!s?t(total?'totalNoData':'noData'):[s.source==='manual'?t('sourceManual'):t('sourceCloudflare'),date(s.recordedOn),s.from&&date(s.from)+' – '+date(s.through),s.sampled&&t('sampled')].filter(Boolean).join(' · ');
 $('cumulativeNote').hidden=!total;
 $('cumulativeNote').textContent=total?[t('totalBasis'),s&&t('totalCoverage').replace('{covered}',fmt(s.coveredDays)).replace('{gaps}',fmt(s.gapDays))].filter(Boolean).join(' '):'';
 $('archiveTitle').hidden=$('archive').hidden=total;
 $('scopeVal').textContent=s?.source==='cloudflare'?s.host:t('unavailable');
 $('known').textContent=fmt(s?.knownCountryViews);
 $('countryCount').textContent=fmt(s?.countries.length);
 $('cumulative').textContent=fmt(current?.cumulativeCountries);
 const c=s?.countries.map(r=>continents[r.code]);
 const mapped=c?.length&&c.every(Boolean)?new Set(c).size:null;
 $('outsideCA').textContent=fmt(s?s.countries.reduce((n,r)=>n+(r.code==='CA'?0:r.views),0):null);
 $('continents').textContent=fmt(mapped);
 $('continentConflict').textContent=s?.reportedContinents!=null&&mapped!=null&&s.reportedContinents!==mapped
  ?t('continentConflict').replace('{n}',fmt(s.reportedContinents)).replace('{actual}',fmt(mapped)):'';
 $('hostViews').textContent=fmt(s?.hostViews);
 $('unknownViews').textContent=fmt(s?.unknownViews);
 $('internalViews').textContent=fmt(s?.internalViews);
 $('externalViews').textContent=fmt(s?.externalEstimate);
 $('new').replaceChildren(...(current?.newlyObserved?.length ? current.newlyObserved.map(r=>o('li',display(r.code)+' · '+date(r.recordedOn))) : [o('li',t(s?'noNew':'unavailable'))]));
 $('archive').replaceChildren(...(current?.history?.length ? current.history.map(r=>{
  const item=o('li',''), label=date(r.recordedOn)+' · '+t(r.source==='manual'?'sourceManual':'sourceCloudflare');
  if(!document.documentElement.hasAttribute('data-owner-preview')){
   const button=o('button',label);button.type='button';button.addEventListener('click',()=>{archive=r;load();});item.append(button);
  }else item.textContent=label;
  return item;
 }) : [o('li',t('unavailable'))]));
 $('rows').replaceChildren(...(s?.countries??[]).map(r=>{const tr=o('tr','');const th=o('th',display(r.code));th.scope='row';tr.append(th,o('td',fmt(r.views)),o('td',share(r.share)),o('td',date(r.firstRecordedOn)));return tr;}));
 map(s);
}
async function load(){
 const count=++token;current=null;failed=false;repaint();
 try{
  const days=wsel.value;
  const endpoint=document.documentElement.hasAttribute('data-owner-preview')?'./preview-'+days+'.json':'/global-footprint/api?days='+days;
  const selected=archive?'&'+new URLSearchParams({date:archive.recordedOn,source:archive.source}):'';
  const r=await fetch(endpoint+selected,{cache:'no-store'});if(!r.ok)throw Error('read');
  const x=await r.json();if(count!==token)return;
  current=x;
 }catch{if(count!==token)return;failed=true;}
 repaint();
}
if(document.documentElement.hasAttribute('data-owner-preview'))$('overviewLink').href='https://pulse.runlu.ca/';
lsel.addEventListener('change',()=>{language=lsel.value;try{localStorage.setItem('runlu-pulse-footprint-language',language);}catch{}repaint();});
wsel.addEventListener('change',()=>{archive=null;load();});
load();
