# SPDX-License-Identifier: GPL-2.0-or-later
"""Original skinned storm placket, inset welts, patch pockets and cuff facings.

Construction references only (no product artwork or logos incorporated):
https://www.barbour.com/us/classic-beaufort%C2%AE-waxed-jacket-MWX0002OL7134.html
"""
from bisect import bisect_right
from math import cos, pi, sin, sqrt

# The existing torso shell, including its articulated hem, is shared.
COAT_BODY=((0,.014,.66,.232,.132),(0,.014,.70,.247,.143),(0,.013,.80,.236,.144),
           (0,.008,.94,.214,.147),(0,0,1.05,.199,.129),(0,0,1.16,.177,.13),
           (0,0,1.32,.213,.145),(0,.004,1.435,.243,.133),(0,.01,1.495,.175,.108),
           (0,.011,1.526,.102,.084))
LEVELS=[r[2] for r in COAT_BODY]

def bracket(z):
    j=min(len(LEVELS)-2,max(0,bisect_right(LEVELS,z)-1))
    return j,min(1,max(0,(z-LEVELS[j])/(LEVELS[j+1]-LEVELS[j])))

def front(x,z):
    j,t=bracket(z)
    def surface(r):
        _,cy,_,rx,ry=r
        return cy-ry*sqrt(max(.015,1.-(x/rx)**2))
    return (1-t)*surface(COAT_BODY[j])+t*surface(COAT_BODY[j+1])

def panel_weights(z,p,boneweights):
    j,t=bracket(z)
    a,b=boneweights(j,0,p),boneweights(j+1,0,p)
    return {key:(1-t)*a.get(key,0)+t*b.get(key,0) for key in sorted(a.keys()|b.keys())}

def trims(arm, cloth, facing, thread, dark, weighted_coat, loop_mesh, sleeve_weights, sleeve_rings):
    import bpy
    def piece(name,points,faces,material,thickness=0.):
        m=bpy.data.meshes.new(name);m.from_pydata(points,[],faces);m.update()
        ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob);ob.parent=arm
        m.materials.append(material)
        groups={}
        for v in m.vertices:
            for k,w in panel_weights(v.co.z,v.co,weighted_coat).items():
                if w<=0:continue
                if k not in groups:groups[k]=ob.vertex_groups.new(name=k)
                groups[k].add([v.index],w,'REPLACE')
        for q in m.polygons:q.use_smooth=True
        ob.modifiers.new('Shared raincoat bind','ARMATURE').object=arm
        if thickness:
            md=ob.modifiers.new('Folded cloth edge','SOLIDIFY');md.thickness=thickness
        return ob

    def panel(name,low,high,lo,hi,depth,material, rows=24,cols=6,thick=.001):
        pts=[]
        for j in range(rows+1):
            v=j/rows;x0,z0=lo(v);x1,z1=hi(v)
            for k in range(cols+1):
                u=k/cols;x=x0+(x1-x0)*u;z=z0+(z1-z0)*u
                pts.append((x,front(x,z)-depth(u,v),z))
        n=cols+1
        faces=[(j*n+k,j*n+k+1,(j+1)*n+k+1,(j+1)*n+k)
                for j in range(rows) for k in range(cols)]
        return piece(name,pts,faces,material,thick)

    # Folded asymmetric storm flap. The narrow seam continues over torso bends.
    z0,z1=.715,1.486
    def seam(name,x0,x1,z0,z1,depth,mat):
        return panel(name,z0,z1,lambda v:(x0-.0007,z0+(z1-z0)*v),
            lambda v:(x1+.0007,z0+(z1-z0)*v),lambda u,v:depth,mat,rows=28,cols=1,thick=0.)
    def edge(v):return .003*sin(pi*v)
    panel('Rainwear / storm placket',z0,z1,lambda v:(-.021+edge(v),z0+(z1-z0)*v),
          lambda v:(.029+edge(v),z0+(z1-z0)*v),
          lambda u,v: .0041+.0032*sin(pi*u)**.9,facing,rows=37,cols=8)
    seam('Rainwear / closure edge',.0296,.0305,z0+.004,z1-.004,.0054,dark)
    seam('Rainwear / narrow top stitch',.0225,.0228,z0+.007,z1-.008,.0082,thread)

    for sign,tag in ((-1,'L'),(1,'R')):
        def two(x0,x1,z0,z1):
            return (min(sign*x0,sign*x1),max(sign*x0,sign*x1),z0,z1)
        # Narrow slanted handwarmer welt; dark recess only behind its lip.
        def welt(name,dz,width,depth,material):
            panel(name,1.125,1.295,lambda v:(sign*(.126-.048*v)-width,1.125+.17*v+dz),
                  lambda v:(sign*(.126-.048*v)+width,1.125+.17*v+dz),
                  lambda u,v:depth,material,rows=15,cols=4,thick=.0011)
        welt('Rainwear / inset handwarmer '+tag,0.,.0082,.0041,dark)
        welt('Rainwear / welt seam '+tag,.0025,.0052,.0066,facing)

        # Billowed patch pocket and overhanging flap, below the welt.
        x0,x1,_,_=two(.072,.161,.782,1.021)
        def pocket_edge(v):return .010*(1-min(1,v/.18))**2
        panel('Rainwear / patch pocket '+tag,.782,1.021,
              lambda v:(x0+pocket_edge(v),.782+.239*v),lambda v:(x1-pocket_edge(v),.782+.239*v),
              lambda u,v:.0047+.012*sin(pi*u)**.9*sin(pi*v)**.58,cloth,rows=20)
        panel('Rainwear / pocket flap '+tag,.992,1.055,
              lambda v:(x0-.004+.005*(1-v),.992+.063*v),
              lambda v:(x1+.004-.005*(1-v),.992+.063*v),
              lambda u,v:.005+.011*(1-v)+.002*sin(pi*u),facing,rows=9)
        # Cloth cuff facing surrounds the exact existing lower sleeve rings.
        r=sleeve_rings(sign)
        xl,yl,zl,rl,wl=r[1];xh,yh,zh,rh,wh=r[2]
        q=.31
        cuff=[(xl,yl,zl+.001,rl+.0017,wl+.0017), (xl,yl,zl+.004,rl+.0024,wl+.0024),
              (xl+(xh-xl)*q,yl+(yh-yl)*q,zl+(zh-zl)*q,rl+(rh-rl)*q+.0026,wl+(wh-wl)*q+.0026)]
        # Open rings: no flat cap fills the sleeve opening at the wrist.
        loop_mesh('Rainwear / cuff facing '+tag,cuff,[facing,thread],arm,
                  lambda *_:sleeve_weights(1,tag),sector=40,material_index=lambda j,i:int(j==0),open_ends=True)
    return front(.009,1.445)-.0079
