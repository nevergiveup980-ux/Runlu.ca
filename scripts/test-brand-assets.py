import importlib.util, io, unittest
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location("brand",Path(__file__).with_name("check-brand-assets.py"))
brand=importlib.util.module_from_spec(spec);spec.loader.exec_module(brand)
class IntegrityTests(unittest.TestCase):
 def image(self,fmt="JPEG"):
  b=io.BytesIO();Image.new("RGB",(20,30),"#284860").save(b,format=fmt);return b.getvalue()
 def test_valid_full_decode(self):
  v=brand.safe_inspect(self.image(),".jpg");self.assertTrue(v["ok"]);self.assertEqual((v["width"],v["height"]),(20,30))
 def test_truncated_jpeg_fails(self):
  b=self.image();self.assertFalse(brand.safe_inspect(b[:-30],".jpg")["ok"])
 def test_html_not_image(self):
  self.assertFalse(brand.safe_inspect(b"<html>error 404</html>",".jpg")["ok"])
 def test_extension_mismatch(self):
  self.assertFalse(brand.safe_inspect(self.image("PNG"),".jpg")["ok"])
 def test_svg(self):
  self.assertTrue(brand.safe_inspect(b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 30"/>',".svg")["ok"])
 def test_svg_wrong_root(self):
  self.assertFalse(brand.safe_inspect(b"<html/>",".svg")["ok"])
 def test_path_boundary(self):
  self.assertIsNone(brand.repo_path("https://example.com/cover.jpg"))
  self.assertIsNone(brand.repo_path("https://runlu.ca/../outside.jpg"))
 def test_hero_alias_exact(self):
  self.assertEqual((brand.ROOT/"assets/runlu-hero.png").read_bytes(),(brand.ROOT/"runlu-hero.png").read_bytes())
 def test_restored_english(self):
  p=brand.ROOT/"book/lost-meridian/cover-flagship.jpg";self.assertTrue(brand.safe_inspect(p.read_bytes(),".jpg")["ok"])
if __name__=="__main__":unittest.main(verbosity=2)
