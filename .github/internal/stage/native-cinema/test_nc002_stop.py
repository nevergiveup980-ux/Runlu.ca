# SPDX-License-Identifier: GPL-2.0-or-later
from math import radians
from unittest import TestCase
from nc002_rain_foley import FULL_CONTACTS
from nc002_stop import CONTACT, END, support_settle

class StopBeatTest(TestCase):
    def test_starts_after_last_cue_and_only_changes_twelve_frames(self):
        self.assertEqual(FULL_CONTACTS[-1],(CONTACT,'L'))
        self.assertEqual([n for n in range(1,361) if any(support_settle(n))],
                         list(range(CONTACT+1,END+1)))
    def test_smooth_weight_precedes_soft_hand_and_does_not_overshoot(self):
        samples=[support_settle(n) for n in range(CONTACT,END+2)]
        x=[v[0] for v in samples]; roll=[v[-1] for v in samples]
        self.assertLess(x.index(min(x)),roll.index(max(roll)))
        self.assertTrue(all(-.0181<=v<=0 for v in x))
        self.assertTrue(all(0<=v<=radians(1.8)+1e-10 for v in roll))
