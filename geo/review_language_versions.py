"""Review explicitly declared shared content revisions, not Git commit ordering."""
import re
from datetime import date
from detect_language_coverage import TARGET

def review(reference, observations, as_of):
    today=date.fromisoformat(as_of)
    errors=set(); rows=[]; seen=set(); mapped={}
    def valid(x):
        if not isinstance(x,dict):return False
        try:
            return bool(re.fullmatch(r"[a-z0-9][a-z0-9-]*",x["assetId"])) and type(x["revision"]) is int and x["revision"]>0 and bool(re.fullmatch(r"[0-9a-f]{40}",x["blobSha"])) and date.fromisoformat(x["observedOn"])<=today
        except (KeyError,TypeError,ValueError):return False
    for x in reference:
        if not valid(x):errors.add("invalid_reference");continue
        if x["assetId"] in mapped:errors.add("duplicate_reference");continue
        mapped[x["assetId"]]=x
    obs={}
    for x in observations:
        if not valid(x) or x.get("language") not in TARGET:
            errors.add("invalid_observation");continue
        k=(x["assetId"],x["language"])
        if k in seen:errors.add("duplicate_observation");continue
        seen.add(k)
        if k[0] not in mapped:errors.add("unmapped_asset");continue
        obs[k]=x
    for aid,ref in sorted(mapped.items()):
        states={}
        for lang in sorted(TARGET):
            x=obs.get((aid,lang))
            if x is None:s="missing"
            elif x["revision"]<ref["revision"]:s="behind"
            elif x["revision"]>ref["revision"]:s="ahead_unreviewed"
            else:s="revision_aligned"
            states[lang]=s
        rows.append(dict(assetId=aid,referenceRevision=ref["revision"],languageStates=states,allRevisionsAligned=all(s=="revision_aligned" for s in states.values())))
    return dict(status="blocked" if errors else "ready_for_manual_review",reasonCodes=sorted(errors),assets=rows,releaseApproved=False,sourceEvidenceVerified=False,semanticEquivalenceVerified=False,runtimeVerified=False)
