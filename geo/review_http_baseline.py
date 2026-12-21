"""Review public HTTP baseline structure, not authenticity or deployment readiness."""
from datetime import datetime
from urllib.parse import urlsplit

BASE = "https://runlu.ca"
PATHS = ("/books.html", "/stories.html", "/notes/", "/book/", "/notes.html",
         "/notes", "/notes/index.html", "/notes/the-art-of-letting-go.html",
         "/notes/why-runlu-exists.html")
QUERY = "?utm_source=geo_audit&utm_medium=baseline&utm_campaign=geo014a"
EXPECTED = tuple(BASE+p for p in PATHS) + tuple(BASE+p+QUERY for p in PATHS[:3])

def valid_status(value):
    return type(value) is int and 100 <= value <= 599

def valid_url(value):
    if not isinstance(value,str):
        return False
    try:
        u=urlsplit(value)
        return u.scheme=="https" and u.netloc=="runlu.ca" and not u.fragment
    except ValueError:
        return False

def review(records):
    errors=[]; seen=set(); complete=0
    if not isinstance(records,list):
        records=[]; errors.append("invalid_records")
    for row in records:
        if not isinstance(row,dict):
            errors.append("invalid_record"); continue
        url=row.get("requestUrl")
        if not isinstance(url,str) or url not in EXPECTED or url in seen:
            errors.append("unexpected_or_duplicate_request"); continue
        seen.add(url)
        try:
            stamp=datetime.fromisoformat(row.get("utc","").replace("Z","+00:00"))
            if stamp.utcoffset() is None or stamp.utcoffset().total_seconds()!=0:
                raise ValueError()
        except (ValueError,TypeError,AttributeError):
            errors.append("invalid_utc"); continue
        if row.get("status")=="unavailable":
            if not isinstance(row.get("limitation"),str) or not row["limitation"].strip():
                errors.append("missing_limitation")
            continue
        if row.get("status")!="observed":
            errors.append("invalid_observation_status"); continue
        chain=row.get("chain")
        if not isinstance(chain,list) or not 1<=len(chain)<=6:
            errors.append("invalid_chain"); continue
        if any(not isinstance(h,dict) or not valid_url(h.get("url")) or
               not valid_status(h.get("statusCode")) for h in chain):
            errors.append("invalid_hop"); continue
        if chain[0]["url"]!=url or chain[0]["statusCode"]!=row.get("firstStatus") or chain[-1]["url"]!=row.get("finalUrl") or chain[-1]["statusCode"]!=row.get("finalStatus"):
            errors.append("inconsistent_endpoints"); continue
        if any(h["statusCode"] not in (301,302,303,307,308) or not isinstance(h.get("location"),str) or not h["location"].strip() for h in chain[:-1]):
            errors.append("invalid_redirect_hop"); continue
        if type(row.get("hopCount")) is not int or row["hopCount"]!=len(chain)-1:
            errors.append("invalid_hop_count"); continue
        if row.get("utmPreserved") not in ("yes","no","not_applicable","unknown"):
            errors.append("invalid_utm_state"); continue
        if not isinstance(row.get("evidenceReference"),str) or not row["evidenceReference"].strip():
            errors.append("missing_evidence_reference"); continue
        complete+=1
    missing=[u for u in EXPECTED if u not in seen]
    return {"expected":len(EXPECTED),"recorded":len(seen),"observed":complete,
            "missing":missing,"errors":errors,
            "status":"ready_for_manual_review" if not errors and not missing and complete==len(EXPECTED) else "blocked",
            "evidenceVerified":False,"releaseApproved":False,"productionWritesAllowed":False}
