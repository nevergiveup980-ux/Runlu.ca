import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location("whisper_local",Path(__file__).with_name("whisper-local.py"))
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
class TestValidation(unittest.TestCase):
    def test_valid(self):
        text="1\n00:00:00,100 --> 00:00:01,000\nhello\n\n2\n00:00:01,000 --> 00:00:02,100\n春天"
        output,count=module.validate_srt(text,2)
        self.assertEqual(count,2)
        self.assertIn("00:00:02,000",output)
        self.assertIn("春天",output)
    def test_invalid(self):
        for text in ("","1\n00:00:00,000 --> 00:00:09,000\ntext",
                     "1\n00:00:00,000 --> 00:00:01,500\na\n\n2\n00:00:01,000 --> 00:00:02,000\nb",
                     "1\n00:00:00,000 --> 00:00:00,000\ntext",
                     "1\n00:00:00,000 --> 00:00:02,000\n"):
            with self.subTest(text=text),self.assertRaises(ValueError):
                module.validate_srt(text,2)
if __name__=="__main__":unittest.main()
