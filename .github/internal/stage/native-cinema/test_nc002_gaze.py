# SPDX-License-Identifier: GPL-2.0-or-later
from math import radians
from unittest import TestCase
from nc002_gaze import gaze_beat

class EyeLeadTest(TestCase):
    def test_eyes_lead_head_and_return_to_neutral_at_edit(self):
        self.assertEqual(gaze_beat(289),(0,0,0,0))
        self.assertGreater(gaze_beat(295)[0],radians(6))
        self.assertEqual(gaze_beat(295)[2],0.)
        self.assertGreater(gaze_beat(303)[2],0.)
        self.assertEqual(gaze_beat(324),(0,0,0,0))

    def test_squint_is_bounded(self):
        closure=[gaze_beat(f)[3] for f in range(289,325)]
        self.assertAlmostEqual(max(closure),.78)
        self.assertEqual(closure.index(max(closure)),10)
        self.assertTrue(all(0<=v<1 for v in closure))
