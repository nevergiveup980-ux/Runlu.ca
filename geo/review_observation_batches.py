"""Review frozen observation batches; never authorize publication."""
import json, hashlib
from validate_fact_registry import validate
from discover_public_assets import ROOT
BATCHES = ["geo/fact-observations-2026-12-21.json","geo/brand-fact-observations-2026-12-21.json","geo/publishing-fact-observations-2026-12-21.json","geo/quantity-fact-observations-2026-12-21.json","geo/multilingual-fact-observations-2026-12-21.json"]
def collect(root=ROOT):
    facts=[]
    for path in BATCHES:
        data=json.loads((root/path).read_text())
        errors=validate(data)
        if errors: raise ValueError((path,errors))
        facts.extend(data["facts"])
    combined=dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=facts)
    errors=validate(combined)
    if errors: raise ValueError(errors)
    mismatches=[]
    for f in facts:
        p=(root/f["sourcePath"]).resolve()
        if not p.is_relative_to(root.resolve()) or not p.is_file():
            mismatches.append(f["factId"]);continue
        raw=p.read_bytes()
        sha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
        if sha!=f["blobSha"]: mismatches.append(f["factId"])
    return dict(observations=len(facts),matchedSourceBlobs=len(facts)-len(mismatches),mismatches=mismatches,blocked=[f["factId"] for f in facts if f["reviewStatus"]=="blocked"],semanticVerified=False,runtimeVerified=False,releaseApproved=False)
if __name__=="__main__":
    result=collect()
    print(json.dumps(result))
    raise SystemExit(bool(result["mismatches"]))
