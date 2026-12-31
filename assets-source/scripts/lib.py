"""Shared helpers for the Blender asset pipeline (Blender 4.2 / bpy).
Teeth are authored as signed-distance fields and meshed with marching cubes;
metal parts are authored as lathed / swept meshes with their own UVs."""
import os, math
import numpy as np
import bpy, bmesh
from mathutils import Vector
from skimage import measure

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'assets-source')
PUB = os.path.join(ROOT, 'public')
RAW = os.path.join(SRC, 'export-raw')
for d in ['blender', 'textures', 'renders', 'previews', 'export-raw/desktop', 'export-raw/mobile', 'export-raw/low']:
    os.makedirs(os.path.join(SRC, d), exist_ok=True)
for d in ['posters', 'environments', 'images']:
    os.makedirs(os.path.join(PUB, d), exist_ok=True)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------------------------------------------------------------- SDF
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def sd_ellipsoid(x, y, z, c, r):
    px, py, pz = (x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]
    return (np.sqrt(px * px + py * py + pz * pz) - 1) * min(r)


def sd_path(x, y, z, pts, radii, squash=(1, 1)):
    """Tapered capsule chain. squash scales the cross-section in x / y."""
    d = np.full(x.shape, 1e3, dtype=np.float32)
    for i in range(len(pts) - 1):
        a, b = np.array(pts[i], np.float32), np.array(pts[i + 1], np.float32)
        ab = b - a
        t = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / float(ab @ ab), 0, 1)
        qx = (x - a[0] - ab[0] * t) / squash[0]
        qy = (y - a[1] - ab[1] * t) / squash[1]
        qz = z - a[2] - ab[2] * t
        r = radii[i] + (radii[i + 1] - radii[i]) * t
        di = (np.sqrt(qx * qx + qy * qy + qz * qz) - r) * min(1, *squash)
        d = di if i == 0 else smin(d, di, 0.012 if len(pts) > 8 else 0.001)
    return d


def bez(p0, p1, p2, p3, n=8):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append(tuple(u**3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t**3 * p3[k] for k in range(3)))
    return out


def noise3(x, y, z, f, seed=0):
    """Cheap smooth value-like noise from summed sines; deterministic."""
    rng = np.random.default_rng(seed)
    out = np.zeros(x.shape, np.float32)
    for _ in range(5):
        d = rng.normal(size=3)
        d /= np.linalg.norm(d)
        ph = rng.uniform(0, 6.28)
        out += np.sin((x * d[0] + y * d[1] + z * d[2]) * f * rng.uniform(0.7, 1.4) + ph).astype(np.float32)
    return out / 5


def mc(sdf, lo, hi, step, name, smooth=8):
    xs = [np.arange(lo[i], hi[i] + step, step, dtype=np.float32) for i in range(3)]
    X, Y, Z = np.meshgrid(*xs, indexing='ij')
    V = sdf(X, Y, Z).astype(np.float32)
    verts, faces, _, _ = measure.marching_cubes(V, 0.0, spacing=(step,) * 3)
    verts += np.array(lo, np.float32)
    # Taubin smoothing removes voxel stair-stepping without shrinking
    e = np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    deg = np.bincount(e[:, 0], minlength=len(verts)) + np.bincount(e[:, 1], minlength=len(verts))
    for i in range(smooth * 2):
        acc = np.zeros_like(verts)
        for k in range(3):
            acc[:, k] = np.bincount(e[:, 0], verts[e[:, 1], k], len(verts)) + np.bincount(e[:, 1], verts[e[:, 0], k], len(verts))
        lap = acc / np.maximum(deg, 1)[:, None] - verts
        verts = verts + (0.5 if i % 2 == 0 else -0.52) * lap
    return obj_from(name, verts, faces)


def obj_from(name, verts, faces, uvs=None, flat_normals=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(int(i) for i in f) for f in faces])
    me.update()
    if uvs is not None:
        layer = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li, vi in zip(poly.loop_indices, poly.vertices):
                layer.data[li].uv = uvs[li] if len(uvs) == len(me.loops) else uvs[vi]
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = not flat_normals
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def apply_mods(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    return o


def tris(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)


def decimate(o, target):
    n = tris(o)
    if n > target:
        m = o.modifiers.new('dec', 'DECIMATE')
        m.ratio = target / n
        apply_mods(o)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def coords(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def paint(o, fn):
    """fn(x,y,z) -> (n,3) linear RGB written to the 'Col' point attribute."""
    c = coords(o)
    rgb = fn(c[:, 0], c[:, 1], c[:, 2])
    rgba = np.ones((len(c), 4), np.float32)
    rgba[:, :3] = rgb
    at = o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', rgba.ravel())
    o.data.color_attributes.active_color = at


def mixc(a, b, t):
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32)
    t = np.clip(t, 0, 1)[:, None]
    return a * (1 - t) + b * t


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def srgb(h):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


def assign(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


# ---------------------------------------------------------------- swept meshes
def lathe(name, profile, seg=96, mod=None, cap=True):
    """profile: list of (r, z). mod(theta, z, r) -> r. UVs are cylindrical."""
    n = len(profile)
    verts, faces, uvs = [], [], []
    for i, (r, z) in enumerate(profile):
        for s in range(seg):
            t = 2 * math.pi * s / seg
            rr = mod(t, z, r) if mod else r
            verts.append((rr * math.cos(t), rr * math.sin(t), z))
    for i in range(n - 1):
        for s in range(seg):
            a, b = i * seg + s, i * seg + (s + 1) % seg
            faces.append((a, b, b + seg, a + seg))
            u0, u1, v0, v1 = s / seg, (s + 1) / seg, i / (n - 1), (i + 1) / (n - 1)
            uvs += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    if cap:
        for ring, flip in ((0, True), (n - 1, False)):
            idx = [ring * seg + s for s in range(seg)]
            faces.append(tuple(reversed(idx)) if flip else tuple(idx))
            uvs += [(0.5, 0.5)] * seg
    return obj_from(name, verts, faces, uvs)


def tube(name, pts, radii, seg=20, squash=1.0):
    pts = [Vector(p) for p in pts]
    n = len(pts)
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * n
    verts, faces, uvs = [], [], []
    up = Vector((0, 1, 0))
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        a = up.cross(t)
        if a.length < 1e-3:
            a = Vector((1, 0, 0)).cross(t)
        a.normalize()
        b = t.cross(a)
        for s in range(seg):
            th = 2 * math.pi * s / seg
            verts.append(p + a * math.cos(th) * radii[i] + b * math.sin(th) * radii[i] * squash)
    for i in range(n - 1):
        for s in range(seg):
            x, y = i * seg + s, i * seg + (s + 1) % seg
            faces.append((x, y, y + seg, x + seg))
            uvs += [(s / seg, i / n), ((s + 1) / seg, i / n), ((s + 1) / seg, (i + 1) / n), (s / seg, (i + 1) / n)]
    for ring in (0, n - 1):
        faces.append(tuple(ring * seg + s for s in range(seg)))
        uvs += [(0.5, 0.5)] * seg
    return obj_from(name, verts, faces, uvs)


def box(name, size, loc=(0, 0, 0), bevel=0.04, seg=3, mat=None, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('bv', 'BEVEL')
    m.width = bevel
    m.segments = seg
    apply_mods(o)
    for p in o.data.polygons:
        p.use_smooth = True
    o.location, o.rotation_euler = loc, rot
    if mat:
        assign(o, mat)
    return o


def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


def apply_transform(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def meshes():
    return [o for o in bpy.context.scene.collection.all_objects if o.type == 'MESH' and not o.name.startswith('_')]


def normalize(height=2.0, width=None):
    """Center the whole asset at the origin and scale to a target height (or width)."""
    objs = meshes()
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)])
    hi = Vector([max(p[i] for p in pts) for i in range(3)])
    c, size = (lo + hi) / 2, hi - lo
    s = width / size.x if width else height / size.z
    for o in objs:
        apply_transform(o)
        for v in o.data.vertices:
            v.co = (v.co - c) * s
    return s
