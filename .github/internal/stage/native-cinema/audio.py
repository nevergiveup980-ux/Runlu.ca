# SPDX-License-Identifier: GPL-2.0-or-later
#!/usr/bin/env python3
"""Generate a deterministic, asset-free stereo rain soundscape for NC-001."""

import argparse
import math
import random
import struct
import wave
from pathlib import Path

RATE = 48000
PCM_PEAK = 32767


def render(seconds: float, seed: int) -> bytes:
    """Return little-endian stereo 16-bit PCM, with no external inputs."""
    if not math.isfinite(seconds) or not 0.25 <= seconds <= 120:
        raise ValueError("seconds must be finite and within [0.25, 120]")
    n = round(seconds * RATE)
    rng = random.Random(seed)
    l = [0.0] * n
    r = [0.0] * n
    # Close droplets landing on broad pavement and occasional hollow metal.
    for _ in range(round(108 * seconds)):
        start = rng.randrange(n)
        pan = rng.uniform(-0.95, 0.95)
        gl, gr = math.sqrt((1 - pan) / 2), math.sqrt((1 + pan) / 2)
        duration = rng.uniform(0.010, 0.046)
        # Most droplets diffuse; a few sharper and nearer give spatial detail.
        amp = 0.012 + 0.125 * rng.random() ** 3
        phase = rng.uniform(0, math.tau)
        hz = rng.uniform(550, 2000)
        step = math.tau * hz / RATE
        tail = math.exp(-1 / (RATE * duration * 0.22))
        decay, prev = 1.0, 0.0
        for j in range(min(round(RATE * duration), n - start)):
            white = rng.uniform(-1, 1)
            value = amp * decay * min(j / 42, 1) * (
                0.6 * (white - 0.55 * prev) + 0.4 * math.sin(phase + j * step)
            )
            l[start + j] += value * gl
            r[start + j] += value * gr
            decay *= tail
            prev = white

    # Independent and shared noise fields give stereo width without hard panning.
    rng = random.Random(seed ^ 0xE901)
    wet_m = wet_l = wet_r = slow = wind = traffic = phase = 0.0
    out = bytearray(n * 4)
    for i in range(n):
        t = i / RATE
        nm, nl, nr = (rng.uniform(-1, 1) for _ in range(3))
        wet_m += 0.14 * (nm - wet_m)
        wet_l += 0.15 * (nl - wet_l)
        wet_r += 0.15 * (nr - wet_r)
        slow += 0.011 * (wet_m - slow)
        wind += 0.013 * (nm - wind)
        traffic += 0.022 * (nr - traffic)

        gust = 0.65 + 0.22 * math.sin(math.tau * 0.22 * t + 0.4)
        body = (wet_m - slow) * 0.225 + nm * 0.032 + wind * gust * 0.21
        spread_l, spread_r = 0.144 * wet_l + 0.022 * nl, 0.144 * wet_r + 0.022 * nr
        # One distant pass around the middle. Doppler-like gentle pitch fall.
        pass_t = (t - 0.52 * seconds) / max(0.65, 0.115 * seconds)
        phase += math.tau * (59 - 10 * math.tanh(pass_t)) / RATE
        vehicle = math.exp(-0.65 * pass_t * pass_t) * (
            0.020 * math.sin(phase) + 0.008 * math.sin(2 * phase + 0.3) + 0.12 * traffic
        )
        sweep = 0.68 * math.tanh(pass_t * 0.8)
        edge = min(1.0, t / 0.19, ((n - 1 - i) / RATE) / 0.31)
        envelope = edge * edge * (3 - 2 * edge)

        def pcm(value: float) -> int:
            return max(-32768, min(PCM_PEAK, round(PCM_PEAK * value * envelope)))

        struct.pack_into("<hh", out, i * 4,
                         pcm(body + spread_l + l[i] + vehicle * (0.68 - 0.38 * sweep)),
                         pcm(body + spread_r + r[i] + vehicle * (0.68 + 0.38 * sweep)))
    return bytes(out)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="destination .wav path")
    parser.add_argument("--seconds", type=float, default=10)
    parser.add_argument("--seed", type=int, default=31)
    args = parser.parse_args()
    try:
        signal = render(args.seconds, args.seed)
    except ValueError as exc:
        parser.error(str(exc))
    with wave.open(str(args.output), "wb") as output:
        output.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        output.writeframes(signal)


if __name__ == "__main__":
    main()
