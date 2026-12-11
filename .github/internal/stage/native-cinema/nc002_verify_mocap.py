# SPDX-License-Identifier: GPL-2.0-or-later
"""Regression check of rendered-pose data for the pinned studio review."""
import argparse
import json
from math import cos, dist, isfinite, sin
from pathlib import Path

from nc002_timeline import CORE, FULL, INSERT_FULL, LISTEN_FULL, PRE_ROLL, STREET_END_FULL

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

def verify_umbrella(baseline, held):
    if len(baseline) != len(held) or len(held) != 120:
        raise ValueError('expected two 120-pose sequences')
    grip, framing = [], []
    for a,b in zip(baseline,held):
        baseline_feet = a['feet']
        for tag in ('L','R'):
            for key in baseline_feet[tag]:
                if tag == 'R' and key == 'wrist':
                    continue
                if baseline_feet[tag][key] != b['feet'][tag][key]:
                    raise ValueError(f'carrying should not alter the {tag}/{key} baseline')
        if a['root'] != b['root']:
            raise ValueError('carrying changed the root trajectory')
        data = b['carry']
        grip.append(data['palm_anchor_error'])
        framing.append(data['canopy_margin'])
        if data['elbow_reach_error'] > 1e-5:
            raise ValueError('held wrist out of reach')
    if not all(map(isfinite,grip+framing)) or max(grip)>1e-5 or min(framing)<.025:
        raise ValueError('unstable hand anchor or clipped canopy')
    return {'unchanged_walk_frames':len(held),'max_grip_error_m':max(grip),
            'min_canopy_margin_pct':round(100*min(framing),2)}

def verify_full_shot(approved, full):
    if len(full)!=FULL or len(approved)!=CORE:
        raise ValueError('expected full and accepted core poses')
    if approved!=full[PRE_ROLL:PRE_ROLL+CORE]:
        raise ValueError('accepted core differs from the extended shot')
    margins=[p['carry']['canopy_margin'] for p in full]
    grips=[p['carry']['palm_anchor_error'] for p in full]
    if not all(map(isfinite,margins+grips)) or min(margins)<.01 or max(grips)>1e-5:
        raise ValueError('full shot clips the canopy or loses the grip')
    if max(p['carry']['elbow_reach_error'] for p in full)>1e-5:
        raise ValueError('full shot has a held wrist out of reach')
    tail=full[PRE_ROLL+CORE:]
    peak=max(p.get('look',[0.])[0] for p in tail)
    if not .8<peak<1.0:
        raise ValueError('no visible final head turn')
    if any(full[i]['feet'][tag]['ankle']!=full[-1]['feet'][tag]['ankle']
           for i in range(FULL-48,FULL) for tag in ('L','R')):
        raise ValueError('boot positions move after settling')
    return {'full_frames':FULL,'identical_core_frames':CORE,'max_grip_error_m':max(grips),
            'canopy_margin_pct':round(min(margins)*100,2),'head_turn_deg':round(peak*180/3.14159265,1)}

def verify_quiet_settle(original, revised):
    if len(original)!=FULL or len(revised)!=FULL:
        raise ValueError('quiet settle needs two full shots')
    changed=[i for i,(a,b) in enumerate(zip(original,revised),1) if a!=b]
    if changed!=list(range(131,168)):
        raise ValueError(f'unexpected edit range {changed}')
    for a,b in zip(original,revised):
        if a['root']!=b['root'] or a.get('look')!=b.get('look'):
            raise ValueError('the root or authored head/shoulder timing changed')
        for tag in ('L','R'):
            for k in ('ankle','pitch','kneeFlex','reach_error'):
                if a['feet'][tag][k]!=b['feet'][tag][k]:
                    raise ValueError(f'leg motion changed: {tag}/{k}')
        if b['carry']['palm_anchor_error']>1e-5 or b['carry']['canopy_margin']<.01:
            raise ValueError('the correction moved the grip or clipped the canopy')
    def arc(frames,tag):
        wrists=[f['feet'][tag]['wrist'] for f in frames[129:168]]
        return sum(dist(x,y) for x,y in zip(wrists,wrists[1:]))
    old,new=(arc(x,'L') for x in (original,revised))
    if not new<.60*old or arc(revised,'R')>=arc(original,'R'):
        raise ValueError('upper-body retouch did not reduce both wrist paths')
    return {'changed_span':[changed[0],changed[-1]],'left_wrist_travel_mm_before':round(old*1000),
            'left_wrist_travel_mm_after':round(new*1000)}

def verify_listen_tail(original, extended):
    if len(original)!=FULL or len(extended)!=LISTEN_FULL or extended[:FULL]!=original:
        raise ValueError('the accepted ten-second pose sequence was not preserved')
    seam=original[-1]
    tail=extended[FULL:]
    for p in tail:
        if p['root']!=seam['root']:
            raise ValueError('root moved during the listening beat')
        for tag in ('L','R'):
            for k in ('ankle','pitch','kneeFlex','reach_error'):
                if p['feet'][tag][k]!=seam['feet'][tag][k]:
                    raise ValueError(f'boot moved during the listening beat: {tag}/{k}')
        if p['carry']['palm_anchor_error']>1e-5 or p['carry']['canopy_margin']<.01:
            raise ValueError('the listening beat affected the grip or clipped the canopy')
    return {'unchanged_pose_frames':FULL,'new_stationary_frames':len(tail),
            'min_canopy_margin_pct':round(min(p['carry']['canopy_margin'] for p in tail)*100,2)}


def verify_grip_insert(original, extended):
    if len(original)!=LISTEN_FULL or len(extended)!=INSERT_FULL or extended[:LISTEN_FULL]!=original:
        raise ValueError('the accepted twelve-second master was not preserved')
    seam=original[-1]
    tail=extended[LISTEN_FULL:]
    for p in tail:
        if p['root']!=seam['root']:
            raise ValueError('root moved during the grip insert')
        for tag in ('L','R'):
            for k in ('ankle','pitch','kneeFlex','reach_error'):
                if p['feet'][tag][k]!=seam['feet'][tag][k]:
                    raise ValueError(f'boot moved during the grip insert: {tag}/{k}')
        if p['carry']['palm_anchor_error']>1e-5 or p['carry'].get('insert_grip_margin',0.)<.12:
            raise ValueError('grip detached or not safely framed')
    return {'unchanged_pose_frames':LISTEN_FULL,'new_insert_frames':len(tail),
            'max_palm_error_mm':round(1e3*max(p['carry']['palm_anchor_error'] for p in tail),4),
            'min_grip_margin_pct':round(100*min(p['carry']['insert_grip_margin'] for p in tail),2)}


def verify_street_end(original, extended):
    if len(original)!=INSERT_FULL or len(extended)!=STREET_END_FULL or extended[:INSERT_FULL]!=original:
        raise ValueError('the first 13.5 seconds did not match the accepted two-shot sequence')
    seam=original[-1]
    tail=extended[INSERT_FULL:]
    for p in tail:
        if p['root']!=seam['root']:
            raise ValueError('root moved during the wide return')
        for tag in ('L','R'):
            for k in ('ankle','pitch','kneeFlex','reach_error'):
                if p['feet'][tag][k]!=seam['feet'][tag][k]:
                    raise ValueError(f'boot moved during the wide return: {tag}/{k}')
        carry=p['carry']
        if carry['tilt']!=seam['carry']['tilt'] or carry['palm_anchor_error']>1e-5 or carry['canopy_margin']<.01:
            raise ValueError('umbrella continuity, camera framing, or palm anchor failed')
    return {'unchanged_pose_frames':INSERT_FULL,'new_wide_frames':len(tail),
            'min_canopy_margin_pct':round(100*min(x['carry']['canopy_margin'] for x in tail),2)}


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('poses',type=Path)
    cli.add_argument('--baseline',type=Path)
    cli.add_argument('--empty-hand',type=Path)
    cli.add_argument('--full-core',type=Path)
    cli.add_argument('--quiet-reference',type=Path)
    cli.add_argument('--listen-reference',type=Path)
    cli.add_argument('--grip-reference',type=Path)
    cli.add_argument('--street-reference',type=Path)
    args = cli.parse_args()
    poses=json.loads(args.poses.read_text())
    if args.street_reference:
        print(json.dumps(verify_street_end(json.loads(args.street_reference.read_text()),poses)))
        raise SystemExit(0)
    if args.grip_reference:
        print(json.dumps(verify_grip_insert(json.loads(args.grip_reference.read_text()),poses)))
        raise SystemExit(0)
    if args.listen_reference:
        print(json.dumps(verify_listen_tail(json.loads(args.listen_reference.read_text()),poses)))
        raise SystemExit(0)
    if args.quiet_reference:
        print(json.dumps(verify_quiet_settle(json.loads(args.quiet_reference.read_text()),poses)))
        raise SystemExit(0)
    if args.full_core:
        print(json.dumps(verify_full_shot(json.loads(args.full_core.read_text()),poses)))
        raise SystemExit(0)
    report=verify(poses)
    if args.baseline:
        report.update(verify_retouch(json.loads(args.baseline.read_text()),poses))
    if args.empty_hand:
        report.update(verify_umbrella(json.loads(args.empty_hand.read_text()),poses))
    print(json.dumps(report))
