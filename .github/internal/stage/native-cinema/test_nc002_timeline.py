# SPDX-License-Identifier: GPL-2.0-or-later
from unittest import TestCase
from nc002_timeline import CORE, FULL, PRE_ROLL, QUIET_START, QUIET_REST, QUIET_END, full_shot, quiet_settle
from nc002_rain_foley import FULL_CONTACTS

class NativeRainTimelineTest(TestCase):
    def test_core_gives_exact_accepted_pose_and_no_camera_move(self):
        self.assertEqual([full_shot(i) for i in range(PRE_ROLL+1,PRE_ROLL+CORE+1)],
                         [(286+5*k,0.,1.,0.,0.,0.) for k in range(CORE)])

    def test_action_order_and_stationary_exit(self):
        first=full_shot(1)
        seam=full_shot(PRE_ROLL+CORE+1)
        end=full_shot(FULL)
        self.assertLess(first[0],286)
        self.assertEqual(seam,(881.,0.,1.,0.,0.,0.))
        self.assertEqual(end[0],829.)
        self.assertLess(end[2],1.)
        self.assertGreater(end[3],end[4])
        self.assertLess(FULL_CONTACTS[-1][0], PRE_ROLL+CORE)

    def test_do_not_double_voice_the_shared_contact(self):
        self.assertNotIn((PRE_ROLL+1,'R'),FULL_CONTACTS)
        self.assertEqual(FULL_CONTACTS[2],(PRE_ROLL,'R'))


    def test_quiet_settle_is_one_ease_in_a_fixed_span(self):
        ramp=[quiet_settle(i) for i in range(130,168)]
        self.assertEqual(ramp[0],0.)
        self.assertEqual(ramp[-1],1.)
        self.assertEqual(ramp,sorted(ramp))
        self.assertEqual(quiet_settle(168),0.)

    def test_anchored_settle_matches_source_at_both_splices(self):
        self.assertEqual(full_shot(QUIET_START)[0], 781)
        self.assertEqual(full_shot(QUIET_END + 1)[0], 829)
        self.assertEqual(quiet_settle(QUIET_REST), 1.)
        self.assertLess(quiet_settle(QUIET_START + 1), .002)
        self.assertTrue(all(quiet_settle(i) == 1.
                            for i in range(QUIET_REST, QUIET_END + 1)))
