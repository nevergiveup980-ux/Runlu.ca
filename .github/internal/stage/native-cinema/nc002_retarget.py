# SPDX-License-Identifier: GPL-2.0-or-later
"""Position-based retarget of an actual human performance, separate from the rain engine."""
from math import acos, atan2, cos, floor, radians, sin
from statistics import median
from mathutils import Matrix, Vector as V
from nc002_rig import ik
from nc002_timeline import QUIET_START, full_shot

class Retarget:
    def __init__(self, poses, first, rear_extension=False, umbrella_review=False):
        self.poses = poses
        self.rear_extension = rear_extension
        self.umbrella_review = umbrella_review
        self.origin = V(poses[first]['Hips'])
        # Source coordinates after Blender import: forward +X, side +Y, up +Z.
        self.unit = .052
        self.neutral = {}
        for side in ('Left','Right'):
            self.neutral[side] = (
                median(p[side+'Foot'][2] for p in poses[-90:]),
                median(self.pitch(p, side) for p in poses[-90:]))
        self.height = median(p['Hips'][2] for p in poses[-90:])
        self.world = []

    @staticmethod
    def pitch(p, side):
        a, b = V(p[side+'Foot']), V(p[side+'ToeBase'])
        d = b-a
        return atan2(d.z, (d.x*d.x+d.y*d.y)**.5)

    def direction(self, a, b):
        d = V(b)-V(a)
        return V((-d.y,-d.x,d.z)).normalized()

    @staticmethod
    def extend_trailing_leg(frame, hip, ankle, pitch, thigh, shin):
        """Extend around the sole's toe, not by moving the planted front leg."""
        # Pinned 104_02: source frames 451 / 611 are review frames 34 / 66.
        if 436 < frame < 476:
            begin, peak, end, degrees = 436, 451, 476, 15.
        elif 591 < frame < 636:
            begin, peak, end, degrees = 591, 611, 636, 18.
        else:
            return ankle, pitch
        if pitch >= 0:
            return ankle, pitch
        u = (frame-begin)/(peak-begin) if frame <= peak else (end-frame)/(end-peak)
        blend = u*u*u*(10+u*(-15+6*u))
        def toe_vector(angle):
            return V((0, -.214*cos(angle)-.098*sin(angle), .214*sin(angle)-.098*cos(angle)))
        target = pitch + min(.23, -.55*pitch)*blend
        toe_anchor = ankle+toe_vector(pitch)
        # Bound the extension to the unchanged hip and leg lengths; leave a natural soft knee.
        reach = (ankle-hip).length
        flex = acos(max(-1., min(1., (reach**2-thigh**2-shin**2)/(2*thigh*shin))))
        if peak == 451 and flex <= .14:
            return ankle, pitch
        soft_knee = max(.14, flex-radians(degrees)*blend)
        limit = (thigh**2 + shin**2 + 2*thigh*shin*cos(soft_knee))**.5
        if (toe_anchor-toe_vector(target)-hip).length > limit:
            low, high = pitch, target
            for _ in range(16):
                mid = (low+high)*.5
                if (toe_anchor-toe_vector(mid)-hip).length > limit:
                    high = mid
                else:
                    low = mid
            target = low
        return toe_anchor-toe_vector(target), target

    def pose(self, rig, frame, look=0., turn=0., breath=0., quiet=0., grip_tilt=0., support=None):
        sx,sy,sz,lean,hand_y,hand_z,wrist_roll=support or (0.,)*7
        active=any((sx,sy,sz,lean,hand_y,hand_z,wrist_roll))
        f=int(floor(frame))
        sub=frame-f
        def point(key,axis,index):
            i=max(0,min(len(self.poses)-1,index))
            value=self.poses[i][key][axis]
            if sub:
                value+=(self.poses[min(len(self.poses)-1,i+1)][key][axis]-value)*sub
            return value
        p={k:V([sum(w*point(k,n,f+j) for j,w in
                    zip((-6,-3,0,3,6),(.08,.24,.36,.24,.08)))
                for n in range(3)]) for k in self.poses[f]}
        delta = (p['Hips']-self.origin)*self.unit
        rig.arm.location = (-delta.y,-delta.x,0)
        def bone(n,a,b,roll=0.):
            rig.bone(n,V(a),V(b),roll)
        def joint(n):
            return (rig.rest[n][1]-rig.rest[n][0]).length

        # Preserve the recorded pelvis and shoulder roll. Derive knee direction from the
        # recording, while solving for the new character's different bone lengths.
        hips = {}
        pelvis_z = .966 + (p['Hips'].z-self.height)*self.unit
        if active:pelvis_z+=sz
        for side, tag, sign in (('Left','L',-1),('Right','R',1)):
            hip_bone=p[side+'UpLeg']-(p['LeftUpLeg']+p['RightUpLeg'])/2
            hip=V((sign*.105,-hip_bone.x*self.unit,pelvis_z+hip_bone.z*self.unit))
            if active:hip+=V((sx,sy,0.))
            foot=p[side+'Foot']-p['Hips']
            flat_z, flat_pitch = self.neutral[side]
            pitch=self.pitch(p,side)-flat_pitch
            # Match sole contact on the new boot; original sensor points are not shoe soles.
            clearance = max(0, (p[side+'Foot'].z-flat_z)*self.unit)
            clearance = max(clearance,.087*max(0,sin(pitch))+.098*(cos(pitch)-1),
                            .214*max(0,-sin(pitch))+.098*(cos(pitch)-1))
            ankle=V((-foot.y*self.unit,-foot.x*self.unit,.10+clearance))
            # Lower the pelvis just enough when the longest grounded stride would overreach.
            thigh,shin=joint('thigh.'+tag),joint('shin.'+tag)
            dxdy=(hip.x-ankle.x)**2+(hip.y-ankle.y)**2
            shift=max(0,hip.z-ankle.z-max(1e-8,(thigh+shin-.002)**2-dxdy)**.5)
            pole=self.direction(p[side+'UpLeg'],p[side+'Leg'])
            hips[tag]=(side,sign,hip,ankle,pole,pitch,thigh,shin,shift)
        upper=p
        settled_offset=V((0,0,0))
        if quiet:
            # Blend two fixed filtered poses. Tracking the moving source during
            # the blend can leak its second shoulder swing into the new motion.
            upper=p.copy()
            keys=('Hips','LowerBack','Neck','Head','LeftArm','LeftForeArm','LeftHand',
                  'RightArm','RightForeArm','RightHand')
            start=round(full_shot(QUIET_START)[0])
            def filtered_pose(key, center):
                return V([sum(w*self.poses[center+j][key][n] for j,w in
                              zip((-6,-3,0,3,6),(.08,.24,.36,.24,.08)))
                          for n in range(3)])
            for key in keys:
                upper[key]=filtered_pose(key,start).lerp(filtered_pose(key,829),quiet)
            d=(upper['Hips']-p['Hips'])*self.unit
            settled_offset=V((-d.y,-d.x,d.z))
        correction=max(d[-1] for d in hips.values())
        pelvis_z-=correction
        torso0=V((sx,sy,pelvis_z+.14)) if active else V((0,0,pelvis_z+.14))
        torso_d=self.direction(upper['LowerBack'],upper['Neck'])
        if quiet:
            torso_d=(torso_d+settled_offset/joint('spine')).normalized()
        if turn or breath:
            torso_d=(torso_d+V((.07*turn,-.017*breath,0.))).normalized()
        if active:torso_d=(torso_d+V((lean,0,0))).normalized()
        torso1=torso0+joint('spine')*torso_d
        bone('pelvis',(sx,sy,pelvis_z) if active else (0,0,pelvis_z),torso0)
        bone('spine',torso0,torso1,turn)
        head0=torso1+.02*torso_d
        aim=self.direction(upper['Neck'],upper['Head'])
        if look:
            aim=(aim+V((0,-.026*look,0))).normalized()
        bone('head',head0,head0+joint('head')*aim,look)
        feet={}
        carry=None
        for tag,(side,s,hip,ankle,pole,pitch,thigh,shin,_) in hips.items():
            hip.z-=correction
            if self.rear_extension and tag == 'L':
                ankle,pitch=self.extend_trailing_leg(frame,hip,ankle,pitch,thigh,shin)
            knee=ik(hip,ankle,thigh,shin,pole)
            bone('thigh.'+tag,hip,knee);bone('shin.'+tag,knee,ankle)
            bone('foot.'+tag,ankle,ankle+V((0,-.23*cos(pitch),.23*sin(pitch))))
            shoulder_offset=(upper[side+'Arm']-(upper['LeftArm']+upper['RightArm'])/2)*self.unit
            shoulder_vector=V((s*.210,-shoulder_offset.x,-.054+shoulder_offset.z))
            if turn:
                shoulder_vector=Matrix.Rotation(turn,3,'Z')@shoulder_vector
            shoulder=torso1+shoulder_vector
            elbow=shoulder+joint('arm.'+tag)*self.direction(upper[side+'Arm'],upper[side+'ForeArm'])
            wrist=elbow+joint('forearm.'+tag)*self.direction(upper[side+'ForeArm'],upper[side+'Hand'])
            holding = self.umbrella_review and tag == 'R'
            if holding:
                # Hand rides with the torso. A fraction of the recorded shoulder swing
                # reaches the grip; the elbow takes up the rest rather than the canopy.
                wrist=V((.203+.07*turn,torso1.y-.328-.25*shoulder_offset.x+.027*turn,
                         torso1.z-.137+.33*shoulder_offset.z-.020*look))
                if active:wrist+=V((sx,hand_y,hand_z))
                upper, lower = joint('arm.R'),joint('forearm.R')
                elbow=ik(shoulder,wrist,upper,lower,V((.32,.15,-1.0)))
            hand_dir=(wrist-elbow).normalized()
            bone('arm.'+tag,shoulder,elbow);bone('forearm.'+tag,elbow,wrist)
            grip_angle=grip_tilt+wrist_roll if active else grip_tilt
            bone('hand.'+tag,wrist,wrist+.09*hand_dir,.55*grip_angle if holding else 0.)
            if holding:
                # Shared point in the existing character armature's local space.
                grip=wrist+.043*hand_dir
                if grip_angle:
                    hand=rig.arm.pose.bones['hand.R']
                    grip=hand.head+.043*(hand.tail-hand.head).normalized()
                rig.umbrella.location=grip
                rig.umbrella.rotation_euler=(radians(-8)+.40*shoulder_offset.x,
                                             -.035+.43*shoulder_offset.z+grip_angle,0.)
                carry={'tilt':list(rig.umbrella.rotation_euler),
                       'elbow_reach_error':abs((wrist-elbow).length-lower)}
            hem=V((s*.13+sx if active else s*.13,hip.y,pelvis_z+.05))
            bone('hem.'+tag,hem,hem+V((s*.02,.16*(knee.y-hip.y),-.38)))
            feet[tag]={'ankle':list(ankle+rig.arm.location),'kneeFlex':180-(hip-knee).angle(ankle-knee)*180/3.14159265,
                       'reach_error':abs((knee-ankle).length-shin),
                       'wrist':list(wrist+rig.arm.location),'pitch':pitch}
        metrics=dict(root=list(rig.arm.location),feet=feet)
        if active:metrics['support_settle']={'pelvis':list(rig.arm.pose.bones['pelvis'].head+rig.arm.location),'offset':list(support)}
        if look or turn or breath:
            metrics['look']=[look,turn,breath]
        if quiet:
            metrics['quiet_settle']=quiet
        if carry is not None:
            hand=rig.arm.pose.bones['hand.R']
            palm=hand.head+.043*(hand.tail-hand.head).normalized()
            carry['palm_anchor_error']=((rig.arm.matrix_world@palm)
                                        -rig.umbrella.matrix_world.translation).length
            metrics['carry']=carry
        self.world.append(metrics)
