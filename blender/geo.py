"""Geometry helpers: rounded outlines swept along an edge profile.

Every hard surface of both phones is built the same way: a rounded-rectangle (or
circle) outline in XY, swept through a list of (inset, z) profile points. The
profile defines frame curvature, chamfers and bevels exactly, so there are no
sharp CG edges anywhere. Units are metres; helpers take millimetres.
"""
import math
import bmesh
import bpy

MM = 0.001


def rrect_outline(w, h, r, cx=0.0, cy=0.0, seg=24, radii=None):
    """Closed outline of a rounded rectangle (mm in, metres out), CCW from bottom-right.

    radii: optional (bottom_right, top_right, top_left, bottom_left) corner radii.
    Corners use a continuous-curvature blend (superellipse exponent 2.6 mixed with the
    circle) so the straight edges flow into the corners like the real phones.
    """
    if radii is None:
        radii = (r, r, r, r)
    hw, hh = w / 2.0, h / 2.0
    corners = [  # (centre x, centre y, start angle)
        (hw - radii[0], -hh + radii[0], -math.pi / 2, radii[0]),
        (hw - radii[1], hh - radii[1], 0.0, radii[1]),
        (-hw + radii[2], hh - radii[2], math.pi / 2, radii[2]),
        (-hw + radii[3], -hh + radii[3], math.pi, radii[3]),
    ]
    pts = []
    for ccx, ccy, a0, rr in corners:
        rr = max(rr, 0.0)
        for i in range(seg + 1):
            t = i / seg
            a = a0 + t * math.pi / 2
            c, s = math.cos(a), math.sin(a)
            # superellipse blend: n=2.6 gives Apple/Xiaomi style "squircle" corner
            n = 2.6
            sc = math.copysign(abs(c) ** (2 / n), c)
            ss = math.copysign(abs(s) ** (2 / n), s)
            k = 0.45
            px = ccx + rr * ((1 - k) * c + k * sc)
            py = ccy + rr * ((1 - k) * s + k * ss)
            pts.append(((px + cx) * MM, (py + cy) * MM))
    return pts


def circle_outline(r, cx=0.0, cy=0.0, seg=96):
    return [((cx + r * math.cos(2 * math.pi * i / seg)) * MM,
             (cy + r * math.sin(2 * math.pi * i / seg)) * MM) for i in range(seg)]


def sweep(name, outline_fn, profile, cap_start=True, cap_end=True, smooth=True, collection=None):
    """Sweep an outline through profile [(inset_mm, z_mm), ...].

    outline_fn(inset_mm) -> list of (x, y) in metres with a constant point count.
    Caps are flat n-gons (flat shaded); the swept walls are smooth shaded.
    """
    bm = bmesh.new()
    rings = []
    for inset, z in profile:
        ring = [bm.verts.new((x, y, z * MM)) for x, y in outline_fn(inset)]
        rings.append(ring)
    n = len(rings[0])
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            f = bm.faces.new((a[i], a[j], b[j], b[i]))
            f.smooth = smooth
    if cap_start:
        f = bm.faces.new(list(reversed(rings[0])))
        f.smooth = False
    if cap_end:
        f = bm.faces.new(rings[-1])
        f.smooth = False
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (collection or bpy.context.scene.collection).objects.link(ob)
    return ob


def round_profile(z0, z1, inset_side, r_bottom, r_top, seg=8, inset_bottom=None, inset_top=None):
    """Profile for a slab from z0 to z1 (z0 < z1) with rounded bottom/top edges.

    The wall sits at inset_side; the bottom edge curls in to inset_side + r_bottom and
    the top edge to inset_side + r_top (quarter circles)."""
    prof = []
    ib = inset_side + r_bottom if inset_bottom is None else inset_bottom
    it = inset_side + r_top if inset_top is None else inset_top
    for i in range(seg + 1):  # bottom quarter: from (ib, z0) to (inset_side, z0 + r_bottom)
        a = math.pi / 2 * i / seg
        prof.append((inset_side + (ib - inset_side) * math.cos(a), z0 + r_bottom * math.sin(a)))
    for i in range(seg + 1):  # top quarter: from (inset_side, z1 - r_top) to (it, z1)
        a = math.pi / 2 * i / seg
        prof.append((inset_side + (it - inset_side) * math.sin(a), z1 - r_top * math.cos(a)))
    return prof


def disc(name, r, z, cx, cy, seg=64, collection=None):
    return sweep(name, lambda i: circle_outline(r - i, cx, cy, seg), [(0, z), (r - 0.001, z)],
                 cap_start=False, cap_end=False, smooth=False, collection=collection)


def flat_rrect(name, w, h, r, z, cx=0.0, cy=0.0, collection=None, uv=True):
    """Single flat rounded-rectangle face at height z with UVs spanning its bounding box."""
    pts = rrect_outline(w, h, r, cx, cy)
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z * MM)) for x, y in pts]
    face = bm.faces.new(vs)
    if uv:
        lay = bm.loops.layers.uv.new("UVMap")
        x0, x1 = (cx - w / 2) * MM, (cx + w / 2) * MM
        y0, y1 = (cy - h / 2) * MM, (cy + h / 2) * MM
        for loop in face.loops:
            co = loop.vert.co
            loop[lay].uv = ((co.x - x0) / (x1 - x0), (co.y - y0) / (y1 - y0))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (collection or bpy.context.scene.collection).objects.link(ob)
    return ob


def keyhole_face(name, w, h, r, cx, cy, holes, z, facing=-1, uv=True, uv_flip_x=True, collection=None):
    """Flat rounded rectangle with circular holes, as ONE concave n-gon (each hole joined to the
    outline by a zero-width slit), built in place facing +Z or -Z. Used for the Xiaomi island
    ink layer and rear display so the lenses show real depth through clean round openings.
    holes: [(x_mm, y_mm, r_mm)]. UVs span the rectangle (u flipped when seen from the back)."""
    outline = [(x / MM, y / MM) for x, y in rrect_outline(w, h, r, cx, cy, seg=16)]
    # drop consecutive duplicates (zero-length straight edges)
    pts = [(p, True) for i, p in enumerate(outline)
           if i == 0 or (p[0] - outline[i - 1][0]) ** 2 + (p[1] - outline[i - 1][1]) ** 2 > 1e-8]
    for hx, hy, hr in holes:
        # bridge from the nearest OUTLINE point (never from another hole, so slits cannot cross)
        cand = [i for i, (p, is_out) in enumerate(pts) if is_out]
        k = min(cand, key=lambda i: (pts[i][0][0] - hx) ** 2 + (pts[i][0][1] - hy) ** 2)
        anchor = pts[k][0]
        a0 = math.atan2(anchor[1] - hy, anchor[0] - hx)
        seg_n = 72
        circ = [((hx + hr * math.cos(a0 - 2 * math.pi * j / seg_n), hy + hr * math.sin(a0 - 2 * math.pi * j / seg_n)), False)
                for j in range(seg_n + 1)]  # clockwise, closes on itself
        pts = pts[:k + 1] + circ + [((anchor[0], anchor[1]), False)] + pts[k + 1:]
    pts = [p for p, _ in pts]
    if facing < 0:
        pts = pts[::-1]
    bm = bmesh.new()
    vs = [bm.verts.new((x * MM, y * MM, z * MM)) for x, y in pts]
    face = bm.faces.new(vs)
    if uv:
        lay = bm.loops.layers.uv.new("UVMap")
        for loop in face.loops:
            x, y = loop.vert.co.x / MM, loop.vert.co.y / MM
            u = (x - (cx - w / 2)) / w
            loop[lay].uv = (1 - u if uv_flip_x else u, (y - (cy - h / 2)) / h)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (collection or bpy.context.scene.collection).objects.link(ob)
    return ob


def flip_normals(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
