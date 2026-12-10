# SPDX-License-Identifier: GPL-2.0-or-later
from unittest import TestCase
from nc002_wardrobe import bracket,front,panel_weights

class WardrobeTest(TestCase):
    def test_surface_is_symmetric_and_follows_body(self):
        for z in (.715,.85,.97,1.1,1.23,1.39,1.48):
            self.assertAlmostEqual(front(-.09,z),front(.09,z))
            self.assertLess(front(0.,z),front(.14,z))
    def test_panel_weights_interpolate_shared_bones(self):
        def panel(j,i,p): return {'hem.L':.7,'pelvis':.3} if j<4 else {'spine':1.}
        for z in (.9,1.,1.049,1.05):
            weights=panel_weights(z,(0,0,z),panel)
            self.assertAlmostEqual(sum(weights.values()),1.)
            self.assertGreaterEqual(min(weights.values()),0.)
        j,t=bracket(1.05)
        self.assertEqual((j,t),(4,0))
