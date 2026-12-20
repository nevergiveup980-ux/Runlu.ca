"""Preserve legacy knowledge documents in review-only additive candidates."""
import json
from validate import ROOT, validate
from validate_translations import build
from generate_entity import build_graph, ORG

def main():
    data = json.loads((ROOT / "geo/registry.json").read_text(encoding="utf-8"))
    validate(data)
    groups = build(data)
    legacy = (ROOT / "llms.txt").read_text(encoding="utf-8")
    entity = json.loads((ROOT / "runlu-entity.json").read_text(encoding="utf-8"))
    if entity.get("@id") != ORG or entity.get("@context") != "https://schema.org":
        raise ValueError("Legacy identity requires review")
    graph = build_graph(data)
    additions = [n for n in graph["@graph"] if n["@id"] != ORG]
    # Keep legacy organization intact, including nested offers and references.
    candidate = {"@context": entity["@context"], "@graph": [
        {k:v for k,v in entity.items() if k != "@context"}, *additions]}
    lines = []
    for a in sorted(data["assets"], key=lambda a:a["assetId"]):
        url = a["canonicalUrl"]
        if url not in legacy:
            title = " ".join(a["titles"]["en"].split()).replace("[","").replace("]","")
            lines.append(f"- [{title}]({url})")
    for g in groups:
        for lang,url in sorted(g["versions"].items()):
            if url not in legacy and not any(url in line for line in lines):
                lines.append(f"- {g['assetId']} ({lang}): {url}")
    combined = legacy + "\n\n## Additional registered public assets (review candidate)\n" + "\n".join(lines) + "\n"
    assert combined.startswith(legacy)
    assert candidate["@graph"][0] == {k:v for k,v in entity.items() if k != "@context"}
    out = ROOT / "geo/preview"
    out.mkdir(exist_ok=True)
    (out / "llms.migration.candidate.txt").write_text(combined, encoding="utf-8")
    (out / "entity.migration.candidate.json").write_text(json.dumps(candidate,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"Preserved legacy documents; added {len(lines)} index lines and {len(additions)} graph nodes; review required")

if __name__ == "__main__":
    main()
