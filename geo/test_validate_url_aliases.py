import tempfile
import unittest
from pathlib import Path
from validate_url_aliases import validate

class AliasTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        (self.root/"notes").mkdir()
        (self.root/"notes/article.html").write_text("existing article")
        (self.root/"notes.html").write_text('<html lang="en"><link rel="canonical" href="https://runlu.ca/notes.html"></html>')
        self.data=dict(schemaVersion=1,status="candidate_only",releaseApproved=False,aliases=[dict(source="/notes/",target="/notes.html",statusCode=301)])
    def check(self): return validate(self.data,self.root)
    def test_valid_preserves_descendant(self):
        self.assertEqual(self.check()["status"],"ready_for_manual_review")
        self.assertFalse(self.check()["releaseApproved"])
        self.assertEqual((self.root/"notes/article.html").read_text(),"existing article")
    def test_private(self):
        self.data["aliases"][0]["target"]="/core/index.html"
        self.assertIn("unsafe_path",self.check()["reasonCodes"])
    def test_unsafe_paths(self):
        for p in ("//evil.example/x","/../notes.html","/notes/*","/notes%2f","/notes.html?q=1","https://evil.example/"):
            with self.subTest(p=p):
                self.data["aliases"][0]["source"]=p
                self.assertIn("unsafe_path",self.check()["reasonCodes"])
    def test_duplicate(self):
        self.data["aliases"]*=2
        self.assertIn("duplicate_source",self.check()["reasonCodes"])
    def test_chain(self):
        self.data["aliases"].append(dict(source="/other.html",target="/notes/",statusCode=301))
        self.assertIn("chain_or_cycle",self.check()["reasonCodes"])
    def test_self(self):
        self.data["aliases"][0]["target"]="/notes/"
        self.assertIn("self_redirect",self.check()["reasonCodes"])
    def test_source_conflict(self):
        (self.root/"notes/index.html").write_text("existing index")
        self.assertIn("source_conflict",self.check()["reasonCodes"])
    def test_missing_target(self):
        (self.root/"notes.html").unlink()
        self.assertIn("target_missing_or_non_html_target",self.check()["reasonCodes"])
    def test_restricted_target(self):
        (self.root/"notes.html").write_text('<html lang="en"><link rel="canonical" href="https://runlu.ca/notes.html"><meta name="robots" content="noindex"></html>')
        self.assertIn("target_index_restricted",self.check()["reasonCodes"])
    def test_status(self):
        self.data["aliases"][0]["statusCode"]=302
        self.assertIn("invalid_status_code",self.check()["reasonCodes"])
    def test_release(self):
        self.data["releaseApproved"]=True
        self.assertEqual(self.check()["status"],"blocked")

if __name__=="__main__": unittest.main()
