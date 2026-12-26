// No scripts or external assets. The page is a review-only aggregate.
const L=['en','zh','zh-tw','fr','es'];
const T={
title:['Publishing overview','出版资产总览','出版資產總覽','Vue d’ensemble éditoriale','Resumen editorial'],
preview:['Independent preview · no live synchronization','独立候选 · 尚未接入正式 PULSE','獨立候選 · 尚未接入正式 PULSE','Aperçu indépendant · non connecté','Vista independiente · sin conexión real'],
note:['Registry evidence only. Store availability, sales and revenue are not independently verified.','统计依据候选注册记录。当前上架数量、销量及收入尚未独立核实。','統計依據候選註冊記錄。目前上架數量、銷量及收入尚未獨立核實。','Données du registre uniquement. Disponibilité, ventes et revenus non vérifiés.','Solo datos del registro. Disponibilidad, ventas e ingresos no verificados.'],
works:['Works / series records','作品及系列记录','作品及系列記錄','Œuvres et séries','Obras y series'],
featured:['Featured works','首页精选','首頁精選','Œuvres mises en avant','Obras destacadas'],
listings:['Platform listing IDs','平台书目 ID','平台書目 ID','Identifiants en librairie','Identificadores de tienda'],
urls:['Storefront URLs','书店网址','書店網址','Liens librairie','Enlaces a tiendas'],
vols:['Volume subrecords','分卷子记录','分卷子記錄','Notices de tomes','Registros de volúmenes'],
issues:['Review issues','待核实事项','待核實事項','Points à vérifier','Puntos por revisar'],
statuses:['Publication evidence','出版证据分类','出版證據分類','État des preuves','Estado de las pruebas'],
platform:['Listing IDs by platform','各平台书目 ID','各平台書目 ID','Identifiants par plateforme','Identificadores por plataforma'],
edition:['Listing IDs by edition language','按版本语言统计书目 ID','按版本語言統計書目 ID','Identifiants par langue d’édition','Identificadores por idioma de edición'],
site_claim_with_storefront:['Site claim + store links','网站标注已出版 · 有链接','網站標註已出版 · 有連結','Publication indiquée + liens','Publicación indicada + enlaces'],
site_claim_without_storefront:['Site claim · link missing','网站标注已出版 · 缺链接','網站標註已出版 · 缺連結','Publication indiquée · lien absent','Publicación indicada · falta enlace'],
storefront_link_only:['Link only · status unconfirmed','有链接 · 发行待核实','有連結 · 發行待核實','Lien seul · statut à confirmer','Solo enlace · estado por confirmar'],
conflicting_publication_evidence:['Conflicting evidence','出版证据存在差异','出版證據存在差異','Preuves divergentes','Pruebas contradictorias'],
completed_publication_unconfirmed:['Complete · publication unconfirmed','已完稿 · 发行待核实','已完稿 · 發行待核實','Achevé · publication à confirmer','Completo · publicación por confirmar'],
explicitly_unpublished:['Not published','尚未出版','尚未出版','Non publié','No publicado'],
available:['Currently available works','当前正式上架作品数','目前正式上架作品數','Œuvres actuellement disponibles','Obras disponibles actualmente'],
sales:['Sales','销量','銷量','Ventes','Ventas'],revenue:['Revenue','收入','收入','Revenus','Ingresos'],unknown:['Unknown','待核实','待核實','Inconnu','Desconocido'],
source:['Source pages','核查源页面','核查來源頁面','Pages sources','Páginas de origen'],
records:['Record details','作品明细','作品明細','Détail des œuvres','Detalle de obras'],
language_note:['Traditional Chinese uses the original English title where no reviewed Traditional title exists.','没有审定繁体译名时，繁体界面保留英文原题。','沒有審定繁體譯名時，繁體介面保留英文原題。','Le titre anglais est conservé si le titre traditionnel chinois n’est pas validé.','Se conserva el título inglés si no existe título tradicional chino revisado.'],
en:['English','英文','英文','Anglais','Inglés'],zh:['Chinese (variant unspecified)','中文（字形未明确）','中文（字形未明確）','Chinois (variante inconnue)','Chino (variante sin especificar)'],'zh-Hans':['Simplified Chinese','简体中文','簡體中文','Chinois simplifié','Chino simplificado'],'zh-Hant':['Traditional Chinese','繁体中文','繁體中文','Chinois traditionnel','Chino tradicional'],unconfirmed:['Language unconfirmed','版本语言待核实','版本語言待核實','Langue à confirmer','Idioma por confirmar'],
volume:['Volume subrecords (not additional works)','系列分卷（不重复计入作品总数）','系列分卷（不重複計入作品總數）','Tomes (sans double comptage)','Volúmenes (sin doble conteo)']
};
const Q={
'the-tomorrow-protocol':['Volume-level publication evidence missing','14卷发行证据缺失','14卷發行證據缺失','Preuves de publication par tome manquantes','Faltan pruebas de publicación por volumen'],
'the-lost-meridian':['Individual Chinese volume links and availability needed','需核对中文五卷各自链接及发行状态','需核對中文五卷各自連結及發行狀態','Liens et disponibilité des tomes chinois à confirmer','Faltan enlaces y disponibilidad de tomos chinos'],
'what-we-left-unsaid-that-year':['Readmoo review is not proof of sale','读墨审核通过不等于正式发售','讀墨審核通過不等於正式發售','Validation Readmoo ≠ mise en vente','Aprobación Readmoo no equivale a venta'],
'the-universe-within-us':['Clarify language-specific platform coverage','须区分语言版本与平台覆盖范围','須區分語言版本與平台覆蓋範圍','Préciser les plateformes par langue','Aclarar plataformas por idioma'],
'a-report-without-lies':['Apple link missing; Google status unknown','缺 Apple Books 入口；Google 状态待核实','缺 Apple Books 入口；Google 狀態待核實','Lien Apple absent ; statut Google inconnu','Falta enlace Apple; estado Google desconocido'],
'my-name-was-missing-from-the-will':['Apple link missing','缺 Apple Books 直接入口','缺 Apple Books 直接入口','Lien Apple absent','Falta enlace Apple'],
'the-lie-closest-to-you':['Apple link missing','缺 Apple Books 直接入口','缺 Apple Books 直接入口','Lien Apple absent','Falta enlace Apple'],
'all-the-evidence-was-there':['Store link without confirmed publication status','有书店链接，出版状态尚未确认','有書店連結，出版狀態尚未確認','Lien présent, publication à confirmer','Enlace presente, publicación por confirmar'],
'the-ninth-trace':['Reconcile additional volumes with author evidence','其他分卷需依据作者记录核对','其他分卷需依據作者記錄核對','Autres tomes à vérifier avec l’auteur','Verificar otros tomos con el autor']
};
const e=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const text=arr=>L.map((l,i)=>'<span lang="'+l+'" class="copy l-'+l+'">'+e(arr[i])+'</span>').join('');
const tr=k=>text(T[k]);const name=w=>text(L.map(l=>w?.titles[l]??w?.titles.en??'THE NINTH TRACE'));
const count=n=>n===null?tr('unknown'):e(n);
const card=(label,n)=>'<div class="metric"><div>'+tr(label)+'</div><strong>'+count(n)+'</strong></div>';
const row=(title,n,max)=>'<div class="row"><div class="line"><span>'+title+'</span><b>'+e(n)+'</b></div><div class="track"><span style="width:'+Math.round(n/Math.max(max,1)*100)+'%"></span></div></div>';
export function render(s){
 const m=s.metrics;
 const radios=L.map((l,i)=>'<input type="radio" name="lang" id="lang-'+l+'" class="radio" aria-label="'+e(['English','简体中文','繁體中文','Français','Español'][i])+'"'+(l==='zh'?' checked':'')+'>').join('');
 const controls=L.map((l,i)=>'<label for="lang-'+l+'">'+e(['English','简体','繁體','Français','Español'][i])+'</label>').join('');
 const selectors=L.map(l=>'#lang-'+l+':checked~main .l-'+l+'{display:inline}#lang-'+l+':checked~main label[for=lang-'+l+']{background:#172c40;color:white}').join('');
 const css='*{box-sizing:border-box}body{margin:0;background:#f5f6f4;color:#172c40;font:15px/1.5 system-ui,-apple-system,sans-serif}.radio{position:absolute;opacity:0;width:1px;height:1px}.copy{display:none}'+selectors+'main{max-width:1120px;margin:auto;padding:20px}header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid #d8dedf}.brand{font-size:19px;letter-spacing:.08em;font-weight:800}.langs{display:flex;gap:4px;flex-wrap:wrap}.langs label{border:1px solid #d1d6d7;padding:7px 11px;border-radius:20px;font-size:12px;cursor:pointer}.notice{color:#675939;background:#f4ead4;padding:11px 14px;border-radius:7px;margin:18px 0}h1{font-size:clamp(28px,4vw,44px);margin:24px 0 6px;line-height:1.13}p{margin:7px 0;color:#53656d}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:15px 0}.metric,.panel{background:#fff;border:1px solid #dce2df;border-radius:12px;padding:15px;min-width:0}.metric div{font-size:13px;color:#5a6a70}.metric strong{font-size:30px;line-height:1.5;font-weight:680;overflow-wrap:anywhere}.columns{display:grid;grid-template-columns:1.3fr 1fr;gap:12px;align-items:start}.panel{margin:10px 0}h2{margin:0 0 15px;font-size:19px}.row{margin:10px 0}.line{display:flex;gap:12px;justify-content:space-between;align-items:baseline}.track{height:6px;border-radius:6px;background:#e7ece7;margin-top:5px}.track span{display:block;height:100%;background:#548574;border-radius:6px}.issue{padding:12px 0;border-bottom:1px solid #e7ebea}.issue:last-child{border-bottom:0}.issue strong{display:block}.issue p{font-size:13px}.record{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #e7ebea}.record span{overflow-wrap:anywhere}.record .status{font-size:12px;color:#675939;text-align:right;max-width:48%}.footer{font-size:12px;color:#65727a;overflow-wrap:anywhere;padding:14px 0}@media(max-width:680px){main{padding:13px}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.columns{grid-template-columns:1fr}.metric strong{font-size:25px}.record{gap:6px}.panel{padding:13px}}';
 const metrics=card('works',m.work_or_series_records)+card('featured',m.featured_records)+card('listings',m.platform_listing_ids)+card('urls',m.storefront_urls)+card('vols',m.volume_subrecords)+card('issues',m.review_issues);
 const state=Object.entries(s.by_state).map(([k,v])=>row(tr(k),v,m.work_or_series_records)).join('');
 const platform=Object.entries(s.by_platform).map(([k,v])=>row(e({apple:'Apple Books',google:'Google Books / Play',readmoo:'Readmoo'}[k]),v,m.platform_listing_ids)).join('');
 const langs=Object.entries(s.by_listing_language).map(([k,v])=>row(tr(k),v,m.platform_listing_ids)).join('');
 const issues=s.issues.map(i=>'<div class="issue"><strong>'+name(s.works.find(w=>w.id===i.id))+'</strong><p>'+text(Q[i.id]??[i.source_note,i.source_note,i.source_note,i.source_note,i.source_note])+'</p></div>').join('');
 const series=s.series.map(v=>row(name(s.works.find(w=>w.id===v.id)),v.volumes,m.volume_subrecords)).join('');
 const records=s.works.map(w=>'<div class="record"><span>'+name(w)+'</span><span class="status">'+tr(w.state)+'</span></div>').join('');
 return '<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>RUNLU PULSE — RDE-005D</title><style>'+css+'</style></head><body>'+radios+'<main><header><div class="brand">RUNLU PULSE</div><div class="langs">'+controls+'</div></header><div class="notice">'+tr('preview')+'</div><h1>'+tr('title')+'</h1><p>'+tr('note')+'</p><section class="metrics">'+metrics+'</section><div class="columns"><section class="panel"><h2>'+tr('statuses')+'</h2>'+state+'</section><section class="panel"><h2>'+tr('platform')+'</h2>'+platform+'</section><section class="panel"><h2>'+tr('edition')+'</h2>'+langs+'</section><section class="panel"><h2>'+tr('volume')+'</h2>'+series+'</section></div><section class="metrics">'+card('available',m.currently_available_works)+card('sales',m.sales)+card('revenue',m.revenue)+'</section><section class="panel"><h2>'+tr('issues')+'</h2>'+issues+'</section><section class="panel"><h2>'+tr('records')+'</h2><p>'+tr('language_note')+'</p>'+records+'</section><footer class="footer">'+tr('source')+': '+e(s.provenance.source_pages)+' · '+e(s.metric_definition_version)+'<br>Registry: '+e(s.provenance.registry_git_blob)+'</footer></main></body></html>\n';
}
