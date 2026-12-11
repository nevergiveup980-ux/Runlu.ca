# SPDX-License-Identifier: GPL-2.0-or-later
"""A bounded transfer to the already planted support foot."""
from math import radians
from nc002_timeline import smooth

# 104_02 pinned stop cue: final left contact at review frame 108.
CONTACT=108
END=120

def support_settle(frame):
    """Bind-space pelvis, trunk, grip offsets and wrist roll for one stop beat."""
    if not CONTACT < frame < END+1:
        return (0.,)*7
    t=frame-CONTACT
    weight=smooth(t/5.5)*(1-smooth((t-6)/7))
    hand=smooth((t-2)/5)*(1-smooth((t-8)/5))
    return (-.018*weight, .013*weight, -.012*weight, -.024*weight,
            .007*hand, -.010*hand, radians(1.8)*hand)
