# SPDX-License-Identifier: GPL-2.0-or-later
"""Sync the original NC-002 wet foley to the observed review foot contacts."""
import argparse
import json
from math import cos, sin
from pathlib import Path

from nc002_audio import write_audio

# Approved clip starts during a right-heel contact. Last event is the close step.
CONTACTS = ((1,'R'),(15,'L'),(30,'R'),(44,'L'),(60,'R'),(78,'L'))
FPS = 24

def cue_points(poses):
    if len(poses) != 120:
        raise ValueError('use the full five-second fixed-camera take')
    cues=[]
    for frame,tag in CONTACTS:
        foot=poses[frame-1]['feet'][tag]
        z=foot['ankle'][2]; slope=foot['pitch']
        # Check the rotating toe/heel clearance for the actual retargeted ankle.
        heel=z-.087*sin(slope)-.098*cos(slope)
        toe=z+.214*sin(slope)-.098*cos(slope)
        if min(heel,toe) > .008:
            raise ValueError(f'frame {frame} does not line up with {tag} boot contact')
        t=(frame-1)/FPS
        pan=max(-.45,min(.45,-.40-.31*poses[frame-1]['root'][1]))
        cues.append((t,pan))
    return cues

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--poses',type=Path,required=True)
    parser.add_argument('--wav',type=Path,required=True)
    a=parser.parse_args()
    points=cue_points(json.loads(a.poses.read_text()))
    write_audio(a.wav,120/FPS,points,seed=1402)
    print(json.dumps({'rate':48000,'cue_frames':[f for f,_ in CONTACTS],
                      'cue_seconds':[round(t,4) for t,_ in points]}))

if __name__=='__main__':
    main()
