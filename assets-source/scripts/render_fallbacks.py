"""Cycles studio rig: validation previews and transparent WebP posters."""
import math, os
import bpy
from mathutils import Vector
from lib import *

FOV = 28  # vertical degrees; the web runtime camera uses the same value


def studio(world=(0.10, 0.045, 0.055), strength=1.0):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*world, 1)
    bg.inputs['Strength'].default_value = strength

    def area(name, loc, size, power, color, sy=None):
        l = bpy.data.lights.new(name, 'AREA')
        l.energy, l.color, l.size = power, color, size
        if sy:
            l.shape, l.size_y = 'RECTANGLE', sy
        o = bpy.data.objects.new(name, l)
        sc.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return o

    area('_key', (-3.2, -3.4, 3.0), 2.0, 170, (1.0, 0.95, 0.88))
    area('_strip', (3.6, -1.2, 0.4), 0.35, 60, (1.0, 0.90, 0.90), 3.5)
    area('_rim', (1.6, 3.0, 1.8), 1.2, 180, (1.0, 0.72, 0.72))
    area('_fill', (0.5, -4.5, -0.4), 4.0, 40, (1.0, 0.96, 0.94)).visible_glossy = False
    area('_ground', (0, -0.6, -3.2), 3.0, 40, (0.96, 0.6, 0.6)).visible_glossy = False


def setup(size=(900, 900), samples=40, transparent=True, exposure=0.0):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.film_transparent = transparent
    sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.view_settings.exposure = exposure


def camera(dist=None, fill=0.84, height=2.0, az=0.0, el=0.0, look=(0, 0, 0)):
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('_cam')
    cam.angle_y = math.radians(FOV)
    cam.sensor_fit = 'VERTICAL'
    o = bpy.data.objects.new('_cam', cam)
    sc.collection.objects.link(o)
    d = dist or (height / 2) / math.tan(math.radians(FOV / 2)) / fill
    a, e = math.radians(az), math.radians(el)
    o.location = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d + Vector(look)
    o.rotation_euler = (Vector(look) - o.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = o
    return o


def render(path, quality=86):
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'WEBP'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.quality = quality
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def pose(objs, pitch=0.0, yaw=0.0):
    """Yaw first, then pitch: matches the nested groups in the web runtime."""
    piv = bpy.data.objects.new('_pivot', None)
    bpy.context.scene.collection.objects.link(piv)
    piv.rotation_mode = 'ZYX'
    piv.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    for o in objs:
        if o.parent is None:
            o.parent = piv
    return piv


def unpose(piv):
    for o in list(piv.children):
        o.parent = None
    bpy.data.objects.remove(piv)
