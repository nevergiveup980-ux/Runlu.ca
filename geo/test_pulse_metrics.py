import unittest
from pulse_metrics import counts

class MetricsTests(unittest.TestCase):
    def test_counts_and_unknowns(self):
        r = {"assets": [{"translations": {"en": "a", "fr": "b"}}, {"translations": {"en": "a"}}]}
        e = {"@graph": [{}, {}]}
        s = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>a</loc></url><url><loc>a</loc></url></urlset>'
        p = {"cases": [1, 2], "platforms": [1, 2, 3], "results": []}
        m = counts(r,e,s,p)
        self.assertEqual(m["aiSitemapUrls"],1)
        self.assertEqual(m["graphNodes"],2)
        self.assertEqual(m["registeredAssets"],2)
        self.assertEqual(m["translationGroups"],2)
        self.assertEqual(m["multilingualPages"],2)
        self.assertEqual(m["plannedExperiments"],6)
        self.assertEqual(m["publicBaselineObserved"],0)
        for key in ("liveObservedExperiments","citationRate","claimAccuracy","crawlerTraffic"):
            self.assertIsNone(m[key])
        p["results"] = [{}]
        self.assertIsNone(counts(r,e,s,p)["publicBaselineObserved"])

if __name__ == "__main__":
    unittest.main()
