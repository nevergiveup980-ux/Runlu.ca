# SPDX-License-Identifier: GPL-2.0-or-later
"""Optional raincoat tailoring layer: same armature, re-shaped sleeve crown."""
from math import exp, sin

# x, y, z, x/y radii in the shared armature's bind space; mirror x per side.
SLEEVE=(
    (.241,-.025,.865,.046,.050),(.241,-.025,.873,.048,.052),
    (.244,-.025,.923,.051,.055),(.253,-.019,1.040,.059,.063),
    (.259,-.015,1.092,.063,.068),(.261,-.012,1.128,.066,.071),
    (.261,-.010,1.153,.064,.068),(.256,-.008,1.183,.067,.073),
    (.249,-.005,1.226,.069,.078),(.232,-.002,1.321,.073,.084),
    (.224,0.,1.388,.076,.086),(.215,.002,1.430,.076,.081),
    (.203,.003,1.465,.064,.068),(.183,.009,1.490,.039,.047),
    (.150,.012,1.498,.011,.018),
)
# Influence transitions over the shoulder from arm to jacket yoke.
FOREARM=(1,1,1,.95,.77,.58,.44,.27,.11,0,0,0,0,0,0)
TORSO=(0,0,0,0,0,0,0,0,0,0,.14,.40,.69,.92,1)

def sleeve_rings(side):
    return [(side*x,y,z,rx,ry) for x,y,z,rx,ry in SLEEVE]

def sleeve_weights(j,tag):
    f,t=FOREARM[j],TORSO[j]
    return {'forearm.'+tag:f,'arm.'+tag:1-f-t,'spine':t}

def sleeve_fold(j,a):
    z=SLEEVE[j][2]
    elbow=exp(-((z-1.144)/.101)**2)
    return .0043*elbow*sin(89*(z-1.138)+1.55*sin(a))*(.65+.35*sin(a)**2)

def rainwear_material(material, color):
    nt=material.node_tree;n=nt.nodes;l=nt.links
    bs=n.get('Principled BSDF')
    bs.inputs['Specular IOR Level'].default_value=.24
    bs.inputs['Sheen Weight'].default_value=.13
    bs.inputs['Sheen Roughness'].default_value=.67
    tc=n.new('ShaderNodeTexCoord')
    def noise(scale,detail):
        tx=n.new('ShaderNodeTexNoise');tx.inputs['Scale'].default_value=scale
        tx.inputs['Detail'].default_value=detail
        l.new(tc.outputs['Generated'],tx.inputs['Vector'])
        return tx.outputs['Fac']
    wet=noise(8.,2.)
    rough=n.new('ShaderNodeMapRange');rough.inputs['To Min'].default_value=.46;rough.inputs['To Max'].default_value=.73
    l.new(wet,rough.inputs['Value']);l.new(rough.outputs['Result'],bs.inputs['Roughness'])
    dye=n.new('ShaderNodeMixRGB');dye.inputs[1].default_value=(*(c*.69 for c in color),1.)
    dye.inputs[2].default_value=(*(c*.99 for c in color),1.)
    l.new(wet,dye.inputs[0]);l.new(dye.outputs[0],bs.inputs['Base Color'])
    fibers=noise(82.,2.)
    # Gabardine's diagonal ridges, held in object space as the rig moves.
    rotate=n.new('ShaderNodeVectorRotate');rotate.rotation_type='Z_AXIS'
    rotate.inputs['Angle'].default_value=.51
    l.new(tc.outputs['Generated'],rotate.inputs['Vector'])
    weave=n.new('ShaderNodeTexWave');weave.wave_type='BANDS';weave.bands_direction='X'
    weave.inputs['Scale'].default_value=34.;weave.inputs['Distortion'].default_value=1.6
    l.new(rotate.outputs['Vector'],weave.inputs['Vector'])
    grain=n.new('ShaderNodeMixRGB');grain.inputs[0].default_value=.30
    l.new(fibers,grain.inputs[1]);l.new(weave.outputs['Fac'],grain.inputs[2])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.39
    bump.inputs['Distance'].default_value=.00039
    l.new(grain.outputs[0],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
