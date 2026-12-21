"""Validate explicit human review evidence, not intrinsic knowledge quality."""
import re
from datetime import date
from discover_public_assets import safe_url

KINDS = {"literature","factual","mixed","software","collection"}
FIELDS = ("authorshipRights","completeness","independentValue","freshness","traceability")

def review(record, as_of):
    reasons = []
    if not safe_url(record.get("canonicalUrl")):
        reasons.append("unsafe_url")
    kind = record.get("kind")
    if kind not in KINDS:
        reasons.append("unknown_kind")
    if not re.fullmatch(r"[0-9a-f]{40}",str(record.get("sourceRevision",""))):
        reasons.append("invalid_revision")
    if not isinstance(record.get("reviewer"),str) or not record["reviewer"].strip():
        reasons.append("missing_reviewer")
    try:
        reviewed = date.fromisoformat(record.get("reviewedOn",""))
        if reviewed > as_of:
            reasons.append("future_review")
    except (TypeError, ValueError):
        reasons.append("invalid_review_date")
    checks = record.get("checks")
    if not isinstance(checks,dict):
        checks = {}
    for key in FIELDS + (("factualSupport",) if kind in {"factual","mixed","software"} else ()):
        item = checks.get(key)
        if not isinstance(item,dict) or item.get("status") != "confirmed" or not isinstance(item.get("evidence"),str) or not item["evidence"].strip():
            reasons.append("unconfirmed_"+key)
    return {"status":"blocked" if reasons else "ready_for_owner_review",
            "reasonCodes":reasons,"independentEvidenceVerified":False,"releaseApproved":False}
