"""Read-only orchestration gate for existing release staging outputs."""
import json
import re
from pathlib import Path
from discover_public_assets import discover, read_sitemap
from review_metadata import review
from review_language_group import review_group

def assess_candidate(candidate, registry):
    metadata = review(candidate)
    languages = review_group(candidate, registry) if candidate.get("translations") else None
    ready = metadata["status"] == "ready_for_manual_review" and (languages is None or languages["status"] == "ready_for_manual_review")
    return {"status":"ready_for_manual_review" if ready else "blocked",
            "metadata":metadata,"languages":languages,"releaseApproved":False}

def verify_preservation(current, staged):
    old, old_bad = read_sitemap(current["sitemap-ai.xml"])
    new, new_bad = read_sitemap(staged["sitemap-ai.xml"])
    issues = []
    if old_bad or new_bad or not old <= new:
        issues.append("sitemap_invalid_or_removed")
    def nodes(bundle):
        graph = json.loads(bundle["runlu-entity.json"])["@graph"]
        result = {n["@id"]:n for n in graph}
        if len(result) != len(graph):
            raise ValueError("Duplicate graph identities")
        return result
    a,b = nodes(current),nodes(staged)
    if any(b.get(k) != v for k,v in a.items()):
        issues.append("existing_graph_node_changed_or_removed")
    # Preserve all existing nonblank lines, not merely URLs.
    if not set(current["llms.txt"].splitlines())-{""} <= set(staged["llms.txt"].splitlines()):
        issues.append("existing_llms_line_removed")
    return {"status":"blocked" if issues else "ready_for_manual_review",
            "reasonCodes":issues,"oldUrls":len(old),"newUrls":len(new),
            "releaseApproved":False}

def read_bundle(directory):
    return {n:(directory/n).read_text(encoding="utf-8") for n in
            ("llms.txt","sitemap-ai.xml","runlu-entity.json")}
