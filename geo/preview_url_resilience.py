"""Offline HTML review; no deployment or runtime routing."""
import json
from html import escape
from discover_public_assets import ROOT
from generate_url_redirects import generate
from review_alias_compatibility import review

def render(data, generated, compatibility):
    def e(v): return escape(str(v))
    rows="".join("<tr><td>"+e(a["source"])+"</td><td>"+e(a["target"])+"</td><td>"+e(a["statusCode"])+"</td></tr>" for a in data["aliases"]) if generated["status"]=="candidate_generated" else ""
    metrics="".join("<section><small>"+e(k)+"</small><strong>"+e(compatibility.get(k,"—"))+"</strong></section>" for k in ("publicUrls","aiUrls","registeredUrls","protectedUniqueUrls","protectedDescendants","exactCollisions"))
    return """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RUNLU GEO URL Resilience — Offline Review</title><style>body{font:16px system-ui;background:#101a19;color:#e8efec;max-width:900px;margin:auto;padding:24px}h1{font-size:26px}small{display:block;color:#b6c9c2}strong{display:block;font-size:26px;margin-top:8px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:12px}section,article{background:#1b2b28;padding:16px;border-radius:10px;margin-bottom:12px}table{width:100%;border-collapse:collapse;overflow-wrap:anywhere}td,th{text-align:left;padding:10px;border-bottom:1px solid #40534d}code{overflow-wrap:anywhere}p{line-height:1.5}</style></head><body><h1>RUNLU GEO · URL RESILIENCE</h1><p>Offline review only. Runtime routing unverified. Release not approved.</p><article><h2>Candidate redirects</h2><table><thead><tr><th>Source</th><th>Target</th><th>Status</th></tr></thead><tbody>"""+rows+"</tbody></table><p>Generation: "+e(generated["status"])+"</p><p>SHA-256: <code>"+e(generated.get("sha256") or "—")+"</code></p></article><h2>Historical URL protection</h2><div class='grid'>"+metrics+"</div><article><p>Compatibility: "+e(compatibility["status"])+"</p><p>Reasons: "+e(", ".join(compatibility["reasonCodes"]) or "None")+"</p><p>Cloudflare routing, query handling and preview HTTP checks remain pending.</p></article></body></html>"

if __name__=="__main__":
    data=json.loads((ROOT/"geo/url-alias-candidates.json").read_text())
    g=generate(data)
    c=review(data,(ROOT/"sitemap.xml").read_text(),(ROOT/"sitemap-ai.xml").read_text(),json.loads((ROOT/"geo/registry.json").read_text()))
    print(render(data,g,c))
