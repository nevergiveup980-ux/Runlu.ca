import unittest
from datetime import date
from review_knowledge_value import review, FIELDS

class KnowledgeReviewTests(unittest.TestCase):
    def setUp(self):
        self.today = date(2026,12,20)
        self.r = {"canonicalUrl":"https://runlu.ca/book/a.html","kind":"literature",
                  "sourceRevision":"a"*40,"reviewer":"test reviewer","reviewedOn":"2026-12-20",
                  "checks":{k:{"status":"confirmed","evidence":"synthetic fixture"} for k in FIELDS}}
    def test_literature(self):
        d=review(self.r,self.today)
        self.assertEqual(d["status"],"ready_for_owner_review")
        self.assertFalse(d["releaseApproved"])
        self.assertFalse(d["independentEvidenceVerified"])
    def test_factual(self):
        self.r["kind"]="factual"
        self.assertIn("unconfirmed_factualSupport",review(self.r,self.today)["reasonCodes"])
    def test_mixed(self):
        self.r["kind"]="mixed"
        self.r["checks"]["factualSupport"]={"status":"confirmed","evidence":"fixture"}
        self.assertEqual(review(self.r,self.today)["status"],"ready_for_owner_review")
    def test_empty_evidence(self):
        self.r["checks"]["authorshipRights"]["evidence"]=""
        self.assertIn("unconfirmed_authorshipRights",review(self.r,self.today)["reasonCodes"])
    def test_provenance(self):
        self.r.update(sourceRevision="bad",reviewer="",reviewedOn="2027-01-01")
        self.assertEqual(len(review(self.r,self.today)["reasonCodes"]),3)
    def test_unsafe(self):
        self.r["canonicalUrl"]="https://runlu.ca/core/a.html"
        self.assertEqual(review(self.r,self.today)["status"],"blocked")

if __name__ == "__main__":
    unittest.main()
