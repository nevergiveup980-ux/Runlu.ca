"""Offline five-language candidate review; no writes or publication."""
from discover_public_assets import safe_url
from validate_translations import LANGS, normalize, inspect

def review_group(candidate, registry, inspector=inspect):
    issues = set()
    versions = candidate.get("translations")
    if not isinstance(versions, dict):
        versions = {}
    if set(versions) != LANGS:
        issues.add("incomplete_or_unknown_languages")
    titles = candidate.get("titles")
    if not isinstance(titles, dict) or any(not isinstance(titles.get(k), str) or not titles[k].strip() for k in LANGS):
        issues.add("missing_language_titles")
    urls = [u for u in versions.values() if safe_url(u)]
    if len(urls) != len(versions):
        issues.add("unsafe_translation_url")
    if len(set(urls)) != len(urls):
        issues.add("duplicate_translation_url")
    if candidate.get("canonicalUrl") not in urls:
        issues.add("canonical_not_in_group")
    for asset in registry["assets"]:
        if asset.get("assetId") == candidate.get("assetId"):
            continue
        occupied = [asset.get("canonicalUrl"), *asset.get("translations", {}).values()]
        if any(u in occupied for u in urls):
            issues.add("cross_asset_url_conflict")
    if not issues:
        for lang, url in versions.items():
            try:
                h = inspector(url)
                if h.noindex or h.canonical != [url]:
                    issues.add("invalid_page_canonical_or_noindex")
                if normalize(h.lang or "") != lang:
                    issues.add("page_language_mismatch")
                if any(h.alternates.get(k) != v for k,v in versions.items()):
                    issues.add("missing_reciprocal_hreflang")
            except (ValueError, OSError):
                issues.add("page_inspection_failed")
    return {"status": "blocked" if issues else "ready_for_manual_review",
            "reasonCodes": sorted(issues), "languageCount": len(set(versions) & LANGS),
            "releaseApproved": False}
