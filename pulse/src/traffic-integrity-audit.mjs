// TI-001 E02-A: pure audit of legacy PULSE response. No network or identity data.
const valid = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
function sumRows(rows) {
  if (!Array.isArray(rows)) return null;
  let total = 0;
  for (const row of rows) {
    if (!valid(row?.views)) return null;
    total += row.views;
    if (!valid(total)) return null;
  }
  return total;
}
export function auditTraffic(data, expectedHost = 'runlu.ca') {
  const m=data?.meta, s=data?.summary;
  const result={schema:'ti001.audit.v1',status:'unavailable',issues:[],metrics:null,
    scope:{host:expectedHost,source:'Cloudflare Web Analytics / RUM',botFilter:'provider-reported',
      sampling:'unknown',humanVisitors:null,httpRequests:null,securityEvents:null}};
  const fail = code => {result.issues.push(code);return result;};
  if (!m || !s || m.host !== expectedHost || m.source !== result.scope.source || m.botsExcluded !== true)
    return fail('SOURCE_OR_HOST_UNVERIFIED');
  if (typeof m.start !== 'string' || typeof m.end !== 'string' ||
      !Number.isFinite(Date.parse(m.start)) || !Number.isFinite(Date.parse(m.end)) || Date.parse(m.start)>=Date.parse(m.end))
    return fail('INVALID_WINDOW');
  if (![s.rawPageViews,s.internalPageViews,s.pageViews,s.visits].every(valid))
    return fail('INVALID_METRICS');
  const trend=sumRows(data.trend), pages=sumRows(data.pages), internal=sumRows(data.internalPages);
  result.metrics={rawPageViews:s.rawPageViews,knownInternalViews:s.internalPageViews,
    reportedPublicViews:s.pageViews,hostVisits:s.visits,trendViews:trend,listedPublicViews:pages,
    trendDifference:trend===null?null:s.pageViews-trend,
    publicPagesPerVisit:null};
  result.status='review';
  if(s.internalPageViews > s.rawPageViews) result.issues.push('INTERNAL_EXCEEDS_RAW');
  if(s.rawPageViews-s.internalPageViews!==s.pageViews) result.issues.push('TOTAL_PARTITION_MISMATCH');
  if(internal===null || internal!==s.internalPageViews) result.issues.push('INTERNAL_DETAIL_MISMATCH');
  if(trend===null || trend!==s.pageViews) result.issues.push('TREND_MISMATCH');
  if(pages===null || pages!==s.pageViews) result.issues.push('PAGE_DETAIL_NOT_RECONCILED');
  // The legacy pages query caps raw groups at 200; normalization may reduce the returned row count.
  // Reaching the cap is evidence of possible truncation; being below it is not proof of completeness.
  if (Array.isArray(data.pages) && Array.isArray(data.internalPages) &&
      data.pages.length + data.internalPages.length >= 200) result.issues.push('PAGE_DETAIL_POSSIBLY_CAPPED');
  result.issues.push('DETAIL_COMPLETENESS_UNVERIFIED','MIXED_VISIT_SCOPE','SAMPLING_UNVERIFIED');
  return result;
}
