"""Offline review center; no network or release authority."""
import json, hashlib
from html import escape
from pathlib import Path
from detect_language_coverage import audit, ROOT, TARGET
from review_cross_language_facts import review as facts_review
from review_language_versions import review as versions_review

def collect(root=ROOT):
    root=Path(root).resolve()
    coverage=audit(root)
    baseline=json.loads((root/"geo/multilingual-baseline.json").read_text())
    plan=json.loads((root/"geo/core-language-expansion-candidates.json").read_text())
    registry=json.loads((root/"geo/fact-registry.json").read_text())
    evidence=[]
    for x in plan["pages"]+plan["dependencies"]:
        p=root/x["path"]
        if p.is_symlink() or not p.resolve().is_relative_to(root):raise ValueError("unsafe source")
        raw=p.read_bytes()
        evidence.append(hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()==x["blobSha"])
    baseline_matches=all(any(p["sourcePath"]==x["sourcePath"] and p["blobSha"]==x["blobSha"] for p in coverage["pages"]) for x in baseline["pages"]) and coverage["registryBlobSha"]==baseline["registry"]["blobSha"]
    return dict(coverage=coverage,facts=facts_review(registry,[]),versions=versions_review([],[],baseline["observedOn"]),matchedPlanSources=sum(evidence),planSourceCount=len(evidence),baselineMatches=baseline_matches,releaseApproved=False,runtimeVerified=False,semanticEquivalenceVerified=False)

def render(d):
    e=lambda x:escape(str(x))
    c=d["coverage"]
    rows="".join("<tr><td>"+e(p["sourcePath"])+"</td>"+"".join("<td>"+("Present" if l in p["selectorLanguages"] else "Missing")+"</td>" for l in ("en","zh-Hans","zh-Hant","fr","es"))+"</tr>" for p in c["pages"])
    groups="".join("<li>"+e(g["assetId"])+": "+e(len(g["registeredLanguages"]))+"/5 declared</li>" for g in c["groups"])
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RUNLU GEO multilingual review</title><style>body{background:#101923;color:#e5e7eb;font:16px system-ui;margin:24px}main{max-width:900px;margin:auto}section{background:#1b2734;padding:16px;margin:16px 0;border-radius:12px}table{border-collapse:collapse;width:100%}td,th{padding:8px;border-bottom:1px solid #46515e;text-align:left}.scroll{overflow-x:auto}small{color:#c0c9d4}</style></head><body><main><h1>RUNLU multilingual review</h1><p>Offline review only — release not approved</p><section><h2>Core language declarations</h2><div class="scroll"><table><tr><th>Page</th><th>EN</th><th>简</th><th>繁</th><th>FR</th><th>ES</th></tr>'+rows+'</table></div></section><section><h2>Registered groups</h2><ul>'+groups+'</ul></section><section><h2>Cross-language facts and versions</h2><p>Awaiting evidence — no language observations supplied.</p><small>Semantic equivalence and runtime not verified.</small></section><section><h2>Candidate source evidence</h2><p>'+e(d["matchedPlanSources"])+'/'+e(d["planSourceCount"])+' source blobs matched; baseline match: '+e(d["baselineMatches"])+'</p></section></main></body></html>'
if __name__=="__main__":print(render(collect()))
