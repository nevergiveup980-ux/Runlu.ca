import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("guard", Path(__file__).with_name("check-video-upload-dates.py"))
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)

class DateTests(unittest.TestCase):
    def test_valid(self):
        for value in ("2020-02-29T12:00:00Z", "2020-01-01T12:00:00-07:00", "2020-01-01T12:00:00.123+05:30"):
            with self.subTest(value=value):
                self.assertIsNone(guard.validate_date(value))

    def test_invalid(self):
        for value in (None, 123, "2020-01-01", "2020-01-01T12:00:00", "2021-02-29T12:00:00Z", "2020-01-01T25:00:00Z", "2020-01-01T12:00:00+05:99", "2020-01-01T12:00:00+24:00", "2999-01-01T00:00:00Z"):
            with self.subTest(value=value):
                self.assertIsNotNone(guard.validate_date(value))

    def test_nested_objects(self):
        data = {"@graph": [{"@type": "Article", "video": {"@type": ["VideoObject"], "name": "A"}}, {"@type": "https://schema.org/VideoObject", "name": "B"}]}
        self.assertEqual([v["name"] for v in guard.objects(data)], ["A", "B"])

    def test_html_parser(self):
        page = guard.Page()
        page.feed('<script type="application/ld+json">{"@type":"VideoObject"}</script><script>ignored()</script>')
        self.assertEqual(page.blocks, ['{"@type":"VideoObject"}'])

if __name__ == "__main__":
    unittest.main()
