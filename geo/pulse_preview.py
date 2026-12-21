"""Offline HTML candidate. Output to stdout; no private data or network."""
import argparse
from datetime import date
from html import escape
from pulse_metrics import snapshot

def render(s):
    m = s["metrics"]
    fields = [("AI sitemap URLs","aiSitemapUrls"),("Graph nodes","graphNodes"),("Registered assets","registeredAssets"),("Language groups","translationGroups"),("Multilingual pages","multilingualPages"),("Planned AI tests","plannedExperiments"),("Live observed tests","liveObservedExperiments"),("Citation rate","citationRate"),("Claim accuracy","claimAccuracy"),("Crawler traffic","crawlerTraffic")]
    cards = "".join('<article><small>'+escape(label)+'</small><strong>'+escape(str(m[key]) if m.get(key) is not None else "—")+'</strong><span class="state">'+("Awaiting data" if m.get(key) is None else "&nbsp;")+'</span></article>' for label,key in fields)
    freshness = "".join('<li>'+escape(x["path"])+': '+escape(str(x.get("ageDays","Unknown")))+' days — '+escape(x["status"])+'</li>' for x in s["freshness"])
    return """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>RUNLU GEO offline candidate</title><style>body{font:16px system-ui;background:#101c28;color:#e8eef4;margin:0;padding:24px}main{max-width:960px;margin:auto}h1{font-size:28px}small,p{color:#b8c8d6}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}article{background:#192b39;border:1px solid #385060;border-radius:12px;padding:18px}strong{display:block;font-size:26px;margin-top:12px;overflow-wrap:anywhere}.state{display:block;font-size:12px;color:#a5b9c9;margin-top:6px}li{margin:10px 0}</style><main><p>RUNLU PULSE / GEO</p><h1>Knowledge visibility</h1><p>Offline candidate — public infrastructure only. Not a private dashboard deployment.</p><section>"""+cards+"""</section><h2>Knowledge freshness</h2><ul>"""+freshness+"""</ul><h2>Historical trends</h2><p>Awaiting authorized snapshot storage. No historical series loaded.</p><h2>Crawler intelligence</h2><p>No live traffic connected. Claimed identities are not verified identities.</p><p>Source revision: """+escape(s["sourceRevision"])+"""</p><p>Generated UTC: """+escape(s["generatedUtc"])+"""</p></main></html>"""

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--revision",required=True)
    p.add_argument("--as-of",type=date.fromisoformat,default=date.today())
    a=p.parse_args()
    print(render(snapshot(a.revision,a.as_of)))
