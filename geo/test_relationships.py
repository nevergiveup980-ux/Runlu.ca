"""Regression tests for explicit public collection relationships."""
import copy
import json
import unittest
from generate_entity import build_graph
from validate import ROOT

class Relationships(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT / "geo/registry.json").read_text())
    def test_valid(self):
        graph = build_graph(self.data)
        node = next(n for n in graph["@graph"] if n["@id"] == "https://runlu.ca/music/videos/#entity")
        self.assertIn({"@id": "https://runlu.ca/music/#entity"}, node["isPartOf"])
    def test_invalid(self):
        base = self.data["relationships"][0]
        for changes in [{"target":"missing"}, {"target":base["source"]}, {"predicate":"author"}, {"target":"identity-author"}]:
            with self.subTest(changes=changes):
                data = copy.deepcopy(self.data)
                data["relationships"] = [dict(base, **changes)]
                with self.assertRaises(ValueError):
                    build_graph(data)
    def test_book_author_and_membership(self):
        graph = build_graph(self.data)
        nodes = {n["@id"]: n for n in graph["@graph"]}
        book = nodes["https://runlu.ca/book/the-glass-throne.html#entity"]
        self.assertEqual(book["author"], {"@id": "https://runlu.ca/john-zhang.html#person"})
        self.assertIn({"@id": "https://runlu.ca/book/#entity"}, book["isPartOf"])
        article = nodes["https://runlu.ca/everyday-research/er-005.html#entity"]
        self.assertIn({"@id": "https://runlu.ca/everyday-research/#entity"}, article["isPartOf"])
    def test_duplicate(self):
        self.data["relationships"] *= 2
        with self.assertRaises(ValueError):
            build_graph(self.data)
    def test_cycle(self):
        self.data["relationships"].append({"source":"music-studio","predicate":"isPartOf","target":"music-videos"})
        with self.assertRaises(ValueError):
            build_graph(self.data)

if __name__ == "__main__":
    unittest.main()
