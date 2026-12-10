# SPDX-License-Identifier: GPL-2.0-or-later
from unittest import TestCase
from nc002_coat import SLEEVE,sleeve_fold,sleeve_rings,sleeve_weights

class SleeveTest(TestCase):
    def test_mirrored_shape_and_normalized_weights(self):
        for j,(left,right) in enumerate(zip(sleeve_rings(-1),sleeve_rings(1))):
            self.assertEqual(left,(-right[0],*right[1:]))
            w=list(sleeve_weights(j,'R').values())
            self.assertTrue(min(w)>=0)
            self.assertAlmostEqual(sum(w),1)
    def test_cap_tapers_into_spine_and_folds_stay_small(self):
        self.assertLess(SLEEVE[-1][0]+SLEEVE[-1][3],.175)
        self.assertEqual(sleeve_weights(len(SLEEVE)-1,'L')['spine'],1)
        self.assertGreater(abs(sleeve_fold(5,.4)),abs(sleeve_fold(0,.4)))
        self.assertTrue(all(abs(sleeve_fold(j,a/8))<=.0043 for j in range(len(SLEEVE)) for a in range(51)))
