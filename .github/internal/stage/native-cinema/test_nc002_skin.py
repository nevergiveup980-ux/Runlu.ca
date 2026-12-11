# SPDX-License-Identifier: GPL-2.0-or-later
from unittest import TestCase
from nc002_skin import skin_regions

class SkinFinishTest(TestCase):
    def test_roughness_map_prefers_nose_to_cheek(self):
        t=skin_regions(0,-.086,1.661)
        c=skin_regions(.056,-.044,1.652)
        self.assertGreater(t[0],3*c[0])
        self.assertGreater(c[1],t[1])
        self.assertEqual(c,skin_regions(-.056,-.044,1.652))

    def test_beard_mask_falls_away_at_forehead_and_neck(self):
        b=skin_regions(.036,-.046,1.598)[2]
        self.assertGreater(b,.95)
        for z in (1.72,1.54):
            self.assertLess(skin_regions(.036,-.046,z)[2],.03)
