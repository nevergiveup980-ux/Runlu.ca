import unittest
from review_metadata import review

def candidate():
    return dict(assetId="sample-work", canonicalUrl="https://runlu.ca/sample.html",
                category="KNOWLEDGE", schemaType="Article", titles={"en":"Sample"},
                language="en", responsibleParty="RUNLU", sourceRevision="a"*40,
                publicStatus="public", geoEligible=True, factualReviewConfirmed=True)

class MetadataTests(unittest.TestCase):
    def test_complete_never_approves_release(self):
        self.assertEqual(review(candidate()), {"status":"ready_for_manual_review","reasonCodes":[],"releaseApproved":False})
    def test_missing(self):
        self.assertEqual(review({})["status"],"blocked")
        self.assertGreaterEqual(len(review({})["reasonCodes"]),9)
    def test_private(self):
        c=candidate(); c.update(canonicalUrl="https://runlu.ca/pulse.html",publicStatus="private")
        self.assertIn("invalid_canonical",review(c)["reasonCodes"])
        self.assertIn("public_eligibility_unconfirmed",review(c)["reasonCodes"])
    def test_bad_metadata(self):
        c=candidate(); c.update(titles={"en":" "},language="xx",sourceRevision="main",factualReviewConfirmed=False)
        self.assertEqual(set(review(c)["reasonCodes"]),{"invalid_titles","invalid_language","invalid_source_revision","factual_review_unconfirmed"})
    def test_no_raw_metadata_output(self):
        c=candidate(); c["responsibleParty"]="PRIVATE TEST VALUE"
        self.assertNotIn("PRIVATE TEST VALUE",str(review(c)))

if __name__ == "__main__":
    unittest.main()
