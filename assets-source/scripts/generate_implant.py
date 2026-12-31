"""Implant assembly: threaded fixture, abutment, retaining screw and ceramic crown.
All parts share one origin so the web can explode / reassemble them along Z."""
import math
import numpy as np
from lib import *
from create_materials import titanium, ceramic, simple
from generate_molar import crown_sdf

PITCH = 0.105


def hexr(t, r):
    a = (t % (math.pi / 3)) - math.pi / 6
    return r * math.cos(math.pi / 6) / math.cos(a)


def fixture():
    def core(z):
        return float(np.interp(z, [-1.5, -1.45, -1.3, -0.9, -0.2, 0], [0.02, 0.11, 0.17, 0.215, 0.255, 0.275]))
    prof = [(0.02, -1.5)] + [(core(z), z) for z in np.linspace(-1.47, -0.02, 300)]
    prof += [(0.272, -0.004), (0.262, 0.004), (0.175, 0.004), (0.155, -0.012), (0.152, -0.30), (0.001, -0.31)]

    def mod(t, z, r):
        if r < 0.18 and z > -0.32:
            return hexr(t, r) if r > 0.01 else r
        if -1.44 < z < -0.24:
            ph = ((z / PITCH) - t / (2 * math.pi)) % 1.0
            tri = max(0.0, 1 - abs(ph - 0.5) / 0.36)
            r = r + min(1.0, tri * 1.35) * 0.062 * min(1, (z + 1.45) / 0.12) * min(1, (-0.23 - z) / 0.08)
        elif -0.21 < z < -0.04:
            r += 0.0055 * math.sin(z * 260)  # collar micro-grooves
        if z < -1.08:
            r *= 1 - 0.3 * max(0.0, math.cos(3 * t))**10 * min(1, (-1.08 - z) / 0.2)
        return r
    return assign(lathe('Implant_Fixture', prof, seg=128, mod=mod, cap=False), titanium())


def abutment():
    prof = [(0.001, -0.27), (0.12, -0.27), (0.142, -0.25), (0.142, 0.0), (0.20, 0.012), (0.222, 0.03),
            (0.285, 0.17), (0.296, 0.20), (0.290, 0.222), (0.255, 0.228), (0.222, 0.245), (0.21, 0.28),
            (0.168, 0.56), (0.155, 0.585), (0.13, 0.595), (0.078, 0.595), (0.07, 0.575), (0.068, 0.30), (0.001, 0.29)]

    def mod(t, z, r):
        if z < -0.01 and r > 0.01:
            return hexr(t, r)
        if 0.27 < z < 0.57 and r > 0.1:  # anti-rotation flat
            return min(r, (r * 0.82) / max(math.cos(t - 4.71), 0.82))
        return r
    return assign(lathe('Implant_Abutment', prof, seg=96, mod=mod, cap=False), titanium())


def screw():
    prof = [(0.001, -0.66), (0.038, -0.65)] + [(0.045, z) for z in np.linspace(-0.63, -0.36, 80)]
    prof += [(0.038, -0.34), (0.038, 0.40), (0.062, 0.43), (0.064, 0.52), (0.055, 0.535), (0.03, 0.535), (0.028, 0.49), (0.001, 0.485)]

    def mod(t, z, r):
        if -0.63 <= z <= -0.36:
            ph = ((z / 0.04) - t / (2 * math.pi)) % 1.0
            return r + max(0, 1 - abs(ph - .5) * 2.4) * 0.014
        if 0.48 < z and 0.01 < r < 0.035:
            return hexr(t, r)
        return r
    return assign(lathe('Implant_RetainingScrew', prof, seg=48, mod=mod, cap=False), titanium())


def crown():
    def outer(x, y, z):
        return crown_sdf(x * 1.28, y * 1.28, (z - 0.33) * 1.2 + 0.06) / 1.25

    def cavity(x, y, z):
        r = np.sqrt(x * x + y * y)
        rr = np.interp(z, [0.0, 0.22, 0.28, 0.56, 0.62, 0.70], [0.30, 0.268, 0.228, 0.185, 0.14, 0.0]).astype(np.float32)
        return smax(r - rr, z - 0.63, 0.04)

    def sdf(x, y, z):
        return smax(smax(outer(x, y, z), 0.232 - z, 0.025), -cavity(x, y, z), 0.015)
    o = mc(sdf, (-0.62, -0.58, 0.18), (0.62, 0.58, 1.15), 0.0095, 'Implant_Crown', smooth=5)
    decimate(o, 42000)

    def col(x, y, z):
        c = mixc((0.78, 0.68, 0.52), (0.84, 0.81, 0.74), ss(0.26, 0.55, z))
        c = mixc(c, (0.80, 0.83, 0.84), ss(0.8, 1.1, z) * 0.7)
        inside = cavity(x, y, z) < 0.03
        return np.where(inside[:, None], np.array((0.72, 0.56, 0.46), np.float32), c)
    paint(o, col)
    return assign(o, ceramic())


def build():
    return [fixture(), abutment(), screw(), crown()]
