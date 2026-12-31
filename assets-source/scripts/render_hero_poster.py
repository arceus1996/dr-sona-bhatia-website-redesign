"""Re-render only the hero poster from the saved, baked hero-molar.blend."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from lib import *
from render_fallbacks import studio, setup, camera, render, pose
bpy.ops.wm.open_mainfile(filepath=os.path.join(SRC, 'blender', 'hero-molar.blend'))
studio(); setup((1200, 1200), 48); camera()
pose([bpy.data.objects['Molar']], 18, 28)
render(os.path.join(PUB, 'posters', 'molar.webp'))
