# SPDX-License-Identifier: GPL-2.0-or-later
import struct
import subprocess
import sys
import tempfile
import unittest
import wave
from pathlib import Path
from render import config, check_frames

class Core(unittest.TestCase):
    def test_output_contract(self):
        c=config('rainy-night.json')
        self.assertEqual((c['render']['width'],c['render']['height']), (1920,1080))
        self.assertEqual(c['seconds']*c['render']['fps'],240)
        self.assertEqual(c['scene'],'THE RAINY NIGHT')
        self.assertNotEqual(c['camera']['from'],c['camera']['to'])
        self.assertGreater(c['vehicle']['end_y'],c['vehicle']['start_y'])
        self.assertGreater(c['rain']['count'],0)
    def test_sequence_checks_frame_numbers_and_native_size(self):
        c={'seconds':1,'render':{'fps':2,'width':1920,'height':1080}}
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)
            hdr=b'\x89PNG\r\n\x1a\n'+b'\0'*8+struct.pack('>II',960,540)
            (p/'frame-0001.png').write_bytes(hdr)
            with self.assertRaises(ValueError):check_frames(p,c,50)
            (p/'frame-0002.png').write_bytes(hdr)
            self.assertEqual(len(check_frames(p,c,50)),2)
            with self.assertRaises(ValueError):check_frames(p,c,100)
    def test_audio_replays_exactly(self):
        with tempfile.TemporaryDirectory() as d:
            paths=[Path(d)/f'{i}.wav' for i in range(2)]
            for path in paths:
                subprocess.run([sys.executable,'audio.py','--output',str(path),'--seconds','10','--seed','31'],check=True)
            self.assertEqual(paths[0].read_bytes(),paths[1].read_bytes())
            with wave.open(str(paths[0]),'rb') as w:
                self.assertEqual((w.getnchannels(),w.getframerate(),w.getnframes()),(2,48000,480000))

if __name__=='__main__':unittest.main()
