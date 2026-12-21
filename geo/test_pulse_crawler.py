import unittest
from pulse_crawler import classify, aggregate_claims

class CrawlerTests(unittest.TestCase):
    def test_claim_not_verified(self):
        self.assertEqual(classify("Mozilla/5.0 GPTBot/1.0")["identity"], "claimed_unverified")
        self.assertEqual(classify("OAI-SearchBot/1.0")["purpose"], "search")
    def test_unknown_and_spoof(self):
        for ua in ("", None, "FakeGPTBot", "GPTBot-fake"):
            self.assertEqual(classify(ua)["identity"], "unknown")
    def test_ambiguous(self):
        self.assertEqual(classify("GPTBot ClaudeBot")["identity"], "ambiguous")
    def test_aggregate_no_raw_agent(self):
        rows = aggregate_claims(["GPTBot/1.0", "GPTBot/2.0", "unknown"])
        self.assertEqual(sum(r["requests"] for r in rows), 3)
        self.assertNotIn("GPTBot/1.0", str(rows))
    def test_security_independent(self):
        self.assertEqual(classify("ChatGPT-User")["security"], "not_assessed")

if __name__ == "__main__":
    unittest.main()
