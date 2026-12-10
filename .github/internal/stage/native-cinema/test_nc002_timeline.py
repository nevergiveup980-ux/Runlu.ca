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

class ListeningTailTest(TestCase):
    def test_original_take_is_not_retimed(self):
        from nc002_timeline import listen_shot
        self.assertEqual([listen_shot(i) for i in range(1,FULL+1)],
                         [full_shot(i) for i in range(1,FULL+1)])

    def test_hold_source_and_camera_with_one_small_look_adjustment(self):
        from nc002_timeline import LISTEN_FULL, listen_shot
        from math import degrees
        end=full_shot(FULL)
        poses=[listen_shot(i) for i in range(FULL+1,LISTEN_FULL+1)]
        self.assertEqual(len(poses),48)
        self.assertTrue(all(p[:3]==end[:3] and p[4]==end[4] for p in poses))
        self.assertAlmostEqual(degrees(poses[0][3]-end[3]),0.)
        self.assertAlmostEqual(max(degrees(p[3]-end[3]) for p in poses),4.)
        self.assertAlmostEqual(degrees(poses[-1][3]-end[3]),2.5)

    def test_extension_reuses_all_eight_footfall_cues(self):
        from nc002_timeline import LISTEN_FULL
        from nc002_rain_foley import cue_points
        boot={'ankle':[0.,0.,.100], 'pitch':0.}
        pose={'feet':{'L':boot,'R':boot},'root':[0.,0.,0.]}
        original=cue_points([pose]*FULL)
        self.assertEqual(len(original),8)
        self.assertEqual(cue_points([pose]*LISTEN_FULL),original)

class GripInsertTest(TestCase):
    def test_insert_preserves_every_accepted_frame_and_changes_tilt_once(self):
        from math import degrees
        from nc002_timeline import INSERT_FULL, LISTEN_FULL, grip_insert, listen_shot
        self.assertEqual([grip_insert(i) for i in range(1,LISTEN_FULL+1)],
                         [(listen_shot(i),0.) for i in range(1,LISTEN_FULL+1)])
        tail=[grip_insert(i) for i in range(LISTEN_FULL+1,INSERT_FULL+1)]
        self.assertEqual(len(tail),36)
        self.assertEqual(tail[0][1],0.)
        self.assertAlmostEqual(max(degrees(r[1]) for r in tail),7.)
        self.assertAlmostEqual(degrees(tail[-1][1]),5.)
        self.assertTrue(all(row[0][:5]==listen_shot(LISTEN_FULL)[:5] for row in tail))

    def test_no_extra_step_on_umbrella_adjustment(self):
        from nc002_timeline import INSERT_FULL, LISTEN_FULL
        from nc002_rain_foley import cue_points
        boot={'ankle':[0.,0.,.100], 'pitch':0.}
        pose={'feet':{'L':boot,'R':boot},'root':[0.,0.,0.]}
        self.assertEqual(cue_points([pose]*INSERT_FULL),cue_points([pose]*LISTEN_FULL))

class StreetEndingTest(TestCase):
    def test_street_ending_preserves_previous_cut_and_holds_the_umbrella(self):
        from math import degrees
        from nc002_timeline import INSERT_FULL, STREET_END_FULL, grip_insert, street_end
        self.assertEqual([street_end(i) for i in range(1,INSERT_FULL+1)],
                         [grip_insert(i) for i in range(1,INSERT_FULL+1)])
        pose,tilt=grip_insert(INSERT_FULL)
        first,first_tilt=street_end(INSERT_FULL+1)
        end,end_tilt=street_end(STREET_END_FULL)
        self.assertEqual(STREET_END_FULL,360)
        self.assertEqual((first[0],first[3],first[4]),(pose[0],pose[3],pose[4]))
        self.assertEqual((first_tilt,end_tilt),(tilt,tilt))
        self.assertGreater(end[2],pose[2])
        self.assertAlmostEqual(degrees(end[3]-first[3]),-3.)

    def test_street_ending_does_not_create_new_step_sounds(self):
        from nc002_timeline import INSERT_FULL, STREET_END_FULL
        from nc002_rain_foley import cue_points
        boot={'ankle':[0.,0.,.100], 'pitch':0.}
        pose={'feet':{'L':boot,'R':boot},'root':[0.,0.,0.]}
        self.assertEqual(cue_points([pose]*STREET_END_FULL),cue_points([pose]*INSERT_FULL))
