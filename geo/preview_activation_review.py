"""Offline activation review summary. Never deploys or verifies evidence authenticity."""
import json
from pathlib import Path
from html import escape
from validate_activation_gate import review as gates_review
from review_http_baseline import review as baseline_review
from review_redirect_rollback import review_chain, utm_state, review_rollback

def collect(gates, records=None, rollback=None):
    baseline=baseline_review(records if records is not None else [])
    chains=[]
    for row in records if isinstance(records,list) else []:
        if not isinstance(row,dict) or row.get("status")!="observed":
            continue
        chain=row.get("chain")
        errors=review_chain(chain)
        if not errors and row.get("utmPreserved")!=utm_state(chain[0]["url"],chain[-1]["url"]):
            errors.append("utm_state_mismatch")
        chains.append({"errors":errors})
    return {"gates":gates_review(gates),"baseline":baseline,
            "chainReviewCount":len(chains),"chainErrorCount":sum(bool(c["errors"]) for c in chains),
            "rollback":review_rollback(rollback),"status":"blocked_pending_manual_verification",
            "evidenceVerified":False,"releaseApproved":False,"productionWritesAllowed":False}

def render(result):
    rows=[("Activation gates",str(len(result["gates"]["pendingGates"]))+" pending"),
          ("HTTP observations",str(result["baseline"]["observed"])+"/"+str(result["baseline"]["expected"])),
          ("Redirect chains",str(result["chainReviewCount"])),
          ("Chains with errors",str(result["chainErrorCount"])),
          ("Rollback",result["rollback"]["status"]),
          ("Production writes","Disabled")]
    body="".join("<tr><th>"+escape(k)+"</th><td>"+escape(v)+"</td></tr>" for k,v in rows)
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>RUNLU GEO activation review</title><style>body{font:16px system-ui;background:#101923;color:#eee;max-width:760px;margin:auto;padding:24px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:14px;border-bottom:1px solid #526070}h1{color:#d7bc83}</style></head>'
            '<body><h1>RUNLU GEO-014A</h1><p>Offline review only. Production activation blocked.</p><table>'+body+
            '</table><p>Evidence authenticity and runtime rollback remain unverified.</p></body></html>')

if __name__=="__main__":
    root=Path(__file__).resolve().parent
    result=collect(json.loads((root/"url-activation-gate.json").read_text()))
    print(render(result))
