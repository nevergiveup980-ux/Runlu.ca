"""Offline redirect-chain and rollback evidence checks; no network or writes."""
from urllib.parse import urljoin, urlsplit, parse_qsl
from review_http_baseline import valid_url, valid_status

def review_chain(chain):
    if not isinstance(chain,list) or not 1<=len(chain)<=6:
        return ["invalid_chain"]
    if any(not isinstance(h,dict) or not valid_url(h.get("url")) or
           not valid_status(h.get("statusCode")) for h in chain):
        return ["invalid_hop"]
    errors=set()
    urls=[h["url"] for h in chain]
    if len(set(urls))!=len(urls):
        errors.add("redirect_loop")
    for a,b in zip(chain,chain[1:]):
        loc=a.get("location")
        if a["statusCode"] not in (301,302,303,307,308) or not isinstance(loc,str) or not loc.strip():
            errors.add("invalid_redirect")
            continue
        try:
            target=urljoin(a["url"],loc)
            if not valid_url(target) or target!=b["url"]:
                errors.add("location_mismatch")
        except ValueError:
            errors.add("location_mismatch")
    if chain[-1]["statusCode"] in (301,302,303,307,308):
        errors.add("unfinished_chain")
    return sorted(errors)

def utm_state(first,last):
    if not valid_url(first) or not valid_url(last):
        return "unknown"
    original=sorted((k,v) for k,v in parse_qsl(urlsplit(first).query,keep_blank_values=True) if k.startswith("utm_"))
    final=sorted((k,v) for k,v in parse_qsl(urlsplit(last).query,keep_blank_values=True) if k.startswith("utm_"))
    return "not_applicable" if not original else ("yes" if original==final else "no")

def review_rollback(record):
    required=("hostingMode","configurationBackupReference","rollbackProcedure",
              "previewRollbackEvidenceReference","operatorReviewReference")
    missing=[k for k in required if not isinstance(record,dict) or
             not isinstance(record.get(k),str) or not record[k].strip() or
             record[k].strip().lower() in ("unknown","pending","n/a")]
    return {"status":"blocked" if missing else "ready_for_manual_review",
            "missing":missing,"rollbackVerified":False,
            "releaseApproved":False,"productionWritesAllowed":False}
