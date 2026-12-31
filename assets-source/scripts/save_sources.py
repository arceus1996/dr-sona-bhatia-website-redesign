"""Save editable models without re-exporting runtime assets or replacing posters."""
import build_all as build
import os
import bpy
class Saved(Exception): pass
def stop(*args,**kwargs): raise Saved()
build.export_glb = stop
# Use the same original baked tooth maps.
def baked(high,low,size):
    maps={}
    for suffix in ['basecolor','normal','orm']:
        im=bpy.data.images.load(os.path.join(build.SRC,'textures','molar_'+suffix+'.png'))
        if suffix!='basecolor': im.colorspace_settings.name='Non-Color'
        im.pack()
        maps[suffix]=im
    return maps
for name,fn in build.ALL.items():
    if name in ('environments','molar'): continue
    try: fn()
    except Saved: pass
build.bake_textures.bake=baked
try: build.molar()
except Saved: pass
