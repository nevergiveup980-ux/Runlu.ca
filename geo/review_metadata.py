"""Offline candidate metadata gate. Never grants publication permission."""
import re
from validate import CATEGORIES
from discover_public_assets import safe_url

LANGUAGES = {"en", "zh-Hans", "zh-Hant", "fr", "es"}

def nonempty(v):
    return isinstance(v, str) and bool(v.strip())

def review(candidate):
    issues = []
    if not safe_url(candidate.get("canonicalUrl")):
        issues.append("invalid_canonical")
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", str(candidate.get("assetId", ""))):
        issues.append("invalid_asset_id")
    if candidate.get("category") not in CATEGORIES:
        issues.append("invalid_category")
    if not nonempty(candidate.get("schemaType")):
        issues.append("missing_schema_type")
    titles = candidate.get("titles")
    if not isinstance(titles, dict) or not nonempty(titles.get("en")) or any(k not in LANGUAGES or not nonempty(v) for k,v in titles.items()):
        issues.append("invalid_titles")
    if candidate.get("language") not in LANGUAGES:
        issues.append("invalid_language")
    if not nonempty(candidate.get("responsibleParty")):
        issues.append("missing_responsible_party")
    if not re.fullmatch(r"[0-9a-f]{40}", str(candidate.get("sourceRevision", ""))):
        issues.append("invalid_source_revision")
    if candidate.get("publicStatus") != "public" or candidate.get("geoEligible") is not True:
        issues.append("public_eligibility_unconfirmed")
    if candidate.get("factualReviewConfirmed") is not True:
        issues.append("factual_review_unconfirmed")
    return {"status": "blocked" if issues else "ready_for_manual_review",
            "reasonCodes": issues, "releaseApproved": False}

