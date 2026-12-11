# SPDX-License-Identifier: GPL-2.0-or-later
"""Opt-in face material breakup in bind space; no additional texture assets."""
from math import exp

def skin_regions(x,y,z):
    """Weight nasal/forehead sheen, cheek warmth and late-day beard tone."""
    def gauss(center,spread):
        return exp(-sum(((v-c)/s)**2 for v,c,s in zip((abs(x),y,z),center,spread)))
    nose=gauss((.0,-.086,1.661),(.027,.100,.023))
    forehead=gauss((.014,-.056,1.733),(.040,.077,.025))
    warmth=gauss((.050,-.044,1.658),(.025,.063,.027))
    chin=gauss((.036,-.046,1.598),(.047,.080,.021))
    return (min(1.,nose+.56*forehead),warmth,chin)

def use_skin_finish(head, skin, bs, links, previous_normal):
    ns=skin.node_tree.nodes
    # Broad regions depend on original bind coordinates, not posed or world position.
    for j,name in enumerate(('face sheen','face warmth','face beard')):
        a=head.data.attributes.new(name,'FLOAT','POINT')
        for v in head.data.vertices:a.data[v.index].value=skin_regions(*v.co)[j]
    def attribute(name):
        n=ns.new('ShaderNodeAttribute');n.attribute_name=name
        return n.outputs['Fac']
    def math(op,a,b):
        n=ns.new('ShaderNodeMath');n.operation=op
        for j,val in enumerate((a,b)):
            if isinstance(val,(float,int)):n.inputs[j].default_value=val
            else:links.new(val,n.inputs[j])
        return n.outputs[0]
    tc=ns.new('ShaderNodeTexCoord')
    def noise(scale,detail):
        n=ns.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale
        n.inputs['Detail'].default_value=detail
        links.new(tc.outputs['Generated'],n.inputs['Vector'])
        return n.outputs['Fac']
    def mult_tone(base, color, fac):
        n=ns.new('ShaderNodeMixRGB');n.blend_type='MULTIPLY'
        links.new(fac,n.inputs[0]);links.new(base,n.inputs[1]);n.inputs[2].default_value=(*color,1)
        return n.outputs[0]
    sheen=attribute('face sheen')
    mottling=noise(19.,2.)
    pores=noise(105.,2.)
    rough=math('ADD',math('SUBTRACT',.65,math('MULTIPLY',.31,sheen)),
               math('MULTIPLY',.13,mottling))
    links.new(rough,bs.inputs['Roughness'])
    links.new(math('ADD',.15,math('MULTIPLY',.20,sheen)),bs.inputs['Specular IOR Level'])
    # Layer tiny pore normals over existing texture normals, not over a smooth face.
    bump=ns.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.35
    bump.inputs['Distance'].default_value=.00024
    links.new(pores,bump.inputs['Height']);links.new(previous_normal,bump.inputs['Normal'])
    links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    bs.inputs['Subsurface Weight'].default_value=.096
    bs.inputs['Subsurface Scale'].default_value=.0015
    bs.inputs['Subsurface Radius'].default_value=(1.,.47,.22)
    old=bs.inputs['Base Color'].links[0].from_socket
    warm=mult_tone(old,(1.,.70,.61),math('MULTIPLY',.58,attribute('face warmth')))
    beard=mult_tone(warm,(.65,.77,.83),math('MULTIPLY',.47,attribute('face beard')))
    links.new(mult_tone(beard,(.74,.67,.65),math('MULTIPLY',.50,mottling)),bs.inputs['Base Color'])
