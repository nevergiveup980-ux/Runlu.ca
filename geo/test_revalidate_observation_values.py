"""Regression tests for fixed-rule value review and manual boundaries."""
import json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import revalidate_observation_values as engine

class ValueReviewTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        (self.root/"geo").mkdir()
        self.fact=dict(factId="sample",sourcePath="sample.html",sourceUrl="https://runlu.ca/sample.html",value=10)
        self.integrity=dict(mismatches=[],blocked=[])
        self.values={"sample":("sample.html",10)}
        for p in engine.BATCHES:
            (self.root/p).write_text('{"facts":[]}',encoding="utf-8")
    def run_review(self,**changes):
        fact=dict(self.fact,**changes)
        (self.root/engine.BATCHES[0]).write_text(json.dumps({"facts":[fact]}),encoding="utf-8")
        with patch.object(engine,"collect",return_value=self.integrity),patch.object(engine,"expected",return_value=self.values):
            return engine.review(self.root)
    def test_match(self):
        self.assertEqual(self.run_review()["matched"],["sample"])
    def test_changed_value(self):
        self.assertEqual(self.run_review(value=11)["mismatched"],["sample"])
    def test_wrong_source(self):
        self.assertEqual(self.run_review(sourcePath="other.html",sourceUrl="https://runlu.ca/other.html")["mismatched"],["sample"])
    def test_wrong_url(self):
        self.assertEqual(self.run_review(sourceUrl="https://runlu.ca/other.html")["urlMismatches"],["sample"])
    def test_unknown_rule(self):
        self.assertEqual(self.run_review(factId="unknown")["manual"],["unknown"])
    def test_blocked_preserved(self):
        self.integrity["blocked"]=["sample"]
        self.assertEqual(self.run_review()["blocked"],["sample"])
    def test_bad_integrity(self):
        self.integrity["mismatches"]=["sample"]
        with self.assertRaisesRegex(ValueError,"Source integrity mismatch"): self.run_review()
    def test_flags(self):
        result=self.run_review()
        for k in ("semanticVerified","runtimeVerified","releaseApproved"): self.assertIs(result[k],False)
    def test_language_difference(self):
        self.values["sample"]=("sample.html",["en","es","fr","zh-Hans","zh-Hant"])
        self.assertEqual(self.run_review(value=["en","es","fr","zh-Hans"])["mismatched"],["sample"])
    def test_canonical_home(self):
        self.assertEqual(engine.canonical("index.html"),"https://runlu.ca/")
    def test_canonical_directory(self):
        self.assertEqual(engine.canonical("book/index.html"),"https://runlu.ca/book/")
    def test_canonical_regular(self):
        self.assertEqual(engine.canonical("myindex.html"),"https://runlu.ca/myindex.html")
    def test_duplicate_directory_markers(self):
        import re
        _,pattern=engine.RULES["wellness-season-six-links"]
        html='<a href="wellness-season-06-01.html"></a>'*2+'<a href="wellness-season-06-02.html"></a>'
        self.assertEqual(len(set(re.findall(pattern,html))),2)
    def test_translation_suffix_excluded(self):
        import re
        _,pattern=engine.RULES["wellness-season-six-links"]
        self.assertEqual(re.findall(pattern,'href="wellness-season-06-01-en.html"'),[])

if __name__=="__main__":
    unittest.main()
