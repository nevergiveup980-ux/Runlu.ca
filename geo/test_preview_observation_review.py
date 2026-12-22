"""Offline dashboard rendering regression tests."""
import unittest
from preview_observation_review import render

class PreviewTests(unittest.TestCase):
    def setUp(self):
        self.fact=dict(factId="sample",subject="Sample",scope="Example",value=10,sourcePath="sample.html",blobSha="a"*40)
        self.integrity=dict(matchedSourceBlobs=1,mismatches=[])
        self.values=dict(matched=["sample"],manual=[],mismatched=[],urlMismatches=[],blocked=[])
    def page(self):
        return render([self.fact],self.integrity,self.values)
    def test_noindex(self):
        self.assertIn('content="noindex,nofollow"',self.page())
    def test_escape(self):
        self.fact["subject"]='<script>alert("x")</script>'
        page=self.page()
        self.assertNotIn("<script>",page)
        self.assertIn("&lt;script&gt;",page)
    def test_evidence(self):
        for value in ("sample.html","a"*40,"Example","Value matched"):
            self.assertIn(value,self.page())
    def test_blocked_priority(self):
        self.values["blocked"]=["sample"]
        self.assertIn("<td>Blocked</td>",self.page())
        self.assertNotIn("<td>Value matched</td>",self.page())
    def test_url_mismatch(self):
        self.values["urlMismatches"]=["sample"]
        self.assertIn("<td>Mismatch</td>",self.page())
    def test_manual(self):
        self.values["matched"]=[]
        self.values["manual"]=["sample"]
        self.assertIn("<td>Manual review</td>",self.page())
    def test_unknown(self):
        self.values["matched"]=[]
        self.assertIn("<td>Not assessed</td>",self.page())
    def test_release_locked(self):
        self.assertIn("Publication not authorized.",self.page())
        self.assertIn("<strong>0</strong>Released",self.page())
    def test_mobile_layout(self):
        self.assertIn('name="viewport"',self.page())
        self.assertIn("overflow:auto",self.page())
if __name__=="__main__":
    unittest.main()
