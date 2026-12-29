#!/usr/bin/env python3
"""Validate dedicated RUNLU video watch pages against the verified VSE manifest."""
import json
from pathlib import Path
from html.parser import HTMLParser
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.feed((ROOT / path).read_text(encoding="utf-8"))
    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))
    def of(self, tag):
        return [a for t, a in self.tags if t == tag]

manifest = json.loads((ROOT / "docs/video-seo/vse-001a1-evidence.json").read_text(encoding="utf-8"))["videos"]
assert len(manifest) == 6
ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9", "v": "http://www.google.com/schemas/sitemap-video/1.1"}
entries = ET.parse(ROOT / "sitemap-video.xml").findall("s:url", ns)
moments = json.loads((ROOT / "docs/video-seo/rm-001-candidate.json").read_text(encoding="utf-8"))
moments_published = moments["releaseState"] == "published"
rm3 = json.loads((ROOT / "docs/video-seo/rm-003-candidate.json").read_text())
rm3_published = rm3["releaseState"] == "published"
rm4 = json.loads((ROOT / "docs/video-seo/rm-004-candidate.json").read_text())
rm4_published = rm4["releaseState"] == "published"
additional_mv = sum(len(json.loads((ROOT / d / "release-public.json").read_text())["editions"]) for d in ("music/anthems","music/christmas") if (ROOT / d / "release-public.json").exists())
rbf = json.loads((ROOT / "docs/brand-film/RBF-001A-candidate.json").read_text())
additional_rbf = len(rbf["editions"]) if rbf["releaseState"] == "published" else 0
doc = json.loads((ROOT / "docs/video-seo/runlu-doc-001i-release.json").read_text())
additional_docs = len(doc["editions"]) if doc["releaseState"] == "published" else 0
assert len(entries) == 6 + int(moments_published) + int(rm3_published) + int(rm4_published) + additional_mv + additional_rbf + additional_docs
by_url = {e.findtext("s:loc", namespaces=ns): e for e in entries}
regular = {e.text for e in ET.parse(ROOT / "sitemap.xml").findall("s:url/s:loc", ns)}
assert "https://runlu.ca/watch/" in regular
assert "Sitemap: https://runlu.ca/sitemap-video.xml" in (ROOT / "robots.txt").read_text()
directory = Page("watch/index.html")
assert not directory.of("video")
for item in manifest:
    slug = item["video"]
    path = f"watch/{slug}.html"
    url = f"https://runlu.ca/{path}"
    page = Page(path)
    player, = page.of("video")
    assert player["src"] == item["contentUrl"] and player["poster"] == item["thumbnailUrl"]
    assert all(k in player for k in ("controls", "playsinline"))
    assert not any(k in player for k in ("hidden", "autoplay"))
    assert any(x.get("href") == url for x in page.of("link") if x.get("rel") == "canonical")
    assert any(x.get("content") == item["thumbnailUrl"] for x in page.of("meta") if x.get("property") == "og:image")
    for tag in ("h1", "p"):
        assert all(page.of(tag)[0].get("data-" + lang) for lang in ("en","zh","fr","es"))
    assert any("data-runlu-language-select" in x for x in page.of("select"))
    assert any(x.get("src","").startswith("/runlu-language.js") for x in page.of("script"))
    html = (ROOT / path).read_text()
    ld = json.loads(html.split('<script type="application/ld+json">',1)[1].split("</script>",1)[0])
    assert ld["@type"] == "VideoObject"
    for key, value in item.items():
        if key not in ("page","video"):
            assert ld[key] == value
    assert ("duration" in ld) == ("duration" in item)
    assert url in regular and url in by_url
    video = by_url[url].find("v:video", ns)
    for k, source in (("thumbnail_loc","thumbnailUrl"), ("title","name"), ("description","description"), ("content_loc","contentUrl")):
        assert video.findtext("v:"+k, namespaces=ns) == item[source]
    assert any(a.get("href") == "/"+path for a in Page(item["page"]).of("a"))
    assert any(a.get("href") == "/"+path for a in directory.of("a"))
    assert any(a.get("href") == "/watch/" for a in page.of("a"))
    assert any(a.get("href") == ("/music/videos/" if item["page"] == "music/videos/index.html" else "/"+item["page"]) for a in page.of("a"))
    print("PASS", slug)
assert len({item["thumbnailUrl"] for item in manifest}) == 6
print("PASS: six legacy watch pages, four languages, reciprocal links, sitemap and verified metadata")
if moments_published:
    url = moments["canonical"]
    assert url in by_url and url in regular
    video = by_url[url].find("v:video", ns)
    for tag, key in (("thumbnail_loc","thumbnailUrl"),("title","name"),("description","description"),("content_loc","contentUrl"),("publication_date","uploadDate")):
        assert video.findtext("v:"+tag, namespaces=ns) == moments["videoObjectCandidate"][key]
    page = Page("moments/rm-001.html")
    player, = page.of("video")
    assert player["src"] == moments["videoObjectCandidate"]["contentUrl"]
    assert "autoplay" not in player and "controls" in player and "playsinline" in player
    assert any(a.get("href")=="/moments/rm-001.html" for a in directory.of("a"))
    print("PASS: RM-001 independent five-language watch page and video sitemap entry")

if rm3_published:
    url = rm3["canonical"]
    assert url in by_url and url in regular
    video = by_url[url].find("v:video", ns)
    for tag, key in (("thumbnail_loc","thumbnailUrl"),("title","name"),("description","description"),("content_loc","contentUrl"),("publication_date","uploadDate")):
        assert video.findtext("v:"+tag, namespaces=ns) == rm3["videoObjectCandidate"][key]
    page = Page("moments/rm-003.html")
    player, = page.of("video")
    assert player["src"] == rm3["videoObjectCandidate"]["contentUrl"]
    assert "autoplay" not in player and "controls" in player and "playsinline" in player
    assert any(a.get("href")=="/moments/rm-003.html" for a in directory.of("a"))
    print("PASS: RM-003 five-language watch page and verified publication date")

if rm4_published:
    url = rm4["canonical"]
    assert url in by_url and url in regular
    video = by_url[url].find("v:video", ns)
    for tag, key in (("thumbnail_loc","thumbnailUrl"),("title","name"),("description","description"),("content_loc","contentUrl"),("publication_date","uploadDate")):
        assert video.findtext("v:"+tag, namespaces=ns) == rm4["videoObjectCandidate"][key]
    assert video.findtext("v:duration", namespaces=ns) == "17"
    page = Page("moments/rm-004.html")
    player, = page.of("video")
    source, = page.of("source")
    assert source["src"] == rm4["videoObjectCandidate"]["contentUrl"]
    assert "autoplay" not in player and "controls" in player and "playsinline" in player
    assert any(a.get("href")=="/moments/rm-004.html" for a in directory.of("a"))
    print("PASS: RM-004 five-language watch page and verified publication date")

if additional_docs:
    assert doc["ownerApprovedPublicRelease"] and doc["ownerConfirmedRights"]
    assert len(doc["editions"]) == 2
    for edition in doc["editions"]:
        d=edition["videoObject"]; path=edition["pagePath"]
        page=Page(path.lstrip("/")); player,=page.of("video")
        assert player["src"] == d["contentUrl"] and player["poster"] == d["thumbnailUrl"]
        assert "controls" in player and "playsinline" in player and "autoplay" not in player
        assert any(a.get("href")==path for a in directory.of("a"))
        assert any(a.get("href")=="/watch/" for a in page.of("a"))
        assert d["url"] in regular and d["url"] in by_url
        assert any(a.get("href")==d["url"] for a in page.of("link") if a.get("rel")=="canonical")
        assert {a.get("value") for a in page.of("input") if a.get("name")=="language"} == {"zh-Hans","zh-Hant","en","fr","es"}
        actual=json.loads((ROOT/path.lstrip("/")).read_text().split('<script type="application/ld+json">',1)[1].split('</script>',1)[0]); assert actual==d
        video=by_url[d["url"]].find("v:video",ns)
        for tag,key in (("thumbnail_loc","thumbnailUrl"),("title","name"),("description","description"),("content_loc","contentUrl"),("publication_date","uploadDate")):
            assert video.findtext("v:"+tag,namespaces=ns)==d[key]
    assert "https://runlu.ca/documentaries/" in regular
    assert any(a.get("href")=="/documentaries/" for a in Page("index.html").of("a"))
    print("PASS: RUNLU DOCS two verified five-language watch pages and archive manifest")
