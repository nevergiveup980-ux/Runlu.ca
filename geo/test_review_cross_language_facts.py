import unittest
from review_cross_language_facts import review
from detect_language_coverage import TARGET
class FactTests(unittest.TestCase):
    def setUp(self):
        self.f=dict(factId="frontiers-seasons",subject="Frontiers",predicate="seasons",scope="directory",method="static",limitations="not runtime",valueType="count",value=5,sourceUrl="https://runlu.ca/frontiers.html",sourcePath="frontiers.html",blobSha="a"*40,observedOn="2026-12-21",reviewStatus="pending",releaseApproved=False,runtimeVerified=False)
    def ref(self,**kw):return dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=[dict(self.f,**kw)])
    def obs(self,lang="en",**kw):return dict(language=lang,fact=dict(self.f,**kw))
    def state(self,r,lang="en"):return r["facts"][0]["languageStates"][lang]
    def test_complete(self):
        r=review(self.ref(),[self.obs(l) for l in TARGET]);self.assertTrue(r["facts"][0]["allTypedValuesConsistent"]);self.assertFalse(r["releaseApproved"])
    def test_conflict(self):
        r=review(self.ref(),[self.obs(value=4)]);self.assertEqual(self.state(r),"conflict");self.assertEqual(r["status"],"blocked")
    def test_missing(self):self.assertEqual(self.state(review(self.ref(),[])),"missing")
    def test_unknown(self):self.assertEqual(self.state(review(self.ref(),[self.obs(valueType="unknown",value=None)])),"unknown")
    def test_scope(self):self.assertEqual(self.state(review(self.ref(),[self.obs(scope="completed")])),"scope_mismatch")
    def test_date(self):self.assertEqual(self.state(review(self.ref(),[self.obs(observedOn="2026-12-20")])),"date_mismatch")
    def test_type(self):self.assertEqual(self.state(review(self.ref(),[self.obs(valueType="text",value="five")])),"type_mismatch")
    def test_text(self):self.assertEqual(self.state(review(self.ref(valueType="text",value="five"),[self.obs(valueType="text",value="cinq")])),"manual_semantic_review")
    def test_language_order(self):self.assertEqual(self.state(review(self.ref(valueType="languages",value=["en","fr"]),[self.obs(valueType="languages",value=["fr","en"])])),"consistent")
    def test_duplicate(self):self.assertIn("duplicate_language_observation",review(self.ref(),[self.obs(),self.obs()])["reasonCodes"])
    def test_unmapped(self):self.assertIn("unmapped_fact",review(self.ref(),[self.obs(factId="other")])["reasonCodes"])
    def test_invalid_language(self):self.assertIn("invalid_language_observation",review(self.ref(),[self.obs("de")])["reasonCodes"])
    def test_evidence_boundary(self):
        r=review(self.ref(),[self.obs()]);self.assertFalse(r["sourceEvidenceVerified"]);self.assertFalse(r["semanticEquivalenceVerified"])
if __name__=="__main__":unittest.main()
