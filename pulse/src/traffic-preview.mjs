// TI-E06: standalone, synthetic-only preview. Not a Worker route.
// No network, credentials, external assets, or live analytics.
import {auditTraffic} from './traffic-integrity-audit.mjs';
import {assessProviderRow} from './traffic-provider-evidence.mjs';
import {assessAnomaly,assessConcentration} from './traffic-anomaly.mjs';
import {summarizeSecurityEvents} from './traffic-security.mjs';
const host='fixture.example';
export function demoReport(){
 const scope={host,start:'2026-01-01T00:00:00Z',end:'2026-01-02T00:00:00Z'};
 const audit=auditTraffic({meta:{...scope,source:'Cloudflare Web Analytics / RUM',botsExcluded:true},summary:{rawPageViews:125,internalPageViews:25,pageViews:100,visits:80},trend:[{views:96}],pages:[{views:100}],internalPages:[{views:25}]},host);
 const row=(day,count)=>({host,day,count,metric:'RUM_PAGE_VIEWS',windowKey:'UTC|00:00-24:00|public',complete:true,quality:'exact'});
 const anomaly=assessAnomaly(row('2026-01-08',100),[20,25,18,22,20,21,19].map((n,i)=>row('2026-01-0'+(i+1),n)));
 const evidence=assessProviderRow({host,source:'HTTP_REQUEST',count:40,clientKind:'curl'},{expectedHost:host});
 const security=summarizeSecurityEvents([{host,time:'2026-01-01T12:00:00Z',eventId:'fixture-event',requestId:'fixture-request',action:'block',source:'custom_rule'}],{...scope,coverage:'sampled'});
 return {mode:'synthetic',audit,anomaly,evidence,security,concentration:assessConcentration(100,40,{sameScope:true})};
}
const labels={
 en:['Traffic intelligence','Synthetic preview — not live data','Language','Public page views','Trend discrepancy','Baseline ratio','Unverified HTTP requests','Observed security events','Source concentration','Human visitors','Unavailable','Security events do not prove an attack.','Identity not verified'],
 'zh-Hans':['流量智慧分析','模拟预览 — 非实时数据','语言','公开页面浏览量','趋势统计差异','历史基准倍数','身份未验证的 HTTP 请求','已观察安全事件','来源集中度','真实访客','暂无可靠数据','安全事件不等于攻击。','身份尚未验证'],
 'zh-Hant':['流量智慧分析','模擬預覽 — 非即時資料','語言','公開頁面瀏覽量','趨勢統計差異','歷史基準倍數','身分未驗證的 HTTP 請求','已觀察安全事件','來源集中度','真實訪客','暫無可靠資料','安全事件不等於攻擊。','身分尚未驗證'],
 fr:['Analyse du trafic','Aperçu synthétique — données non réelles','Langue','Pages publiques vues','Écart de tendance','Ratio historique','Requêtes HTTP non vérifiées','Événements de sécurité observés','Concentration des sources','Visiteurs humains','Indisponible','Un événement ne prouve pas une attaque.','Identité non vérifiée'],
 es:['Análisis del tráfico','Vista sintética — sin datos reales','Idioma','Vistas de páginas públicas','Diferencia de tendencia','Razón histórica','Solicitudes HTTP no verificadas','Eventos de seguridad observados','Concentración de origen','Visitantes humanos','No disponible','Un evento no demuestra un ataque.','Identidad no verificada']
};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderDemo(locale='en'){
 if(!Object.hasOwn(labels,locale))locale='en';
 const l=labels[locale],r=demoReport(),f=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const value=n=>typeof n==='number'&&Number.isFinite(n)?f.format(n):l[10];
 const cards=[[l[3],value(r.audit.metrics?.reportedPublicViews)],[l[4],value(r.audit.metrics?.trendDifference)],[l[5],value(r.anomaly.ratio)],[l[6],value(r.evidence.count)],[l[7],value(r.security.eventCount)],[l[8],r.concentration.share==null?l[10]:new Intl.NumberFormat(locale,{style:'percent'}).format(r.concentration.share)],[l[9],l[10]]];
 return '<!doctype html><html lang="'+escape(locale)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+escape(l[0])+'</title><style>body{margin:0;background:#f6f5f0;color:#253d34;font:16px system-ui}main{max-width:960px;margin:auto;padding:24px}h1{font-size:clamp(25px,5vw,38px)}.notice{border:1px solid #94743a;padding:12px;border-radius:8px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}article{background:white;border:1px solid #d7ddd6;border-radius:12px;padding:18px;overflow-wrap:anywhere}h2{font-size:15px;font-weight:500}strong{font-size:26px}footer{margin-top:20px}a{color:inherit}</style></head><body><main><p>RUNLU PULSE · TI-001</p><h1>'+escape(l[0])+'</h1><p class="notice">'+escape(l[1])+'</p><nav aria-label="'+escape(l[2])+'">'+Object.keys(labels).map(k=>'<a lang="'+k+'" href="./'+k+'.html"'+(k===locale?' aria-current="page"':'')+'>'+k+'</a>').join(' · ')+'</nav><section aria-label="'+escape(l[0])+'">'+cards.map(([k,v])=>'<article><h2>'+escape(k)+'</h2><strong>'+escape(v)+'</strong></article>').join('')+'</section><footer><p>'+escape(l[12])+'</p><p>'+escape(l[11])+'</p></footer></main></body></html>';
}
export const demoLocales=Object.freeze(Object.keys(labels));
