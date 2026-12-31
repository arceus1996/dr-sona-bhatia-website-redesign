"""Bake base colour, normal (high->low), roughness and AO for the hero molar."""
import math, os
import numpy as np
import bpy
from lib import *

TEX = os.path.join(SRC, 'textures')


def smart_uv(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.008)
    bpy.ops.object.mode_set(mode='OBJECT')


def img(name, size, data=False):
    i = bpy.data.images.new(name, size, size, alpha=False, float_buffer=False)
    if data:
        i.colorspace_settings.name = 'Non-Color'
    return i


def bake(high, low, size=1024):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 24
    maps = {k: img('molar_' + k, size, data=k != 'basecolor') for k in ('basecolor', 'normal', 'rough', 'ao')}
    m = bpy.data.materials.new('MolarBakeTarget')
    m.use_nodes = True
    node = m.node_tree.nodes.new('ShaderNodeTexImage')
    low.data.materials.clear()
    low.data.materials.append(m)
    for p in low.data.polygons:
        p.material_index = 0

    def run(key, btype, **kw):
        node.image = maps[key]
        m.node_tree.nodes.active = node
        bpy.ops.object.select_all(action='DESELECT')
        high.select_set(True)
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        bpy.ops.object.bake(type=btype, use_selected_to_active=True, cage_extrusion=0.035, max_ray_distance=0.09, margin=12, **kw)

    run('normal', 'NORMAL')
    run('rough', 'ROUGHNESS')
    run('basecolor', 'DIFFUSE', pass_filter={'COLOR'})
    low.hide_render = True
    high_only = high
    bpy.ops.object.select_all(action='DESELECT')
    low.hide_render = False
    high_only.hide_render = True
    node.image = maps['ao']
    bpy.context.view_layer.objects.active = low
    low.select_set(True)
    sc.cycles.samples = 32
    bpy.ops.object.bake(type='AO', margin=12)
    high.hide_render = False
    # pack occlusion (R), roughness (G), metallic (B)
    ao = np.array(maps['ao'].pixels[:], np.float32).reshape(-1, 4)
    ro = np.array(maps['rough'].pixels[:], np.float32).reshape(-1, 4)
    orm = img('molar_orm', size, data=True)
    px = np.ones_like(ao)
    px[:, 0], px[:, 1], px[:, 2] = ao[:, 0], ro[:, 0], 0
    orm.pixels.foreach_set(px.ravel())
    out = {'basecolor': maps['basecolor'], 'normal': maps['normal'], 'orm': orm}
    for k, i in out.items():
        i.filepath_raw = os.path.join(TEX, f'molar_{k}.png')
        i.file_format = 'PNG'
        i.save()
        i.pack()
    return out


def textured_material(maps):
    m = bpy.data.materials.new('Enamel_Baked')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Coat Weight'].default_value = 0.6
    b.inputs['Coat Roughness'].default_value = 0.05

    def tex(i):
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = i
        return n
    nt.links.new(tex(maps['basecolor']).outputs['Color'], b.inputs['Base Color'])
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(tex(maps['normal']).outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    orm = tex(maps['orm'])
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(orm.outputs['Color'], sep.inputs['Color'])
    nt.links.new(sep.outputs['Green'], b.inputs['Roughness'])
    nt.links.new(sep.outputs['Blue'], b.inputs['Metallic'])
    grp = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    if not grp.interface.items_tree:
        grp.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    g = nt.nodes.new('ShaderNodeGroup')
    g.node_tree = grp
    nt.links.new(sep.outputs['Red'], g.inputs['Occlusion'])
    return m
