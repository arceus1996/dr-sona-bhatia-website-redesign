"""Educational cross-section: layers are separate named meshes, cut at y = 0."""
import numpy as np
from lib import *
from create_materials import enamel, simple, mat
from generate_molar import molar_sdf, cej_line, tooth_colors, paint_tooth, bez

STEP = 0.0112
LO, HI = (-0.85, -0.03, -1.55), (0.85, 0.75, 1.1)


def thick(x, y, z):
    """Outer layer thickness: enamel tapers to the neck, cementum is thin."""
    zc = cej_line(x, y)
    return np.where(z >= zc, 0.028 + 0.115 * ss(0.0, 0.45, z - zc), 0.038)


def pulp_sdf(x, y, z):
    ch = sd_ellipsoid(x, y, z, (0, 0, 0.12), (0.26, 0.22, 0.2))
    for hx in (-0.22, 0.2):
        ch = smin(ch, sd_path(x, y, z, [(hx * .5, 0, .14), (hx, .05, .48)], [.10, .028]), 0.08)
    for pts in (bez((-.17, 0, .08), (-.34, 0, -.5), (-.46, -.01, -.95), (-.31, .03, -1.42), 24),
                bez((.17, 0, .08), (.33, .01, -.5), (.46, .02, -.9), (.45, .05, -1.31), 24)):
        r = np.interp(np.linspace(0, 1, 25), [0, .25, 1], [.10, .062, .022])
        ch = smin(ch, sd_path(x, y, z, pts, r), 0.07)
    return ch


def layer(name, fn, col, material, smooth=3, target=30000, lo=LO, hi=HI, step=STEP):
    o = mc(fn, lo, hi, step, name, smooth=smooth)
    decimate(o, target)
    paint(o, col)
    return assign(o, material)


def flat(c, f=22, amt=0.05, seed=1):
    return lambda x, y, z: np.array(c, np.float32)[None, :] * (1 + amt * noise3(x, y, z, f, seed))[:, None]


def build():
    half = lambda x, y, z, d: np.maximum(d, -y)
    outer = molar_sdf

    def enamel_f(x, y, z):
        d = outer(x, y, z)
        return half(x, y, z, np.maximum(np.maximum(d, -(d + thick(x, y, z))), cej_line(x, y) - z))

    def cementum_f(x, y, z):
        d = outer(x, y, z)
        return half(x, y, z, np.maximum(np.maximum(d, -(d + thick(x, y, z))), z - cej_line(x, y)))

    def dentin_f(x, y, z):
        d = outer(x, y, z) + thick(x, y, z)
        return half(x, y, z, np.maximum(d, -(pulp_sdf(x, y, z))))

    def pulp_f(x, y, z):
        return np.maximum(np.maximum(pulp_sdf(x, y, z), outer(x, y, z) - 0.004), -(y + 0.016))

    def tubules(x, y, z):
        ang = np.arctan2(z + 0.2, x)
        stripe = 0.045 * np.sin(ang * 90 + noise3(x, y, z, 7, 4) * 3)
        return np.array((0.72, 0.50, 0.25), np.float32)[None, :] * (1 + stripe + 0.06 * noise3(x, y, z, 14, 8))[:, None]

    objs = [
        layer('Enamel_Layer', enamel_f, lambda x, y, z: tooth_colors(x, y, z, occ=False), enamel()),
        layer('Cementum_Layer', cementum_f, lambda x, y, z: tooth_colors(x, y, z, occ=False) * 0.86,
              simple('Cementum', '#ffffff', rough=0.45, vcol=True)),
        layer('Dentin_Layer', dentin_f, tubules, simple('Dentin', '#ffffff', rough=0.55, vcol=True), target=34000),
        layer('Pulp', pulp_f, flat((0.50, 0.075, 0.095), 30, 0.18), mat('PulpTissue', rough=0.3, vcol=True, coat=0.3), target=16000),
    ]
    front = mc(lambda x, y, z: np.maximum(molar_sdf(x, y, z), y), (-.85, -.75, -1.55), (.85, .02, 1.1), STEP, 'Front_Half', smooth=4)
    decimate(front, 34000)
    paint_tooth(front, occ=True)
    objs.append(front)

    def around(x, y, z, zlo, zhi, wx, wy):
        qx = np.abs(x) - wx
        qy = np.abs(y) - wy
        qz = np.maximum(zlo - z, z - zhi)
        boxd = np.maximum(np.maximum(qx, qy), qz)
        boxd = smax(smax(qx, qz, 0.18), qy, 0.04)
        return np.maximum(half(x, y, z, boxd), -(molar_sdf(x, y, z) - 0.03))

    def pores(x, y, z):
        n = noise3(x, y, z, 34, 12) * noise3(x, y, z, 21, 13)
        return mixc((0.70, 0.52, 0.34), (0.38, 0.23, 0.14), ss(0.04, 0.22, n))

    top = lambda x: -0.40 + 0.05 * np.cos(x * 9)
    objs.append(layer('Support_Bone', lambda x, y, z: np.maximum(around(x, y, z, -1.66, -0.2, .86, .34), z - top(x)), pores,
                      simple('Bone', '#ffffff', rough=0.7, vcol=True), lo=(-1.0, -0.03, -1.75), hi=(1.0, .42, -0.2), step=0.014, target=20000))
    gumz = lambda x: -0.13 - 0.05 * np.cos(x * 7)
    objs.append(layer('Support_Gum', lambda x, y, z: np.maximum(np.maximum(around(x, y, z, -0.7, 0.1, .87, .35), z - gumz(x)), top(x) - z),
                      flat((0.56, 0.17, 0.20), 30, 0.1), simple('GingivaCut', '#ffffff', rough=0.36, vcol=True, coat=0.2),
                      lo=(-1.0, -0.03, -0.55), hi=(1.0, .42, 0.05), target=12000))
    return objs
