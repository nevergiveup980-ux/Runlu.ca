# NC-002 motion reset: observed walk → stop

An optional, fixed-camera 5-second geometry review. It does not replace the rain scene,
its default animation, the old procedural revisions, or the existing private viewer.
The clip uses an excerpt of a single recorded performance, already walking at the left edge
of the shot; the stopping steps and residual sway are not looped or held on a freeze frame.
No rain, umbrella, sound, network access at render time, or paid API. Native 960 × 540 at 24 fps.

## Provenance and rights

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

- [CMU Graphics Lab Motion Capture Database and usage notice](https://mocap.cs.cmu.edu/).
- Subject 104 trial 02: neutral male walk, exact footfalls. 120 Hz (BVH includes a first setup pose).
- [Exact MotionBuilder BVH conversion mirror revision](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/data/104/104_02.bvh)
  (conversion attributed by mirror to Bruce Hahne).
- BVH SHA-256: `c7b350504477fc77e890dad93f700af0c98228dd02e16a9f489b37a6fc32cf62`.
  The raw recording and extracted joint file are deliberately not committed. Do not resell the data itself.
- The Archivist model and studio scene are RUNLU assets; the trajectory is
  retargeted from a human performance, not original live footage, or pose-estimated from a video.

## Reproduce locally

Put the three Python files beside the existing NC-002 native-cinema sources. Download and
verify only the linked BVH. Run from the native-cinema directory:

```sh
blender -b -t 2 --python-exit-code 1 --python nc002_extract_mocap.py -- --bvh /path/to/104_02.bvh --out /tmp/nc002-joints.json
blender -b -t 7 --python-exit-code 1 --python nc002_mocap_review.py -- --motion /tmp/nc002-joints.json --out /tmp/nc002-frames --samples 9
ffmpeg -framerate 24 -i /tmp/nc002-frames/frame-%04d.png -c:v libx264 -pix_fmt yuv420p -movflags +faststart /tmp/nc002-review.mp4
```

Optional existing `polish.py` OIDN pass was used for the delivered studio clip. Pass
`--poses-only` to emit the contact/joint report without rendering. The extraction and scene
are deliberately decoupled. Positions are smoothed locally with a symmetric five-tap filter.
The feet retain recorded phase and position plus a boot contact floor adjustment. The rig
solves each knee in its recorded bend direction, taking the character's different segment
lengths into account; upper-body vectors transfer independently from the recording.
This is not a clinical foot-pressure model, a perfect no-slip constraint, or a wardrobe/shape
acceptance render. The coat still uses the existing bone-led deformation.

`python nc002_verify_mocap.py /tmp/nc002-frames/pose-metrics.json` checks the
pinned 120-pose excerpt for range of flexion, reach and deceleration. This verifies the
mechanics under test; it cannot grade naturalness or replace the owner's iPhone review.

## Optional trailing knee retouch

Use `--rear-extension` to correct the trailing left knee at the two owner-marked
frames, 34 (1.375 s) and 66 (2.708 s). The first adjustment fades over frames
33–38; the second uses frames 63–70. Both preserve the original toe point,
body trajectory, arms, leading foot, camera and timing. It does not
lock the knee or remove the recorded bending during the swing that follows.
Run the pose checker with `--baseline ORIGINAL/pose-metrics.json` to validate both
versions; use `--poses-only` to produce the metric files in each render mode.

## Fixed-camera open-umbrella study

Use `--rear-extension --umbrella-review` on the same pinned input. This reuses
the existing umbrella asset and poses one right-hand carry; it does not simulate
opening, wind, or rain. The grip follows the armature palm with the elbow solved
at the existing segment lengths. A small part of the capture's shoulder movement
affects the canopy angle. The fixed camera keeps its angle but is widened and raised
slightly to include the canopy and both feet. The rain scene and the no-flag render
remain untouched. In pose-only mode, the review emits the world-space palm/shaft
error and conservative image margin from the projected canopy box. With the poses
from the matching `--rear-extension` empty-hand render, use
`python nc002_verify_mocap.py UMBRELLA/pose-metrics.json --empty-hand EMPTY/pose-metrics.json`
to check that walking, the root, the unoccupied arm, and both knee retouches match.

## Five-second wet street and synchronized foley

Add `--rain-review` to the full `--rear-extension --umbrella-review` render.
It places the same 120 poses and locked camera in the existing Archive Street,
uses moving procedural rain with the existing canopy shelter approximation,
and adds local shopfront/sky lighting. This mode is independent of the published
stage and the original eleven-second rain master. No vehicle, speech, or music.

```sh
python nc002_rain_foley.py --poses /tmp/nc002-rain/pose-metrics.json --wav /tmp/nc002-rain/review.wav
ffmpeg -framerate 24 -i /tmp/nc002-rain/frame-%04d.png -i /tmp/nc002-rain/review.wav \
  -frames:v 120 -t 5 -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 128k \
  -af volume=5dB -movflags +faststart /tmp/nc002-rain-review.mp4
```

The foley validates its six pinned contact cues against the rotating soles in
the measured pose sequence. It reuses the original deterministic stereo rain,
wind and wet footstep synthesizer. The OIDN cleanup is optional and unchanged.

## Full ten-second continuous take

Add `--full-rain-shot` to the rain review flags. The shot clock is 24 fps:
30 new approach frames, 120 approved walk/stop frames, then 90 new frames.
The tail smoothly settles onto the recorded standing pose before an authored
head-led turn toward the shop window, with the shoulders following and the
camera creeping in. No extra gait cycle, still-frame hold, or synthetic footfalls
after the last step. Use a second output path; do not overwrite the five-second
baseline or eleven-second master.

```sh
blender -b -t 7 --python-exit-code 1 --python nc002_mocap_review.py -- \
  --motion /tmp/nc002-joints.json --out /tmp/nc002-full --samples 5 \
  --rear-extension --umbrella-review --rain-review --full-rain-shot
python nc002_verify_mocap.py /tmp/nc002-full/pose-metrics.json \
  --full-core /tmp/nc002-approved/pose-metrics.json
python nc002_rain_foley.py --poses /tmp/nc002-full/pose-metrics.json --wav /tmp/full.wav
ffmpeg -framerate 24 -i /tmp/nc002-full/frame-%04d.png -i /tmp/full.wav \
  -t 10 -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 128k \
  -af volume=4dB -movflags +faststart /tmp/nc002-full.mp4
```

To reuse the exact 120 approved frames, use `--extension-frames-only`, compare
the approved and full pose files using the command above, then map the old frame
numbers 1–120 to positions 31–150. In the distributed review, the approved,
already-denoised core images are reused byte for byte; only the 120 new images
are denoised. Audio is remixed continuously with eight pose-checked contacts;
the first right-heel contact of the shared take is detected one frame earlier
when pre-roll is available, and must not be sounded twice.

### Optional quiet settle before the head turn

On the full ten-second take, add `--quiet-settle` to replace the small out-and-back
upper-body movement between frames 131 and 167. The upper-body track eases
between two fixed filtered source poses, so the captured swing cannot feed back
into the transition. It reaches the resting pose at frame 152; the authored
head turn and trailing torso turn still run on their original clock. The foot/ankle poses, root trajectory, authored turn timing, camera,
and footfall cue clock are unchanged. It does revise the last part of the reused core,
so do not combine it with `--extension-frames-only`. When keeping all other renders,
regenerate only frames 131–167 and reuse the original audio stream. With a full
new pose-only pass verify against the unmodified ten-second take using:
`python nc002_verify_mocap.py NEW/pose-metrics.json --quiet-reference ORIGINAL/pose-metrics.json`.

### Optional listening beat

Add `--listen-tail` to the full quiet-settle flags to append 48 original native
frames. The first 240 frames use the exact same pose clock. Frames 241–288
retain the camera and foot anchors, continue the rain and breath, and let
the head make one small listening adjustment without an extra footstep.
Default outputs (without the flag) are unchanged.

For a small review, render only `--first 241 --last 288`, then append those
frames to the ten-second graded image sequence. Run a full `--poses-only`
pass with the same shot flags (omit the frame limits), then use:

```sh
python nc002_verify_mocap.py EXTENDED/pose-metrics.json --listen-reference BASELINE/pose-metrics.json
python nc002_rain_foley.py --poses EXTENDED/pose-metrics.json --wav listen.wav
```

The twelve-second sound bed uses the same deterministic rain and the same
eight contact cues. It continues through the splice instead of fading at ten
seconds. The accepted ten-second video remains a separate file.

### Optional hand-and-umbrella insert

Add `--grip-insert` to the full quiet-settle listening flags. The first 288
frames stay the same. The cut at 12 seconds holds the original character on
the same side of the motion axis; the close camera deliberately crops the
canopy so the grip and shaft read clearly. The prop pivots around the same
palm anchor with a small hand twist. The legs, root, rain clock and eight
contact cues are retained; no new footsteps are synthesized.

For the private review render only `--first 289 --last 324` and append these
images to the original graded sequence. Run the full `--poses-only` pass
without the range and verify against the twelve-second pose baseline using
`nc002_verify_mocap.py EXTENDED/pose-metrics.json --grip-reference BASELINE/pose-metrics.json`.
The unmodified twelve-second export remains separate.

### Optional return to the street

Add `--street-end` to the grip-insert flags for a 360-frame / 15-second
sequence. The first 324 frames are preserved. The final 36 use the original
street camera angle with a slightly wider scale. The grip and canopy pitch
stay continuous over the cut while the head eases back three degrees;
rain continues and the feet do not move.

Render `--first 325 --last 360` to append to the prior graded images. To make
the full shot in one invocation, omit the range; the original camera angle
is restored at the transition. For verification run the full `--poses-only`
pass and compare it using
`nc002_verify_mocap.py EXTENDED/pose-metrics.json --street-reference INSERT/pose-metrics.json`.
Render the same rain bed and eight footfall cues via `nc002_rain_foley.py`;
the phone edit may fade only the last 0.2 seconds of audio.

### Optional rear hem follow-through

For the F performance, use `--coat-tailoring --coat-details --support-settle --hem-settle` with the existing full-shot flags. This optional shape key moves only the rear skirt below the pocket-facing area around final foot contact (frame 108). It peaks at frame 111 and is zero again at frame 128. It does not modify tracked body joints, camera, portrait controls, prop, front closures, or audio. No cloth cache or external assets are required.

Use frames 96–143 for an A/B at the original framing. For a consistent wardrobe across the full cut, render all 360 frames with the same coat flags and reuse the established audio stream; do not splice old coat frames into the new edit. See `test_nc002_hem.py` for the envelope and mask checks.
