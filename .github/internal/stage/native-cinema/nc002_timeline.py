# SPDX-License-Identifier: GPL-2.0-or-later
"""Deterministic shot clock for the native rain extension."""
from math import radians, sin

FPS=24
PRE_ROLL=30
CORE=120
FULL=240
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
