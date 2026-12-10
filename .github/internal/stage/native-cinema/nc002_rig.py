# SPDX-License-Identifier: GPL-2.0-or-later
"""Original skinned character, pose-driven garment and attached umbrella."""
import math
import bpy
from mathutils import Matrix, Vector
from engine import mat

V = Vector

def loop_mesh(name, rings, materials, arm, weights, sector=24, material_index=None, relief=None, open_ends=False):
    """Closed elliptical rings with per-vertex skinning; angle 3π/2 is front."""
    vs = [(cx+rx*math.cos(a),cy+ry*math.sin(a),z) for cx,cy,z,rx,ry in rings
          for a in (i*math.tau/sector for i in range(sector))]
    if relief is not None:
        shaped=[]
        for k,(x,y,z) in enumerate(vs):
            j,i=divmod(k,sector)
            a=i*math.tau/sector
            d=relief(j,a)
            shaped.append((x+d*math.cos(a),y+d*math.sin(a),z))
        vs=shaped
    n = len(rings)
    fs = [] if open_ends else [tuple(range(sector-1,-1,-1))]
    fs += [(j*sector+i,j*sector+(i+1)%sector,(j+1)*sector+(i+1)%sector,(j+1)*sector+i)
           for j in range(n-1) for i in range(sector)]
    if not open_ends: fs += [tuple(range((n-1)*sector,n*sector))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    ob = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = arm
    for m in materials:
        mesh.materials.append(m)
    for p in mesh.polygons:
        p.use_smooth = open_ends or 0 < p.index < len(fs)-1
        if material_index and p.use_smooth:
            p.material_index = material_index(*divmod(p.index-int(not open_ends),sector))
    groups = {}
    for j,p in enumerate(vs):
        for bone,w in weights(j//sector,j%sector,p).items():
            if w <= 0:
                continue
            if bone not in groups:
                groups[bone]=ob.vertex_groups.new(name=bone)
            groups[bone].add([j],w,'REPLACE')
    md=ob.modifiers.new('Skeletal skin','ARMATURE')
    md.object=arm
    return ob

def ellipsoid(name, pos, scale, material, arm, bone):
    x,y,z=pos
    sx,sy,sz=scale
    return loop_mesh(name,[(x,y,z+sz*u,sx*math.sqrt(1-u*u),sy*math.sqrt(1-u*u))
                           for u in [-.999,-.91,-.72,-.45,-.16,.16,.45,.72,.91,.999]],
                     [material],arm,lambda *_:{bone:1})

def poly_mesh(name, vs, fs, materials, parent):
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.parent=parent
    for m in materials:me.materials.append(m)
    return ob

def curve(name, points, radius, material, parent):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=radius;cu.bevel_resolution=1
    sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
    for p,xyz in zip(sp.points,points):
        p.co=(*xyz,1.)
    ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.parent=parent;cu.materials.append(material)
    return ob

def ik(hip, ankle, upper, lower, pole):
    delta=ankle-hip;length=delta.length;direction=delta.normalized()
    capped=min(upper+lower-1e-5,max(abs(upper-lower)+1e-5,length))
    along=(upper*upper-lower*lower+capped*capped)/(2*capped)
    bend=(pole-direction*pole.dot(direction)).normalized()
    return hip+direction*along+bend*math.sqrt(max(0,upper*upper-along*along))

class Rig:
    def __init__(self, character, prop, movement, scene):
        self.p=prop;self.c=character;self.motion=movement;self.scene=scene
        self.rest={}
        data=bpy.data.armatures.new('RUNLU Humanoid')
        self.arm=bpy.data.objects.new(character['name'],data);bpy.context.collection.objects.link(self.arm)
        bpy.context.view_layer.objects.active=self.arm;self.arm.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        def b(name,a,z,parent=None):
            e=data.edit_bones.new(name);e.head=a;e.tail=z
            if parent:e.parent=data.edit_bones[parent]
            self.rest[name]=(V(a),V(z))
        b('pelvis',(0,0,.97),(0,0,1.11))
        b('spine',(0,0,1.11),(0,0,1.50),'pelvis')
        b('head',(0,0,1.52),(0,0,1.77),'spine')
        for side in (-1,1):
            tag='L' if side<0 else 'R'
            x=side*.105
            b('thigh.'+tag,(x,0,.97),(x,-.040,.53),'pelvis')
            b('shin.'+tag,(x,-.040,.53),(x,0,.10),'thigh.'+tag)
            b('foot.'+tag,(x,0,.10),(x,-.23,.10),'shin.'+tag)
            b('hem.'+tag,(side*.13,0,1.02),(side*.15,0,.64),'pelvis')
            a=(side*.212,0,1.441);e=(side*.262,-.012,1.136);w=(side*.241,-.025,.875)
            b('arm.'+tag,a,e,'spine');b('forearm.'+tag,e,w,'arm.'+tag)
            b('hand.'+tag,w,(w[0],w[1],w[2]-.09),'forearm.'+tag)
        bpy.ops.object.mode_set(mode='OBJECT')
        self.arm.select_set(False)
        self.scale=character['height']/1.81
        self.arm.scale=(self.scale,)*3
        self.arm.rotation_euler.z=math.radians(scene['direction_degrees'])
        coat=mat('Rain-dark gabardine',character['coat'],.44)
        lining=mat('Gabardine seams',character['lining'],.58)
        pants=mat('Wool trousers',character['trousers'],.64)
        boot=mat('Soaked leather',character['boot'],.34)
        rubber=mat('Boot sole',(.016,.016,.014),.72)
        skin=mat('Skin',character['skin'],.46)
        hair=mat('Dark hair',(.028,.021,.017),.67)
        scarf=mat('Charcoal collar',(.033,.026,.024),.68)
        button=mat('Horn buttons',(.105,.087,.063),.4)
        tailoring=scene.get('coat_tailoring',False)
        if tailoring:
            from nc002_coat import rainwear_material, sleeve_fold, sleeve_rings, sleeve_weights
            rainwear_material(coat,character['coat'])
        def weighted_coat(j,i,p):
            if j<4:
                left=.5+.5*math.tanh(-p[0]/.055)
                hem=(1.,.91,.56,.22)[j]
                return {'hem.L':left*hem,'hem.R':(1-left)*hem,'pelvis':1-hem}
            return {'spine':(0.23,.73,1,1,1,1)[j-4],'pelvis':(0.77,.27,0,0,0,0)[j-4]}
        from nc002_wardrobe import COAT_BODY
        details=scene.get('coat_details',False) and tailoring
        loop_mesh('Raincoat with articulated hem',COAT_BODY,[coat,lining],self.arm,weighted_coat,sector=40,material_index=lambda j,i: int(j==0 or (not details and i in (29,30))))
        loop_mesh('Raised coat collar',[(0,0,1.438,.147,.103),(0,0,1.50,.120,.084),
                  (0,.01,1.555,.101,.080)], [scarf],self.arm,lambda *_:{'spine':1})
        ellipsoid('Neck',(0,0,1.535),(.064,.063,.10),skin,self.arm,'head')
        loop_mesh('Sculpted head',[
            (0,-.015,1.564,.038,.046),(0,-.026,1.584,.062,.069),
            (0,-.014,1.617,.077,.081),(0,-.004,1.668,.085,.088),
            (0,.003,1.721,.086,.090),(0,.011,1.771,.079,.080),
            (0,.016,1.804,.050,.056),(0,.016,1.813,.012,.015)
        ],[skin,hair],self.arm,lambda *_:{'head':1},material_index=lambda j,i:int(j>=5 or (j>=3 and i<=12)))
        ellipsoid('Nose bridge',(0,-.081,1.661),(.018,.034,.033),skin,self.arm,'head')
        ellipsoid('Nose tip',(0,-.109,1.648),(.019,.017,.012),skin,self.arm,'head')
        ellipsoid('Mouth shadow',(0,-.087,1.621),(.026,.007,.005),scarf,self.arm,'head')
        if details:
            from nc002_wardrobe import trims
            facing=mat('Folded waxed rainwear facing',tuple(c*.83 for c in character['coat']),.63)
            stitching=mat('Matte matching thread',tuple(c*.63 for c in character['coat']),.78)
            recess=mat('Weathered closure shadow',tuple(c*.49 for c in character['coat']),.72)
            y=trims(self.arm,coat,facing,stitching,recess,weighted_coat,loop_mesh,sleeve_weights,sleeve_rings)
            ellipsoid('Rainwear / top snap',(.009,y,1.445),(.0068,.002,.0068),button,self.arm,'spine')
        else:
            for k in range(5):
                ellipsoid('Button',(.029,-.142,1.07+k*.076),(.010,.006,.010),button,self.arm,'spine')
        for side,tag in [(-1,'L'),(1,'R')]:
            ellipsoid('Ear.'+tag,(side*.082,.002,1.674),(.016,.018,.026),skin,self.arm,'head')
            ellipsoid('Eye.'+tag,(side*.036,-.083,1.684),(.018,.006,.005),hair,self.arm,'head')
            x=side*.105
            loop_mesh('Trousers.'+tag,[(x,0,.165,.070,.068),(x,-.006,.24,.069,.068),
                (x,-.029,.44,.074,.071),(x,-.045,.53,.079,.077),(x,-.030,.61,.093,.086),
                (x,0,.80,.104,.109),(x,0,.984,.102,.119)],[pants],self.arm,
                lambda j,*_:{'shin.'+tag:(1.,1.,.86,.48,.16,0,0)[j],'thigh.'+tag:(0.,0.,.14,.52,.84,1,1)[j]})
            loop_mesh('Boot.'+tag,[(x,-.063,.002,.072,.151),(x,-.063,.024,.074,.152),
                 (x,-.067,.055,.071,.143),(x,-.036,.087,.066,.106),
                 (x,0,.132,.058,.066),(x,0,.184,.057,.060)],[boot,rubber],self.arm,
                 lambda *_:{'foot.'+tag:1},material_index=lambda j,i:int(j==0))
            if tailoring:
                loop_mesh('Tailored sleeve.'+tag,sleeve_rings(side),[coat,lining],self.arm,
                    lambda j,*_:sleeve_weights(j,tag),sector=40,relief=sleeve_fold,
                    material_index=lambda j,i:int(j==0))
            else:
                loop_mesh('Sleeve.'+tag,[(side*.241,-.025,.865,.047,.052),(side*.243,-.025,.92,.050,.054),
                    (side*.254,-.019,1.06,.061,.066),(side*.262,-.012,1.136,.065,.069),
                    (side*.250,-.007,1.21,.068,.077),(side*.225,0,1.385,.076,.088),
                    (side*.204,0,1.464,.061,.065)],[coat,lining],self.arm,
                    lambda j,*_:{'forearm.'+tag:(1.,1.,.91,.53,.14,0,0)[j],'arm.'+tag:(0.,0.,.09,.47,.86,1,1)[j]},
                    material_index=lambda j,i:int(j==0))
            ellipsoid('Palm.'+tag,(side*.241,-.025,.838),(.035,.036,.052),skin,self.arm,'hand.'+tag)
            ellipsoid('Thumb.'+tag,(side*.217,-.052,.845),(.016,.024,.027),skin,self.arm,'hand.'+tag)
        self.make_umbrella()

    def make_umbrella(self):
        cfg=self.p
        fabric=mat('Oxblood umbrella wet nylon',cfg['panel'],.32,.05)
        other=mat('Oxblood umbrella alternate panels',cfg['alternate'],.35)
        seam=mat('Umbrella spokes and handle',(.033,.034,.037),.25,.52)
        self.umbrella=bpy.data.objects.new('Umbrella · palm anchor',None);bpy.context.collection.objects.link(self.umbrella)
        self.umbrella.parent=self.arm
        r,h,z=cfg['radius'],cfg['crown_height'],cfg['shaft_length']
        panels=8;N=panels*8;R=12
        def rim(i,u):
            a=i*math.tau/N
            scallop=1-.057*math.sin(panels*a*.5)**2
            return (r*u*scallop*math.cos(a),r*u*scallop*math.sin(a),z+h*(1-u**1.85))
        vs=[(0,0,z+h)]+[rim(i,k/R) for k in range(1,R+1) for i in range(N)]
        fs=[(0,1+i,1+(i+1)%N) for i in range(N)]
        fs += [tuple(1+x for x in (j*N+i,(j+1)*N+i,(j+1)*N+(i+1)%N,j*N+(i+1)%N))
               for j in range(R-1) for i in range(N)]
        o=poly_mesh('Waterproof eight-panel canopy',vs,fs,[fabric,other],self.umbrella)
        for p in o.data.polygons:
            p.use_smooth=True;p.material_index=(p.index%N//8)%2
        md=o.modifiers.new('Canopy fabric thickness','SOLIDIFY');md.thickness=.0025
        for i in range(0,N,8):
            curve('Umbrella rib',[tuple(a-(.009 if j==2 else 0) for j,a in enumerate(rim(i,k/R))) for k in range(R+1)],.0045,seam,self.umbrella)
        curve('Shaft',[(0,0,-.08),(0,0,z+h+.022)],.009,seam,self.umbrella)
        curve('Curved handle',[(0,0,-.06)]+[(.055*(1-math.cos(i*math.pi/14)),0,-.07-.045*math.sin(i*math.pi/14))
                                             for i in range(15)],.017,seam,self.umbrella)

    def bone(self,name,a,b,twist=0.):
        p=self.arm.pose.bones[name];r0,r1=self.rest[name]
        j=(r1-r0).rotation_difference(b-a).to_matrix().to_4x4()
        # Set armature-space matrix so each child solves in the authored world position.
        rot=j@p.bone.matrix_local.to_3x3().to_4x4()
        if twist:
            rot=Matrix.Rotation(twist,4,'Z')@rot
        rot.translation=a
        p.matrix=rot
        bpy.context.view_layer.update()

    def update(self,t):
        travel,side,bob,phase,gait,head,grip=self.motion.body(t)
        cfg=self.motion.cfg;scale=self.scale
        orient=self.arm.rotation_euler.to_matrix()
        x,y=self.scene['start']
        self.arm.location=V((x,y,cfg['ground']))+orient@V((side,-travel,0))
        def pose(n,a,b,twist=0):
            self.bone(n,V(a),V(b),twist)
        hip_z=self.motion.hip_height(t,scale)
        d=hip_z-.97
        delayed=self.motion.body(max(0.,t-.18))[5]
        hips=.064*gait*math.sin(phase-.25)
        twist=-.11*gait*math.sin(phase-.70)+.23*delayed
        reviewing=getattr(self.motion,'review_mode',False)
        settle_arm=settle_head=0.
        if reviewing:
            rel,lean=self.motion.upper(t)
            _,settle_arm,settle_head=self.motion.follow_through(t)
            hips=.076*rel
            twist=-.135*rel+.17*delayed
        else:
            lean=-.028*gait
        shoulder_roll=.022*gait*math.sin(phase-.35)
        pose('pelvis',(0,0,hip_z),(0,0,1.11+d),hips)
        pose('spine',(0,0,1.11+d),(.015*math.sin(phase)*gait,lean,1.50+d),twist)
        pose('head',(.010,lean,1.52+d),(.010,lean-.003*gait+settle_head,1.77+d),head+.40*twist)
        for s,tag in [(-1,'L'),(1,'R')]:
            f,lift,pitch=self.motion.foot(s,t,scale)
            hip=V((s*.105,0,hip_z))
            ankle=V(((s*cfg['step_width']/2-side)/scale,(travel-f)/scale,.10+lift/scale))
            tip=ankle+V((0,-.23*math.cos(pitch),.23*math.sin(pitch)))
            thigh,shin=[(self.rest[n+'.'+tag][1]-self.rest[n+'.'+tag][0]).length for n in ('thigh','shin')]
            knee=ik(hip,ankle,thigh,shin,V((.06*s,-1,0)))
            self.bone('thigh.'+tag,hip,knee)
            self.bone('shin.'+tag,knee,ankle)
            self.bone('foot.'+tag,ankle,tip)
            swing=self.c['cloth_sway']*(.46*math.sin(4.1*t+s*.9)+.72*gait*math.sin(phase+s*1.7))
            pose('hem.'+tag,(s*.13,0,1.02+d),(s*(.15+.012*math.sin(3*t)),swing,.64+d),twist*.45)
            shoulder=V((s*.212,(lean*.65 if reviewing else -.018*gait)+s*twist*.212,1.441+d+s*shoulder_roll))
            if reviewing:
                swing=-s*rel
                wrist=V((s*(.240+.008*gait),-.025+.163*swing+lean*.38-settle_arm*(.88 if s<0 else 1.),
                         .888+d+.028*max(0.,-swing)))
                elbow=ik(shoulder,wrist,.308,.263,V((s*.65,.47,-.33)))
                handdir=(wrist-elbow).normalized()
            elif s>0:
                wrist=V((.242-.095*grip-.28*side/scale,-.302+.074*grip+.019*gait*math.sin(phase-.9),1.312+.44*d+.085*grip))
                elbow=ik(shoulder,wrist,.308,.263,V((1,.12,-.82)))
                handdir=V((-.030,-.080,.020)).normalized()
                self.umbrella.location=wrist+.043*handdir
                self.umbrella.rotation_euler=(math.radians(self.p['angle_degrees'])*(.35+.9*grip),
                    math.radians(self.p['wind_degrees'])*math.sin(t*2.1)+.06*grip,.13*grip)
            else:
                swing=math.sin(phase-.70)
                wrist=V((-.245+.035*grip,-.041+.140*gait*swing-.17*grip,.886+d+.34*grip+.027*gait*max(0.,-swing)))
                elbow=ik(shoulder,wrist,.308,.263,V((-.52,.86,-.20)))
                handdir=(wrist-elbow).normalized()
            self.bone('arm.'+tag,shoulder,elbow)
            self.bone('forearm.'+tag,elbow,wrist)
            self.bone('hand.'+tag,wrist,wrist+.09*handdir)
        return self.arm.location.copy()
