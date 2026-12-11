# SPDX-License-Identifier: GPL-2.0-or-later
import math
import unittest
from nc002_hem import END,SECTORS,hem_delta,settle_weight
from nc002_stop import CONTACT

class HemTest(unittest.TestCase):
    def test_one_follow_through_no_flutter(self):
        w=[settle_weight(t) for t in range(CONTACT-8,END+8)]
        self.assertEqual(w[0],w[-1])
        self.assertEqual(w[0],0.)
        self.assertEqual(max(w),1.)
        m=w.index(1.)
        self.assertEqual(w[:m+1],sorted(w[:m+1]))
        self.assertEqual(w[m:],sorted(w[m:],reverse=True))
        self.assertTrue(all(0<=v<=1 for v in w))
        self.assertTrue(0<settle_weight(CONTACT)<settle_weight(CONTACT+3))
    def test_front_and_upper_panels_fixed(self):
        for r in range(10):
            for i in range(SECTORS):
                a=math.tau*i/SECTORS
                if r>=3 or math.sin(a)<=.38:
                    self.assertEqual(hem_delta(r,a),(0.,0.,0.))
    def test_taper_bounds_and_mirror(self):
        self.assertEqual(hem_delta(0,math.pi/2),(0.,.034,.014))
        self.assertGreater(hem_delta(1,math.pi/2)[1],hem_delta(2,math.pi/2)[1])
        for r in range(3):
            self.assertAlmostEqual(hem_delta(r,math.pi*.64)[1],hem_delta(r,math.pi*.36)[1])
