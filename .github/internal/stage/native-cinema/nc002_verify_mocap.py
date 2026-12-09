# SPDX-License-Identifier: GPL-2.0-or-later
"""Regression check of rendered-pose data for the pinned studio review."""
import json
from math import dist, isfinite
from pathlib import Path
import sys

def verify(poses):
    if len(poses) != 120:
        raise ValueError('expected 120 poses at 24 fps')
    for tag in ('L', 'R'):
        knees = [p['feet'][tag]['kneeFlex'] for p in poses]
        reach = [p['feet'][tag]['reach_error'] for p in poses]
        if not all(map(isfinite, knees + reach)) or max(reach) > .001:
            raise ValueError(f'{tag}: nonfinite pose or exceeded shin reach')
        if not (3 < min(knees) < 12 and 45 < max(knees) < 90):
            raise ValueError(f'{tag}: expected extension in stance and clear flexion in swing')
    mid_speed = dist(poses[0]['root'], poses[48]['root']) / 2
    stop_speed = dist(poses[84]['root'], poses[106]['root']) / (22 / 24)
    if not (mid_speed > .65 and stop_speed < .09):
        raise ValueError('insufficient recorded forward motion or stop')
    if not all(isfinite(x) for p in poses for x in p['root']):
        raise ValueError('invalid root data')
    return {'frames': len(poses), 'walk_m_s': round(mid_speed, 3),
            'settle_m_s': round(stop_speed, 3),
            'max_reach_m': max(p['feet'][tag]['reach_error'] for p in poses for tag in ('L','R'))}

if __name__ == '__main__':
    print(json.dumps(verify(json.loads(Path(sys.argv[1]).read_text()))))
