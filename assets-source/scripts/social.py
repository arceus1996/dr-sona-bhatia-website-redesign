"""Social preview composed from the Blender backdrop and molar renders."""
import os
from PIL import Image, ImageDraw, ImageFont
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
p = lambda *a: os.path.join(root, *a)
bg = Image.open(p('public/images/studio-burgundy.webp')).convert('RGB').resize((1200, 750)).crop((0, 60, 1200, 690))
m = Image.open(p('public/posters/molar.webp')).convert('RGBA').resize((700, 700))
bg.paste(m, (560, -30), m)
d = ImageDraw.Draw(bg)
f = lambda n, s: ImageFont.truetype(p(f'assets-source/fonts/is-{n}.ttf'), s)
d.text((80, 170), 'Dentistry with', font=f('normal', 92), fill='#FFF7E9')
d.text((80, 265), 'a personal touch.', font=f('italic', 92), fill='#FFF7E9')
d.text((82, 430), 'Dr. Sona Bhatia  ·  Dental Surgeon, Mumbai', font=f('normal', 34), fill='#F6C8C6')
bg.save(p('public/images/social.jpg'), quality=88)
