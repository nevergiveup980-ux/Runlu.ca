import unittest
from review_language_versions import review
from detect_language_coverage import TARGET
class VersionTests(unittest.TestCase):
    def setUp(self):self.ref=dict(assetId="work-1",revision=3,blobSha="a"*40,observedOn="2026-12-21")
    def obs(self,lang="en",**kw):return dict(self.ref,language=lang,**kw) if not set(kw)&set(self.ref) else {**self.ref,"language":lang,**kw}
    def run_review(self,obs,refs=None):return review([self.ref] if refs is None else refs,obs,"2026-12-21")
    def state(self,obs):return self.run_review(obs)["assets"][0]["languageStates"]["en"]
    def test_aligned(self):self.assertTrue(self.run_review([self.obs(l) for l in TARGET])["assets"][0]["allRevisionsAligned"])
    def test_behind(self):self.assertEqual(self.state([self.obs(revision=2)]),"behind")
    def test_ahead(self):self.assertEqual(self.state([self.obs(revision=4)]),"ahead_unreviewed")
    def test_missing(self):self.assertEqual(self.state([]),"missing")
    def test_distinct_blob(self):self.assertEqual(self.state([self.obs(blobSha="b"*40)]),"revision_aligned")
    def test_duplicate(self):self.assertIn("duplicate_observation",self.run_review([self.obs(),self.obs()])["reasonCodes"])
    def test_unmapped(self):self.assertIn("unmapped_asset",self.run_review([self.obs(assetId="other")])["reasonCodes"])
    def test_future(self):self.assertIn("invalid_observation",self.run_review([self.obs(observedOn="2026-12-22")])["reasonCodes"])
    def test_boolean_revision(self):self.assertIn("invalid_observation",self.run_review([self.obs(revision=True)])["reasonCodes"])
    def test_invalid_sha(self):self.assertIn("invalid_observation",self.run_review([self.obs(blobSha="bad")])["reasonCodes"])
    def test_duplicate_reference(self):self.assertIn("duplicate_reference",self.run_review([], [self.ref,self.ref])["reasonCodes"])
    def test_no_release(self):
        r=self.run_review([self.obs(l) for l in TARGET]);self.assertFalse(r["releaseApproved"]);self.assertFalse(r["sourceEvidenceVerified"]);self.assertFalse(r["semanticEquivalenceVerified"])
if __name__=="__main__":unittest.main()
