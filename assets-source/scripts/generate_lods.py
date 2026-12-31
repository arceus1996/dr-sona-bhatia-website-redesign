"""Decimated levels of detail for every mesh in the current scene."""
from lib import *
from export_assets import export_glb


def lods(name, mobile=0.36, low=0.14):
    base = {o.name: tris(o) for o in meshes()}
    for tier, ratio in (('mobile', mobile), ('low', low)):
        for o in meshes():
            target = max(400, int(base[o.name] * ratio))
            decimate(o, target)
        export_glb(name, tier)
