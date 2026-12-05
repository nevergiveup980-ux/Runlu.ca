"""Build 24-band, 15-frame-per-second visual data from the public recordings."""
from pathlib import Path
import subprocess
import numpy as np

music = Path(__file__).resolve().parents[1] / 'music'
output = music / 'visuals'
output.mkdir(exist_ok=True)
size = 2048
sample_rate = 12000
hop = sample_rate // 15
window = np.hanning(size)
edges = np.geomspace(45, 5800, 25)
bins = np.fft.rfftfreq(size, 1 / sample_rate)
bands = [np.flatnonzero((bins >= low) & (bins < high)) for low, high in zip(edges, edges[1:])]
for recording in sorted((music / 'recordings').glob('*.mp3')):
    raw = subprocess.check_output([
        'ffmpeg', '-nostdin', '-v', 'error', '-i', str(recording),
        '-ac', '1', '-ar', str(sample_rate), '-f', 'f32le', '-',
    ])
    samples = np.pad(np.frombuffer(raw, dtype='<f4'), (size // 2, size))
    frames = np.lib.stride_tricks.sliding_window_view(samples, size)[::hop]
    spectrum = np.abs(np.fft.rfft(frames * window))
    energy = np.stack([np.max(spectrum[:, band], axis=1) for band in bands], axis=1)
    reference = np.maximum(np.percentile(energy, 97, axis=0), 0.35)
    values = np.clip(np.sqrt(energy / reference), 0, 1)
    (output / (recording.stem + '.bin')).write_bytes(np.round(values * 255).astype('uint8').tobytes())
