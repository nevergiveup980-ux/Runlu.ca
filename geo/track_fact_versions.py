"""Pure offline history comparison; no persistence or automatic promotion."""
import json
from datetime import date
from validate_fact_registry import validate

def track(history,as_of,review_days=30):
    today=date.fromisoformat(as_of)
    if type(review_days) is not int or review_days<1: raise ValueError("invalid review interval")
    groups={}
    errors=set()
    for snapshot in history:
        errors.update(validate(snapshot))
        if errors: return report([],errors)
        for f in snapshot["facts"]:
            key=(f["subject"],f["predicate"],f["scope"])
            d=date.fromisoformat(f["observedOn"])
            if d>today: errors.add("future_observation")
            groups.setdefault(key,[]).append(f)
    rows=[]
    for key,records in sorted(groups.items()):
        days={}
        for f in records:
            normalized=dict(f)
            if f["valueType"]=="languages": normalized["value"]=sorted(f["value"])
            signature=json.dumps(normalized,sort_keys=True,ensure_ascii=False)
            days.setdefault(f["observedOn"],{})[signature]=normalized
        if any(len(v)>1 for v in days.values()):
            errors.add("ambiguous_same_day_version");continue
        versions=[next(iter(days[d].values())) for d in sorted(days)]
        latest=versions[-1]
        age=(today-date.fromisoformat(latest["observedOn"])).days
        previous=versions[-2] if len(versions)>1 else None
        rows.append(dict(subject=key[0],predicate=key[1],scope=key[2],versionCount=len(versions),latestObservedOn=latest["observedOn"],ageDays=age,reviewDue=age>=review_days,sourceChanged=None if previous is None else (previous["sourcePath"],previous["blobSha"])!=(latest["sourcePath"],latest["blobSha"]),valueChanged=None if previous is None or "unknown" in (previous["valueType"],latest["valueType"]) else (previous["valueType"],previous["value"])!=(latest["valueType"],latest["value"]),versions=versions))
    return report(rows,errors)

def report(rows,errors):
    return dict(status="blocked" if errors else "ready_for_manual_review",reasonCodes=sorted(errors),facts=rows,releaseApproved=False,runtimeVerified=False,semanticTruthVerified=False)
