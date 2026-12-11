# SPDX-License-Identifier: GPL-2.0-or-later
"""Local CC0 topology and UV texture test; does not invoke MakeHuman or network."""
from pathlib import Path
import math
import random
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

def read_asset(path):
    verts=[];uv=[]; groups={}; fs=None
    for ln in path.read_text().splitlines():
        w=ln.split()
        if not w:continue
        if w[0]=='v': verts.append(tuple(map(float,w[1:4])))
        if w[0]=='vt': uv.append(tuple(map(float,w[1:3])))
        if w[0]=='g': fs=groups.setdefault(w[1],[])
        if w[0]=='f':
            fs.append(tuple(tuple(int(a)-1 for a in tok.split('/')[:2]) for tok in w[1:]))
    return verts,uv,groups

def add_cast(arm, root, eye_motion=False, skin_finish=False):
    verts,uv,groups=read_asset(root/'base.obj')
    verts=[Vector(v) for v in verts]
    for title,k in [('young',.72),('old',.28)]:
        for line in (root/f'caucasian-male-{title}.target').read_text().splitlines():
            if not line or line.startswith('#'):continue
            idx,*xyz=line.split()
            verts[int(idx)]+=Vector(tuple(map(float,xyz)))*k
    def to_rig(v):
        x,h,f=v
        z=1.810+(h-9.2079)*.113
        taper=max(0.,min(1.,(1.590-z)/.055))
        return Vector((x*.099*(1-.41*taper),.077-f*.115-.033*taper, z))
    def mat(name,color,rough):
        m=bpy.data.materials.new(name);m.use_nodes=True
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=(*color,1.)
        bs.inputs['Roughness'].default_value=rough
        return m,bs
    def image(m,filepath,colorspace):
        t=m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image=bpy.data.images.load(str(filepath),check_existing=True)
        t.image.colorspace_settings.name=colorspace
        return t.outputs['Color']

    skin,bs=mat('CC0 Cast / skin',(.35,.17,.095),.49)
    bs.inputs['Subsurface Weight'].default_value=.105
    bs.inputs['Subsurface Radius'].default_value=(.032,.016,.008)
    links=skin.node_tree.links
    links.new(image(skin,root/'skin/Aksel_Skin_diffuse.png','sRGB'),bs.inputs['Base Color'])
    normal=skin.node_tree.nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.52
    links.new(image(skin,root/'skin/Aksel_Skin_NRM.png','Non-Color'),normal.inputs['Color'])
    links.new(normal.outputs['Normal'],bs.inputs['Normal'])
    hair,hb=mat('Groom / chestnut',(.028,.015,.010),.53)
    hb.inputs['Coat Weight'].default_value=.07
    eye,e=mat('Eye / wet ivory',(.41,.36,.31),.29)
    e.inputs['Coat Weight'].default_value=.32
    iris,i=mat('Eye / hazel',(.084,.052,.025),.31);i.inputs['Coat Weight'].default_value=.25
    pupil,pu=mat('Eye / pupil',(.009,.005,.004),.26)
    def skinned(name, points, faces, materials):
        me=bpy.data.meshes.new(name);me.from_pydata(points,[],faces);me.update()
        ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.parent=arm
        for m in materials: me.materials.append(m)
        for f in me.polygons:f.use_smooth=True
        vg=ob.vertex_groups.new(name='head');vg.add(list(range(len(me.vertices))),1.,'REPLACE')
        ob.modifiers.new('Head bind','ARMATURE').object=arm
        return ob

    faces=[f for f in groups['body'] if min(verts[j].y for j,_ in f)>6.55 and max(abs(verts[j].x) for j,_ in f)<1.06]
    idx=sorted({j for f in faces for j,_ in f})
    ix={j:k for k,j in enumerate(idx)}
    head=skinned('Cast / face and neck',[to_rig(verts[j]) for j in idx],
                  [[ix[j] for j,_ in f] for f in faces],[skin,hair])
    tex=head.data.uv_layers.new(name='MakeHuman UV')
    for poly,f in zip(head.data.polygons,faces):
        for k,(_,t) in zip(poly.loop_indices,f):tex.data[k].uv=uv[t]
    # Separate groom samples over the scalp. Keep a soft, receding hairline, not a cap edge.
    rng=random.Random(24071)
    groom=bpy.data.curves.new('Rain-damp combed groom','CURVE')
    groom.dimensions='3D';groom.bevel_depth=.00036;groom.bevel_resolution=0;groom.resolution_u=2
    def hairline(x,y):
        front=max(0.,min(1.,(.038-y)/.089))
        temple=max(0.,min(1.,(abs(x)-.038)/.035))
        return 1.678+.078*front**.50+.011*temple*front
    triangles=[]
    for f in faces:
        q=[to_rig(verts[j]) for j,_ in f]
        if len(q)!=4:continue
        x,y,z=sum(q,Vector())/4
        if z<hairline(x,y):continue
        # Darken the scalp under individually rendered strands.
        for a,b,c in ((q[0],q[1],q[2]),(q[0],q[2],q[3])):
            n=(b-a).cross(c-a);area=n.length*.5
            if area>1e-8:triangles.append((a,b,c,n.normalized(),area))
    attribute=head.data.attributes.new('hair roots','FLOAT','POINT')
    for v in head.data.vertices:
        x,y,z=v.co
        q=min(1,max(0,(z-hairline(x,y)-.001)/.012))
        attribute.data[v.index].value=q*q*(3-2*q)
    graph=skin.node_tree
    dark=graph.nodes.new('ShaderNodeAttribute');dark.attribute_name='hair roots'
    tint=graph.nodes.new('ShaderNodeMixRGB');tint.blend_type='MIX'
    tint.inputs[2].default_value=(.026,.014,.009,1)
    orig=bs.inputs['Base Color'].links[0].from_socket
    links.new(orig,tint.inputs[1]);links.new(dark.outputs['Fac'],tint.inputs[0])
    links.new(tint.outputs[0],bs.inputs['Base Color'])
    if skin_finish:
        from nc002_skin import use_skin_finish
        use_skin_finish(head,skin,bs,links,normal.outputs['Normal'])
    for a,b,c,n,area in triangles:
        for _ in range(round(area*195000)):
            u,v=rng.random(),rng.random()
            if u+v>1:u,v=1-u,1-v
            p=a+(b-a)*u+(c-a)*v
            sweep=Vector((.29,.91,-.30));sweep=(sweep-sweep.dot(n)*n).normalized()
            d=rng.uniform(.010,.027)
            spline=groom.splines.new('POLY');spline.points.add(4)
            for j,vtx in enumerate(spline.points):
                t=j/4
                xyz=p+sweep*(d*t)+n*(.0003+.005*math.sin(t*2.25))
                vtx.co=(*xyz,1.);vtx.radius=1.10-.75*t
    # Lay short anisotropic brow strands on the actual forehead surface.
    tree=BVHTree.FromPolygons([v.co for v in head.data.vertices],
                             [list(p.vertices) for p in head.data.polygons])
    for side in (-1,1):
        for _ in range(120):
            u=rng.random()
            x=side*(.013+.042*u)
            z=1.699+.006*math.sin(math.pi*u)+rng.uniform(-.0023,.0023)*math.sin(math.pi*u)**.55
            at,n,_,_=tree.ray_cast(Vector((x,-.25,z)),Vector((0,1,0)))
            if at is None:continue
            sp=groom.splines.new('POLY');sp.points.add(2)
            length=rng.uniform(.0036,.0055)
            for j,point in enumerate(sp.points):
                t=j/2
                p=at+Vector((side*length*t,-.00047,.0021*t-.0015*t*t))
                point.co=(*p,1.)
                point.radius=.48-.30*t
    ob=bpy.data.objects.new('Cast / swept hair',groom);bpy.context.collection.objects.link(ob)
    groom.materials.append(hair);ob.parent=arm
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    ob=bpy.context.view_layer.objects.active;ob.select_set(False)
    g=ob.vertex_groups.new(name='head');g.add(list(range(len(ob.data.vertices))),1.,'REPLACE')
    ob.modifiers.new('Head bind','ARMATURE').object=arm

    eye_controls=[]
    lid_centers=[]
    for tag,gname in (('L','helper-l-eye'),('R','helper-r-eye')):
        ids={j for f in groups[gname] for j,_ in f}
        center=sum((verts[j] for j in ids),Vector())/len(ids)
        center=to_rig(center)
        points=[];fs=[];N=48;R=40
        for k in range(R+1):
            theta=.0001+(math.pi-.0002)*k/R
            # Aim slightly down; the eyeball stays fixed in this test.
            for s in range(N):
                phi=math.tau*s/N
                points.append(center+Vector((.0128*math.sin(theta)*math.cos(phi),
                                  -.0141*math.cos(theta),
                                  .0128*math.sin(theta)*math.sin(phi)-.0004*math.cos(theta))))
        for k in range(R):
            for s in range(N):
                a=k*N+s; b=k*N+(s+1)%N
                fs.append((a,b,b+N,a+N))
        eyeball=skinned('Cast / eye '+tag,points,fs,[eye,iris,pupil])
        if eye_motion:
            # Vertex positions are in the armature bind frame. Keep the orb
            # centered while rotating the iris before the shared head deform.
            bb=eyeball.shape_key_add(name='Basis')
            key=eyeball.shape_key_add(name='Gaze')
            eye_controls.append((center,bb,key))
            lid_centers.append(center)
        for p in eyeball.data.polygons:
            k=p.index//N
            if k<2:p.material_index=2
            elif k<6:p.material_index=1
    controls=None
    if eye_motion:
        head.shape_key_add(name='Basis')
        lid=head.shape_key_add(name='Upper lid settles')
        for v in head.data.vertices:
            for c in lid_centers:
                dx,dy,dz=v.co-c
                if abs(dx)>.015 or dy>-.006 or dz<-.004 or dz>.022:
                    continue
                across=max(0.,1-(dx/.015)**2)**.67
                front=min(1.,(-.006-dy)/.005)
                if dz>=.001:
                    # Move the lid rim most, the upper socket least.
                    w=max(0.,1.-abs(dz-.004)/.018)
                    dz_shift=-.0064*across*front*w
                else:
                    dz_shift=.0008*across*front
                lid.data[v.index].co.z+=dz_shift
        controls=(eye_controls,lid)
    return tuple(o for o in arm.children if o.name.startswith('Cast /')),controls

def animate_gaze(arm, controls, beat):
    yaw,pitch,head_yaw,closure=beat
    eyes,lid=controls
    turn=Matrix.Rotation(yaw,3,'Z')@Matrix.Rotation(-pitch,3,'X')
    for center,base,key in eyes:
        for v,k in zip(base.data,key.data):
            k.co=center+turn@(v.co-center)
        key.value=1.
    lid.value=closure
    h=arm.pose.bones['head']
    h.matrix=h.matrix @ Matrix.Rotation(head_yaw,4,'Y')

