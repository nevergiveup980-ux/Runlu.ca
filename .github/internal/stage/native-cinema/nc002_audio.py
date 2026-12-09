# SPDX-License-Identifier: GPL-2.0-or-later
"""Render original deterministic stereo ambience and contact-driven wet footsteps.

No sample assets, plugins, network, or Blender required. The picture's ground
contact clock is authoritative: a footfall begins at round(seconds * rate).
"""
from __future__ import annotations

import math
import random
import struct
import wave

RATE = 48_000


def _panning(pan):
    angle = (pan + 1.0) * math.pi / 4
    return math.cos(angle), math.sin(angle)


def write_audio(path, duration, footfalls, seed=1402):
    """Write 48 kHz, 16-bit stereo WAV; footfalls are (time_seconds, pan) pairs.

    Pan is relative to the frame (-1 left, +1 right), and times start at zero.
    Identical inputs produce identical output on the same Python/platform.
    """
    duration = float(duration)
    if not math.isfinite(duration) or duration <= 0:
        raise ValueError("duration must be finite and positive")
    n = round(duration * RATE)
    if n == 0:
        raise ValueError("duration is shorter than one audio sample")

    events = sorted((float(t), float(pan)) for t, pan in footfalls)
    if any(not (0 <= t < duration and -1 <= pan <= 1) for t, pan in events):
        raise ValueError("footfall time or pan outside the allowed range")

    rng = random.Random(seed)
    contacts = random.Random(seed ^ 0xD0F7)
    drops = random.Random(seed ^ 0xBABE)
    step_events = [(min(n - 1, round(t * RATE)), *_panning(pan)) for t, pan in events]
    step = 0
    rain = wind = slow = rain_l = rain_r = 0.0
    active_steps = []
    active_drops = []
    next_drop = 0
    pcm = bytearray(n * 4)
    for i in range(n):
        x = rng.uniform(-1, 1)
        rain += 0.29 * (x - rain)
        wind += 0.013 * (x - wind)
        slow += 0.002 * (wind - slow)
        gust = 0.66 + 0.22 * math.sin(2.4 * i / RATE) + 0.12 * math.sin(0.89 * i / RATE)
        w = (wind - slow) * 0.64 * gust + slow * 0.19
        # A subtle distant unpitched rumble, separate from the wind/rain bed.
        rumble = slow * (0.25 + 0.23 * math.sin(0.69 * i / RATE))
        lx, rx = rng.uniform(-1, 1), rng.uniform(-1, 1)
        rain_l += 0.38 * (lx - rain_l)
        rain_r += 0.38 * (rx - rain_r)
        left = rain * 0.057 + (lx - rain_l) * 0.088 + w + rumble
        right = rain * 0.057 + (rx - rain_r) * 0.088 + 0.93 * w + rumble
        if i >= next_drop:
            gain_l, gain_r = _panning(drops.uniform(-1, 1))
            active_drops.append((0, drops.uniform(0.008, 0.041), gain_l, gain_r))
            next_drop = i + max(30, int(drops.expovariate(84) * RATE))
        drop_mix = []
        for di, gain, dl, dr in active_drops:
            if di < 430:
                signal = drops.uniform(-1, 1) * gain * (1 - di / 430) ** 3
                left, right = left + signal * dl, right + signal * dr
                drop_mix.append((di + 1, gain, dl, dr))
        active_drops = drop_mix
        while step < len(step_events) and step_events[step][0] == i:
            _, fl, fr = step_events[step]
            active_steps.append((0, fl, fr, 0.0, contacts.uniform(63, 95),
                                 contacts.uniform(0.85, 1.0)))
            step += 1
        step_mix = []
        for age, fl, fr, damp, hz, level in active_steps:
            t = age / RATE
            if t < 0.265:
                grain = contacts.uniform(-1, 1)
                damp += 0.13 * (grain - damp)
                # Heel strike and a later toe/lapping-water accent.
                heel = min(1.0, t * 300) * math.exp(-t * 33)
                toe_t = max(0.0, t - 0.057)
                toe = min(1.0, toe_t * 475) * math.exp(-toe_t * 34)
                puddle = min(1.0, t * 115) * math.exp(-t * 19)
                sole = math.sin(math.tau * t * hz) * heel * 0.26
                texture = damp * (heel * 0.39 + toe * 0.15)
                splash = (grain - damp) * (puddle * 0.19 + toe * 0.075)
                signal = (sole + texture + splash) * level
                left, right = left + signal * fl, right + signal * fr
                step_mix.append((age + 1, fl, fr, damp, hz, level))
        active_steps = step_mix
        # Short edge fades avoid clicks, and leave enough room for AAC.
        fade = min(1, (i + 1) / (0.02 * RATE), (n - 1 - i) / (0.025 * RATE))
        out_l = round(30_000 * math.tanh(left * 1.36) * fade)
        out_r = round(30_000 * math.tanh(right * 1.36) * fade)
        struct.pack_into("<hh", pcm, i * 4, out_l, out_r)
    with wave.open(path if hasattr(path, "write") else str(path), "wb") as f:
        f.setparams((2, 2, RATE, n, "NONE", "not compressed"))
        f.writeframes(pcm)
