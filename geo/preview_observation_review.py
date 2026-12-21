"""Offline fact review dashboard; output only to an explicitly chosen local file."""
import argparse,json
from html import escape
from pathlib import Path
from review_observation_batches import BATCHES,collect
from revalidate_observation_values import review
from discover_public_assets import ROOT

def render(facts,integrity,values):
    matched=set(values["matched"]); manual=set(values["manual"])
    bad=set(values["mismatched"])|set(values["urlMismatches"])|set(integrity["mismatches"])
    blocked=set(values["blocked"])
    def e(v): return escape(str(v),quote=True)
    rows=[]
    for f in facts:
        ident=f["factId"]
        state="Blocked" if ident in blocked else "Mismatch" if ident in bad else "Value matched" if ident in matched else "Manual review" if ident in manual else "Not assessed"
        rows.append("<tr>"+"".join("<td>"+e(v)+"</td>" for v in (ident,f["subject"],f["scope"],json.dumps(f["value"],ensure_ascii=False),f["sourcePath"],f["blobSha"],state))+"</tr>")
    cards=[("Observations",len(facts)),("Source hashes matched",integrity["matchedSourceBlobs"]),("Values matched",len(matched)),("Manual review",len(manual)),("Blocked",len(blocked)),("Mismatches",len(bad)),("Released",0)]
    return """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RUNLU GEO — Offline fact review</title><style>body{font:16px system-ui;background:#101820;color:#edf2f5;margin:24px}main{max-width:1400px;margin:auto}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px}.card{background:#1d2b36;padding:16px;border-radius:12px}.card strong{display:block;font-size:28px;color:#a4d9c5}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:12px;border-bottom:1px solid #43515b;text-align:left;vertical-align:top;overflow-wrap:anywhere}td:nth-child(6){max-width:150px}p{color:#c3ced5}</style></head><body><main><h1>RUNLU GEO · Fact review</h1><p>Offline review only. Semantic and runtime verification pending. Publication not authorized.</p><div class="cards">"""+ "".join('<div class="card"><strong>'+e(v)+'</strong>'+e(k)+'</div>' for k,v in cards)+"""</div><h2>Observation evidence</h2><div class="scroll"><table><thead><tr><th>Fact ID</th><th>Subject</th><th>Scope</th><th>Value</th><th>Source</th><th>Git blob SHA</th><th>Review state</th></tr></thead><tbody>"""+ "".join(rows)+"</tbody></table></div></main></body></html>"
def build(root=ROOT):
    integrity=collect(root)
    values=review(root)
    facts=[f for p in BATCHES for f in json.loads((root/p).read_text(encoding="utf-8"))["facts"]]
    return render(facts,integrity,values)
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",required=True,type=Path)
    output=parser.parse_args().output.resolve()
    if output.is_relative_to(ROOT.resolve()): raise SystemExit("Output must be outside repository")
    with output.open("x",encoding="utf-8") as f: f.write(build())
