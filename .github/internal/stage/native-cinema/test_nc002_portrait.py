# SPDX-License-Identifier: GPL-2.0-or-later
import math
from unittest import TestCase
from nc002_portrait import PROFILE, front_y, portrait_frame, section, surface

class PortraitTest(TestCase):
    def test_only_the_36_closeup_frames_change(self):
        self.assertEqual([i for i in range(1,361) if portrait_frame(i)],list(range(289,325)))

    def test_bind_profile_stays_finite_and_symmetric(self):
        for i in range(257):
            z=PROFILE[0][0]+i*(PROFILE[-1][0]-PROFILE[0][0])/256
            half_width,front,back=section(z)
            self.assertGreater(half_width,0)
            self.assertLess(front,back)
            self.assertAlmostEqual(front_y(.55*half_width,z),front_y(-.55*half_width,z))
            self.assertTrue(all(math.isfinite(x) for x in surface(z,1.)))
        self.assertLess(front_y(0,1.652),front_y(0,1.695)-.015)
        self.assertLess(front_y(0,1.590),front_y(0,1.603))
