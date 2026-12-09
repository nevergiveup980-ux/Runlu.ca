# SPDX-License-Identifier: GPL-2.0-or-later
"""NC-001 Blender scene generator (meters, seconds, Z up; deterministic frame sampling)."""
import argparse, json, math, random, sys
from pathlib import Path
import bpy
from mathutils import Vector

def args():
    p=argparse.ArgumentParser()
    p.add_argument('--scene',type=Path,required=True)
    p.add_argument('--output',type=Path,required=True)
    p.add_argument('--first',type=int,default=1)
    p.add_argument('--last',type=int)
    p.add_argument('--scale',type=int,default=100,choices=(25,50,100))
    p.add_argument('--samples',type=int)
    p.add_argument('--engine',choices=('CYCLES','BLENDER_EEVEE_NEXT'))
    p.add_argument('--threads',type=int,default=8)
    return p.parse_args(sys.argv[sys.argv.index('--')+1:])

def unit(t): return max(0,min(1,t))
def lerp(a,b,t): return a+(b-a)*t
def mixv(a,b,t): return Vector(tuple(lerp(x,y,t) for x,y in zip(a,b)))

def mat(name,color,rough=.45,metal=0,emit=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit:
        b.inputs['Emission Color'].default_value=(*color,1);b.inputs['Emission Strength'].default_value=emit
    return m

class SceneBuilder:
    def __init__(self,cfg):
        self.c=cfg; self.rng=random.Random(cfg['seed']); self.static={};self.car=None
    def block(self, material, pos, size, dest=None):
        groups=self.static if dest is None else dest
        vs,fs=groups.setdefault(material,([],[]));k=len(vs)
        x,y,z=pos;a,b,c=(s/2 for s in size)
        vs.extend([(x-a,y-b,z-c),(x+a,y-b,z-c),(x+a,y+b,z-c),(x-a,y+b,z-c),
                   (x-a,y-b,z+c),(x+a,y-b,z+c),(x+a,y+b,z+c),(x-a,y+b,z+c)])
        fs.extend(tuple(k+i for i in f) for f in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)))
    def mesh(self,name,vs,fs,material):
        m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update()
        o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);m.materials.append(material);return o
    def bake(self,groups,parent=None):
        for m,(v,f) in groups.items():
            o=self.mesh(m.name,v,f,m);o.parent=parent
    def area(self,name,pos,color,power,size,target):
        d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size
        o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=pos
        o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
    def point(self,name,pos,color,power,radius):
        d=bpy.data.lights.new(name,'POINT');d.energy=power;d.color=color;d.shadow_soft_size=radius
        o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=pos;return o
    def text(self,text,pos,size,m,rot=(math.pi/2,0,0)):
        g=bpy.data.curves.new(text,'FONT');g.body=text;g.size=size;g.align_x='CENTER';g.extrude=.0015
        o=bpy.data.objects.new(text,g);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=rot;g.materials.append(m)
    def roadmaterial(self):
        m=mat('Wet asphalt',(.040,.055,.067),.18,.32);n=m.node_tree.nodes;l=m.node_tree.links;b=n.get('Principled BSDF')
        tc=n.new('ShaderNodeTexCoord')
        noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.7;noise.inputs['Detail'].default_value=3.3
        l.new(tc.outputs['Object'],noise.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.28;ramp.color_ramp.elements[0].color=(.055,.055,.055,1)
        ramp.color_ramp.elements[1].position=.74;ramp.color_ramp.elements[1].color=(.31,.31,.31,1)
        l.new(noise.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],b.inputs['Roughness'])
        grain=n.new('ShaderNodeTexNoise');grain.inputs['Scale'].default_value=26;l.new(tc.outputs['Object'],grain.inputs['Vector'])
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.22;bump.inputs['Distance'].default_value=.025
        l.new(grain.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],b.inputs['Normal'])
        return m
    def street(self):
        road=self.roadmaterial();self.block(road,(0,27,-.27),(140,110,.5))
        brick=[mat('Masonry '+str(i),(.035+i*.006,.029+i*.004,.031+i*.004),.71) for i in range(7)]
        wall=[mat('Stone blue',(.033,.051,.060),.54),mat('Deep iron',(.015,.026,.033),.43,.36)]
        trim=mat('Damp stone trim',(.06,.073,.076),.39);frame=mat('Blackened wood',(.022,.026,.025),.42)
        glass=mat('Dark rain glass',(.012,.032,.044),.13,.29)
        gold=mat('Tungsten glass',(.88,.37,.095),.35,0,2.9)
        warm=mat('Dim tungsten',(.88,.37,.095),.35,0,.52)
        blue=mat('Blue interior',(.14,.43,.60),.32,0,1.15)
        teal=mat('Teal neon',(.068,.52,.47),.26,0,4.5)
        white=mat('Warm pin lights',(.88,.62,.30),.23,0,6)
        amber=mat('Letters brass light',(.96,.49,.14),.29,0,3)
        mark=mat('Old road markings',(.18,.16,.099),.58)
        for side in [-1,1]:
            self.block(trim,(side*5.55,22,.07),(2.3,84,.19))
            for j in range(-19,65):
                if j%7!=0:self.block(wall[0],(side*4.45,j,.108),(.21,.965,.235))
                for k in range(2):
                    self.block(wall[k],(side*(4.83+k*.53),j+.5*(k%2),.17),(.45,.94,.06))
            for j in range(8):
                y=j*9-9.; h=7+self.rng.uniform(0,4)
                self.block(wall[j%2],(side*7.00,y,h*.5),(2.75,8.87,h))
                self.block(trim,(side*5.60,y,3.33),(.34,8.88,.14))
                self.block(trim,(side*5.65,y,h),(.36,8.93,.23))
                for z_idx in range(15):
                    z=.28+z_idx*.217
                    for ix in range(19):
                        yy=y-4.33+ix*.469+(z_idx%2)*.23
                        if yy>y+4.25:continue
                        if any(abs(yy-(y+k*2.03))<.69 and .65<z<2.93 for k in (-1,0,1)):continue
                        self.block(self.rng.choice(brick),(side*5.60,yy,z),(.12,.444,.192))
                for floor in range(3):
                    z=1.80+2.38*floor
                    if z+1>h:continue
                    for k in (-1,0,1):
                        yy=y+k*2.03;w=1.24 if floor==0 else .91; ht=2.08 if floor==0 else 1.34
                        self.block(frame,(side*5.45,yy,z),(.16,w+.14,ht+.13))
                        color=(gold if j in (1,2) and floor==0 and side==-1 else
                               warm if self.rng.random()<.18 else blue if self.rng.random()<.13 else glass)
                        self.block(color,(side*5.35,yy,z),(.05,w,ht))
                        # Irregular back-lit mullions, interior silhouette and sill.
                        for k2 in (-1,0,1):
                            self.block(frame,(side*5.30,yy+k2*w*.48,z),(.08,.045,ht))
                        self.block(frame,(side*5.30,yy,z+.29*ht),(.085,w,.052))
                        self.block(trim,(side*5.28,yy,z-ht/2),(.25,w+.17,.095))
                        if color in (gold,warm):
                            self.block(frame,(side*5.30,yy+w*.27,z-ht*.27),(.082,w*.23,ht*.35))
                for k in (-1,1):
                    self.block(frame,(side*5.52,y+k*4.05,h*.49),(.17,.083,h*.89))
                if j in (1,3,5,7):
                    yy=y+2.9
                    self.block(frame,(side*4.73,yy,2.18),(.082,.09,4.36))
                    self.block(frame,(side*4.27,yy,4.34),(.97,.075,.075))
                    self.block(white,(side*3.82,yy,4.27),(.41,.28,.063))
                    self.block(frame,(side*3.82,yy,4.35),(.47,.34,.14))
                    self.point('Street sodium',(side*3.84,yy,4.11),(1,.43,.16),170,.19)
        for y in range(-14,46,5):
            if y>2:self.block(mark,(.1,y,-.014),(.08,1.45,.016))
        self.block(frame,(-4.67,4.5,3.59),(1.89,.18,.72))
        self.block(amber,(-4.67,4.39,3.24),(1.75,.022,.021))
        self.block(amber,(-4.67,4.39,3.94),(1.75,.022,.021))
        self.text('ARCHIVE',(-4.66,4.40,3.45),.255,amber)
        self.block(frame,(4.45,11.5,3.15),(1.36,.16,.58))
        self.text('PIER 07',(4.45,11.408,3.07),.214,teal)
        self.point('Neon spill',(4.42,11.06,3.1),(.15,.66,.62),94,.18)
        self.area('Archive spill',(-5.1,5,2.1),(1,.44,.18),280,3.5,(-1,3,.28))
        self.area('Blue ambient',(-.5,13,10),(.23,.50,1),1850,12,(0,0,0))
        self.area('Distant wet horizon',(0,47,6),(.20,.50,1),990,11,(0,20,0))
        self.area('Cool fill',(2,-9,6),(.31,.63,1),850,10,(0,4,0))
        self.bake(self.static)
    def vehicle(self):
        col={}; b=lambda *a:self.block(*a,dest=col)
        body=mat('Deep green motor enamel',(.026,.075,.078),.24,.52)
        dark=mat('Motor rubber',(.009,.013,.015),.47)
        window=mat('Motor cabin glass',(.022,.061,.072),.19,.61)
        chrome=mat('Motor brightwork',(.18,.24,.25),.21,.76)
        red=mat('Motor tail lights',(.96,.017,.006),.24,0,6.1)
        license_mat=mat('Rear registration',(.26,.22,.12),.4,0,.22)
        root=bpy.data.objects.new('Vehicle rig',None);bpy.context.collection.objects.link(root);self.car=root
        # Broader fenders, sloped rear window and trunk.
        b(body,(0,0,.55),(1.70,3.77,.50));b(body,(0,-1.04,.79),(1.64,1.20,.25))
        b(body,(0,1.18,.80),(1.66,1.13,.27))
        b(body,(0,.02,1.16),(1.41,1.52,.29))
        b(window,(0,-.64,1.11),(1.33,.06,.28))
        for sx in (-1,1):
            b(window,(sx*.709,.045,1.12),(.019,1.32,.23))
            b(body,(sx*.72,.02,1.12),(.022,.05,.26))
            b(red,(sx*.60,-1.902,.64),(.37,.039,.142))
            b(chrome,(sx*.66,-1.893,.43),(.32,.09,.041))
            for yy in (-1.14,1.12):
                bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.31,depth=.21,location=(sx*.78,yy,.31),rotation=(0,math.pi/2,0))
                o=bpy.context.object;o.name='Rubber wheel';o.data.materials.append(dark);o.parent=root
        b(chrome,(0,-1.905,.40),(1.68,.093,.083));b(license_mat,(0,-1.915,.56),(.33,.028,.112))
        self.bake(col,root)
        rr=self.point('Tail spill',(0,-2.14,.57),(1,.052,.018),23,.20);rr.parent=root
    def atmosphere(self):
        # World-space haze: measured low density with two cool/warm pools.
        m=bpy.data.materials.new('Maritime haze');m.use_nodes=True
        n=m.node_tree.nodes;n.clear();o=n.new('ShaderNodeOutputMaterial')
        v=n.new('ShaderNodeVolumeScatter');v.inputs['Color'].default_value=(.40,.58,.71,1)
        v.inputs['Density'].default_value=.010;v.inputs['Anisotropy'].default_value=.30
        m.node_tree.links.new(v.outputs[0],o.inputs['Volume'])
        vs=[];fs=[];tmp={m:(vs,fs)}
        self.block(m,(0,25,5.1),(22,85,11),tmp);self.mesh('World-space mist',vs,fs,m)
    def rain_init(self):
        c=self.c['rain']; rng=random.Random(self.c['seed']+831)
        self.drops=[(rng.uniform(-7,7),rng.uniform(-18,46),rng.uniform(0,10),rng.uniform(.82,1.20),rng.uniform(.66,1.35)) for _ in range(c['count'])]
        m=mat('Rain streak droplets',(.21,.39,.54),.27,0,.62)
        vs=[(0,0,0)]*(3*len(self.drops));fs=[(i,i+1,i+2) for i in range(0,len(vs),3)]
        self.rain=self.mesh('World space rain streaks',vs,fs,m)
    def update(self,s,frame):
        seconds=(frame-1)/self.c['render']['fps'];t=unit(seconds/self.c['seconds'])
        ease=t*t*(3-2*t); cc=self.c['camera']
        s.camera.location=mixv(cc['from'],cc['to'],ease)
        aim=mixv(cc['target_from'],cc['target_to'],ease)
        s.camera.rotation_euler=(aim-s.camera.location).to_track_quat('-Z','Y').to_euler()
        c=self.c['vehicle'];self.car.location=(c['x']+.12*math.sin(t*math.pi),lerp(c['start_y'],c['end_y'],t),.01)
        rain=self.c['rain'];values=[]
        for x,y,z,speed,w in self.drops:
            p=((x+seconds*rain['wind']+7)%14-7,y,(z-seconds*rain['speed']*speed)%10+.02)
            wt=.0045*w
            values.extend((p[0]-wt,p[1],p[2],p[0]+wt,p[1],p[2],p[0]-.12*rain['length'],p[1],p[2]+rain['length']*speed))
        self.rain.data.vertices.foreach_set('co',values);self.rain.data.update()

def main():
    a=args()
    cfg=json.loads(a.scene.read_text(encoding='utf-8'))
    if cfg['version']!=1:raise ValueError('unsupported scene schema')
    r=cfg['render']; total=cfg['seconds']*r['fps']; last=a.last or total
    if not 1<=a.first<=last<=total:raise ValueError('invalid frame range')
    a.output.mkdir(parents=True,exist_ok=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    s=bpy.context.scene;s.render.engine=a.engine or r['engine']
    s.render.resolution_x=r['width'];s.render.resolution_y=r['height'];s.render.resolution_percentage=a.scale
    s.render.fps=r['fps'];s.render.threads_mode='FIXED';s.render.threads=a.threads
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.compression=12
    if s.render.engine=='CYCLES':
        s.cycles.device='CPU';s.cycles.samples=a.samples or r['samples'];s.cycles.seed=cfg['seed']
        s.cycles.use_animated_seed=False;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
        s.cycles.max_bounces=3;s.cycles.diffuse_bounces=1;s.cycles.glossy_bounces=2;s.cycles.volume_bounces=0
    else: s.eevee.taa_render_samples=a.samples or r['samples']
    s.view_settings.view_transform='AgX';s.view_settings.exposure=r['exposure']
    try:s.view_settings.look='AgX - Medium High Contrast'
    except TypeError:pass
    s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.08,.13,.20,1);bg.inputs[1].default_value=.31
    s.use_nodes=True;n=s.node_tree.nodes;n.clear();i=n.new('CompositorNodeRLayers')
    glow=n.new('CompositorNodeGlare');glow.glare_type='FOG_GLOW';glow.quality='MEDIUM';glow.threshold=1.3
    o=n.new('CompositorNodeComposite');s.node_tree.links.new(i.outputs['Image'],glow.inputs['Image']);s.node_tree.links.new(glow.outputs['Image'],o.inputs['Image'])
    c=bpy.data.cameras.new('NC-001 dolly');c.lens=cfg['camera']['lens_mm']
    cam=bpy.data.objects.new(c.name,c);bpy.context.collection.objects.link(cam);s.camera=cam
    builder=SceneBuilder(cfg);builder.street();builder.vehicle();builder.rain_init()
    for frame in range(a.first,last+1):
        s.frame_set(frame);builder.update(s,frame)
        s.render.filepath=str((a.output/f'frame-{frame:04d}.png').resolve())
        bpy.ops.render.render(write_still=True)
if __name__=='__main__':main()
