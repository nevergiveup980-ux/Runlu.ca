"""Offline exact-path alias checks; no runtime routing changes."""
import json
import re
from pathlib import Path
from review_public_page import review
from discover_public_assets import ROOT, safe_url

def safe_path(p):
    return isinstance(p,str) and bool(re.fullmatch(r"/[A-Za-z0-9._~/-]+",p)) and safe_url("https://runlu.ca"+p)

def validate(data, root=ROOT):
    errors=set()
    if not isinstance(data,dict) or data.get("schemaVersion")!=1 or data.get("status")!="candidate_only" or data.get("releaseApproved") is not False or not isinstance(data.get("aliases"),list):
        return {"status":"blocked","reasonCodes":["invalid_candidate_registry"],"releaseApproved":False,"runtimeAccessVerified":False}
    sources=set()
    targets=set()
    for a in data["aliases"]:
        if not isinstance(a,dict):
            errors.add("invalid_alias"); continue
        s,t=a.get("source"),a.get("target")
        if not safe_path(s) or not safe_path(t):
            errors.add("unsafe_path"); continue
        if s in sources: errors.add("duplicate_source")
        sources.add(s); targets.add(t)
        if s==t: errors.add("self_redirect")
        if type(a.get("statusCode")) is not int or a["statusCode"]!=301: errors.add("invalid_status_code")
        local=root/s.lstrip("/")
        # A directory with existing articles is allowed only for an exact
        # trailing-slash alias without its own index; descendants stay intact.
        if s.endswith("/"):
            if (local/"index.html").exists() or (local/"index.htm").exists() or local.is_file(): errors.add("source_conflict")
        elif local.exists() or local.is_symlink(): errors.add("source_conflict")
        result=review("https://runlu.ca"+t,root)
        if result["status"]!="static_review_clear":
            errors.update("target_"+x for x in result["reasonCodes"])
    if sources & targets: errors.add("chain_or_cycle")
    if not sources: errors.add("empty_alias_registry")
    return {"status":"blocked" if errors else "ready_for_manual_review","reasonCodes":sorted(errors),"aliasCount":len(sources),"releaseApproved":False,"runtimeAccessVerified":False}

if __name__=="__main__":
    result=validate(json.loads((ROOT/"geo/url-alias-candidates.json").read_text()))
    print(json.dumps(result,indent=2))
    raise SystemExit(result["status"]=="blocked")
