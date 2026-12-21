import unittest
from preview_activation_review import collect, render
from test_activation_gate import fixture as gates
from test_http_baseline import fixture as baseline

class PreviewTests(unittest.TestCase):
    def test_empty(self):
        r=collect(gates())
        self.assertEqual(r["baseline"]["observed"],0)
        self.assertEqual(len(r["gates"]["pendingGates"]),6)
        self.assertFalse(r["productionWritesAllowed"])
    def test_synthetic_records(self):
        r=collect(gates(),baseline())
        self.assertEqual(r["baseline"]["observed"],12)
        self.assertEqual(r["chainReviewCount"],12)
        self.assertEqual(r["chainErrorCount"],12)
        self.assertFalse(r["evidenceVerified"])
    def test_render(self):
        page=render(collect(gates()))
        self.assertIn("noindex,nofollow",page)
        self.assertIn("0/12",page)
        self.assertIn("Production activation blocked",page)
    def test_malformed(self):
        r=collect(None,[None],None)
        self.assertFalse(r["releaseApproved"])
        self.assertEqual(r["chainReviewCount"],0)
if __name__=="__main__": unittest.main()
