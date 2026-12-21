import unittest
from pulse_history import summarize

def sample(day, count, hour="00"):
    return {"definitionVersion":1,"sourceType":"public_repository","generatedUtc":f"2026-12-{day:02d}T{hour}:00:00+00:00","metrics":{"registeredAssets":count}}

class HistoryTests(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(summarize([])["observedDays"],0)
    def test_exact_window_and_missing(self):
        r=summarize([sample(20,19),sample(13,15),sample(13,14,"01")])
        self.assertEqual(r["observedDays"],2)
        self.assertEqual(r["windows"]["7"]["changes"]["registeredAssets"]["delta"],5)
        self.assertIsNone(r["windows"]["30"]["changes"]["registeredAssets"]["delta"])
        self.assertEqual(r["observedPeaks"]["registeredAssets"],19)
    def test_zero_denominator(self):
        r=summarize([sample(13,0),sample(20,2)])
        self.assertIsNone(r["windows"]["7"]["changes"]["registeredAssets"]["percent"])
    def test_conflict(self):
        with self.assertRaises(ValueError):
            summarize([sample(20,1),sample(20,2)])

if __name__ == "__main__":
    unittest.main()
