# SPDX-License-Identifier: GPL-2.0-or-later
import io
import json
import math
from pathlib import Path
import tempfile
import unittest
import wave
from nc002_motion import Motion, read_scene
from nc002_audio import write_audio

HERE=Path(__file__).resolve().parent
SCENE=HERE/'man-in-the-rain.json'

class NativeMotionTest(unittest.TestCase):
    def setUp(self):
        self.scene,self.lib=read_scene(SCENE)
        self.motion=Motion(self.lib['motion'])

    def test_independent_asset_types_bind(self):
        self.assertEqual(set(self.lib),{'character','motion','prop','camera','environment'})
        self.assertEqual(self.lib['environment']['base'],'rainy-night.json')
        self.assertEqual(self.scene['render']['fps']*self.scene['seconds'],264)

    def test_reject_cross_category_or_traversal(self):
        for invalid in ('../rainy-night.json','motion/wet-walk.json'):
            with tempfile.TemporaryDirectory() as d:
                p=Path(d)/'invalid.json'
                p.write_text(json.dumps(dict(self.scene,character=invalid)))
                with self.assertRaises(ValueError):
                    read_scene(p)

    def test_walk_step_contact_and_lift(self):
        last={-1:0,1:0}
        for q in self.motion.steps:
            self.assertEqual(q.old,last[q.side])
            self.assertEqual(self.motion.foot(q.side,q.start),(q.old,0,0))
            self.assertGreater(self.motion.foot(q.side,(q.end+q.start)/2)[1],0)
            for t in (q.end,q.end+.03,q.end+.05):
                self.assertEqual(self.motion.foot(q.side,t),(q.new,0,0))
            last[q.side]=q.new
        self.assertEqual(len(self.motion.footfalls()),12)
        self.assertEqual([t for t,_ in self.motion.footfalls()],[q.end for q in self.motion.steps])

    def test_stop_turn_and_grip_are_continuous(self):
        c=self.lib['motion'];m=self.motion
        self.assertEqual(m.body(8.)[0],m.body(10.8)[0])
        self.assertEqual(m.body(8.)[4],0.)
        self.assertAlmostEqual(m.body(c['head_peak'])[5],math.radians(c['head_degrees']))
        self.assertEqual(m.body(c['grip_peak'])[6],1.)
        self.assertEqual(m.body(c['grip_to'])[6],0.)
        h=.0001
        self.assertLess(abs((m.body(c['walk_to'])[0]-m.body(c['walk_to']-h)[0])/h),.001)

    def test_audio_determinism_and_timeline(self):
        arr=[]
        for footfalls in ([(.2,0)],[(.2,0)],[]):
            out=io.BytesIO()
            write_audio(out,1,footfalls,seed=31)
            out.seek(0)
            with wave.open(out,'rb') as w:
                self.assertEqual((w.getframerate(),w.getnchannels(),w.getnframes()),(48000,2,48000))
                arr.append(w.readframes(w.getnframes()))
        self.assertEqual(arr[0],arr[1])
        self.assertEqual(arr[0][:9600*4],arr[2][:9600*4])
        self.assertNotEqual(arr[0][9600*4:(9600+1000)*4],arr[2][9600*4:(9600+1000)*4])

if __name__=='__main__':unittest.main()
