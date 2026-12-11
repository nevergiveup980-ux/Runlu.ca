# NC-002 cast test: rights and local inputs

- Base mesh and morph targets: MakeHuman, CC0 1.0. Source pinned to a8bc2d54ff0ac92e78ff71431b1023eda42bf482. License: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.ASSETS.md
- Skin diffuse and tangent-space normals: Mindfront, Aksel Skin, CC0 per https://static.makehumancommunity.org/assets/assetpacks/skins02.html. Official skins02_cc0.zip pack. No MakeHuman add-on or program source is incorporated.
- Hair groom and eye materials were built locally. No real actor photo or recording and no paid API calls.
- asset-sha256.txt pins five consumed assets. Reconstruction and rendering run offline.
- Scope: experimental insert; preserve the earlier 15-second master and default renderer until visual review.

## Reproduce the existing 1.5-second insert

Place the files listed in the SHA-256 block below under a local directory. Textures can be extracted by name from the linked pack; use the two Aksel Skin maps, not a different character pack. Asset discovery and all workflows are opt-in. Blender renders locally without downloading, invoking provider APIs or overriding the existing output.

From the native-cinema directory:

    blender -b -t 7 --python-exit-code 1 --python nc002_mocap_review.py -- \
      --motion /path/to/joints.json --out /path/to/new/frames --samples 10 \
      --rear-extension --umbrella-review --rain-review --full-rain-shot \
      --quiet-settle --listen-tail --grip-insert --street-end --portrait \
      --cast-assets /path/to/verified/source --first 289 --last 324

Baseline: original camera/lights and poses in the manuscript archive shot. Experimental framing for local anatomy review is separate and off by default. This is a synthetic human character, not a photo-derived real person's likeness. An eye movement or expression animation is not part of this pass.

## Source fingerprints

8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c  base.obj
70e228ba7164737dae664454394536fc5935fa48d333c1a97d77e2dc6eacc5f5  caucasian-male-young.target
b0d2b1d58cba0358af59833740e70229265f7da1c20a11240f4123b7192cfd6d  caucasian-male-old.target
268ee6d1ea9665f8050d040c7b47971884428628021418ae52f68912859f5e60  skin/Aksel_Skin_diffuse.png
2bf3632a4bfb1631d9ae15568c7de5c7254c780e5168f1546827f32d50f5212d  skin/Aksel_Skin_NRM.png
