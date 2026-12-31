"""Procedural Blender materials (Principled BSDF + noise / voronoi / bump)."""
import bpy
from lib import srgb


def mat(name, color=(1, 1, 1), rough=0.4, metal=0.0, vcol=False, coat=0.0, trans=0.0,
        noise_scale=0.0, noise_rough=0.0, bump=0.0, sss=0.0, stretch=None, alpha=1.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    col = srgb(color) if isinstance(color, str) else color
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.05
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['Alpha'].default_value = alpha
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Scale'].default_value = 0.08
    if vcol:
        a = nt.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    if noise_scale:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        if stretch:
            mp.inputs['Scale'].default_value = stretch
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = noise_scale
        nz.inputs['Detail'].default_value = 4
        nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
        if noise_rough:
            mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['To Min'].default_value = max(0.02, rough - noise_rough)
            mr.inputs['To Max'].default_value = rough + noise_rough
            nt.links.new(nz.outputs['Fac'], mr.inputs['Value'])
            nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
        if bump:
            vor = nt.nodes.new('ShaderNodeTexVoronoi')
            vor.inputs['Scale'].default_value = noise_scale * 2.5
            nt.links.new(mp.outputs['Vector'], vor.inputs['Vector'])
            add = nt.nodes.new('ShaderNodeMath')
            add.operation = 'MULTIPLY_ADD'
            add.inputs[1].default_value = 0.15
            nt.links.new(vor.outputs['Distance'], add.inputs[0])
            nt.links.new(nz.outputs['Fac'], add.inputs[2])
            bp = nt.nodes.new('ShaderNodeBump')
            bp.inputs['Strength'].default_value = bump
            bp.inputs['Distance'].default_value = 0.02
            nt.links.new(add.outputs['Value'], bp.inputs['Height'])
            nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def enamel(name='Enamel'):
    return mat(name, rough=0.16, vcol=True, coat=0.6, noise_scale=9, noise_rough=0.05, bump=0.06, sss=0.08)


def root():
    return mat('Root', rough=0.42, vcol=True, coat=0.15, noise_scale=14, noise_rough=0.08, bump=0.12)


def titanium():
    return mat('Titanium', '#b9b8b6', rough=0.32, metal=1, noise_scale=30, noise_rough=0.1, stretch=(1, 1, 14))


def steel():
    return mat('Steel', '#d2d0cd', rough=0.22, metal=1, noise_scale=40, noise_rough=0.06, stretch=(8, 8, 0.6))


def champagne():
    return mat('Champagne', '#e5c79b', rough=0.3, metal=1, noise_scale=25, noise_rough=0.08, stretch=(1, 10, 1))


def ceramic():
    return mat('Ceramic', rough=0.12, vcol=True, coat=0.8, noise_scale=8, noise_rough=0.03, sss=0.06)


def simple(name, color, rough=0.45, metal=0.0, **kw):
    return mat(name, color, rough=rough, metal=metal, **kw)
