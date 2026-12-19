"""Review-only multilingual linkage for explicitly registered public assets."""
import json
from html.parser import HTMLParser
from urllib.parse import urlsplit
from validate import ROOT, validate, BLOCKED

LANGS = {"en", "zh-Hans", "zh-Hant", "fr", "es"}
class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = None
        self.canonical = []
        self.alternates = {}
        self.noindex = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "meta" and a.get("name", "").lower() == "robots":
            self.noindex |= "noindex" in a.get("content", "").lower()
        if tag == "link":
            rel = a.get("rel", "").lower().split()
            if "canonical" in rel:
                self.canonical.append(a.get("href"))
            if "alternate" in rel and a.get("hreflang"):
                lang = normalize(a["hreflang"])
                if lang in self.alternates:
                    raise ValueError("Duplicate hreflang")
                self.alternates[lang] = a.get("href")

def normalize(lang):
    return {"zh": "zh-Hans", "zh-cn": "zh-Hans", "zh-hans": "zh-Hans",
            "zh-hant": "zh-Hant", "zh-tw": "zh-Hant"}.get(lang.lower(), lang.lower())

def inspect(url):
    p = urlsplit(url)
    parts = p.path.lower().split("/")
    if p.scheme != "https" or p.netloc != "runlu.ca" or p.query or p.fragment or "%" in p.path or "\\" in p.path or ".." in parts or any(x in BLOCKED for x in parts):
        raise ValueError("Unsafe translation URL")
    target = ROOT / p.path.lstrip("/")
    if target.is_dir():
        target /= "index.html"
    if not target.resolve().is_relative_to(ROOT.resolve()):
        raise ValueError("Target outside repository")
    h = Head()
    h.feed(target.read_text(encoding="utf-8"))
    if h.noindex or h.canonical != [url]:
        raise ValueError("Translation is noindex or lacks self canonical")
    return h

def build(data):
    validate(data)
    result = []
    seen = set()
    for a in data["assets"]:
        versions = a.get("translations", {})
        if not versions:
            continue
        if not set(versions) <= LANGS or a["canonicalUrl"] not in versions.values():
            raise ValueError("Invalid language group")
        for lang, url in versions.items():
            if url in seen:
                raise ValueError("Duplicate translation URL")
            seen.add(url)
            h = inspect(url)
            if normalize(h.lang or "") != lang:
                raise ValueError("Language mismatch")
            if any(h.alternates.get(k) != v for k, v in versions.items()):
                raise ValueError("Missing reciprocal hreflang")
        result.append({"assetId": a["assetId"], "versions": versions})
    return result

if __name__ == "__main__":
    data = json.loads((ROOT / "geo/registry.json").read_text(encoding="utf-8"))
    groups = build(data)
    out = ROOT / "geo/preview"
    out.mkdir(exist_ok=True)
    (out / "translations.candidate.json").write_text(json.dumps(groups, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(f"Validated {len(groups)} explicit translation groups")
