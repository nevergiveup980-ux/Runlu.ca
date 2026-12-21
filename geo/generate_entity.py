"""Build a review-only JSON-LD graph from validated public assets."""
import json
from validate import ROOT, validate
from validate_translations import build as validate_language_groups

ORG = "https://runlu.ca/#organization"

def build_graph(data):
    validate(data)
    groups = {g['assetId']: g['versions'] for g in validate_language_groups(data)}
    nodes = []
    for asset in sorted(data["assets"], key=lambda a: a["assetId"]):
        kind = asset["schemaType"]
        url = asset["canonicalUrl"]
        ident = {"identity-runlu": ORG, "identity-author": "https://runlu.ca/john-zhang.html#person", "software-warehouse": "https://runlu.ca/warehouse.html#software"}.get(asset["assetId"], url + "#entity")
        node = {"@id": ident, "@type": kind, "name": asset["titles"]["en"], "url": url}
        versions = groups.get(asset["assetId"])
        if versions:
            if set(asset["titles"]) != set(versions) or any(not isinstance(t, str) or not t.strip() for t in asset["titles"].values()):
                raise ValueError("Translation titles must match verified language versions")
            node["name"] = [{"@value": asset["titles"][lang], "@language": lang} for lang in sorted(versions)]
            node["inLanguage"] = sorted(versions)
            node["subjectOf"] = [
                {"@type": "WebPage", "url": versions[lang], "inLanguage": lang,
                 "name": asset["titles"][lang], "about": {"@id": ident}}
                for lang in sorted(versions)
            ]
        # Do not infer authorship or publication dates from category alone.
        if kind == "CollectionPage":
            node["isPartOf"] = {"@id": "https://runlu.ca/#website"}
        nodes.append(node)
    by_asset = dict(zip((a["assetId"] for a in sorted(data["assets"], key=lambda a: a["assetId"])), nodes))
    seen = set()
    for rel in data.get("relationships", []):
        source, predicate, target = rel["source"], rel["predicate"], rel["target"]
        key = (source, predicate)
        if source not in by_asset or target not in by_asset or source == target or key in seen:
            raise ValueError("Invalid or duplicate relationship")
        if predicate == "author" and by_asset[source]["@type"] == "Book" and by_asset[target]["@type"] == "Person":
            seen.add(key)
            by_asset[source][predicate] = {"@id": by_asset[target]["@id"]}
            continue
        if predicate != "isPartOf" or by_asset[source]["@type"] not in {"CollectionPage", "Book", "Article"} or by_asset[target]["@type"] != "CollectionPage":
            raise ValueError("Unsupported relationship")
        seen.add(key)
        by_asset[source][predicate] = [{"@id": "https://runlu.ca/#website"}, {"@id": by_asset[target]["@id"]}]
    for start in by_asset:
        visited = set()
        current = start
        while current is not None:
            if current in visited:
                raise ValueError("Cyclic collection relationship")
            visited.add(current)
            current = next((r["target"] for r in data.get("relationships", []) if r["source"] == current and r["predicate"] == "isPartOf"), None)
    nodes.append({"@id": "https://runlu.ca/#website", "@type": "WebSite",
                  "name": "RUNLU", "url": "https://runlu.ca/",
                  "publisher": {"@id": ORG}})
    return {"@context": "https://schema.org", "@graph": nodes}

def main():
    data = json.loads((ROOT / "geo/registry.json").read_text(encoding="utf-8"))
    graph = build_graph(data)
    out = ROOT / "geo/preview"
    out.mkdir(exist_ok=True)
    (out / "runlu-entity.candidate.json").write_text(
        json.dumps(graph, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Generated {len(graph['@graph'])} candidate entities")

if __name__ == "__main__":
    main()
