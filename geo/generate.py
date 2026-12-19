"""Generate review-only GEO candidates, never overwrite production indexes."""
import json
from pathlib import Path
from xml.etree import ElementTree as ET
from validate import validate, ROOT

def generate():
    data = json.loads((ROOT / "geo/registry.json").read_text(encoding="utf-8"))
    validate(data)
    assets = sorted(data["assets"], key=lambda a: (a["category"], a["assetId"]))
    lines = ["# RUNLU", "", "> Public digital asset index — review candidate, not a complete catalog.", ""]
    category = None
    ns = "http://www.sitemaps.org/schemas/sitemap/0.9"
    ET.register_namespace("", ns)
    tree = ET.Element(f"{{{ns}}}urlset")
    for a in assets:
        if a["category"] != category:
            category = a["category"]
            lines.extend(["", "## " + category, ""])
        title = " ".join(a["titles"]["en"].split()).replace("[", "").replace("]", "")
        url = a["canonicalUrl"]
        lines.append(f"- [{title}]({url})")
        node = ET.SubElement(tree, f"{{{ns}}}url")
        ET.SubElement(node, f"{{{ns}}}loc").text = url
    out = ROOT / "geo" / "preview"
    out.mkdir(exist_ok=True)
    (out / "llms.candidate.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    ET.indent(tree)
    ET.ElementTree(tree).write(out / "sitemap-ai.candidate.xml", encoding="utf-8", xml_declaration=True)
    print(f"Generated review candidates for {len(assets)} assets")

if __name__ == "__main__":
    generate()
