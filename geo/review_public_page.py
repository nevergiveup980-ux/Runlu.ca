"""Offline static eligibility screening; never certify public access."""
import json
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import urlsplit
from classify_candidates import pending_urls
from discover_public_assets import ROOT, safe_url

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = []
        self.canonical = []
        self.restricted = False
        self.password = False
    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k,v in attrs}
        if tag == "html":
            self.lang.append(a.get("lang","").strip())
        if tag == "link" and "canonical" in a.get("rel","").lower().split():
            self.canonical.append(a.get("href",""))
        if tag == "meta":
            name = a.get("name","").lower()
            if name in {"robots","googlebot","bingbot","oai-searchbot","gptbot","claudebot","perplexitybot"}:
                tokens = a.get("content","").lower().replace(","," ").split()
                self.restricted |= bool({"noindex","none"} & set(tokens))
        if tag == "input" and a.get("type","").lower() == "password":
            self.password = True

def review(url, root=ROOT):
    reasons = []
    if not safe_url(url):
        reasons.append("unsafe_url")
    else:
        try:
            target = root / urlsplit(url).path.lstrip("/")
            if target.is_dir():
                target /= "index.html"
            target = target.resolve()
            if not target.is_relative_to(root.resolve()):
                reasons.append("outside_repository")
            elif not target.is_file() or target.suffix.lower() not in {".html",".htm"}:
                reasons.append("missing_or_non_html_target")
            else:
                h = Page()
                h.feed(target.read_text(encoding="utf-8"))
                if h.canonical != [url]:
                    reasons.append("missing_or_nonself_canonical")
                if len(h.lang) != 1 or not h.lang[0]:
                    reasons.append("missing_or_ambiguous_language")
                if h.restricted:
                    reasons.append("index_restricted")
                if h.password:
                    reasons.append("password_input_review")
        except (OSError, UnicodeError, ValueError, RuntimeError):
            reasons.append("unreadable_target")
    return {"status":"blocked" if reasons else "static_review_clear",
            "reasonCodes":reasons,"runtimeAccessVerified":False,"releaseApproved":False}

def summarize(urls, root=ROOT):
    statuses, reasons = Counter(), Counter()
    for url in set(urls):
        result = review(url, root)
        statuses[result["status"]] += 1
        reasons.update(result["reasonCodes"])
    return {"candidateCount":sum(statuses.values()),"statuses":dict(statuses),
            "reasonCounts":dict(reasons),"runtimeAccessVerified":False,"releaseApproved":False}

if __name__ == "__main__":
    print(json.dumps(summarize(pending_urls((ROOT/"sitemap.xml").read_text(),
        (ROOT/"sitemap-ai.xml").read_text(),json.loads((ROOT/"geo/registry.json").read_text()))),indent=2))
