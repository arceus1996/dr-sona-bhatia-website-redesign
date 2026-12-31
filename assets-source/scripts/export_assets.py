"""glTF export. Run optimize_assets.mjs afterwards for Meshopt + KTX2."""
import os
import bpy
from lib import RAW


def export_glb(name, tier):
    bpy.ops.export_scene.gltf(filepath=os.path.join(RAW, tier, name + '.glb'), export_format='GLB',
                              export_apply=True, export_yup=True, export_cameras=False, export_lights=False,
                              use_visible=False, export_image_format='AUTO')
