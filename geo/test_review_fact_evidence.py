import tempfile,unittest,hashlib
from pathlib import Path
from review_fact_evidence import review

class EvidenceTests(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup);self.root=Path(t.name)
        raw=b"directory";(self.root/"frontiers.html").write_bytes(raw)
        self.f=dict(factId="frontiers-seasons",subject="Frontiers",predicate="seasons",scope="directory",method="static",limitations="not runtime",valueType="count",value=5,sourceUrl="https://runlu.ca/frontiers.html",sourcePath="frontiers.html",blobSha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest(),observedOn="2026-12-21",reviewStatus="pending",releaseApproved=False,runtimeVerified=False)
        self.d=dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=[self.f])
    def check(self):return review(self.d,self.root)
    def test_match(self):
        r=self.check();self.assertEqual(r["matchedSourceBlobs"],1);self.assertEqual(r["status"],"ready_for_manual_review");self.assertFalse(r["semanticTruthVerified"]);self.assertFalse(r["releaseApproved"])
    def test_changed(self):
        (self.root/"frontiers.html").write_text("changed")
        self.assertIn("source_blob_changed",self.check()["reasonCodes"])
    def test_missing(self):
        (self.root/"frontiers.html").unlink()
        self.assertIn("missing_or_unsafe_source",self.check()["reasonCodes"])
    def test_conflict(self):
        self.d["facts"].append(dict(self.f,factId="other",value=4))
        self.assertIn("same_scope_date_conflict",self.check()["reasonCodes"])
    def test_distinct_scope(self):
        self.d["facts"].append(dict(self.f,factId="other",value=4,scope="completed"))
        self.assertEqual(self.check()["status"],"ready_for_manual_review")
    def test_distinct_date(self):
        self.d["facts"].append(dict(self.f,factId="other",value=4,observedOn="2026-12-20"))
        self.assertEqual(self.check()["status"],"ready_for_manual_review")
    def test_unknown(self):
        self.d["facts"].append(dict(self.f,factId="other",value=None,valueType="unknown"))
        self.assertEqual(self.check()["status"],"ready_for_manual_review")
    def test_comparison(self):
        other=dict(self.d,facts=[dict(self.f,value=4)])
        self.assertIn("same_scope_date_conflict",review(self.d,self.root,other)["reasonCodes"])
    def test_language_order(self):
        self.f.update(valueType="languages",value=["en","fr"])
        self.d["facts"].append(dict(self.f,factId="other",value=["fr","en"]))
        self.assertEqual(self.check()["status"],"ready_for_manual_review")

if __name__=="__main__":unittest.main()
