# SPDX-License-Identifier: GPL-2.0-or-later
"""Blender stage adapter. NC-001 environment and entry point remain unchanged."""
import argparse
import json
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from engine import SceneBuilder, mat, mixv
from nc002_motion import Motion, read_scene, smooth
from nc002_rig import Rig

ROOT=Path(__file__).resolve().parent

def cpu_scene(scene, s, threads, scale, denoise):
    r=scene['render']
    s.render.engine='CYCLES'
    s.render.resolution_x=r['width'];s.render.resolution_y=r['height'];s.render.resolution_percentage=scale
    s.render.fps=r['fps'];s.render.threads_mode='FIXED';s.render.threads=threads
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
    s.render.image_settings.compression=7
    s.render.use_persistent_data=True
    c=s.cycles
    c.device='CPU';c.samples=r['samples'];c.seed=scene['seed'];c.use_animated_seed=False;c.use_adaptive_sampling=False
    c.use_denoising=denoise;c.max_bounces=3;c.diffuse_bounces=1;c.glossy_bounces=2;c.volume_bounces=0
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=r['exposure']
    s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.08,.13,.20,1);bg.inputs[1].default_value=.31
    s.use_nodes=True;n=s.node_tree.nodes;n.clear();layer=n.new('CompositorNodeRLayers');out=n.new('CompositorNodeComposite')
    glow=n.new('CompositorNodeGlare');glow.glare_type='FOG_GLOW';glow.quality='MEDIUM';glow.threshold=1.3
    s.node_tree.links.new(layer.outputs['Image'],glow.inputs['Image'])
    s.node_tree.links.new(glow.outputs['Image'],out.inputs['Image'])
    return r

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--scene',type=Path,required=True);p.add_argument('--output',type=Path,required=True)
    p.add_argument('--threads',type=int,default=8);p.add_argument('--scale',type=int,choices=(25,50,100),default=100)
    p.add_argument('--samples',type=int);p.add_argument('--first',type=int,default=1);p.add_argument('--last',type=int)
    p.add_argument('--denoise',action='store_true');p.add_argument('--pose-check',action='store_true')
    args=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    c,a=read_scene(args.scene);r=c['render'];last=args.last or c['seconds']*r['fps']
    if not 1<=args.first<=last<=c['seconds']*r['fps']:p.error('invalid frame range')
    if not 1<=args.threads<=64 or (args.samples is not None and not 1<=args.samples<=512):p.error('unsafe thread or sample count')
    if args.samples:r['samples']=args.samples
    args.output.mkdir(parents=True,exist_ok=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    s=bpy.context.scene;cpu_scene(c,s,args.threads,args.scale,args.denoise)
    camera=a['camera'];env=a['environment'];m=Motion(a['motion'])
    base=json.loads((ROOT/env['base']).read_text(encoding='utf-8'));base.update(seconds=c['seconds'],render=r,rain=env['rain'])
    street=SceneBuilder(base);street.street()
    if env['keep_vehicle']:street.vehicle()
    if env['mist']:street.atmosphere()
    street.rain_init()
    lens=bpy.data.cameras.new('Archive dolly');lens.lens=camera['lens_mm']
    cam=bpy.data.objects.new('Archive dolly',lens);s.collection.objects.link(cam);s.camera=cam
    char=Rig(a['character'],a['prop'],m,c)
    fill=street.area('Character soft key',(-2,-4,3.6),(1,.68,.46),env['character_key_watts'],2.3,(-2,0,1.3))
    ringcol=mat('Shallow wet contact ripple',(.13,.17,.19),.15,.54)
    ripple=[]
    for side in (-1,1):
        bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=6,major_radius=.105,minor_radius=.0025)
        obj=bpy.context.object;obj.name='Wet footprint wake';obj.data.materials.append(ringcol);ripple.append((side,obj))
    yaw=char.arm.rotation_euler.to_matrix()
    cx,cy=c['start'];cfg=m.cfg;rain=base['rain'];meta=[]
    for frame in range(args.first,last+1):
        t=(frame-1)/r['fps'];s.frame_set(frame)
        k=smooth(t/camera['move_until']);cam.location=mixv(camera['from'],camera['to'],k)
        aim=mixv(camera['target_from'],camera['target_to'],k)
        cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler()
        loc=char.update(t)
        fill.location=(loc.x+.70,loc.y-3.7,3.45)
        fill.rotation_euler=(loc+Vector((0,0,1.32))-fill.location).to_track_quat('-Z','Y').to_euler()
        if street.car:
            street.car.location=(base['vehicle']['x'],base['vehicle']['start_y']+
                (base['vehicle']['end_y']-base['vehicle']['start_y'])*t/c['seconds'],.01)
        bpy.context.view_layer.update()
        canopy=char.umbrella.matrix_world @ Vector((0,0,a['prop']['shaft_length']))
        values=[];R2=(a['prop']['radius']*char.scale*.96)**2
        for x,y,z,speed,w in street.drops:
            x=(x+t*rain['wind']+7)%14-7;z=(z-t*rain['speed']*speed)%10+.02
            cut=z<canopy.z and (x-canopy.x)**2+(y-canopy.y)**2<R2
            if cut:values.extend((x,y,-.4)*3)
            else:
                wt=.0045*w
                values.extend((x-wt,y,z,x+wt,y,z,x-.12*rain['length'],y,z+rain['length']*speed))
        street.rain.data.vertices.foreach_set('co',values);street.rain.data.update()
        for side,obj in ripple:
            step=next((q for q in reversed(m.steps) if q.side==side and q.end<=t),None)
            age=t-step.end if step else 1.
            obj.hide_render=age>.38
            if not obj.hide_render:
                obj.location=Vector((cx,cy,cfg['ground']+.003))+yaw@Vector((side*cfg['step_width']/2,-step.new-.065,0))
                obj.scale=(.35+2.2*age,.47+2.8*age,max(.035,.55-1.3*age))
        if args.pose_check:
            positions={};knees={}; flex={}
            for side,tag in [(-1,'L'),(1,'R')]:
                pose=char.arm.pose.bones['foot.'+tag]
                positions[tag]=list(char.arm.matrix_world @ pose.head)
                knee=char.arm.pose.bones['shin.'+tag].head
                hip=char.arm.pose.bones['thigh.'+tag].head
                knees[tag]=list(char.arm.matrix_world @ knee)
                flex[tag]=180-math.degrees((hip-knee).angle(pose.head-knee))
            meta.append(dict(frame=frame,t=t,ankles=positions,head=char.arm.pose.bones['head'].matrix.to_euler().z,
                umbrella=list(canopy),knees=knees,flex=flex))
        else:
            s.render.filepath=str((args.output/f'frame-{frame:04d}.png').resolve())
            bpy.ops.render.render(write_still=True)
    if args.pose_check:
        (args.output/'pose.json').write_text(json.dumps(meta),encoding='utf-8')

if __name__=='__main__':main()
