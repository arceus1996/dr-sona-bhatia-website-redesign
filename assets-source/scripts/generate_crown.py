"""Crown + prepared tooth, bridge, restorative inlay, primary (pediatric) tooth,
shade guide."""
import math
import numpy as np
import bpy
from lib import *
from create_materials import enamel, ceramic, simple, steel
from generate_molar import molar_sdf, crown_sdf, tooth_colors, paint_tooth, cej_line, bez
from generate_arch import make_tooth


def prep_sdf(x, y, z):
    base = smax(molar_sdf(x, y, z), z - 0.07, 0.03)
    core = smax(crown_sdf(x / 0.74, y / 0.74, z * 0.9 + 0.1) * 0.74, z - 0.56, 0.15)
    core = smax(core, -0.1 - z, 0.02)
    return smin(base, core, 0.025)


def crown_shell(x, y, z):
    outer = smax(crown_sdf(x, y, z), 0.045 - z, 0.025)
    return smax(outer, -(prep_sdf(x, y, z) - 0.026), 0.012)


def paint_ceramic(o, margin=0.05):
    def col(x, y, z):
        c = mixc((0.78, 0.69, 0.53), (0.85, 0.82, 0.75), ss(margin, 0.45, z))
        c = mixc(c, (0.80, 0.83, 0.85), ss(0.7, 1.0, z) * 0.7)
        inside = prep_sdf(x, y, z) < 0.05
        return np.where(inside[:, None], np.array((0.70, 0.52, 0.44), np.float32), c)
    paint(o, col)
    return assign(o, ceramic())


def build_crown():
    prep = mc(prep_sdf, (-.8, -.7, -1.55), (.8, .7, .75), 0.0112, 'Prepared_Tooth', smooth=5)
    decimate(prep, 34000)
    paint(prep, lambda x, y, z: mixc(tooth_colors(x, y, z, occ=False), (0.76, 0.60, 0.36), ss(0.02, 0.2, z) * 0.8))
    assign(prep, simple('Prepared', '#ffffff', rough=0.42, vcol=True, noise_scale=40, bump=0.1))
    c = mc(crown_shell, (-.85, -.75, 0.0), (.85, .75, 1.1), 0.0095, 'Ceramic_Crown', smooth=5)
    decimate(c, 46000)
    paint_ceramic(c)
    return [prep, c]


def build_bridge():
    X = 1.18
    preps = []
    for name, x0 in (('Bridge_Prep_L', -X), ('Bridge_Prep_R', X)):
        o = mc(prep_sdf, (-.8, -.7, -1.55), (.8, .7, .75), 0.016, name, smooth=4)
        decimate(o, 9000)
        paint(o, lambda x, y, z: mixc(tooth_colors(x, y, z, occ=False), (0.76, 0.60, 0.36), ss(0.02, 0.2, z) * 0.8))
        assign(o, simple('Prepared', '#ffffff', rough=0.42, vcol=True))
        o.location.x = x0
        preps.append(o)

    def unit(x, y, z):
        d = np.minimum(crown_shell(x + X, y, z), crown_shell(x - X, y, z))
        pontic = smax(crown_sdf(x * 1.03, y * 1.04, z - 0.02), 0.05 - z + 0.05 * (x * x + y * y) * 4, 0.12)
        d = smin(d, pontic, 0.05)
        link = sd_path(x, y, z, [(-.72, 0, .42), (.72, 0, .42)], [.19, .19])
        link = np.maximum(link, -(np.minimum(prep_sdf(x + X, y, z), prep_sdf(x - X, y, z)) - 0.026))
        return smin(d, link, 0.09)
    b = mc(unit, (-2.0, -.75, 0.0), (2.0, .75, 1.1), 0.014, 'Bridge_Unit', smooth=4)
    decimate(b, 42000)

    def col(x, y, z):
        c = mixc((0.78, 0.69, 0.53), (0.85, 0.82, 0.75), ss(0.05, 0.45, z))
        return mixc(c, (0.80, 0.83, 0.85), ss(0.7, 1.0, z) * 0.7)
    paint(b, col)
    assign(b, ceramic())
    gum = box('Bridge_Gum', (4.0, 1.25, 1.3), (0, 0, -0.98), bevel=0.26, seg=8,
              mat=simple('Gingiva', '#c9767f', rough=0.35, noise_scale=26, bump=0.1, coat=0.2))
    return preps + [b, gum]


def cavity(x, y, z):
    w = 1 + 0.16 * np.sin(np.arctan2(y, x) * 4 + 0.5)
    return sd_ellipsoid(x / w, y / w, z, (0.02, 0.0, 0.80), (0.31, 0.27, 0.30))


def build_restorative():
    body = mc(lambda x, y, z: smax(molar_sdf(x, y, z), -cavity(x, y, z), 0.025), (-.85, -.75, -1.55), (.85, .75, 1.1), 0.0112, 'Cavity_Tooth', smooth=4)
    decimate(body, 40000)
    paint_tooth(body)
    cols = coords(body)
    at = body.data.color_attributes['Col']
    inside = cavity(cols[:, 0], cols[:, 1], cols[:, 2]) < 0.025
    arr = np.empty(len(cols) * 4, np.float32)
    at.data.foreach_get('color', arr)
    arr = arr.reshape(-1, 4)
    arr[inside, :3] = (0.66, 0.46, 0.22)
    at.data.foreach_set('color', arr.ravel())
    inlay = mc(lambda x, y, z: smax(molar_sdf(x, y, z), cavity(x, y, z) + 0.008, 0.018), (-.45, -.42, .45), (.45, .42, 1.1), 0.008, 'Restoration_Inlay', smooth=4)
    decimate(inlay, 16000)
    paint(inlay, lambda x, y, z: tooth_colors(x, y, z, occ=True))
    assign(inlay, ceramic())
    return [body, inlay]


def primary_sdf(x, y, z):
    crown = crown_sdf(x * 0.94, y * 0.98, z * 1.28 - 0.01)
    waist = 0.075 * np.exp(-((z - 0.0) / 0.09)**2)
    crown = smax(crown + waist, -0.09 - z, 0.1)
    d = crown
    for s in (-1, 1):
        pts = bez((s * .2, 0, -.03), (s * .62, 0, -.3), (s * .68, 0, -.75), (s * .40, .06, -1.08), 24)
        r = np.interp(np.linspace(0, 1, 25), [0, .3, 1], [.21, .14, .035])
        d = smin(d, sd_path(x, y, z, pts, r, (0.8, 1.35)), 0.11)
    return d + 0.0018 * noise3(x, y, z, 20, 4)


def build_pediatric():
    o = mc(primary_sdf, (-.9, -.75, -1.2), (.9, .75, .9), 0.011, 'Primary_Tooth', smooth=5)
    decimate(o, 46000)

    def col(x, y, z):
        c = mixc((0.80, 0.70, 0.54), (0.87, 0.86, 0.81), ss(-0.05, 0.28, z))
        c = mixc(c, (0.82, 0.86, 0.88), ss(0.5, 0.8, z) * 0.6)
        return np.where((z < -0.06)[:, None], mixc((0.78, 0.66, 0.50), (0.70, 0.52, 0.38), ss(-.3, -1.0, z)), c)
    paint(o, col)
    assign(o, enamel())
    return [o]


def build_shade_guide():
    steel_m = steel()
    objs = []
    n = 8
    for i in range(n):
        t = i / (n - 1)
        color = np.array((0.87, 0.87, 0.83)) * (1 - t) + np.array((0.62, 0.45, 0.20)) * t
        tab = make_tooth('incisor', .34, .50, f'Shade_{i + 1}', target=3000, step=0.011)
        paint(tab, lambda x, y, z: np.where((z < 0)[:, None], np.array((0.45, 0.10, 0.14), np.float32), color.astype(np.float32) * (0.94 + 0.08 * ss(0, .4, z))[:, None]))
        for v in tab.data.vertices:
            v.co.z += 1.35
        stem = assign(tube(f'_stem{i}', [(0, 0, 0), (0, 0, .5), (0, 0, 1.0)], [.028, .022, .03], seg=16), steel_m)
        o = join([stem, tab], f'Shade_{i + 1}')
        o.rotation_euler = (0, math.radians(-52 + 104 * t), 0)
        o.location = (0, 0.03 * i, 0)
        objs.append(o)
    hub = assign(lathe('Shade_Hub', [(0.001, -0.18), (0.13, -0.17), (0.15, -0.12), (0.15, 0.12), (0.13, 0.17), (0.001, 0.18)], seg=48), steel_m)
    hub.rotation_euler = (math.pi / 2, 0, 0)
    hub.location = (0, 0.1, 0)
    objs.append(hub)
    return objs
