"""Hero molar morphology (lower first molar, two roots) plus shared tooth painting."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from lib import *
from create_materials import enamel, root

CEJ = -0.06

ENAMEL = (0.83, 0.79, 0.70)
ENAMEL_TIP = (0.80, 0.82, 0.82)
NECK = (0.76, 0.66, 0.48)
ROOT_C = (0.72, 0.64, 0.50)
ROOT_TIP = (0.62, 0.50, 0.37)


def cej_line(x, y):
    return CEJ + 0.055 * np.sin(np.arctan2(y, x) * 2 + 1.0) + 0.012 * np.sin(x * 17 + y * 11)


def occlusal(x, y):
    """Height field of the chewing surface: five cusps and branching grooves."""
    z = 0.66 + 0 * x
    for cx, cy, h, s in [(-.32, -.27, .22, .22), (.20, -.30, .19, .21), (-.29, .29, .25, .23),
                         (.29, .27, .22, .22), (.46, -.12, .12, .15)]:
        z = z + h * np.exp(-(((x - cx)**2 + (y - cy)**2) / (s * s)))
    g1 = y - 0.035 * np.sin(x * 8) - 0.01
    g2 = x + 0.05 + 0.03 * np.sin(y * 11)
    g3 = x - 0.27 - 0.25 * (y + 0.2)
    groove = lambda d, w: np.exp(-(d / w)**2)
    z = z - 0.085 * groove(g1, 0.035) * np.exp(-(x / 0.46)**6)
    z = z - 0.065 * groove(g2, 0.032) * np.exp(-(y / 0.40)**6)
    z = z - 0.045 * groove(g3, 0.028) * ((y < 0.05) * 1.0) * np.exp(-((y + .2) / .24)**4)
    z = z - 0.05 * np.exp(-((x + 0.04)**2 + y**2) / 0.006)
    return z


def crown_sdf(x, y, z, scale=1.0):
    # cervix -> height of contour -> converging occlusal table
    zz = [-0.6, -0.1, 0.12, 0.42, 0.66, 0.85, 1.2]
    a = PchipInterpolator(zz, [0.50, 0.535, 0.625, 0.685, 0.655, 0.57, 0.50])(np.clip(z, -0.6, 1.2)).astype(np.float32) * scale
    b = PchipInterpolator(zz, [0.44, 0.475, 0.565, 0.62, 0.575, 0.50, 0.44])(np.clip(z, -0.6, 1.2)).astype(np.float32) * scale
    a = a * (1 + 0.025 * np.sign(x) * y)
    # buccal developmental furrow
    b = b - 0.035 * np.exp(-((x + 0.05) / 0.07)**2) * (y < 0) * ss(0.0, 0.4, z)
    n = 2.7
    rn = (np.abs(x / a)**n + np.abs(y / b)**n)**(1 / n)
    radial = (rn - 1) * np.minimum(a, b)
    top = (z - occlusal(x, y)) * 0.75
    return smax(radial, top, 0.17)


def roots_sdf(x, y, z):
    mes = bez((-.22, 0, -.05), (-.34, 0, -.5), (-.46, -.02, -.95), (-.31, .05, -1.42), 24)
    dis = bez((.22, 0, -.05), (.33, .02, -.5), (.46, .04, -.9), (.45, .09, -1.30), 24)
    r1 = np.interp(np.linspace(0, 1, 25), [0, .3, .7, 1], [.285, .23, .14, .055])
    r2 = np.interp(np.linspace(0, 1, 25), [0, .3, .7, 1], [.275, .22, .135, .05])
    d = smin(sd_path(x, y, z, mes, r1, (0.85, 1.35)), sd_path(x, y, z, dis, r2, (0.85, 1.3)), 0.09)
    # longitudinal root concavity
    d = d + 0.02 * np.exp(-(y / 0.07)**2) * ss(-0.1, -0.5, z) * ss(-1.35, -1.0, z)
    trunk = sd_path(x, y, z, [(0, 0, 0.12), (0, 0, -.2)], [.40, .34], (1.3, 1.12))
    return smin(d, trunk, 0.14)


def molar_sdf(x, y, z):
    zc = cej_line(x, y)
    crown = smax(crown_sdf(x, y, z), (zc - 0.03 - z), 0.12)
    d = smin(crown, roots_sdf(x, y, z), 0.13)
    return d + 0.0022 * noise3(x, y, z, 26, 3) + 0.0035 * noise3(x, y, z, 9, 7)


def tooth_colors(x, y, z, cej=None, enamel_c=ENAMEL, root_c=ROOT_C, occ=True):
    zc = cej_line(x, y) if cej is None else cej
    col = mixc(NECK, enamel_c, ss(0.0, 0.32, z - zc))
    col = mixc(col, ENAMEL_TIP, ss(0.66, 0.98, z) * 0.75)
    below = mixc(root_c, ROOT_TIP, ss(-0.5, -1.4, z))
    col = np.where((z < zc)[:, None], mixc(NECK, below, ss(0.0, 0.28, zc - z)), col)
    if occ:
        depth = occlusal(x, y) - z
        g = np.exp(-((y - 0.035 * np.sin(x * 8)) / 0.022)**2) * np.exp(-(x / .42)**8) + \
            np.exp(-((x + .05 + .03 * np.sin(y * 11)) / 0.02)**2) * np.exp(-(y / .36)**8)
        col = mixc(col, (0.52, 0.36, 0.18), np.clip(g, 0, 1) * ss(0.16, 0.0, depth) * 0.5)
    col *= (1 + 0.035 * noise3(x, y, z, 11, 5) + 0.015 * noise3(x, y, z, 33, 9))[:, None]
    return col


def paint_tooth(o, **kw):
    """Paint and split into Enamel / Root material regions."""
    paint(o, lambda x, y, z: tooth_colors(x, y, z, **kw))
    o.data.materials.clear()
    o.data.materials.append(enamel())
    o.data.materials.append(root())
    c = coords(o)
    below = c[:, 2] < cej_line(c[:, 0], c[:, 1])
    for p in o.data.polygons:
        p.material_index = 1 if all(below[v] for v in p.vertices) else 0
    return o


def build(step=0.0105, name='Molar', target=60000):
    o = mc(molar_sdf, (-0.85, -0.75, -1.55), (0.85, 0.75, 1.1), step, name, smooth=6)
    decimate(o, 240000 if target >= 60000 else target)
    return o
