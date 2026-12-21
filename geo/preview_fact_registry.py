"""Offline HTML review; no network, persistence or publication."""
import argparse,json
from html import escape
from extract_public_facts import extract
from review_fact_evidence import review
from track_fact_versions import track
from discover_public_assets import ROOT

def render(data,evidence,history):
    def e(v): return escape(str(v),quote=True)
    cards=[]
    for f in data["facts"]:
        value=f["value"]
        if isinstance(value,list): value=", ".join(value)
        if value is None: value="Unknown"
        cards.append(f'<article><h2>{e(f["subject"])}</h2><strong>{e(value)}</strong><p>{e(f["scope"])}</p><p>Source: {e(f["sourcePath"])}</p><code>{e(f["blobSha"])}</code><p>Observed: {e(f["observedOn"])} · Pending review</p></article>')
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>RUNLU Fact Review</title><style>body{background:#101923;color:#e9eef5;font:16px system-ui;margin:0;padding:24px}main{max-width:1000px;margin:auto}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px}article{border:1px solid #415061;border-radius:12px;padding:18px}strong{font-size:1.7rem}code{overflow-wrap:anywhere;font-size:.8rem}p{line-height:1.5;color:#c4ceda}</style></head><body><main><h1>RUNLU · Authoritative Fact Review</h1><p>Offline candidate only. Release not approved. Runtime and semantic truth not verified.</p><p>Evidence: '+e(evidence["status"])+' · Matched blobs: '+e(evidence["matchedSourceBlobs"])+'</p><p>History: '+e(history["status"])+' · Review due: '+e(sum(x["reviewDue"] for x in history["facts"]))+'</p><div class="grid">'+''.join(cards)+'</div></main></body></html>'

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--observed-on",required=True)
    a=p.parse_args();d=extract(ROOT,a.observed_on)
    print(render(d,review(d),track([d],a.observed_on)))
