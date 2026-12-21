"""Render review-only redirect rules; never write deployment configuration."""
import hashlib
import json
from discover_public_assets import ROOT
from validate_url_aliases import validate

def generate(data, root=ROOT):
    result = validate(data, root)
    if result["status"] != "ready_for_manual_review":
        return {"status":"blocked","reasonCodes":result["reasonCodes"],"rules":None,"sha256":None,"releaseApproved":False,"runtimeAccessVerified":False}
    rules = "".join(f'{a["source"]} {a["target"]} {a["statusCode"]}\n' for a in sorted(data["aliases"],key=lambda a:a["source"]))
    return {"status":"candidate_generated","reasonCodes":[],"rules":rules,"sha256":hashlib.sha256(rules.encode("utf-8")).hexdigest(),"aliasCount":len(data["aliases"]),"releaseApproved":False,"runtimeAccessVerified":False}

if __name__=="__main__":
    result=generate(json.loads((ROOT/"geo/url-alias-candidates.json").read_text()))
    print(json.dumps(result,indent=2))
    raise SystemExit(result["status"]=="blocked")
