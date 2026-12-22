# RUNLU STAGE / NC-001 — Native Cinema Engine

Independent, offline phase-one renderer. No deployment hook, API key, external asset, remote generation, provider retry, or current STAGE changes. The live book page is an HTML5 teaser player; the unmerged [STAGE draft #323](https://github.com/nevergiveup980-ux/Runlu.ca/pull/323) previously orchestrated provider jobs and used FFmpeg to assemble supplied clips. NC-001 is not a replacement or migration.

## The Rainy Night

A single 10-second shot: slow dolly toward an archive on a wet harbor road, a timber-and-brick streetscape, a departing vehicle, 4,200 falling world-space streaks, teal street spill, tungsten shopfronts and wet reflections. Procedural audio combines stereo rain, scattered drops, wind and a distant rumble. No animation/video model or image inputs. No downloaded textures, motion/audio clips, music or fonts; the archive signs are Blender built-in text geometry.

- `rainy-night.json`: versioned spatial/temporal data for scene, dolly endpoints, rain, vehicle motion, and output.
- `engine.py`: path-traced 3D geometry and lighting, procedurally shaded surfaces, frame-indexed transforms, AgX grade and glow. Render frames by explicitly selecting an inclusive range; camera, car and rain positions are pure functions of frame time and seed.
- `audio.py`: deterministic stereo ambience from a seeded synthesis pass.
- `render.py`: native frame sequence checks, offline encoding, stream assertions and full-file decode.
- `test_core.py`: contract, invalid frame handling and audio determinism smoke tests.
- Cross-machine pixel/bitstream parity is not promised; renderer build, CPU/GPU and encoder versions can change rounding.

## Run

Requires Python 3.10+, Blender 4.3+ with Cycles, and FFmpeg/FFprobe with libx264 and the native AAC encoder. Two rendering presets use **one genuine 3D render per frame**.

```sh
cd .github/internal/stage/native-cinema
# True 1920 × 1080 native frame raster; 4 samples by default:
python3 render.py --work /tmp/nc001-full --out /tmp/the-rainy-night-full.mp4 --threads 8
# Faster preview: 960 × 540 native render per frame, scaled to 1920 × 1080 only on export:
python3 render.py --work /tmp/nc001-review --out /tmp/the-rainy-night-review.mp4 --scale 50 --samples 2
python3 -m unittest -v test_core.py
```

The MP4 baseline is H.264 High 4.1 / yuv420p / Rec.709, stereo AAC 48 kHz, front-loaded MP4 index. The draft CI covers the pure-Python parts; a real 240-frame in-environment render is independently documented in the accompanying private delivery. No CI preview is published.

## Hardware choice

On a headless CPU machine use Cycles CPU. Eevee is worth trying on a machine with supported GPU acceleration, but requires a visual comparison for wet reflections and differs from Cycles; it is not our fallback default. On Apple Silicon evaluate Cycles Metal or Eevee separately. Blender publishes 8 GB desktop minimum and 32 GB recommended ([system requirements](https://www.blender.org/download/requirements/)). This small pilot is not representative of scenes with characters, simulations or a feature-length film. Budget temporary disk for 240 PNGs; a few GB for native 1080p. No hardware bought.

## Licensing and costs

No paid calls, retries or new paid services. NC code is GPL-2.0-or-later (see COPYING); no third-party executable is distributed. [Blender](https://www.blender.org/about/license/) does not impose its GPL on normally rendered films. [FFmpeg](https://ffmpeg.org/doxygen/trunk/md_LICENSE.html) changes from LGPL to GPL when built with libx264; encoding normally does not GPL the movie. [Codec patent obligations](https://www.ffmpeg.org/legal.html#Patent-Mini-FAQ) are separate, particularly for commercial distribution of software/encoders. No claim of blanket patent or territorial clearance.

### Optional local cleanup for the fast preview

The delivered fast-preview acceptance file runs the official offline CPU [Open Image Denoise](https://github.com/RenderKit/oidn/releases/tag/v2.5.1) RT filter at 84% blend before muxing. This filters original path-traced frames, not generation, motion interpolation or substitution. The original 960 × 540 frames are the image source; final Lanczos scaling does not produce native 1080p detail. The filter can soften small rain streaks and still show some temporal grain at 2 samples.

Install an OIDN binary separately for your platform, verify its release digest, and ensure Pillow and NumPy are available. OIDN is [Apache-2.0](https://github.com/RenderKit/oidn/blob/master/LICENSE.txt); no binary or bundled weights are shipped here. With frames from the `--scale 50` render:

```sh
python3 polish.py --oidn /path/to/oidnDenoise --source /tmp/nc001-review/frames --output /tmp/nc001-polished/frames
python3 render.py --work /tmp/nc001-polished --reuse-frames --scale 50 --out /tmp/the-rainy-night-polished.mp4
```
