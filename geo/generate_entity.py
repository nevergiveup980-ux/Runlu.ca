"""Build a review-only JSON-LD graph from validated public assets."""
import json
from validate import ROOT, validate

ORG = "https://runlu.ca/#organization"

def build_graph(data):
    validate(data)
    nodes = []
    for asset in sorted(data["assets"], key=lambda a: a["assetId"]):
        kind = asset["schemaType"]
        url = asset["canonicalUrl"]
        ident = {"identity-runlu": ORG, "identity-author": "https://runlu.ca/john-zhang.html#person", "software-warehouse": "https://runlu.ca/warehouse.html#software"}.get(asset["assetId"], url + "#entity")
        node = {"@id": ident, "@type": kind, "name": asset["titles"]["en"], "url": url}
        # Do not infer authorship or publication dates from category alone.
        if kind == "CollectionPage":
            node["isPartOf"] = {"@id": "https://runlu.ca/#website"}
        nodes.append(node)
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
