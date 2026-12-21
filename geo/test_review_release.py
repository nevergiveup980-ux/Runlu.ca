import unittest
import json
from review_release import verify_preservation, assess_candidate
from test_discover_public_assets import xml
from test_review_metadata import candidate

def bundle(urls, nodes, text):
    return {"sitemap-ai.xml":xml(*urls),"runlu-entity.json":json.dumps({"@graph":nodes}),"llms.txt":text}

class ReleaseTests(unittest.TestCase):
    def test_additive(self):
        a=bundle(["https://runlu.ca/a"],[{"@id":"a","name":"A"}],"old")
        b=bundle(["https://runlu.ca/a","https://runlu.ca/b"],[{"@id":"a","name":"A"},{"@id":"b"}],"old\nnew")
        self.assertEqual(verify_preservation(a,b)["status"],"ready_for_manual_review")
        self.assertFalse(verify_preservation(a,b)["releaseApproved"])
    def test_removals(self):
        a=bundle(["https://runlu.ca/a"],[{"@id":"a"}],"old")
        b=bundle([],[],"new")
        self.assertEqual(len(verify_preservation(a,b)["reasonCodes"]),3)
    def test_changed_graph(self):
        a=bundle([], [{"@id":"a","name":"A"}],"")
        b=bundle([], [{"@id":"a","name":"B"}],"")
        self.assertIn("existing_graph_node_changed_or_removed",verify_preservation(a,b)["reasonCodes"])
    def test_duplicate_graph(self):
        a=bundle([],[],"")
        b=bundle([], [{"@id":"a"},{"@id":"a"}],"")
        with self.assertRaises(ValueError): verify_preservation(a,b)
    def test_metadata_gate(self):
        self.assertEqual(assess_candidate({},{"assets":[]})["status"],"blocked")
        self.assertFalse(assess_candidate(candidate(),{"assets":[]})["releaseApproved"])

if __name__ == "__main__":
    unittest.main()
