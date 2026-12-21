"""Regression tests for verified multilingual graph identities."""
import copy
import json
import unittest
from generate_entity import build_graph
from validate import ROOT

class Multilingual(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT / "geo/registry.json").read_text())

    def test_verified_groups(self):
        graph = build_graph(self.data)
        nodes = {n["@id"]: n for n in graph["@graph"]}
        self.assertEqual(len(nodes), len(graph["@graph"]))
        for asset in self.data["assets"]:
            versions = asset.get("translations")
            if not versions:
                continue
            ident = asset["canonicalUrl"] + "#entity"
            node = nodes[ident]
            self.assertEqual(set(node["inLanguage"]), set(versions))
            self.assertEqual({n["@language"]: n["@value"] for n in node["name"]}, asset["titles"])
            self.assertEqual({p["inLanguage"]: p["url"] for p in node["subjectOf"]}, versions)
            self.assertTrue(all(p["about"] == {"@id": ident} for p in node["subjectOf"]))

    def test_missing_title(self):
        asset = next(a for a in self.data["assets"] if a.get("translations"))
        del asset["titles"]["fr"]
        with self.assertRaises(ValueError):
            build_graph(self.data)

    def test_invalid_translation_url(self):
        asset = next(a for a in self.data["assets"] if a.get("translations"))
        asset["translations"]["fr"] = "https://example.com/private"
        with self.assertRaises(ValueError):
            build_graph(self.data)

    def test_legacy_identity(self):
        nodes = {n["@id"]: n for n in build_graph(self.data)["@graph"]}
        self.assertEqual(nodes["https://runlu.ca/#organization"]["name"], "RUNLU")
        self.assertIn("https://runlu.ca/john-zhang.html#person", nodes)
        self.assertIn("https://runlu.ca/warehouse.html#software", nodes)

if __name__ == "__main__":
    unittest.main()
