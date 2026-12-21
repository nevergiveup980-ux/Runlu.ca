import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from review_public_page import review, summarize

class PageReviewTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.url = "https://runlu.ca/a.html"
    def write(self, extra="", lang="en", canonical=None):
        (self.root/"a.html").write_text(f'<html lang="{lang}"><head><link rel="canonical" href="{canonical or self.url}">{extra}</head></html>')
    def test_clear_not_approved(self):
        self.write()
        d = review(self.url,self.root)
        self.assertEqual(d["status"],"static_review_clear")
        self.assertFalse(d["releaseApproved"])
        self.assertFalse(d["runtimeAccessVerified"])
    def test_restricted(self):
        self.write('<meta name="googlebot" content="none">')
        self.assertIn("index_restricted",review(self.url,self.root)["reasonCodes"])
    def test_canonical_language(self):
        self.write(lang="",canonical="https://runlu.ca/b.html")
        self.assertEqual(len(review(self.url,self.root)["reasonCodes"]),2)
    def test_password(self):
        self.write('<input type="password">')
        self.assertIn("password_input_review",review(self.url,self.root)["reasonCodes"])
    def test_missing_and_private(self):
        self.assertEqual(review(self.url,self.root)["status"],"blocked")
        self.assertIn("unsafe_url",review("https://runlu.ca/core/a.html",self.root)["reasonCodes"])
    def test_aggregate(self):
        self.write()
        d = summarize([self.url,self.url],self.root)
        self.assertEqual(d["candidateCount"],1)
        self.assertNotIn(self.url,str(d))

if __name__ == "__main__":
    unittest.main()
