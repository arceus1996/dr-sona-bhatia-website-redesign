"""Original studio HDR environments (equirectangular) and lit backdrop plates."""
import math, os
import bpy
from mathutils import Vector
from lib import *

# preset: (world colour, [(direction, width, height, colour, strength)])
W, BL, BG, NG = (1.0, 0.93, 0.86), (1.0, 0.62, 0.62), (0.20, 0.025, 0.06), (0.004, 0.001, 0.002)
PRESETS = {
    'burgundy': ((0.055, 0.008, 0.018), [((-1, -1, .9), 3.0, 2.2, W, 5.5), ((1.2, -.5, .1), .45, 4.5, (1, .86, .84), 4.5),
                 ((.5, 1.2, .6), 2.0, 1.2, BL, 5.0), ((0, 0, -1), 4, 4, (0.6, .24, .26), 1.0), ((-1.2, .6, 0), 1.6, 3, NG, 1), ((0, -.3, 1), 2.5, 2.5, W, 2.0)]),
    'cream': ((0.62, 0.52, 0.45), [((-1, -1, .8), 3.5, 2.5, W, 4.0), ((1.3, -.3, .2), .6, 4.0, W, 3.0),
              ((0, 1.2, .4), 3, 2, (1, .86, .8), 2.0), ((0, 0, -1), 4, 4, (1, .84, .78), 0.9), ((-1.3, .5, 0), 1.0, 3, (.12, .07, .06), 1)]),
    'precision': ((0.012, 0.006, 0.01), [((-1, -.8, .5), .5, 4.0, W, 9.0), ((1.0, -.9, .2), .3, 4.0, (.9, .92, 1), 7.0),
                  ((.2, 1, .7), 2.5, .5, W, 8.0), ((0, -.2, 1), 2.0, 2.0, W, 3.0), ((0, 0, -1), 3, 3, (.3, .16, .14), 0.8)]),
    'blush': ((0.36, 0.15, 0.17), [((-1, -1, .8), 3.0, 2.2, W, 5.0), ((1.2, -.4, .1), .5, 4.0, (1, .8, .8), 4.0),
              ((.3, 1.2, .6), 2.5, 1.5, W, 3.0), ((0, 0, -1), 4, 4, (.9, .45, .48), 0.9), ((-1.2, .7, -.2), 1.5, 2.5, BG, 1)]),
    'bright': ((0.85, 0.80, 0.74), [((-.8, -1, 1), 4, 3, W, 3.2), ((1.2, -.6, .4), 2, 3, (.96, .97, 1), 2.4),
               ((0, 1, .5), 3, 2, W, 2.0), ((0, 0, -1), 4, 4, (1, .93, .86), 1.0)]),
}


def emissive(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    # soft-edged softbox: brightness falls off toward the borders
    tc = nt.nodes.new('ShaderNodeTexCoord')
    grad = nt.nodes.new('ShaderNodeTexGradient')
    grad.gradient_type = 'SPHERICAL'
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.85, 0.85, 0.85)
    ramp = nt.nodes.new('ShaderNodeMapRange')
    ramp.inputs['From Max'].default_value = 0.45
    ramp.inputs['To Max'].default_value = strength
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Fac'], ramp.inputs['Value'])
    nt.links.new(ramp.outputs['Result'], em.inputs['Strength'])
    em.inputs['Color'].default_value = (*color, 1)
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def scene_for(world, boxes):
    clear()
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (*world, 1)
    for i, (d, wd, ht, col, st) in enumerate(boxes):
        v = Vector(d).normalized() * 5
        me = bpy.data.meshes.new('p')
        me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
        o = bpy.data.objects.new(f'softbox{i}', me)
        sc.collection.objects.link(o)
        o.scale = (wd / 1.4, ht / 1.4, 1)
        o.location = v
        o.rotation_euler = (-v).to_track_quat('Z', 'Y').to_euler()
        me.materials.append(emissive(f'e{i}', col, st))


def render_env(name, size=(384, 192), samples=24):
    world, boxes = PRESETS[name]
    scene_for(world, boxes)
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('c')
    cam.type = 'PANO'
    try:
        cam.panorama_type = 'EQUIRECTANGULAR'
    except AttributeError:
        cam.cycles.panorama_type = 'EQUIRECTANGULAR'
    o = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(o)
    o.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = o
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.image_settings.file_format = 'HDR'
    sc.render.filepath = os.path.join(PUB, 'environments', f'{name}.hdr')
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, 'blender', 'lighting-studio.blend' if name == 'burgundy' else f'lighting-{name}.blend'))


def backdrop(name, base, pool, amb, size=(1600, 1000)):
    """Physically lit cyclorama: seamless floor sweeping into a wall."""
    clear()
    sc = bpy.context.scene
    prof = [(-8, -1.6)] + [(1.5 + 2.5 * math.sin(a), -1.6 + 2.5 * (1 - math.cos(a))) for a in [i / 16 * math.pi / 2 for i in range(17)]] + [(4, 9)]
    verts = [(x, y, z) for y, z in prof for x in (-12, 12)]
    faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]
    o = obj_from('_cyc', verts, faces)
    m = bpy.data.materials.new('cyc')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(base), 1)
    b.inputs['Roughness'].default_value = 0.72
    o.data.materials.append(m)
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (*srgb(base), 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = amb

    def area(loc, tgt, size_, power, color):
        l = bpy.data.lights.new('l', 'AREA')
        l.energy, l.size, l.color = power, size_, color
        ob = bpy.data.objects.new('l', l)
        sc.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    col = srgb(pool)
    area((1.4, 1.3, 1.2), (1.6, 4, -0.1), 2.2, 170, col)   # glow behind the model
    area((1.5, -1.0, 3.6), (1.5, 0.6, -1.6), 2.0, 110, col)  # ground pool
    area((-5, -5, 4), (-1, 1, 0), 4.0, 70, (1, .9, .86))
    cam = bpy.data.cameras.new('c')
    cam.lens = 45
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    co.location = (0, -8.5, 0.3)
    co.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = co
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 96
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.dither_intensity = 1.6
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.image_settings.file_format = 'WEBP'
    sc.render.image_settings.quality = 88
    sc.render.filepath = os.path.join(PUB, 'images', f'{name}.webp')
    bpy.ops.render.render(write_still=True)
    if name == 'studio-burgundy':
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, 'blender', 'dental-environment.blend'))


def build():
    for n in PRESETS:
        render_env(n)
    backdrop('studio-burgundy', '#4a1024', '#ffb4b4', 0.22)
    backdrop('studio-blush', '#c98590', '#ffe2da', 0.55)
    backdrop('studio-cream', '#f3e2d6', '#fff4ea', 0.85)
