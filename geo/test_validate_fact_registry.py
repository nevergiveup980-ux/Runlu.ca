import unittest
from validate_fact_registry import validate

class FactTests(unittest.TestCase):
    def setUp(self):
        self.f=dict(factId="frontiers-seasons",subject="Frontiers",predicate="directory_seasons",scope="directory entries only",method="static extraction",limitations="not runtime verified",valueType="count",value=5,sourceUrl="https://runlu.ca/frontiers.html",sourcePath="frontiers.html",blobSha="a"*40,observedOn="2026-12-21",reviewStatus="pending",releaseApproved=False,runtimeVerified=False)
        self.d=dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=[self.f])
    def test_valid(self): self.assertEqual(validate(self.d),[])
    def test_empty(self):
        self.d["facts"]=[]
        self.assertEqual(validate(self.d),[])
    def test_duplicate(self):
        self.d["facts"].append(dict(self.f))
        self.assertIn("duplicate_id",validate(self.d))
    def test_count(self):
        self.f["value"]=True
        self.assertIn("invalid_value",validate(self.d))
    def test_unknown(self):
        self.f.update(valueType="unknown",value=None)
        self.assertEqual(validate(self.d),[])
    def test_private(self):
        self.f["sourceUrl"]="https://runlu.ca/core/"
        self.assertIn("invalid_source_url",validate(self.d))
    def test_sha(self):
        self.f["blobSha"]="unknown"
        self.assertIn("invalid_blob_sha",validate(self.d))
    def test_date(self):
        self.f["observedOn"]="2026-02-30"
        self.assertIn("invalid_observation_date",validate(self.d))
    def test_release(self):
        self.f["releaseApproved"]=True
        self.assertIn("invalid_review_state",validate(self.d))
    def test_languages(self):
        self.f.update(valueType="languages",value=["en","en"])
        self.assertIn("invalid_value",validate(self.d))

if __name__=="__main__": unittest.main()
