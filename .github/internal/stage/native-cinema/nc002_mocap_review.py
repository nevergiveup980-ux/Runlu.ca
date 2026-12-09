# SPDX-License-Identifier: GPL-2.0-or-later
"""Locked-camera native motion review. Does not modify or run the rain scene."""
import argparse
import json
from pathlib import Path
import sys
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
from nc002_retarget import Retarget
from nc002_engine import cpu_scene
from nc002_rig import Rig
from engine import SceneBuilder, mat


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--motion',type=Path,required=True)
    p.add_argument('--poses-only',action='store_true')
    p.add_argument('--umbrella-review',action='store_true',help='show a right-hand open umbrella while preserving the walk')
    p.add_argument('--rear-extension',action='store_true',help='apply the pinned CMU 104_02 toe-off retouch')
    p.add_argument('--source-start',type=int,default=286)
    p.add_argument('--first',type=int,default=1)
    p.add_argument('--last',type=int,default=120)
    p.add_argument('--samples',type=int,default=4)
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    samples=json.loads(a.motion.read_text(encoding='utf-8'))
    m=Retarget(samples,a.source_start,rear_extension=a.rear_extension,umbrella_review=a.umbrella_review)
    if not (1<=a.first<=a.last<=120 and 1<=a.samples<=128):
        p.error('invalid frame range or samples')
    if not 7<=a.source_start<=len(samples)-1-(a.last-1)*5:
        p.error('source must cover the requested 120 Hz motion')
    a.out.mkdir(parents=True,exist_ok=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    s=bpy.context.scene
    ss={'seed':33,'start':[0.,0.],'direction_degrees':0.,
        'render':dict(width=960,height=540,fps=24,samples=a.samples,exposure=.20)}
    cpu_scene(ss,s,7,100,False)
    s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.31,.38,1)
    s.world.node_tree.nodes.get('Background').inputs[1].default_value=.42
    floor=mat('Matte blue-gray floor',(.09,.135,.15),.79)
    marking=mat('Distance ticks',(.21,.26,.265),.78)
    contrasting=mat('Contact ruler',(.34,.29,.215),.71)
    builder=SceneBuilder(ss)
    builder.block(floor,(0,0,-.075),(200,200,.15))
    for i in range(-12,13):
        y=i*.25
        for reach in (-.55,.63):
            builder.block(marking,(reach,y,.0006),(.094 if i%2 else .17,.010,.0012))
    builder.block(contrasting,(-.54,-.53,.0007),(.014,2.39,.0014))
    builder.bake(builder.static)
    builder.area('Large soft key',(-4,-3,5),(1.,.86,.72),630,4,(0,-.5,1.))
    builder.area('Rim and leg separation',(2,1,3.2),(.61,.78,1),500,3,(0,-.55,1.))
    builder.area('Soft front fill',(-2,3,2.8),(.72,.84,1.),210,3,(0,-.6,1.0))
    char=Rig(json.loads((ROOT/'assets/character/archivist.json').read_text()),
             json.loads((ROOT/'assets/prop/city-umbrella.json').read_text()),m,ss)
    char.umbrella.hide_render=not a.umbrella_review
    for part in char.umbrella.children_recursive:part.hide_render=not a.umbrella_review
    data=bpy.data.cameras.new('Locked profile')
    data.type='ORTHO'; data.ortho_scale=5.05 if a.umbrella_review else 4.25
    cam=bpy.data.objects.new('Locked profile',data);s.collection.objects.link(cam)
    # 18 degrees toward the front from a true profile allows both boots and hands to read.
    headroom=.285 if a.umbrella_review else 0.
    cam.location=(-6.0,-3.05,1.34+headroom)
    target=Vector((0,-1.17,.95+headroom))
    cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();s.camera=cam
    if a.umbrella_review:
        canopy=next(obj for obj in char.umbrella.children if obj.name.startswith('Waterproof eight-panel canopy'))
    for frame in range(a.first,a.last+1):
        s.frame_set(frame);m.pose(char,a.source_start+(frame-1)*5)
        if a.umbrella_review:
            uv=[world_to_camera_view(s,cam,canopy.matrix_world @ Vector(p))
                for p in canopy.bound_box]
            m.world[-1]['carry']['canopy_margin']=min(min(q.x,q.y,1-q.x,1-q.y) for q in uv)
        s.render.filepath=str((a.out/f'frame-{frame:04d}.png').resolve())
        if not a.poses_only:
            bpy.ops.render.render(write_still=True)
    (a.out/'pose-metrics.json').write_text(json.dumps(m.world))

if __name__=='__main__':main()
