"""Preserve legacy knowledge documents in review-only additive candidates."""
import json
from validate import ROOT, validate
from validate_translations import build
from generate_entity import build_graph, ORG

def main():
    data = json.loads((ROOT / "geo/registry.json").read_text(encoding="utf-8"))
    validate(data)
    groups = build(data)
    legacy = (ROOT / "geo/baseline/llms.txt").read_text(encoding="utf-8")
    entity = json.loads((ROOT / "geo/baseline/runlu-entity.json").read_text(encoding="utf-8"))
    if entity.get("@id") != ORG or entity.get("@context") != "https://schema.org":
        raise ValueError("Legacy identity requires review")
    graph = build_graph(data)
    def defined_ids(value):
        if isinstance(value, dict):
            if "@id" in value and len(value) > 1:
                yield value["@id"]
            for child in value.values():
                yield from defined_ids(child)
        elif isinstance(value, list):
            for child in value:
                yield from defined_ids(child)
    existing = list(defined_ids(entity))
    if len(existing) != len(set(existing)):
        raise ValueError("Duplicate legacy entity definitions require review")
    additions = [n for n in graph["@graph"] if n["@id"] not in existing]
    new_ids = [n["@id"] for n in additions]
    if len(new_ids) != len(set(new_ids)):
        raise ValueError("Duplicate new entity definitions")
    print(f"Reused {len(graph['@graph']) - len(additions)} existing entity identities")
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
