# SPDX-License-Identifier: GPL-2.0-or-later
"""Original procedural close-up head. Coordinates use NC-002's existing head bind."""
import math
from bisect import bisect_right
from nc002_timeline import LISTEN_FULL, INSERT_FULL

def portrait_frame(frame):
    return LISTEN_FULL < frame <= INSERT_FULL


# Anatomical vertical sections from underside of jaw through crown:
# height, half width, front surface and back surface (metres).
PROFILE=(
    (1.559,.020,-.018,.041),(1.567,.042,-.057,.064),
    (1.579,.055,-.076,.074),(1.590,.061,-.080,.081),
    (1.606,.069,-.074,.085),(1.625,.075,-.081,.090),
    (1.645,.084,-.087,.097),(1.664,.087,-.084,.103),
    (1.680,.085,-.080,.106),(1.695,.086,-.090,.107),
    (1.715,.088,-.091,.106),(1.740,.089,-.089,.101),
    (1.766,.081,-.076,.095),(1.788,.067,-.060,.080),
    (1.804,.046,-.041,.062),(1.813,.021,-.016,.040),(1.816,.004,.006,.019),
)
_LEVELS=[r[0] for r in PROFILE]

def section(z):
    k=min(len(PROFILE)-2,max(0,bisect_right(_LEVELS,z)-1))
    a,b=PROFILE[k:k+2]; p=PROFILE[max(0,k-1)]; n=PROFILE[min(k+2,len(PROFILE)-1)]
    w=b[0]-a[0];t=(z-a[0])/w
    return tuple((2*t**3-3*t*t+1)*u+(t**3-2*t*t+t)*w*(v-l)/(b[0]-p[0])
                 +(-2*t**3+3*t*t)*v+(t**3-t*t)*w*(r-u)/(n[0]-a[0])
                 for l,u,v,r in zip(p[1:],a[1:],b[1:],n[1:]))

def p(x,z,cx,cz,sx,sz):
    return math.exp(-.5*(((x-cx)/sx)**2+((z-cz)/sz)**2))

def surface(z, angle):
    width,front,back=section(z)
    x=width*math.cos(angle); face=max(0.,-math.sin(angle))**4
    y=(front+back)/2+(back-front)/2*math.sin(angle)
    q=abs(x)
    projection=(
        .020*p(x,z,0,1.669,.011,.022) + .014*p(x,z,0,1.651,.010,.006)
        +.009*p(q,z,.012,1.646,.006,.004) # lateral nasal cartilage
        -.005*p(q,z,.011,1.641,.005,.0028) # nostril recess
        +.004*p(q,z,.0045,1.635,.0025,.005) # philtral ridges
        +.006*p(x,z,0,1.590,.024,.009)
        +.010*p(q,z,.047,1.655,.021,.012) # cheekbones
        -.014*p(q,z,.034,1.681,.017,.009) # eye sockets
        +.005*p(q,z,.032,1.694,.021,.005) # brow ridge
        +.0032*p(q,z,.013,1.624,.016,.0038)
        +.0027*p(x,z,0,1.615,.023,.004)
        -.003*p(x,z,0,1.620,.022,.0016))
    return (x,y-face*projection,z)

def front_y(x,z):
    width,_,_=section(z)
    return surface(z,math.tau-math.acos(max(-1.,min(1.,x/width))))[1]

def add_portrait(arm, tone, mat, ellipsoid):
    import bpy

    def material(name,color,roughness,skin=False):
        m=mat(name,color,roughness)
        ns=m.node_tree.nodes; links=m.node_tree.links
        bs=next(n for n in ns if n.type=='BSDF_PRINCIPLED')
        if skin:
            bs.inputs['Subsurface Weight'].default_value=.085
            bs.inputs['Subsurface Radius'].default_value=(.012,.006,.003)
        tex=ns.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=49. if skin else 85.
        tex.inputs['Detail'].default_value=2.
        bump=ns.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.00062
        bump.inputs['Strength'].default_value=.24 if skin else .34
        links.new(tex.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],bs.inputs['Normal'])
        return m

    skin=material('Portrait · skin',tone,.50,True)
    hair=material('Portrait · textured dark hair',(.024,.018,.015),.65)
    stubble=material('Portrait · hairline transition',(.089,.045,.032),.61,True)
    lip=material('Portrait · muted lips',(tone[0]*.82,tone[1]*.77,tone[2]*.76),.52,True)
    seam=mat('Portrait · lip seam',(.047,.021,.016),.72)
    lid=mat('Portrait · lash rim',(.064,.032,.025),.56)
    whites=mat('Portrait · muted sclera',(.32,.26,.22),.42)
    iris=mat('Portrait · dark hazel',(.071,.045,.025),.29)
    pupil=mat('Portrait · pupil',(.010,.007,.006),.26)

    def mesh(name,vertices,faces,mats,indices=None):
        me=bpy.data.meshes.new(name);me.from_pydata(vertices,[],faces);me.update()
        ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.parent=arm
        for m in mats:me.materials.append(m)
        for poly in me.polygons:
            poly.use_smooth=True
            if indices is not None:poly.material_index=indices[poly.index]
        group=ob.vertex_groups.new(name='head');group.add(list(range(len(vertices))),1.,'REPLACE')
        ob.modifiers.new('Skeletal skin','ARMATURE').object=arm
        return ob

    levels=158; sectors=160
    zs=[1.559+(1.816-1.559)*j/levels for j in range(levels+1)]
    angles=[i*math.tau/sectors for i in range(sectors)]
    v=[surface(z,a) for z in zs for a in angles]
    faces=[tuple(reversed(range(sectors)))]
    indices=[0]
    for j in range(levels):
        z=(zs[j]+zs[j+1])/2
        for i in range(sectors):
            b=j*sectors;i1=(i+1)%sectors
            faces.append((b+i,b+i1,b+i1+sectors,b+i+sectors))
            a=angles[i]+math.pi/sectors; f=max(0.,-math.sin(a))
            x,y,_=surface(z,a)
            hairline=1.651+.092*f**1.72+.007*math.exp(-((f-.78)/.13)**2)+.0024*math.sin(a*5)+.0015*math.sin(a*13)
            if z>=hairline:
                index=1
            elif z>=hairline-.0035:
                index=2
            elif f>.91 and (abs(x)/.023)**2+((z-1.620)/.0061)**2<1:
                index=3
            else:
                index=0
            indices.append(index)
    faces.append(tuple(range(levels*sectors,(levels+1)*sectors)));indices.append(1)
    mesh('Portrait · continuous facial surface',v,faces,[skin,hair,stubble,lip],indices)

    def ribbon(name,line,w,material,inset=-.0009):
        v=[]
        for x,z in line:
            v.extend((x,front_y(x,z+dz)+inset,z+dz) for dz in (-w,w))
        mesh(name,v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(line)-1)],[material])

    ribbon('Portrait · closed relaxed mouth',[(x,1.620+.0016*(abs(x)/.023)**1.6) for x in (i*.001 for i in range(-23,24))],.00067,seam)
    for side,tag in ((-1,'L'),(1,'R')):
        eye=[]; faces=[]; rows=48
        for i in range(rows+1):
            u=-1+2*i/rows
            x=side*(.035+.014*u);z=1.681+.0014*u
            a=max(0,1-u*u)**.77
            eye.extend((x,front_y(x,z+dz)-.0008-.0025*a*bell,z+dz)
                       for dz,bell in ((-.0034*a,0),(0.,1),(.0048*a,0)))
        for i in range(rows):
            faces.extend((3*i+k,3*i+k+3,3*i+k+4,3*i+k+1) for k in range(2))
        mesh('Portrait · almond eye '+tag,eye,faces,[whites])
        x=side*.0324; z=1.6811; gaze=front_y(x,z)
        ellipsoid('Portrait · iris '+tag,(x,gaze-.00295,z),(.00425,.0010,.0041),iris,arm,'head')
        ellipsoid('Portrait · pupil '+tag,(x,gaze-.00388,z),(.00235,.00049,.0023),pupil,arm,'head')
        ribbon('Portrait · upper lid '+tag,[(side*(.035+.014*u),1.681+.0014*u+.0048*max(0,1-u*u)**.77)
            for u in (i/20 for i in range(-20,21))],.0008,lid,-.0014)
        ribbon('Portrait · brow '+tag,[(side*(.035+.019*u),1.695+.004*(1-u*u)+.001*u)
            for u in (i/20 for i in range(-20,21))],.00165,hair)
        ellipsoid('Portrait · pinna '+tag,(side*.084,.008,1.673),(.014,.016,.026),skin,arm,'head')
        # Pinna curvature is visible at the profile only; make the inner bowl low contrast.
        inner=mat('Portrait · inner ear '+tag,(tone[0]*.64,tone[1]*.60,tone[2]*.58),.6)
        ellipsoid('Portrait · concha '+tag,(side*.096,.005,1.674),(.0033,.0083,.0126),inner,arm,'head')
    return tuple(ob for ob in arm.children if ob.name.startswith('Portrait ·'))
