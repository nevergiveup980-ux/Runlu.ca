import unittest
from validate_activation_gate import GATES, review

def fixture():
    return dict(schemaVersion=1, budgetCAD=0, releaseApproved=False,
                productionWritesAllowed=False,
                gates=[dict(id=k,status="pending") for k in GATES])

class GateTests(unittest.TestCase):
    def test_pending(self):
        self.assertEqual(len(review(fixture())["pendingGates"]),6)
    def test_missing(self):
        d=fixture(); d["gates"].pop()
        self.assertIn("missing_gates",review(d)["errors"])
    def test_duplicate(self):
        d=fixture(); d["gates"].append(d["gates"][0])
        self.assertIn("unknown_or_duplicate_gate",review(d)["errors"])
    def test_unknown(self):
        d=fixture(); d["gates"][0]["id"]="other"
        self.assertEqual(review(d)["status"],"blocked")
    def test_unsafe_flags(self):
        for key in ("releaseApproved","productionWritesAllowed"):
            d=fixture(); d[key]=True
            self.assertIn("unsafe_"+key,review(d)["errors"])
    def test_budget(self):
        for value in (1,False,None):
            d=fixture(); d["budgetCAD"]=value
            self.assertIn("invalid_budget",review(d)["errors"])
    def test_missing_evidence(self):
        d=fixture(); d["gates"][0]["status"]="submitted"
        self.assertIn("missing_evidence_reference",review(d)["errors"])
    def test_invalid_status(self):
        d=fixture(); d["gates"][0]["status"]="approved"
        self.assertIn("invalid_status",review(d)["errors"])
    def test_all_submitted_still_locked(self):
        d=fixture()
        for g in d["gates"]:
            g.update(status="submitted",evidenceReference="synthetic")
        result=review(d)
        self.assertEqual(result["status"],"ready_for_manual_review")
        for key in ("evidenceVerified","releaseApproved","productionWritesAllowed"):
            self.assertIs(result[key],False)
    def test_malformed(self):
        self.assertEqual(review(None)["status"],"blocked")

if __name__ == "__main__":
    unittest.main()
