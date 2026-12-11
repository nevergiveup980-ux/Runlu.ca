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
from nc002_stop import support_settle
from engine import SceneBuilder, mat


from nc002_timeline import CORE, FPS, FULL, INSERT_FULL, LISTEN_FULL, PRE_ROLL, STREET_END_FULL, full_shot, grip_insert, listen_shot, quiet_settle, street_end


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--hem-settle',action='store_true',help='test a short rear hem settle at the pinned stop')
    p.add_argument('--coat-details',action='store_true',help='add skinned storm closure, pockets and cuff facings')
    p.add_argument('--wardrobe-check',action='store_true',help='temporary matching front angle for wardrobe stills')
    p.add_argument('--coat-tailoring',action='store_true',help='use rounded shoulders and textured damp gabardine')
    p.add_argument('--portrait',action='store_true',help='use the experimental sculpt only in the grip insert')
    p.add_argument('--support-settle',action='store_true',help='try a short weight transfer after the last left contact')
    p.add_argument('--cast-skin',action='store_true',help='opt-in variation in skin shine and tone')
    p.add_argument('--cast-gaze',action='store_true',help='eye-first listening beat on the opt-in cast insert')
    p.add_argument('--cast-assets',type=Path,help='opt-in local CC0 portrait source folder')
    p.add_argument('--cast-screen-test',action='store_true',help='temporary front-side portrait framing for evaluation only')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--motion',type=Path,required=True)
    p.add_argument('--poses-only',action='store_true')
    p.add_argument('--umbrella-review',action='store_true',help='show a right-hand open umbrella while preserving the walk')
    p.add_argument('--rain-review',action='store_true',help='set the shot on the existing wet archive street')
    p.add_argument('--full-rain-shot',action='store_true',help='ten-second approach and stop/look extension on the rain street')
    p.add_argument('--street-end',action='store_true',help='return to the street for the last 36 frames')
    p.add_argument('--grip-insert',action='store_true',help='cut in to the hand and umbrella after the listening beat')
    p.add_argument('--listen-tail',action='store_true',help='continue the accepted rain take for two seconds without another step')
    p.add_argument('--quiet-settle',action='store_true',help='quiet the shoulder and hand motion before the turn')
    p.add_argument('--extension-frames-only',action='store_true',help='reuse the already rendered core after verifying pose equivalence')
    p.add_argument('--rear-extension',action='store_true',help='apply the pinned CMU 104_02 toe-off retouch')
    p.add_argument('--source-start',type=int,default=286)
    p.add_argument('--first',type=int,default=1)
    p.add_argument('--last',type=int)
    p.add_argument('--samples',type=int,default=4)
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    if a.hem_settle and not (a.coat_details and a.support_settle):
        p.error('hem settle requires the detailed coat and pinned stop')
    if a.coat_details and not a.coat_tailoring:
        p.error('coat details require the tailored shoulder')
    if a.wardrobe_check and not a.grip_insert:
        p.error('wardrobe check requires the grip insert')
    if a.listen_tail and not (a.full_rain_shot and a.quiet_settle):
        p.error('listening tail continues the full quiet-settle take')
    if (a.cast_gaze or a.cast_skin) and not a.cast_assets:
        p.error('cast gaze and skin finish require cast assets')
    if a.cast_assets and not a.portrait:
        p.error('cast assets require --portrait')
    if a.cast_screen_test and not a.cast_assets:
        p.error('cast screen test needs local source assets')
    if a.portrait and not a.grip_insert:
        p.error('portrait requires the grip insert')
    if a.grip_insert and not a.listen_tail:
        p.error('grip insert requires the listening take')
    last_frame=INSERT_FULL if a.grip_insert else (LISTEN_FULL if a.listen_tail else (FULL if a.full_rain_shot else CORE))
    if a.street_end and not a.grip_insert:
        p.error('street ending requires the grip insert')
    if a.street_end:
        last_frame=STREET_END_FULL
    a.last=a.last or last_frame
    if a.full_rain_shot and (not a.rain_review or a.source_start!=286):
        p.error('full rain shot uses the pinned rain review')
    if a.support_settle and not a.quiet_settle:
        p.error('support settle requires the original quiet-settle rain take')
    if a.quiet_settle and (not a.full_rain_shot or a.extension_frames_only):
        p.error('quiet settle requires the full shot and may update its last core frames')
    if a.extension_frames_only and not a.full_rain_shot:
        p.error('extension-only applies to the full rain shot')
    if a.rain_review and not (a.umbrella_review and a.rear_extension):
        p.error('rain review needs --umbrella-review and --rear-extension')
    samples=json.loads(a.motion.read_text(encoding='utf-8'))
    m=Retarget(samples,a.source_start,rear_extension=a.rear_extension,umbrella_review=a.umbrella_review)
    if not (1<=a.first<=a.last<=last_frame and 1<=a.samples<=128):
        p.error('invalid frame range or samples')
    if (a.full_rain_shot and len(samples)<886) or (not a.full_rain_shot and not 7<=a.source_start<=len(samples)-1-(a.last-1)*5):
        p.error('source must cover the requested 120 Hz motion')
    a.out.mkdir(parents=True,exist_ok=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    s=bpy.context.scene
    ss={'seed':33,'start':[0.,0.],'direction_degrees':0.,
        'render':dict(width=960,height=540,fps=24,samples=a.samples,exposure=.20)}
    cpu_scene(ss,s,7,100,False)
    s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.31,.38,1)
    s.world.node_tree.nodes.get('Background').inputs[1].default_value=.42
    ss['coat_tailoring']=a.coat_tailoring
    ss['coat_details']=a.coat_details
    origin=Vector((0.,0.,0.))
    street=None
    if a.rain_review:
        base=json.loads((ROOT/'rainy-night.json').read_text())
        rain=json.loads((ROOT/'assets/environment/archive-street.json').read_text())['rain']
        base.update(rain=rain,render=ss['render'])
        street=SceneBuilder(base)
        street.street()
        street.rain_init()
        # Asset transforms and camera move together; the tested blocking stays identical.
        origin=Vector((2.0,3.15,-.02))
        s.view_settings.exposure=.52
        s.world.node_tree.nodes.get('Background').inputs[1].default_value=.19
        street.area('Soft street light on walker',(-1.2,3.15,4.1),
                    (.59,.77,1.),340,4.5,(2.0,1.9,1.3))
        street.area('Warm rim from the shopfront',(4.72,1.8,3.1),
                    (1.,.54,.30),305,2.8,(2.05,1.6,1.20))
        street.area('Window reflection across road',(3.95,4.4,4.65),
                    (1.,.59,.30),215,3.0,(.1,2.5,.0))
    else:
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
    hem_key = None
    if a.hem_settle:
        from nc002_hem import make_hem_key, settle_weight
        hem_key = make_hem_key(next(ob for ob in char.arm.children if ob.name == 'Raincoat with articulated hem'))
    old_head = new_head = ()
    face_metrics=[]
    if a.portrait:
        from nc002_portrait import add_portrait, portrait_frame
        from nc002_rig import ellipsoid
        old_head = tuple(ob for ob in char.arm.children if ob.name.startswith(
            ('Sculpted head','Nose bridge','Nose tip','Mouth shadow','Eye.','Ear.')))
        if a.cast_assets:
            from nc002_cast import add_cast, animate_gaze
            from nc002_gaze import gaze_beat
            old_head+=tuple(ob for ob in char.arm.children if ob.name=='Neck')
            new_head,gaze_controls=add_cast(char.arm,a.cast_assets,a.cast_gaze,a.cast_skin)
        else:
            new_head=add_portrait(char.arm,char.c['skin'],mat,ellipsoid)
    char.umbrella.hide_render=not a.umbrella_review
    for part in char.umbrella.children_recursive:part.hide_render=not a.umbrella_review
    data=bpy.data.cameras.new('Locked profile')
    data.type='ORTHO'; data.ortho_scale=5.05 if a.umbrella_review else 4.25
    cam=bpy.data.objects.new('Locked profile',data);s.collection.objects.link(cam)
    # 18 degrees toward the front from a true profile allows both boots and hands to read.
    headroom=.285 if a.umbrella_review else 0.
    cam.location=origin+Vector((-6.0,-3.05,1.34+headroom))
    target=origin+Vector((0,-1.17,.95+headroom))
    cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();s.camera=cam
    if a.umbrella_review:
        canopy=next(obj for obj in char.umbrella.children if obj.name.startswith('Waterproof eight-panel canopy'))
    base_cam=cam.location.copy()
    base_rotation=cam.rotation_euler.copy()
    base_scale=data.ortho_scale
    for frame in range(a.first,a.last+1):
        s.frame_set(frame)
        if a.portrait:
            portrait_cut=portrait_frame(frame)
            for part in old_head:part.hide_render=portrait_cut
            for part in new_head:part.hide_render=not portrait_cut
        if a.full_rain_shot:
            if a.street_end:
                clock,tilt=street_end(frame)
            elif a.grip_insert:
                clock,tilt=grip_insert(frame)
            else:
                clock=(listen_shot if a.listen_tail else full_shot)(frame)
                tilt=0.
            source,truck,scale,look,turn,breath=clock
            cam.location=base_cam+Vector((0,truck,0))
            data.ortho_scale=base_scale*scale
            if a.street_end and frame==INSERT_FULL+1:
                cam.rotation_euler=base_rotation
            m.pose(char,source,look,turn,breath,quiet_settle(frame) if a.quiet_settle else 0., tilt,
                   support_settle(frame) if a.support_settle else None)
        else:
            m.pose(char,a.source_start+(frame-1)*5)
        if hem_key is not None:
            hem_key.value=settle_weight(frame)
        if a.cast_gaze and portrait_cut:
            beat=gaze_beat(frame)
            animate_gaze(char.arm,gaze_controls,beat)
            face_metrics.append((frame,*beat))
        if street is not None:
            char.arm.location+=origin
            bpy.context.view_layer.update()
            t=(frame-1-(PRE_ROLL if a.full_rain_shot else 0))/FPS
            rim=char.umbrella.matrix_world @ Vector((0,0,char.p['shaft_length']))
            radius2=(char.p['radius']*char.scale*.96)**2
            values=[]
            for x,y,z,speed,width in street.drops:
                x=(x+t*rain['wind']+7)%14-7
                z=(z-t*rain['speed']*speed)%10+.02
                under=z<rim.z and (x-rim.x)**2+(y-rim.y)**2<radius2
                half_width=.0055*width
                values.extend((x,y,-.4)*3 if under else
                              (x-half_width,y,z,x+half_width,y,z,
                               x-.12*rain['length'],y,z+rain['length']*speed))
            street.rain.data.vertices.foreach_set('co',values)
            street.rain.data.update()
        if a.umbrella_review:
            if a.grip_insert and LISTEN_FULL<frame<=INSERT_FULL:
                focus=char.umbrella.matrix_world.translation+Vector((-.03,.055,.25))
                cam.location=focus+Vector((-3.1,-6.1,.37))
                cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
                data.ortho_scale=1.48
                if a.wardrobe_check:
                    focus=char.arm.matrix_world@Vector((0,-.05,1.205))
                    cam.location=focus+Vector((-2.40,-5.9,.32))
                    cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
                    data.ortho_scale=1.20
                if a.cast_screen_test:
                    hp=char.arm.pose.bones['head']
                    bind=char.arm.matrix_world @ hp.matrix @ hp.bone.matrix_local.inverted()
                    focus=bind @ Vector((0,-.027,1.686))
                    cam.location=focus+bind.to_3x3()@Vector((-3.10,-5.0,.26))
                    cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
                    data.ortho_scale=.66
                bpy.context.view_layer.update()
                pos=world_to_camera_view(s,cam,char.umbrella.matrix_world.translation)
                m.world[-1]['carry']['insert_grip_margin']=min(pos.x,pos.y,1-pos.x,1-pos.y)
            uv=[world_to_camera_view(s,cam,canopy.matrix_world @ Vector(p))
                for p in canopy.bound_box]
            m.world[-1]['carry']['canopy_margin']=min(min(q.x,q.y,1-q.x,1-q.y) for q in uv)
        s.render.filepath=str((a.out/f'frame-{frame:04d}.png').resolve())
        render_core=not(a.extension_frames_only and PRE_ROLL<frame<=PRE_ROLL+CORE)
        if not a.poses_only and render_core:
            bpy.ops.render.render(write_still=True)
    if a.cast_gaze:
        (a.out/'face-metrics.json').write_text(json.dumps(face_metrics))
    (a.out/'pose-metrics.json').write_text(json.dumps(m.world))

if __name__=='__main__':main()
