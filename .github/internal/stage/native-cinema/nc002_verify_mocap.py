# SPDX-License-Identifier: GPL-2.0-or-later
"""Regression check of rendered-pose data for the pinned studio review."""
import argparse
import json
from math import cos, dist, isfinite, sin
from pathlib import Path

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

def verify_retouch(baseline, fixed):
    if len(baseline) != len(fixed) or len(fixed) != 120:
        raise ValueError('expected two sequences of 120 poses')
    changed = [i for i,(a,b) in enumerate(zip(baseline,fixed),1) if a != b]
    if changed != list(range(33,39))+list(range(63,71)):
        raise ValueError(f'unexpected change to motion range: {changed}')
    def toe(f):
        p=f['pitch']; x,y,z=f['ankle']
        return (x,y-.214*cos(p)-.098*sin(p),z+.214*sin(p)-.098*cos(p))
    for a,b in zip(baseline,fixed):
        if (a['root'] != b['root'] or a['feet']['R'] != b['feet']['R']
                or a['feet']['L']['wrist'] != b['feet']['L']['wrist']):
            raise ValueError('the root, opposite leg or arms changed')
        if dist(toe(a['feet']['L']),toe(b['feet']['L'])) > 1e-6:
            raise ValueError('the trailing toe anchor moved')
    report = {'edited_frames': changed}
    for frame, reduction in ((34,14),(66,15)):
        old, new = (p[frame-1]['feet']['L']['kneeFlex'] for p in (baseline,fixed))
        if not 8 <= new <= 15 or old-new < reduction:
            raise ValueError(f'correction at frame {frame} did not meet its target')
        report.update({f'frame_{frame}_before_deg':round(old,1),
                       f'frame_{frame}_after_deg':round(new,1)})
    return report

if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('poses',type=Path)
    cli.add_argument('--baseline',type=Path)
    args = cli.parse_args()
    poses=json.loads(args.poses.read_text())
    report=verify(poses)
    if args.baseline:
        report.update(verify_retouch(json.loads(args.baseline.read_text()),poses))
    print(json.dumps(report))
