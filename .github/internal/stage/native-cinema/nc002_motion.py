# SPDX-License-Identifier: GPL-2.0-or-later
"""Pure Python config and motion. Authoring axes: +X right, -Y forward, +Z up."""
from dataclasses import dataclass
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIBRARY = HERE / 'assets'
KINDS = ('character', 'motion', 'prop', 'camera', 'environment')

def smooth(v):
    v = min(1., max(0., v))
    return v*v*(3.-2.*v)

def envelope(t, start, peak, end):
    if t <= peak:
        return smooth((t-start)/(peak-start))
    return 1-smooth((t-peak)/(end-peak))

def document(path):
    return json.loads(path.read_text(encoding='utf-8'))

def read_scene(path):
    scene = document(Path(path))
    r = scene['render']
    if scene['version'] != 2 or r['engine'] != 'CYCLES':
        raise ValueError('expected v2 Cycles scene')
    for value, lo, hi in [(scene['seconds'],1,60),(r['width'],64,3840),(r['height'],64,2160),
                           (r['fps'],1,60),(r['samples'],1,512)]:
        if type(value) is not int or not lo <= value <= hi:
            raise ValueError('render parameter outside supported bounds')
    if r['width'] % 2 or r['height'] % 2:
        raise ValueError('MP4 delivery requires even dimensions')
    library = {}
    for kind in KINDS:
        ref = (LIBRARY / scene[kind]).resolve()
        if ref.parent != (LIBRARY/kind).resolve() or ref.suffix != '.json':
            raise ValueError(f'invalid {kind} asset reference')
        library[kind] = document(ref)
        if library[kind]['version'] != 1:
            raise ValueError(f'unsupported {kind} asset version')
    if library['environment']['base'] != 'rainy-night.json':
        raise ValueError('unsupported environment base')
    move = library['motion']
    if not (0 <= move['walk_from'] < move['walk_to'] <= scene['seconds']):
        raise ValueError('walking timeline does not fit scene')
    if type(move['step_count']) is not int or not 2 <= move['step_count'] <= 120:
        raise ValueError('step count must be an integer between 2 and 120')
    for prefix in ('head','grip'):
        if not (0 <= move[prefix+'_from'] < move[prefix+'_peak'] < move[prefix+'_to'] <= scene['seconds']):
            raise ValueError(f'{prefix} timeline does not fit scene')
    if not 1.35 <= library['character']['height'] <= 2.15:
        raise ValueError('character height outside supported rig scale')
    if not (0.18 <= move['step_length'] <= 0.65 and .12 <= move['step_width'] <= .35
            and .02 <= move['lift'] <= .24):
        raise ValueError('stride outside supported rig range')
    if len(scene['start']) != 2 or not all(math.isfinite(f) for f in (*scene['start'],scene['direction_degrees'])):
        raise ValueError('invalid scene placement')
    return scene, library

@dataclass(frozen=True)
class Step:
    start: float
    end: float
    side: int
    old: float
    new: float

class Motion:
    def __init__(self, config):
        self.cfg = config
        t0, t1, count = (config[k] for k in ('walk_from','walk_to','step_count'))
        dt = (t1-t0)/count
        last = {-1:0.,1:0.}
        self.steps = []
        length = config['step_length']
        for i in range(count):
            side = -1 if i % 2 == 0 else 1
            new = (i+.72)*length if i != count-1 else (i-.1)*length
            self.steps.append(Step(t0+(i+.06)*dt, t0+(i+.88)*dt, side, last[side], new))
            last[side] = new
        self.finish = (last[-1]+last[1])/2

    def foot(self, side, t, scale=1.):
        """Return ankle travel, elevation and pitch about a planted sole pivot."""
        target = 0.
        heel_time = None
        toe = math.radians(self.cfg.get('toe_off_degrees', 18.))
        heel = math.radians(self.cfg.get('heel_strike_degrees', 12.))
        pitch = lift = 0.
        for index, step in enumerate(self.steps):
            if step.side != side:
                continue
            landing = heel*(.58 if index == len(self.steps)-1 else 1.)
            toe_off = toe*(.45 if heel_time is None else 1.)
            if t < step.start:
                if heel_time is not None:
                    when, angle = heel_time
                    pitch = angle*(1-smooth((t-when)/.105))
                pitch -= toe_off*smooth((t-step.start+.13)/.13)
                break
            if t < step.end:
                u = (t-step.start)/(step.end-step.start)
                target = step.old+(step.new-step.old)*smooth(u)
                # Toe clears first; the foot travels over the planted leg and reaches heel-first.
                lift = self.cfg['lift']*.75*math.sin(math.pi*u)**1.28
                pitch = (-toe_off*(1-smooth(u/.58)) if u<.58 else landing*smooth((u-.58)/.42))
                break
            target = step.new
            heel_time = step.end,landing
        else:
            if heel_time is not None:
                when, angle = heel_time
                pitch = angle*(1-smooth((t-when)/.105))
        # Boot sole is measured from the original shoe mesh. Carry ankle around a static heel/toe pivot,
        # rather than rolling the mesh about the ankle and dragging the contact patch across the street.
        pivot_y = .088 if pitch >= 0 else -.214
        sole = .098
        offset = ((math.cos(pitch)-1)*pivot_y-sole*math.sin(pitch))*scale
        elevation = (sole*(math.cos(pitch)-1)+pivot_y*math.sin(pitch))*scale
        return target+offset, lift+elevation, pitch

    def hip_height(self, t, scale=1.):
        """Use real reach when transferring onto a foot; settle tall after the last step."""
        travel, side, bob, _, gait, _, _ = self.body(t)
        offset = self.cfg['step_width']/2/scale-.105
        reach = math.hypot(.44,.04)+math.hypot(.43,.04)
        standing = .1+reach-.004
        target = standing-(.013+.010*math.cos(self.body(t)[3]*2))*gait
        for s in (-1,1):
            f,lift,_=self.foot(s,t,scale)
            across = s*offset-side/scale
            along = (travel-f)/scale
            limit = .1+lift/scale+math.sqrt(max(0.,(reach-.003)**2-across*across-along*along))
            target = min(target,limit)
        return target

    def body(self, t):
        t0,t1 = self.cfg['walk_from'],self.cfg['walk_to']
        u = min(1.,max(0.,(t-t0)/(t1-t0)))
        # Nearly linear translation, easing only over the first and last steps.
        edge = .08
        v = u*u/(2*edge) if u<edge else 1-edge-(1-u)**2/(2*edge) if u>1-edge else u-edge/2
        gait = smooth(min(1.,u*13,(1-u)*13))
        phase = u*self.cfg['step_count']*math.pi
        head = math.radians(self.cfg['head_degrees'])*envelope(t,*(self.cfg['head_'+a] for a in ('from','peak','to')))
        grip = envelope(t,*(self.cfg['grip_'+a] for a in ('from','peak','to')))
        return (self.finish*v/(1-edge), .027*gait*math.sin(phase-.43),
                .012*gait*math.cos(phase*2), phase, gait, head, grip)

    def footfalls(self):
        return [(step.end, step.side*.35) for step in self.steps]
