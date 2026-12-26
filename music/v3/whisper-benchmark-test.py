import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location("benchmark",Path(__file__).with_name("whisper-benchmark.py"))
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
class TestMetrics(unittest.TestCase):
    def test_punctuation_case(self):
        self.assertEqual(module.measure("en-1","THE morning light comes through the window, we begin a new day")["errors"],0)
    def test_chinese_variants(self):
        self.assertEqual(module.measure("zh-1","清晨的陽光照進窗戶。我們開始新的一天。")["errors"],0)
        self.assertEqual(module.measure("zh-2",module.REFERENCES["zh-2"][2])["errors"],0)
    def test_repeat_penalized(self):
        self.assertGreater(module.measure("zh-1","清晨的阳光阳光阳光照进窗户。我们开始新的一天。")["errors"],0)
    def test_edit_distance(self):
        self.assertEqual(module.distance(["a","b"],["a","c","d"]),2)
if __name__=="__main__":unittest.main()
