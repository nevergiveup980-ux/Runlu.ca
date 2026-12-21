"""Conservative identity collision screening; never infer translation equivalence."""
import re
import unicodedata
from collections import defaultdict
from discover_public_assets import safe_url

def title_key(value):
    return " ".join(unicodedata.normalize("NFKC",value).casefold().split())

def screen(candidates, registry):
    ids, urls, titles = defaultdict(set), defaultdict(set), defaultdict(set)
    issues = defaultdict(set)
    rows = [(False,a) for a in registry["assets"]] + [(True,a) for a in candidates]
    for i,(candidate,a) in enumerate(rows):
        ident = a.get("assetId")
        if not isinstance(ident,str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",ident):
            if candidate: issues[i].add("invalid_id")
        else: ids[ident].add(i)
        versions = a.get("translations",{})
        if not isinstance(versions,dict):
            if candidate: issues[i].add("invalid_translations")
            versions = {}
        for u in [a.get("canonicalUrl"),*versions.values()]:
            if safe_url(u): urls[u].add(i)
            elif candidate: issues[i].add("unsafe_url")
        if len(set(str(u) for u in versions.values())) != len(versions) and candidate:
            issues[i].add("duplicate_translation_url")
        if versions and a.get("canonicalUrl") not in versions.values() and candidate:
            issues[i].add("canonical_not_in_group")
        names = a.get("titles",{})
        if not isinstance(names,dict) or not names:
            if candidate: issues[i].add("missing_titles")
        else:
            for lang,name in names.items():
                if isinstance(name,str) and title_key(name):
                    titles[(lang,title_key(name))].add(i)
    for index,reason in [(ids,"id_collision"),(urls,"url_collision"),(titles,"title_similarity_review")]:
        for group in index.values():
            if len(group)>1:
                for i in group:
                    if rows[i][0]: issues[i].add(reason)
    return [{"status":"blocked" if issues[i] else "ready_for_identity_review",
             "reasonCodes":sorted(issues[i]),"semanticEquivalenceVerified":False,
             "releaseApproved":False} for i,(candidate,_) in enumerate(rows) if candidate]
