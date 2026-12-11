# SPDX-License-Identifier: GPL-2.0-or-later
"""Read the pinned 120 Hz CMU BVH and export the joint centers used by the review."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

import bpy

SOURCE_SHA256 = 'c7b350504477fc77e890dad93f700af0c98228dd02e16a9f489b37a6fc32cf62'
JOINTS = (
    'Hips LeftUpLeg LeftLeg LeftFoot LeftToeBase RightUpLeg RightLeg RightFoot RightToeBase '
    'LowerBack Spine Spine1 Neck Head LeftArm LeftForeArm LeftHand RightArm RightForeArm RightHand'
).split()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--bvh', type=Path, required=True)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    if sha256(args.bvh.read_bytes()).hexdigest() != SOURCE_SHA256:
        parser.error('expected exact CMU 104_02 BVH revision, see the provenance note')
    bpy.ops.import_anim.bvh(filepath=str(args.bvh.resolve()), axis_forward='-Z',
                            axis_up='Y', use_fps_scale=False, update_scene_fps=False)
    rig = bpy.context.object
    _, last = rig.animation_data.action.frame_range
    scene = bpy.context.scene
    result = []
    for frame in range(1, int(last)+1):
        scene.frame_set(frame)
        result.append({n: list(rig.matrix_world @ rig.pose.bones[n].head) for n in JOINTS})
    args.out.write_text(json.dumps(result), encoding='utf-8')

if __name__ == '__main__':
    main()
