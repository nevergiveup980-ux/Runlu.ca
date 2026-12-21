"""Offline checks for RUNLU's deliberately simple robots policy."""
from pathlib import Path
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET
import unittest

ROOT = Path(__file__).resolve().parents[1]
AGENTS = ("*", "OAI-SearchBot", "GPTBot", "ChatGPT-User")
PRIVATE = ("/control-center.html", "/apple-dashboard.html", "/asset-ledger.html",
           "/master-vault.html", "/guanshi-vault.html", "/core/")
MAPS = ("https://runlu.ca/sitemap.xml", "https://runlu.ca/sitemap-ai.xml")

class CrawlerPolicy(unittest.TestCase):
    def setUp(self):
        self.parser = RobotFileParser()
        self.parser.parse((ROOT / "robots.txt").read_text(encoding="utf-8").splitlines())

    def test_explicit_groups(self):
        names = {a.lower() for e in self.parser.entries for a in e.useragents}
        self.assertTrue(set(a.lower() for a in AGENTS[1:]) <= names)
        self.assertIsNotNone(self.parser.default_entry)

    def test_private_paths(self):
        for agent in AGENTS:
            for path in PRIVATE + ("/core/example",):
                with self.subTest(agent=agent, path=path):
                    self.assertFalse(self.parser.can_fetch(agent, "https://runlu.ca" + path))

    def test_public_sitemap(self):
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        urls = [n.text for n in ET.parse(ROOT / "sitemap-ai.xml").findall("s:url/s:loc", ns)]
        self.assertTrue(urls)
        for url in urls:
            self.assertEqual(urlsplit(url).netloc, "runlu.ca")
            for agent in AGENTS:
                with self.subTest(agent=agent, url=url):
                    self.assertTrue(self.parser.can_fetch(agent, url))

    def test_sitemap_declarations(self):
        self.assertTrue(set(MAPS) <= set(self.parser.site_maps() or []))

if __name__ == "__main__":
    unittest.main()
