# SPDX-License-Identifier: GPL-2.0-or-later
"""Deterministic, opt-in rear raincoat hem settle on the pinned stop beat."""
from math import sin,tau
from nc002_stop import CONTACT
from nc002_timeline import smooth

SECTORS = 40
RINGS = (1., .70, .12)
END = CONTACT + 20

def settle_weight(frame):
    """Carry the hem past foot contact once, then let it settle without flutter."""
    t=frame-CONTACT
    if not -5<t<20:
        return 0.
    return smooth((t+5)/8)*(1-smooth((t-3)/17))

def hem_delta(ring, angle):
    """Keep the front closure and the pocket-facing panels fixed."""
    if not 0<=ring<len(RINGS):
        return 0.,0.,0.
    v=RINGS[ring]*smooth((sin(angle)-.38)/.58)
    return 0.,.034*v,.014*v

def make_hem_key(coat):
    coat.shape_key_add(name='Basis')
    key=coat.shape_key_add(name='Rear hem settle',from_mix=False)
    for i,p in enumerate(key.data):
        ring,step=divmod(i,SECTORS)
        _,y,z=hem_delta(ring,step*tau/SECTORS)
        p.co.y+=y
        p.co.z+=z
    return key
