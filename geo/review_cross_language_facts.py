"""Compare explicitly mapped typed facts; never infer facts from translated prose."""
import json
from datetime import date
from detect_language_coverage import TARGET
from validate_fact_registry import validate

def review(reference, observations):
    errors=set(validate(reference))
    if errors:return result([],errors)
    refs={f["factId"]:f for f in reference["facts"]}
    grouped={}
    for o in observations:
        if not isinstance(o,dict) or o.get("language") not in TARGET:
            errors.add("invalid_language_observation");continue
        f=o.get("fact")
        envelope=dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=[f])
        if validate(envelope):
            errors.add("invalid_fact_observation");continue
        key=(f["factId"],o["language"])
        if key in grouped:
            errors.add("duplicate_language_observation");continue
        grouped[key]=f
        if f["factId"] not in refs:errors.add("unmapped_fact")
    rows=[]
    for fid,ref in sorted(refs.items()):
        states={}
        for lang in sorted(TARGET):
            f=grouped.get((fid,lang))
            if f is None:state="missing"
            elif any(f[k]!=ref[k] for k in ("subject","predicate","scope")):state="scope_mismatch"
            elif f["observedOn"]!=ref["observedOn"]:state="date_mismatch"
            elif "unknown" in (f["valueType"],ref["valueType"]):state="unknown"
            elif f["valueType"]!=ref["valueType"]:state="type_mismatch"
            elif f["valueType"]=="text":state="manual_semantic_review"
            else:
                a,b=f["value"],ref["value"]
                if f["valueType"]=="languages":a,b=sorted(a),sorted(b)
                state="consistent" if a==b else "conflict"
            states[lang]=state
            if state in {"scope_mismatch","type_mismatch","conflict"}:errors.add(state)
        rows.append(dict(factId=fid,languageStates=states,allTypedValuesConsistent=all(v=="consistent" for v in states.values())))
    return result(rows,errors)

def result(rows,errors):
    return dict(status="blocked" if errors else "ready_for_manual_review",reasonCodes=sorted(errors),facts=rows,releaseApproved=False,runtimeVerified=False,semanticEquivalenceVerified=False,sourceEvidenceVerified=False)
