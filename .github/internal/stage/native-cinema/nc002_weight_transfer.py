# SPDX-License-Identifier: GPL-2.0-or-later
"""Three authored steps for reviewing support exchange independently of the rainy take."""
from dataclasses import dataclass
import json
import math
from pathlib import Path
from nc002_motion import smooth

HERE=Path(__file__).resolve().parent

def track(points,t):
    """Monotone cubic Hermite, with a shared tangent at each interior knot."""
    if t<=points[0][0]:return points[0][1]
    if t>=points[-1][0]:return points[-1][1]
    slopes=[(b[1]-a[1])/(b[0]-a[0]) for a,b in zip(points,points[1:])]
    derivative=[0.]+[2*a*b/(a+b) if a*b>0 else 0. for a,b in zip(slopes,slopes[1:])]+[0.]
    for i,(x,y) in enumerate(points[:-1]):
        u,v=points[i+1]
        if t<=u:
            length=u-x; w=(t-x)/length; q=w*w; cube=q*w
            return (2*cube-3*q+1)*y + (cube-2*q+w)*length*derivative[i] + (-2*cube+3*q)*v+(cube-q)*length*derivative[i+1]
    return points[-1][1]

@dataclass(frozen=True)
class TransferStep:
    start: float
    end: float
    side: int
    old: float
    new: float
    cutback: float

class WeightTransfer:
    review_mode=True

    def __init__(self,path=HERE/'assets/motion/three-step-review.json'):
        self.cfg=json.loads(Path(path).read_text(encoding='utf-8'))
        c=self.cfg
        if c['version']!=1 or len(c['steps'])!=3:
            raise ValueError('expected three-step review v1')
        for key in ('travel','weight','settle'):
            points=c[key]
            if points[0][0]!=0 or points[-1][0]!=c['seconds'] or any(b[0]<=a[0] for a,b in zip(points,points[1:])):
                raise ValueError(f'bad time points: {key}')
        self.response=c.get('settle_response')
        if self.response:
            q=self.response
            if not .03<=q['strike_rise']<q['strike_release']<=.42 or not all(
                0<=q[k]<=.085 for k in ('pelvis_drop','torso_brake','arm_brake','neck_counter')):
                raise ValueError('out-of-range settle response')
        self.initial={-1:c['initial_contacts']['left'],1:c['initial_contacts']['right']}
        last=self.initial.copy()
        self.steps=[]
        for z in c['steps']:
            side=z['side']
            q=TransferStep(z['from'],z['land'],side,last[side],z['distance'],z['cutback'])
            if not (0<=q.start<q.end<=c['seconds'] and q.new>q.old and 0<q.cutback<=1. and
                    (not self.steps or (q.start>self.steps[-1].end and side!=self.steps[-1].side))):
                raise ValueError('invalid step order')
            self.steps.append(q);last[side]=q.new

    def foot(self,side,t,scale=1.):
        f=self.initial[side]
        p=lift=0.
        prev=None
        heel=math.radians(self.cfg['heel_strike_degrees'])
        toe=math.radians(self.cfg['toe_off_degrees'])
        for step in self.steps:
            if step.side!=side:continue
            trailing=toe*step.cutback
            landing=heel*step.cutback
            if t<step.start:
                if prev:
                    p=heel*prev.cutback*(1-smooth((t-prev.end)/.13))
                p-=trailing*smooth((t-step.start+.13)/.13)
                break
            if t<step.end:
                u=(t-step.start)/(step.end-step.start)
                f=step.old+(step.new-step.old)*smooth(u)
                lift=self.cfg['lift']*(.95 if step.cutback>.8 else .75)*math.sin(math.pi*u)**1.32
                p=-trailing*(1-smooth(u/.60)) if u<.60 else landing*smooth((u-.60)/.40)
                break
            prev=step;f=step.new
        else:
            if prev:p=heel*prev.cutback*(1-smooth((t-prev.end)/.13))
        pivot=.088 if p>=0 else -.214
        return (f+((math.cos(p)-1.)*pivot-.098*math.sin(p))*scale,
                lift+(.098*(math.cos(p)-1.)+pivot*math.sin(p))*scale,p)

    def body(self,t):
        c=self.cfg
        f=track(c['travel'],t); x=track(c['weight'],t)
        energy=track(c['settle'],t)
        phase=track([(0,0),(.62,0),(1.12,math.pi*.9),(1.34,math.pi),
                     (1.83,math.pi*1.92),(2.04,math.pi*2),(2.58,math.pi*2.7),(c['seconds'],math.pi*2.7)],t)
        gaze=.09*smooth((t-2.78)/.43)
        return (f,x,0.,phase,energy,gaze,0.)

    def loading(self,t):
        """Contact response with a quick but continuous loading phase and slower recovery."""
        if not self.response:return 0.
        rise=self.response['strike_rise'];end=self.response['strike_release']
        phases=((t-step.end,step.cutback) for step in self.steps)
        return sum(w*(smooth(u/rise) if u<rise else 1-smooth((u-rise)/(end-rise)))
                   for u,w in phases if 0<=u<end)

    def follow_through(self,t):
        """The trunk and hands release at different times after the last heel contact."""
        if not self.response:return (0.,0.,0.)
        contact=self.steps[-1].end
        dt=t-contact
        # An arrest wave: short forward carry, small counter movement, then rest.
        stem=smooth(dt/.14)*(1-smooth((dt-.14)/.30))
        counter=smooth((dt-.27)/.14)*(1-smooth((dt-.41)/.26))
        arms=smooth((dt-.055)/.18)*(1-smooth((dt-.235)/.38))
        neck=smooth((dt-.041)/.13)*(1-smooth((dt-.17)/.32))
        r=self.response
        return (r['torso_brake']*(stem-.24*counter),
                r['arm_brake']*arms,r['neck_counter']*neck)

    def hip_height(self,t,scale=1.):
        f,x,_,_,energy,_,_=self.body(t)
        actual_reach=math.hypot(.44,.04)+math.hypot(.43,.04)
        z=.1+actual_reach-.005-.014*energy
        if self.response:
            z-=self.response['pelvis_drop']*self.loading(t)
        else:
            for step in self.steps:
                v=(t-step.end)/.25
                if 0<v<1:z-=.029*step.cutback*math.sin(math.pi*v)**2
        for side in (-1,1):
            ankle_y,ankle_z,_=self.foot(side,t,scale)
            dy=(ankle_y-f)/scale;dx=(side*self.cfg['step_width']/2-x)/scale-side*.105
            radial=math.sqrt(max(0.,(actual_reach-.003)**2-dx*dx-dy*dy))
            z=min(z,.1+ankle_z/scale+radial)
        return z

    def upper(self,t):
        """Arm swing follows changing foot separation with lag, not a metronomic sine."""
        lag=max(0.,t-.115)
        left=self.foot(-1,lag)[0]; right=self.foot(1,lag)[0]
        _,_,_,_,energy,_,_=self.body(t)
        rel=math.tanh((left-right)/.44)*energy
        wanted=(track(self.cfg['travel'],t+.031)-track(self.cfg['travel'],t-.031))/.062
        # A small initiation/settling lean as well as the bust counterturn.
        lean=-.040*min(1.,wanted/.63)-.018*smooth((t-.27)/.31)*(1-smooth((t-.67)/.31))
        lean+=.019*smooth((t-2.04)/.22)*(1-smooth((t-2.42)/.47))
        return rel,lean-self.follow_through(t)[0]

    def footfalls(self):
        return [(s.end,s.side*.35) for s in self.steps]
