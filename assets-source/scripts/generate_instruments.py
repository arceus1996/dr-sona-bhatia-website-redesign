"""Dental mirror and the matched instrument set (rounded, non-threatening tips)."""
import math
import numpy as np
from lib import *
from create_materials import steel, simple, mat


def handle(name, z0=-1.6, z1=0.35, r=0.078):
    """Machined handle with diamond-knurled grip and turned rings."""
    zs = np.linspace(z0, z1, 420)
    prof = [(0.001, z0 - 0.012)] + [(float(np.interp(z, [z0, z0 + .05, z0 + .2, -1.0, -.1, 0.1, z1], [r * .55, r * .8, r * .72, r, r, r * .62, r * .42])), float(z)) for z in zs] + [(0.001, z1 + 0.005)]

    def mod(t, z, rr):
        if -0.98 < z < -0.14:
            k = abs(math.sin((z * 55) + t * 11)) * abs(math.sin((z * 55) - t * 11))
            return rr + 0.008 * (k - 0.3)
        for g in (-1.06, -1.1, -0.06, -0.02, -1.45):
            if abs(z - g) < 0.009:
                return rr - 0.008
        return rr
    return assign(lathe(name, prof, seg=88, mod=mod, cap=False), steel())


def build_mirror(prefix='Mirror'):
    h = handle(prefix + '_Handle')
    neck_pts = [(0, 0, .33), (0, 0, .62), (0, 0, .80), (.03, 0, .94), (.10, 0, 1.08), (.17, 0, 1.19)]
    neck = assign(tube(prefix + '_Neck', neck_pts, [.033, .03, .028, .027, .027, .027]), steel())
    # head: bevelled rim lathed around its own axis, tilted toward the viewer
    rim = assign(lathe(prefix + '_Ring', [(0.001, -0.055), (0.30, -0.045), (0.355, -0.02), (0.362, 0.01), (0.345, 0.035),
                                          (0.318, 0.035), (0.312, 0.018), (0.001, 0.018)], seg=96, cap=False), steel())
    glass = assign(lathe(prefix + '_Glass', [(0.313, 0.02), (0.30, 0.023), (0.001, 0.023)], seg=96, cap=False),
                   mat('MirrorGlass', '#f4eeee', rough=0.015, metal=1))
    for o in (rim, glass):
        o.rotation_euler = (math.radians(90), math.radians(38), 0)
        o.location = (0.37, 0, 1.45)
    return [h, neck, rim, glass]


def explorer():
    h = handle('Explorer_Handle')
    pts = [(0, 0, .33), (0, 0, .75), (.01, 0, .92), (.06, 0, 1.06), (.16, 0, 1.14), (.25, 0, 1.11), (.28, 0, 1.03)]
    tip = assign(tube('Explorer_Tip', pts, [.032, .024, .02, .017, .014, .011, .008], seg=14), steel())
    return [h, tip]


def scaler():
    h = handle('Scaler_Handle')
    pts = [(0, 0, .33), (0, 0, .8), (-.03, 0, .98), (-.11, 0, 1.09), (-.14, 0, 1.2), (-.11, 0, 1.3), (-.05, 0, 1.34)]
    tip = assign(tube('Scaler_Tip', pts, [.032, .023, .021, .022, .024, .022, .012], seg=14, squash=0.55), steel())
    return [h, tip]


def tweezers():
    out = []
    for s, name in ((-1, 'Tweezer_A'), (1, 'Tweezer_B')):
        pts = [(s * .012, 0, -1.6), (s * .06, 0, -1.3), (s * .115, 0, -.6), (s * .10, 0, 0), (s * .065, 0, .55), (s * .03, 0, .95), (s * .022, .06, 1.16), (s * .018, .12, 1.3)]
        out.append(assign(tube(name, pts, [.045, .05, .05, .045, .032, .022, .016, .012], seg=16, squash=1.7), steel()))
    return out


def handpiece():
    body = lathe('Handpiece_Body', [(0.001, -1.5), (.11, -1.49), (.115, -1.2), (.13, -1.15), (.13, -.95), (.11, -.9), (.105, .25), (.08, .62), (.07, .75), (.001, .76)],
                 seg=64, mod=lambda t, z, r: r - 0.006 if (-.6 < z < 0 and math.sin(z * 90) > .6) else r, cap=False)
    assign(body, steel())
    head = assign(lathe('Handpiece_Head', [(0.001, -.14), (.09, -.13), (.115, -.09), (.115, .09), (.09, .13), (.001, .14)], seg=48, cap=False), steel())
    head.rotation_euler = (math.radians(90), 0, 0)
    head.location = (0.02, 0, 0.84)
    cap = assign(lathe('Handpiece_Cap', [(0.001, 0), (.06, 0), (.06, .03), (.001, .035)], seg=32, cap=False), simple('ChampagneCap', '#e5c79b', rough=0.25, metal=1))
    cap.rotation_euler = (math.radians(90), 0, 0)
    cap.location = (0.02, -0.14, 0.84)
    return [body, head, cap]


def build_set():
    """Fanned, tips-up composition."""
    groups = [(build_mirror('SetMirror'), -0.95, -16), (explorer(), -0.45, -8), (handpiece(), 0.08, 0),
              (scaler(), 0.58, 8), (tweezers(), 1.05, 16)]
    out = []
    for i, (objs, x, ang) in enumerate(groups):
        for o in objs:
            apply_transform(o)
            for v in o.data.vertices:
                c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
                vx, vz = v.co.x, v.co.z
                v.co.x, v.co.z = vx * c + vz * s + x, -vx * s + vz * c + (0.18 if i == 2 else 0) - abs(x) * 0.12
                v.co.y += (i % 2) * 0.16
        out += objs
    return out
