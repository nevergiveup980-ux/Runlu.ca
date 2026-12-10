# SPDX-License-Identifier: GPL-2.0-or-later
"""Deterministic shot clock for the native rain extension."""
from math import radians, sin

FPS=24
PRE_ROLL=30
CORE=120
FULL=240
LISTEN_TAIL=2*FPS
LISTEN_FULL=FULL+LISTEN_TAIL
INSERT_FULL=LISTEN_FULL+36
STREET_END_FULL=INSERT_FULL+36
QUIET_START=130
QUIET_REST=152
QUIET_END=167

def smooth(t):
    t=max(0.,min(1.,t))
    return t*t*t*(10+t*(-15+6*t))

def full_shot(frame):
    """Source index, camera truck/scale and stop performance for one 24 Hz frame."""
    t=(frame-1-PRE_ROLL)/FPS
    if t<0:
        return (286+(frame-1-PRE_ROLL)*5,1.13*smooth(-t/1.25),1.,0.,0.,0.)
    if t<5:
        return (286+(frame-1-PRE_ROLL)*5,0.,1.,0.,0.,0.)
    tail=t-5
    settle=smooth(tail/.68)
    move=smooth((tail-.22)/3.3)
    look=radians(51)*smooth((tail-.37)/1.28)-radians(5)*smooth((tail-2.55)/.85)
    turn=radians(12)*smooth((tail-.60)/1.65)
    breath=sin((tail-.30)*2.15)*smooth((tail-.30)/.8)
    return (881-52*settle,-.82*move,1.-.085*move,look,turn,breath)


def quiet_settle(frame):
    """Single easing after the final contact and before the authored turn."""
    if not QUIET_START < frame <= QUIET_END:
        return 0.
    return smooth((frame-QUIET_START)/(QUIET_REST-QUIET_START))

def listen_shot(frame):
    """Extend the accepted take with a stationary, rain-covered listening beat."""
    if not 1 <= frame <= LISTEN_FULL:
        raise ValueError('frame outside listening take')
    source, truck, scale, look, turn, breath = full_shot(frame)
    if frame <= FULL:
        return source, truck, scale, look, turn, breath
    t = (frame-FULL)/FPS
    # A single small look adjustment, then settle without cueing another step.
    listen = radians(4)*smooth((t-.12)/.70)-radians(1.5)*smooth((t-1.22)/.62)
    return source, truck, scale, look+listen, turn, breath*(1-.45*smooth(t/1.4))

def grip_insert(frame):
    """Continuous stopped character, with a small grip-led umbrella adjustment."""
    if not 1 <= frame <= INSERT_FULL:
        raise ValueError('frame outside grip insert take')
    if frame <= LISTEN_FULL:
        return listen_shot(frame), 0.
    t=(frame-LISTEN_FULL-1)/FPS
    source,truck,scale,look,turn,_=listen_shot(LISTEN_FULL)
    breath=full_shot(frame)[5]*.55
    tilt=radians(7)*smooth((t-.10)/.74)-radians(2)*smooth((t-.91)/.43)
    return (source,truck,scale,look,turn,breath),tilt

def street_end(frame):
    """Return to the street without resetting the character at the cut."""
    if not 1 <= frame <= STREET_END_FULL:
        raise ValueError('frame outside street ending')
    if frame <= INSERT_FULL:
        return grip_insert(frame)
    t=(frame-INSERT_FULL)/FPS
    (source,truck,scale,look,turn,_),tilt=grip_insert(INSERT_FULL)
    return (source,truck,scale*1.08,look-radians(3)*smooth((t-.22)/1.0),
            turn,full_shot(frame)[5]*.55),tilt
