# SPDX-License-Identifier: GPL-2.0-or-later
import math
from pathlib import Path
import unittest
from nc002_weight_transfer import WeightTransfer, track

class WeightTransferTest(unittest.TestCase):
    def setUp(self):
        self.motion=WeightTransfer()

    def test_three_contacts_with_shorter_final_advance(self):
        m=self.motion
        self.assertEqual([s.side for s in m.steps],[-1,1,-1])
        self.assertEqual([t for t,_ in m.footfalls()],[1.12,1.83,2.58])
        points=[0.,*[s.new for s in m.steps]]
        stride=[b-a for a,b in zip(points,points[1:])]
        self.assertLess(stride[-1],stride[-2]*.5)

    def test_hip_moves_onto_actual_support_and_decels(self):
        m=self.motion
        for s in m.steps:
            mid=(s.start+s.end)/2
            travel,x,*_=m.body(mid)
            self.assertGreater(x*(-s.side),.04)
            ankle,_,_=m.foot(-s.side,mid)
            self.assertLess(abs(travel-ankle),.26)
        speed=lambda t:(m.body(t+.002)[0]-m.body(t-.002)[0])/.004
        self.assertLess(speed(2.51),speed(1.55)*.42)
        self.assertAlmostEqual(speed(3.3),0.)
        self.assertEqual(m.body(3.2)[0],m.body(3.8)[0]);self.assertLess(abs(m.body(3.2)[1]-m.body(3.8)[1]),.001)

    def test_contact_pivots_stay_fixed(self):
        m=self.motion
        for s in m.steps:
            for t, f, py in ((s.start-.06,s.old,-.214),(s.start,s.old,-.214),
                             (s.end,s.new,.088),(s.end+.06,s.new,.088)):
                ankle_up=m.foot(s.side,t)
                x,z,p=ankle_up
                self.assertAlmostEqual(x-((math.cos(p)-1)*py-.098*math.sin(p)),f)
                self.assertAlmostEqual(z-(.098*(math.cos(p)-1)+py*math.sin(p)),0.)

    def test_reach_and_upper_body_settling(self):
        m=self.motion
        reach=math.hypot(.44,.04)+math.hypot(.43,.04)
        for frame in range(96):
            t=frame/24; f,x,*_=m.body(t); h=m.hip_height(t)
            for s in (-1,1):
                df,dz,_=m.foot(s,t)
                dx=s*m.cfg['step_width']/2-x-s*.105
                self.assertLess(math.sqrt(dx*dx+(df-f)**2+(h-.1-dz)**2),reach)
        self.assertLess(m.upper(.64)[1],-.02)
        self.assertEqual(m.upper(3.5),(0.,0.))

    def test_curve_not_an_exact_stop_at_each_key(self):
        p=[[0,0],[1,2],[2,4],[3,4]]
        self.assertAlmostEqual((track(p,1.0001)-track(p,.9999))/.0002,2.,places=3)

class SettledGaitTest(unittest.TestCase):
    def setUp(self):
        self.m=WeightTransfer(Path(__file__).resolve().parent/'assets/motion/three-step-settle.json')

    def test_load_and_recovery_on_all_heel_strikes(self):
        m=self.m
        for s in m.steps:
            self.assertAlmostEqual(m.loading(s.end),0.)
            self.assertAlmostEqual(m.loading(s.end+.067),s.cutback)
            self.assertAlmostEqual(m.loading(s.end+.264),0.)
            self.assertLess(m.hip_height(s.end+.067),m.hip_height(s.end)-.010)

    def test_body_and_arms_release_at_different_times(self):
        m=self.m;t=m.steps[-1].end
        self.assertEqual(m.follow_through(t-.01),(0.,0.,0.))
        self.assertEqual(m.follow_through(t+.75),(0.,0.,0.))
        self.assertGreater(m.follow_through(t+.14)[0],.05)
        self.assertGreater(m.follow_through(t+.235)[1],m.follow_through(t+.14)[1]+.020)
        self.assertGreater(m.follow_through(t+.17)[2],.020)
        self.assertAlmostEqual(m.body(3.25)[0],m.body(3.95)[0])

if __name__=='__main__':unittest.main()
