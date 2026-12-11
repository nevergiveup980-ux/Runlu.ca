# SPDX-License-Identifier: GPL-2.0-or-later
"""Independent eye/head timing for the rain insert. All output angles are radians."""
from math import radians
from nc002_timeline import LISTEN_FULL, INSERT_FULL, smooth

def gaze_beat(frame):
    """Return residual eye yaw and pitch, head yaw, and lid compression."""
    if not LISTEN_FULL < frame <= INSERT_FULL:
        return (0.,0.,0.,0.)
    f=frame-LISTEN_FULL-1
    focus=smooth((f-3)/4)* (1-smooth((f-22)/12))
    head=radians(3.5)*smooth((f-8)/11)*(1-smooth((f-23)/12))
    eye=radians(11.0)*focus-head*.70
    rise=radians(3.0)*focus
    # Small listening squint with a fast, asymmetric down-up beat.
    lid=.15*focus+.63*smooth((f-7)/3)*(1-smooth((f-10)/5))
    return eye,rise,head,lid
