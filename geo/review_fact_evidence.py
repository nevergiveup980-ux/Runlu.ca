"""Offline provenance and scoped conflict review, not truth certification."""
import hashlib,json
from pathlib import Path
from discover_public_assets import ROOT
from validate_fact_registry import validate

def review(data,root=ROOT,comparison=None):
    errors=set(validate(data))
    if comparison is not None: errors.update(validate(comparison))
    if errors: return result(errors,0)
    root=Path(root).resolve()
    seen={}
    checked=0
    for f in data["facts"]:
        p=(root/f["sourcePath"]).resolve()
        if not p.is_relative_to(root) or not p.is_file():
            errors.add("missing_or_unsafe_source");continue
        try: raw=p.read_bytes()
        except OSError:
            errors.add("unreadable_source");continue
        sha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
        if sha!=f["blobSha"]: errors.add("source_blob_changed")
        else: checked+=1
    for f in data["facts"]+(comparison["facts"] if comparison is not None else []):
        key=(f["subject"],f["predicate"],f["scope"],f["observedOn"])
        if f["valueType"]=="unknown": continue
        value=(f["valueType"],json.dumps(sorted(f["value"]) if f["valueType"]=="languages" else f["value"],sort_keys=True,ensure_ascii=False))
        if key in seen and seen[key]!=value: errors.add("same_scope_date_conflict")
        seen[key]=value
    return result(errors,checked)

def result(errors,checked):
    return dict(status="blocked" if errors else "ready_for_manual_review",reasonCodes=sorted(errors),matchedSourceBlobs=checked,semanticTruthVerified=False,runtimeVerified=False,releaseApproved=False)

if __name__=="__main__":
    import argparse
    p=argparse.ArgumentParser();p.add_argument("candidate");p.add_argument("--comparison")
    a=p.parse_args()
    d=review(json.loads(Path(a.candidate).read_text()),comparison=json.loads(Path(a.comparison).read_text()) if a.comparison else None)
    print(json.dumps(d,indent=2));raise SystemExit(d["status"]=="blocked")
