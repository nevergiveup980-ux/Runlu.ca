import unittest
from review_redirect_rollback import review_chain, utm_state, review_rollback
A="https://runlu.ca/books.html"
B="https://runlu.ca/book/"
def chain(location="/book/"):
    return [dict(url=A,statusCode=301,location=location),dict(url=B,statusCode=200)]
class RedirectTests(unittest.TestCase):
    def test_relative(self): self.assertEqual(review_chain(chain()),[])
    def test_absolute(self): self.assertEqual(review_chain(chain(B)),[])
    def test_mismatch(self): self.assertIn("location_mismatch",review_chain(chain("/notes.html")))
    def test_external(self): self.assertIn("location_mismatch",review_chain(chain("https://example.com/")))
    def test_loop(self):
        d=chain(); d[1].update(statusCode=302,location=A); d.append(dict(url=A,statusCode=200))
        self.assertIn("redirect_loop",review_chain(d))
    def test_unfinished(self):
        d=chain(); d[-1]["statusCode"]=302
        self.assertIn("unfinished_chain",review_chain(d))
    def test_malformed(self): self.assertEqual(review_chain(None),["invalid_chain"])
    def test_utm(self):
        self.assertEqual(utm_state(A+"?utm_source=x",B+"?utm_source=x"),"yes")
        self.assertEqual(utm_state(A+"?utm_source=x",B),"no")
        self.assertEqual(utm_state(A,B),"not_applicable")
    def test_rollback_missing(self): self.assertEqual(review_rollback({})["status"],"blocked")
    def test_rollback_unknown(self): self.assertIn("hostingMode",review_rollback({"hostingMode":"Unknown"})["missing"])
    def test_rollback_complete(self):
        d={k:"synthetic" for k in ("hostingMode","configurationBackupReference","rollbackProcedure","previewRollbackEvidenceReference","operatorReviewReference")}
        r=review_rollback(d)
        self.assertEqual(r["status"],"ready_for_manual_review")
        self.assertFalse(r["rollbackVerified"])
        self.assertFalse(r["productionWritesAllowed"])
if __name__=="__main__": unittest.main()
