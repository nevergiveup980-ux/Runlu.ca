import unittest,copy
from track_fact_versions import track

class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.f=dict(factId="frontiers-seasons",subject="Frontiers",predicate="seasons",scope="directory",method="static",limitations="not runtime",valueType="count",value=5,sourceUrl="https://runlu.ca/frontiers.html",sourcePath="frontiers.html",blobSha="a"*40,observedOn="2026-11-21",reviewStatus="pending",releaseApproved=False,runtimeVerified=False)
    def snap(self,**kw):
        return dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=[dict(self.f,**kw)])
    def test_due_boundary(self):
        self.assertTrue(track([self.snap()],"2026-12-21")["facts"][0]["reviewDue"])
        self.assertFalse(track([self.snap()],"2026-12-20")["facts"][0]["reviewDue"])
    def test_source_only(self):
        r=track([self.snap(),self.snap(observedOn="2026-12-21",blobSha="b"*40)],"2026-12-21")["facts"][0]
        self.assertTrue(r["sourceChanged"]);self.assertFalse(r["valueChanged"]);self.assertEqual(r["versionCount"],2)
    def test_value_change(self):
        r=track([self.snap(),self.snap(observedOn="2026-12-21",value=6)],"2026-12-21")["facts"][0]
        self.assertTrue(r["valueChanged"])
    def test_unknown(self):
        r=track([self.snap(),self.snap(observedOn="2026-12-21",valueType="unknown",value=None)],"2026-12-21")["facts"][0]
        self.assertIsNone(r["valueChanged"])
    def test_future(self):
        self.assertIn("future_observation",track([self.snap()],"2026-11-20")["reasonCodes"])
    def test_same_day(self):
        self.assertIn("ambiguous_same_day_version",track([self.snap(),self.snap(value=6)],"2026-12-21")["reasonCodes"])
    def test_deduplicate(self):
        self.assertEqual(track([self.snap(),self.snap()],"2026-12-21")["facts"][0]["versionCount"],1)
    def test_immutable(self):
        h=[self.snap()];before=copy.deepcopy(h);r=track(h,"2026-12-21")
        self.assertEqual(h,before);self.assertFalse(r["releaseApproved"])
    def test_empty(self):
        self.assertEqual(track([],"2026-12-21")["facts"],[])
    def test_invalid_interval(self):
        with self.assertRaises(ValueError):track([],"2026-12-21",0)

if __name__=="__main__":unittest.main()
