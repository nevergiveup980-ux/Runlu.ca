import unittest,tempfile
from pathlib import Path
from unittest.mock import patch
from audit_historical_evidence import audit,blob,historical
class EvidenceTests(unittest.TestCase):
    def run_case(self,current,old=b'original',expected=None):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            if current is not None:(root/'page.html').write_bytes(current)
            record=('fact','example','a'*40,'page.html',expected or blob(b'original'))
            with patch('audit_historical_evidence.records',return_value=[record]):
                return audit(root,lambda *args:old)
    def test_unchanged(self):
        d=self.run_case(b'original');self.assertEqual(d['historicalMatched'],1);self.assertEqual(d['currentReviewRequired'],0)
    def test_drift(self):
        d=self.run_case(b'new');self.assertEqual(d['historicalMatched'],1);self.assertEqual(d['currentReviewRequired'],1)
    def test_missing(self):
        d=self.run_case(None);self.assertIsNone(d['records'][0]['current']);self.assertEqual(d['currentReviewRequired'],1)
    def test_tamper(self): self.assertEqual(self.run_case(b'original',b'changed')['historicalMatched'],0)
    def test_no_authority(self):
        d=self.run_case(b'original');self.assertFalse(d['releaseApproved']);self.assertFalse(d['runtimeVerified'])
    def test_invalid_revision(self):
        with self.assertRaises(ValueError):historical(Path('.'),'HEAD','page.html')
    def test_traversal(self):
        with self.assertRaises(ValueError):historical(Path('.'),'a'*40,'../page.html')
if __name__=='__main__':unittest.main()
