import unittest
from discover_public_assets import safe_url, discover, read_sitemap

def xml(*paths):
    return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join('<url><loc>'+p+'</loc></url>' for p in paths) + '</urlset>'

class DiscoveryTests(unittest.TestCase):
    def test_safe(self):
        self.assertTrue(safe_url("https://runlu.ca/book/"))
    def test_reject(self):
        for p in ("http://runlu.ca/a","https://runlu.ca.evil/a","https://runlu.ca/core/a","https://runlu.ca/PULSE.html","https://runlu.ca/a/../b","https://runlu.ca/a%2fb","https://runlu.ca/a?q=1","https://runlu.ca/a#x","https://runlu.ca//a","https://runlu.ca/control-center.html","https://runlu.ca/a/./b"):
            self.assertFalse(safe_url(p),p)
    def test_counts(self):
        a,b,c = ["https://runlu.ca/"+x for x in "abc"]
        d=discover(xml(a,a,b,c),xml(a),{"assets":[{"canonicalUrl":b,"publicStatus":"public","geoEligible":True}]})
        self.assertEqual(d["publicAccepted"],3)
        self.assertEqual(d["unregisteredReviewCandidates"],1)
        self.assertEqual(d["registeredNotInAi"],1)
        self.assertFalse(d["releaseApproved"])
        self.assertNotIn(c,str(d))
    def test_wrong_root(self):
        with self.assertRaises(ValueError):
            read_sitemap("<sitemapindex/>")

if __name__ == "__main__":
    unittest.main()
