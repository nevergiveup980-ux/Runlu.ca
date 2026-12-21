"""Structural validation only; does not establish factual truth."""
import json,re
from datetime import date
from discover_public_assets import ROOT,safe_url

def validate(data):
    errors=set()
    if not isinstance(data,dict) or data.get("schemaVersion")!=1 or data.get("status")!="review_only" or data.get("releaseApproved") is not False or not isinstance(data.get("facts"),list):
        return ["invalid_registry"]
    ids=set()
    for f in data["facts"]:
        if not isinstance(f,dict):
            errors.add("invalid_fact");continue
        ident=f.get("factId")
        if not isinstance(ident,str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]*",ident):
            errors.add("invalid_id")
        elif ident in ids: errors.add("duplicate_id")
        else: ids.add(ident)
        for k in ("subject","predicate","scope","method","limitations"):
            if not isinstance(f.get(k),str) or not f[k].strip(): errors.add("missing_"+k)
        kind=f.get("valueType")
        v=f.get("value")
        if not ((kind=="count" and type(v) is int and v>=0) or (kind=="text" and isinstance(v,str) and bool(v.strip())) or (kind=="languages" and isinstance(v,list) and bool(v) and all(isinstance(x,str) and x in ("en","zh-Hans","zh-Hant","fr","es") for x in v) and len(set(v))==len(v)) or (kind=="unknown" and v is None)):
            errors.add("invalid_value")
        if not safe_url(f.get("sourceUrl")): errors.add("invalid_source_url")
        p=f.get("sourcePath")
        if not isinstance(p,str) or not safe_url("https://runlu.ca/"+p) or p.startswith("/") or p.endswith("/"): errors.add("invalid_source_path")
        if not isinstance(f.get("blobSha"),str) or not re.fullmatch(r"[0-9a-f]{40}",f["blobSha"]): errors.add("invalid_blob_sha")
        try:
            d=f["observedOn"]
            if date.fromisoformat(d).isoformat()!=d: raise ValueError()
        except (KeyError,TypeError,ValueError): errors.add("invalid_observation_date")
        if f.get("reviewStatus") not in ("pending","blocked") or f.get("releaseApproved") is not False or f.get("runtimeVerified") is not False: errors.add("invalid_review_state")
    return sorted(errors)

if __name__=="__main__":
    errors=validate(json.loads((ROOT/"geo/fact-registry.json").read_text()))
    print(json.dumps({"reasonCodes":errors,"releaseApproved":False}))
    raise SystemExit(bool(errors))
