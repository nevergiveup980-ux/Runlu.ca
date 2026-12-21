"""Offline observation validation. Never certify external evidence."""
from datetime import datetime
from urllib.parse import urlsplit

def validate(record, plan, schema):
    errors = []
    if not isinstance(record,dict):
        return ["invalid_record"]
    for key in schema["required"]:
        if key not in record: errors.append("missing_"+key)
    if record.get("caseId") not in {c["id"] for c in plan["cases"]}: errors.append("unknown_case")
    if record.get("platform") not in plan["platforms"]: errors.append("unknown_platform")
    status = record.get("status")
    if status not in schema["status"]: errors.append("invalid_status")
    for key in ("discovery","retrieval","citation"):
        v = record.get(key)
        if status == "observed":
            if type(v) is not int or v not in (0,1): errors.append("invalid_"+key)
        elif v is not None: errors.append("unobserved_"+key)
    for key in ("identity","accuracy"):
        v = record.get(key)
        if status == "observed" and v not in schema[key]: errors.append("invalid_"+key)
        elif status != "observed" and v is not None: errors.append("unobserved_"+key)
    urls = record.get("sourceUrls")
    if not isinstance(urls,list): errors.append("invalid_source_urls")
    else:
        for u in urls:
            try:
                p = urlsplit(u)
                if p.scheme not in ("http","https") or not p.hostname or p.username or p.password: raise ValueError()
            except (ValueError,TypeError,AttributeError): errors.append("invalid_source_url")
        if record.get("citation")==1 and not urls: errors.append("citation_without_source")
        if status != "observed" and urls: errors.append("unobserved_sources")
    if status == "observed":
        for key in ("model","evidenceReference"):
            if not isinstance(record.get(key),str) or not record[key].strip(): errors.append("missing_evidence_"+key)
        try:
            t=datetime.fromisoformat(record.get("utc","").replace("Z","+00:00"))
            if t.utcoffset() is None or t.utcoffset().total_seconds()!=0: raise ValueError()
        except (ValueError,TypeError,AttributeError): errors.append("invalid_utc")
        if record.get("browsing") is not True: errors.append("browsing_not_confirmed")
    if not isinstance(record.get("limitations"),str): errors.append("invalid_limitations")
    return sorted(set(errors))
