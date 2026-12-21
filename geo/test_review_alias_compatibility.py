import tempfile
import unittest
from pathlib import Path
from review_alias_compatibility import review

def xml(*paths):
    return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>https://runlu.ca'+p+'</loc></url>' for p in paths)+'</urlset>'

class CompatibilityTests(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.root=Path(t.name)
        (self.root/"notes.html").write_text('<html lang="en"><link rel="canonical" href="https://runlu.ca/notes.html"></html>')
        self.data=dict(schemaVersion=1,status="candidate_only",releaseApproved=False,aliases=[dict(source="/notes/",target="/notes.html",statusCode=301)])
        self.public=xml("/notes.html","/notes/article.html")
        self.ai=xml("/notes.html")
        self.registry={"assets":[{"canonicalUrl":"https://runlu.ca/notes.html","translations":{"fr":"https://runlu.ca/notes/article-fr.html"}}]}
    def check(self): return review(self.data,self.public,self.ai,self.registry,self.root)
    def test_preserve_descendants(self):
        r=self.check()
        self.assertEqual(r["status"],"ready_for_manual_review")
        self.assertEqual(r["protectedDescendants"],2)
        self.assertEqual(r["protectedUniqueUrls"],3)
    def test_public_collision(self):
        self.public=xml("/notes/")
        self.assertIn("protected_url_collision",self.check()["reasonCodes"])
    def test_ai_collision(self):
        self.ai=xml("/notes/")
        self.assertIn("protected_url_collision",self.check()["reasonCodes"])
    def test_translation_collision(self):
        self.registry["assets"][0]["translations"]["fr"]="https://runlu.ca/notes/"
        self.assertIn("protected_url_collision",self.check()["reasonCodes"])
    def test_invalid_existing_url(self):
        self.public=xml("/core/")
        self.assertIn("invalid_existing_url",self.check()["reasonCodes"])
    def test_unsafe_alias(self):
        self.data["aliases"][0]["target"]="/core/"
        self.assertEqual(self.check()["status"],"blocked")
    def test_no_runtime_or_release_claim(self):
        r=self.check()
        self.assertFalse(r["runtimeAccessVerified"])
        self.assertFalse(r["releaseApproved"])

if __name__=="__main__": unittest.main()
