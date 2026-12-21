import unittest
from classify_candidates import classify, summarize, pending_urls

def xml(*urls):
    return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+u+'</loc></url>' for u in urls)+'</urlset>'

class ClassificationTests(unittest.TestCase):
    def test_known_paths(self):
        self.assertEqual(classify("https://runlu.ca/book/a.html"),"book_review")
        self.assertEqual(classify("https://runlu.ca/everyday-research/a.html"),"research_review")
    def test_root_and_policy(self):
        self.assertEqual(classify("https://runlu.ca/unknown.html"),"root_manual_review")
        self.assertEqual(classify("https://runlu.ca/digital-refunds.html"),"policy_review")
    def test_private(self):
        self.assertEqual(classify("https://runlu.ca/core/a.html"),"blocked")
    def test_pending(self):
        a,b,c=["https://runlu.ca/"+x for x in ("a","b","c")]
        self.assertEqual(pending_urls(xml(a,b,c),xml(a),{"assets":[{"canonicalUrl":b,"publicStatus":"public","geoEligible":True}]}),[c])
    def test_aggregate_only(self):
        u="https://runlu.ca/book/a.html"
        d=summarize([u,u])
        self.assertEqual(d["candidateCount"],1)
        self.assertFalse(d["releaseApproved"])
        self.assertNotIn(u,str(d))

if __name__ == "__main__":
    unittest.main()
