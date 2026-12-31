"""Regenerate every asset:  python3 assets-source/scripts/build_all.py [names...]
Per asset: build -> save .blend -> export desktop/mobile/low GLB -> render poster."""
import os, sys, time, math, shutil
sys.path.insert(0, os.path.dirname(__file__))
from fontTools.ttLib import TTFont
import bpy
from lib import *
import generate_molar, generate_implant, generate_arch, generate_anatomy, generate_crown
import generate_instruments, generate_chair, generate_monogram, generate_environment
from generate_lods import lods
from export_assets import export_glb
from render_fallbacks import studio, setup, camera, render, pose, unpose
import bake_textures


def fonts():
    d = os.path.join(SRC, 'fonts')
    os.makedirs(d, exist_ok=True)
    for n in ('normal', 'italic'):
        f = TTFont(os.path.join(ROOT, f'node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-{n}.woff2'))
        f.flavor = None
        f.save(os.path.join(d, f'is-{n}.ttf'))


def finish(name, blend, pitch=0, yaw=0, size=900, el=0, world=None, fill=0.84, cam_dist=None, exposure=0.0, samples=32, soft=False):
    """Save source, export LODs, render the poster with the runtime camera."""
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, 'blender', blend + '.blend'))
    export_glb(name, 'desktop')
    studio(**({'world': world} if world else {}))
    if soft:  # flat glossy faces: keep hard rectangular reflections off them
        for o in bpy.context.scene.collection.objects:
            if o.name in ('_key', '_fill', '_rim'):
                o.visible_glossy = False
    setup((size, size), samples, exposure=exposure)
    camera(fill=fill, el=el, dist=cam_dist)
    top = [o for o in meshes() if o.parent is None]
    p = pose(top, pitch, yaw)
    render(os.path.join(PUB, 'posters', name + '.webp'))
    unpose(p)
    for o in [o for o in bpy.context.scene.collection.objects if o.name.startswith('_')]:
        bpy.data.objects.remove(o)
    lods(name)


def molar():
    clear()
    high = generate_molar.build(step=0.0095, name='HighMolar', target=400000)
    generate_molar.paint_tooth(high)
    normalize(2.0)
    low = high.copy()
    low.data = high.data.copy()
    low.name = 'Molar'
    bpy.context.scene.collection.objects.link(low)
    decimate(low, 46000)
    bake_textures.smart_uv(low)
    maps = bake_textures.bake(high, low, 1024)
    bpy.data.objects.remove(high)
    low.data.materials.clear()
    low.data.materials.append(bake_textures.textured_material(maps))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, 'blender', 'hero-molar.blend'))
    export_glb('molar', 'desktop')
    studio()
    setup((1200, 1200), 48)
    cam = camera()
    p = pose([low], 18, 28)
    render(os.path.join(PUB, 'posters', 'molar.webp'))
    unpose(p)
    setup((600, 600), 24)
    for i, (pi, ya) in enumerate(((0, 0), (0, 90), (0, 180), (65, 0))):
        p = pose([low], pi, ya)
        render(os.path.join(SRC, 'previews', f'molar_angle{i}.webp'))
        unpose(p)
    for o in [o for o in bpy.context.scene.collection.objects if o.name.startswith('_')]:
        bpy.data.objects.remove(o)
    decimate(low, 16000)
    for m in maps.values():
        m.scale(512, 512); m.pack()
    export_glb('molar', 'mobile')
    decimate(low, 5200)
    for m in maps.values():
        m.scale(256, 256); m.pack()
    export_glb('molar', 'low')


def implant():
    clear(); generate_implant.build(); normalize(2.3)
    finish('implant', 'implant-assembly', pitch=8, yaw=20, cam_dist=None, fill=0.74)


def arch():
    clear(); generate_arch.build(); normalize(width=2.3)
    finish('arch', 'dental-arch', pitch=14, yaw=-22, fill=0.8)


def anatomy():
    clear(); generate_anatomy.build(); normalize(2.1)
    front = bpy.data.objects['Front_Half']
    front.hide_render = True
    finish('anatomy', 'anatomical-tooth', pitch=4, yaw=0)


def crown():
    clear(); prep, c = generate_crown.build_crown(); normalize(1.7)
    prep.location.z = -0.18
    c.location.z = -0.18 + 0.36  # node offset: the web seats it by -0.36
    finish('crown', 'ceramic-crown', pitch=10, yaw=28)


def bridge():
    clear(); generate_crown.build_bridge()
    normalize(width=2.1)
    bpy.data.objects['Bridge_Unit'].location.z = 0.32
    finish('bridge', 'ceramic-bridge', pitch=14, yaw=-18)


def restorative():
    clear(); body, inlay = generate_crown.build_restorative(); normalize(1.75)
    body.location.z = -0.14
    inlay.location.z = -0.14 + 0.35
    finish('restorative', 'restorative-inlay', pitch=30, yaw=20)


def pediatric():
    clear(); generate_crown.build_pediatric(); normalize(1.8)
    finish('pediatric', 'pediatric-tooth', pitch=14, yaw=24, world=(0.5, 0.38, 0.32), exposure=-0.15)


def mirror():
    clear(); generate_instruments.build_mirror(); normalize(2.3)
    finish('mirror', 'dental-mirror', yaw=-12, pitch=4)


def instruments():
    clear(); generate_instruments.build_set(); normalize(2.1)
    finish('instruments', 'dental-instruments', pitch=6, yaw=-8)


def shade():
    clear(); generate_crown.build_shade_guide(); normalize(width=2.4)
    finish('shade', 'shade-guide', pitch=4)


def tray():
    clear(); generate_arch.tray(); normalize(width=2.0)
    finish('tray', 'whitening-tray', pitch=42, yaw=14, size=700)


def chair():
    clear(); generate_chair.build()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, 'blender', 'dental-chair.blend'))
    export_glb('chair', 'desktop')
    studio(world=(0.55, 0.36, 0.34))
    setup((1200, 900), 40, exposure=-0.25)
    camera(dist=7.2, az=32, el=17, look=(0, 0, 0))
    render(os.path.join(PUB, 'posters', 'chair.webp'))
    for o in [o for o in bpy.context.scene.collection.objects if o.name.startswith('_')]:
        bpy.data.objects.remove(o)
    lods('chair', 0.6, 0.35)


def monogram():
    generate_monogram.write_svgs()
    clear(); generate_monogram.build()
    for o in [o for o in bpy.context.scene.collection.objects if o.name.startswith('_')]:
        bpy.data.objects.remove(o)
    finish('monogram', 'brand-monogram', yaw=-18, pitch=6, fill=0.8, soft=True)


ALL = dict(molar=molar, implant=implant, arch=arch, anatomy=anatomy, crown=crown, bridge=bridge,
           restorative=restorative, pediatric=pediatric, mirror=mirror, instruments=instruments,
           shade=shade, tray=tray, chair=chair, monogram=monogram, environments=generate_environment.build)

if __name__ == '__main__':
    os.makedirs(os.path.join(ROOT, 'src', 'components'), exist_ok=True)
    fonts()
    for n in (sys.argv[1:] or list(ALL)):
        t = time.time()
        try:
            ALL[n]()
            print(f'[ok] {n} {time.time() - t:.0f}s', flush=True)
        except Exception as e:
            import traceback
            traceback.print_exc()
            print(f'[FAIL] {n}: {e}', flush=True)
