import unittest
from review_http_baseline import EXPECTED, review

def fixture():
    return [dict(requestUrl=u,utc="2026-12-21T00:00:00Z",status="observed",
                 firstStatus=404,finalStatus=404,finalUrl=u,hopCount=0,
                 chain=[dict(url=u,statusCode=404)],utmPreserved="unknown",
                 evidenceReference="synthetic") for u in EXPECTED]

class BaselineTests(unittest.TestCase):
    def test_complete(self):
        result=review(fixture())
        self.assertEqual(result["observed"],12)
        self.assertEqual(result["status"],"ready_for_manual_review")
        self.assertFalse(result["releaseApproved"])
        self.assertFalse(result["evidenceVerified"])
    def test_missing(self):
        self.assertEqual(len(review(fixture()[:-1])["missing"]),1)
    def test_duplicate(self):
        d=fixture(); d.append(d[0])
        self.assertIn("unexpected_or_duplicate_request",review(d)["errors"])
    def test_unknown(self):
        d=fixture(); d[0]["requestUrl"]="https://example.com/"
        self.assertEqual(review(d)["status"],"blocked")
    def test_unavailable(self):
        d=fixture(); d[0].update(status="unavailable",limitation="synthetic timeout")
        self.assertEqual(review(d)["observed"],11)
        self.assertEqual(review(d)["status"],"blocked")
    def test_invalid_utc(self):
        d=fixture(); d[0]["utc"]="2026-12-21"
        self.assertIn("invalid_utc",review(d)["errors"])
    def test_bad_status(self):
        d=fixture(); d[0]["chain"][0]["statusCode"]=True
        self.assertIn("invalid_hop",review(d)["errors"])
    def test_endpoint_mismatch(self):
        d=fixture(); d[0]["firstStatus"]=200
        self.assertIn("inconsistent_endpoints",review(d)["errors"])
    def test_hop_count(self):
        d=fixture(); d[0]["hopCount"]=1
        self.assertIn("invalid_hop_count",review(d)["errors"])
    def test_missing_evidence(self):
        d=fixture(); d[0]["evidenceReference"]=""
        self.assertIn("missing_evidence_reference",review(d)["errors"])
    def test_redirect(self):
        d=fixture(); a=d[0]; target=EXPECTED[3]
        a.update(firstStatus=301,finalStatus=200,finalUrl=target,hopCount=1,
                 chain=[dict(url=a["requestUrl"],statusCode=301,location=target),
                        dict(url=target,statusCode=200)])
        self.assertEqual(review(d)["observed"],12)
    def test_malformed(self):
        self.assertEqual(review(None)["status"],"blocked")

if __name__=="__main__":
    unittest.main()
