"""Upper + lower dental arches with individually addressable teeth, soft gingiva,
plus the whitening tray that follows the same arch curve."""
import math
import numpy as np
import bpy
from lib import *
from create_materials import enamel, simple

# kind, mesiodistal width, crown height (midline -> molar)
UPPER = [('incisor', .44, .50), ('incisor', .34, .44), ('canine', .39, .52), ('premolar', .35, .42),
         ('premolar', .34, .40), ('molar', .52, .38), ('molar', .47, .35)]
LOWER = [('incisor', .29, .44), ('incisor', .31, .45), ('canine', .35, .50), ('premolar', .35, .42),
         ('premolar', .36, .40), ('molar', .55, .37), ('molar', .50, .34)]


def tooth_sdf(kind, w, h):
    zz = [-.3, 0, h * .45, h * .8, h + .2]
    if kind == 'incisor':
        aa, bb = [.30, .36, .45, .50, .50], [.11, .145, .11, .065, .05]
    elif kind == 'canine':
        aa, bb = [.32, .37, .50, .44, .30], [.14, .17, .15, .10, .07]
    elif kind == 'premolar':
        aa, bb = [.30, .36, .49, .47, .40], [.15, .18, .215, .19, .15]
    else:
        aa, bb = [.34, .42, .50, .48, .42], [.18, .21, .255, .23, .18]

    def top(x, y):
        if kind == 'incisor':
            return h - 0.02 * (x / w)**2 + 0 * y
        if kind == 'canine':
            return h + 0.02 - np.abs(x) * 0.55 * (np.abs(x) / (np.abs(x) + .05))
        cy = 0.11 if kind == 'premolar' else 0.13
        cx = 0.0 if kind == 'premolar' else w * 0.23
        z = h - 0.085 + 0 * x
        for sx in ([0] if kind == 'premolar' else [-1, 1]):
            for sy in (-1, 1):
                z = z + 0.10 * np.exp(-(((x - sx * cx)**2 + (y - sy * cy)**2) / 0.010))
        return z

    def f(x, y, z):
        a = np.interp(z, zz, aa).astype(np.float32) * w
        b = np.interp(z, zz, bb).astype(np.float32)
        yy = y + 0.035 * np.sin(np.clip(z / h, 0, 1) * math.pi) * (1 if kind in ('incisor', 'canine') else 0)
        n = 2.6
        rad = ((np.abs(x / a)**n + np.abs(yy / b)**n)**(1 / n) - 1) * np.minimum(a, b)
        crown = smax(rad, z - top(x, yy), 0.055)
        crown = smax(crown, -z, 0.03)
        root = sd_path(x, y, z, [(0, 0, .06), (0, 0, -.10), (0, .01, -.21)], [w * .30, w * .18, .025])
        return smin(crown, root, 0.07)
    return f


def make_tooth(kind, w, h, name, target=3200, step=0.0085, bright=1.0):
    o = mc(tooth_sdf(kind, w, h), (-w * .6, -.32, -.30), (w * .6, .32, h + .16), step, name, smooth=4)
    decimate(o, target)

    def col(x, y, z):
        c = mixc((0.72, 0.60, 0.40), (0.83, 0.79, 0.69), ss(0.0, h * .45, z))
        c = mixc(c, (0.76, 0.79, 0.80), ss(h * .7, h, z) * 0.7)
        c = np.where((z < -0.02)[:, None], np.array((0.66, 0.50, 0.33), np.float32), c)
        return c * (bright * (1 + 0.025 * noise3(x, y, z, 24, 2)))[:, None]
    paint(o, col)
    return assign(o, enamel())


def arch_curve(width, depth):
    xs = np.linspace(0, width * 1.25, 800)
    ys = -depth + depth * 1.9 * (xs / width)**2.2 / 1.0
    s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(xs), np.diff(ys)))])

    def at(dist):
        sign = -1 if dist < 0 else 1
        d = abs(dist)
        x, y = np.interp(d, s, xs), np.interp(d, s, ys)
        dx = np.interp(d + .01, s, xs) - np.interp(max(d - .01, 0), s, xs)
        dy = np.interp(d + .01, s, ys) - np.interp(max(d - .01, 0), s, ys)
        return float(sign * x), float(y), math.atan2(dy * sign, dx)
    return at


def layout(spec):
    out, run = [], 0.012
    for kind, w, h in spec:
        out.append((kind, w, h, run + w / 2))
        run += w + 0.006
    return out, run


def gum(name, at, spec, total, z_occ, down, mat):
    items, _ = layout(spec)
    bounds = [0.0] + [s + w / 2 for _, w, _, s in items]
    heights = [h for _, _, h, _ in items]
    centers = [s for *_, s in items]
    N, verts, faces = 360, [], []
    prof = [(-.17, -.34), (-.215, -.19), (-.185, -.07), (-.135, -.005), (-.07, -.035), (0, -.05),
            (.07, -.035), (.135, -.005), (.185, -.07), (.215, -.19), (.17, -.34), (0, -.40)]
    M = len(prof)
    L = total + 0.04
    for i in range(N):
        s = -L + 2 * L * i / (N - 1)
        x, y, th = at(s)
        a = abs(s)
        h = float(np.interp(a, centers, heights))
        d = min(abs(a - b) for b in bounds)
        papilla = 0.13 * math.exp(-(d / 0.085)**2)
        cap = min(1.0, (L - a) / 0.14 + 0.05)
        cap = math.sqrt(max(cap, 0.05))
        wid = float(np.interp(a, [0, 1, 2, L], [.92, .98, 1.3, 1.3]))
        nx, ny = -math.sin(th), math.cos(th)
        for k, (n, zr) in enumerate(prof):
            m = max(0, 1 + (zr + 0.0) / 0.12) if zr > -0.12 else 0
            # margin sits just above the cervix; papillae rise between teeth
            zz = z_occ - down * (h - 0.035) - down * (-zr * cap) + down * papilla * m
            verts.append((x + nx * n * wid * cap, y + ny * n * wid * cap, zz))
    for i in range(N - 1):
        for k in range(M):
            a0, a1 = i * M + k, i * M + (k + 1) % M
            faces.append((a0, a1, a1 + M, a0 + M))
    faces.append(tuple(range(M)))
    faces.append(tuple((N - 1) * M + k for k in range(M)))
    o = obj_from(name, verts, faces)
    m = o.modifiers.new('s', 'SUBSURF')
    m.levels = 1
    apply_mods(o)
    return assign(o, mat)


def build(target=3400):
    pink = simple('Gingiva', '#c9767f', rough=0.33, noise_scale=26, noise_rough=0.08, bump=0.12, coat=0.25)
    objs, cache = [], {}
    for prefix, spec, width, depth, z_occ, down, gname in (
            ('U', UPPER, 1.62, 1.05, 0.10, -1, 'Gum_Upper'),
            ('L', LOWER, 1.50, 0.93, -0.10, 1, 'Gum_Lower')):
        at = arch_curve(width, depth)
        items, total = layout(spec)
        for side in (-1, 1):
            for i, (kind, w, h, s) in enumerate(items):
                name = f'Tooth_{prefix}{"R" if side < 0 else "L"}{i + 1}'
                key = (kind, w, h)
                if key not in cache:
                    cache[key] = make_tooth(kind, w, h, '_proto', target)
                    bpy.context.scene.collection.objects.unlink(cache[key])
                me = cache[key].data.copy()
                o = bpy.data.objects.new(name, me)
                bpy.context.scene.collection.objects.link(o)
                x, y, th = at(side * s)
                # geometry: cervix z=0, crown +z. Upper teeth are flipped about X.
                if down < 0:
                    for v in me.vertices:
                        v.co.z = -v.co.z
                    me.flip_normals()
                for v in me.vertices:
                    c, sn = math.cos(th), math.sin(th)
                    vx, vy = v.co.x, v.co.y
                    v.co.x, v.co.y = vx * c - vy * sn, vx * sn + vy * c
                o.location = (x, y, z_occ - down * h)
                objs.append(o)
        objs.append(gum(gname, at, spec, total, z_occ, down, pink))
    return objs


def tray():
    """Thin clear whitening tray following the upper arch."""
    at = arch_curve(1.62, 1.05)
    _, total = layout(UPPER)
    prof = [(-.27, .30), (-.29, .0), (-.24, -.09), (0, -.12), (.24, -.09), (.29, .0), (.27, .30),
            (.245, .30), (.255, .01), (.21, -.055), (0, -.075), (-.21, -.055), (-.255, .01), (-.245, .30)]
    N, M, verts, faces = 180, len(prof), [], []
    for i in range(N):
        s = -total - .05 + 2 * (total + .05) * i / (N - 1)
        x, y, th = at(s)
        nx, ny = -math.sin(th), math.cos(th)
        wid = float(np.interp(abs(s), [0, 1, 2, 3.2], [.8, .9, 1.12, 1.12]))
        for n, z in prof:
            verts.append((x + nx * n * wid, y + ny * n * wid, z))
    for i in range(N - 1):
        for k in range(M):
            a, b = i * M + k, i * M + (k + 1) % M
            faces.append((a, b, b + M, a + M))
    faces.append(tuple(range(M)))
    faces.append(tuple((N - 1) * M + k for k in range(M)))
    o = obj_from('Whitening_Tray', verts, faces)
    return assign(o, simple('TrayResin', '#f3e4e4', rough=0.08, coat=1, trans=0.92, alpha=0.45))
