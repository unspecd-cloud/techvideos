"""1:1 procedural models of Xiaomi 18 Pro Max and iPhone 18 Pro Max.

Local frame: origin = centre of the body, X = width, Y = height (top +Y),
Z = thickness (screen +Z, back / cameras -Z). All values in millimetres.

Official dimensions (data/xiaomi18promax-vs-iphone18promax.json):
  Xiaomi  163.39 x 77.6 x 8.39 mm (Black)      iPhone 163.4 x 78.0 x 8.75 mm
Everything else (corner radii, camera positions and sizes, bump heights, buttons)
is MEASURED from the reference photos in references/<phone>/; see MEASUREMENTS.
"""
import math
import bpy
from geo import MM, rrect_outline, circle_outline, sweep, flat_rrect, disc, keyhole_face
import materials as M

MEASUREMENTS = {
    "iphone": {
        "official": {"h": 163.4, "w": 78.0, "t": 8.75},
        "measured_from": "references/iphone18promax/iphone_back.png (0.336 mm/px X, 0.3426 mm/px Y)",
        "corner_radius": 14.0,
        "plateau": {"bottom_from_top": 47.0, "height": 1.25, "bottom_corner_r": 7.0},
        "lenses_from_top_left": {"tl": (15.5, 14.6), "bl": (15.5, 36.0), "r": (35.3, 24.8)},
        "lens_collar_d": 17.5, "lens_ring_d": 15.2, "lens_glass_d": 13.4, "collar_height": 1.6,
        "flash": (63.2, 14.0, 7.0), "mic": (63.2, 25.5, 0.9), "lidar": (63.2, 36.7, 7.0),
    },
    "xiaomi": {
        "official": {"h": 163.39, "w": 77.6, "t": 8.39},
        "measured_from": "references/xiaomi18promax/xiaomi_retail_graphic.png (0.4921 mm/px)",
        "corner_radius": 14.0,
        "island_outer": {"x": (5.4, 72.2), "y": (4.9, 48.2), "r": 7.0, "height": 1.7},
        "island_glass": {"w": 63.0, "h": 39.5, "r": 5.2},
        "rear_display_mm": (62.86, 38.38),
        "lenses_from_top_left": {"top": (18.2, 17.7), "bottom": (17.7, 36.4)},
        "lens_d": 17.0,
        "sensor_pill": (17.7, 56.3, 13.8, 5.9), "flash": (29.0, 56.4, 4.9),
    },
}


def _link(ob, root, mat=None):
    ob.parent = root
    if mat is not None:
        ob.data.materials.clear()
        ob.data.materials.append(mat)
    return ob


def _side_button(name, root, mat, side, y_center, length, width, protrude, z=0.0, r_top=0.35):
    """Pill button on the left (-X) or right (+X) frame wall."""
    def outline(i):
        return rrect_outline(width - 2 * i, length - 2 * i, max(width / 2 - i, 0.05), 0, 0, seg=10)
    prof = [(0.0, -0.4)]
    for k in range(7):
        a = math.pi / 2 * k / 6
        prof.append((r_top * (1 - math.cos(a)) if k else 0.0, protrude - r_top + r_top * math.sin(a)))
    ob = sweep(name, outline, prof, cap_start=False)
    ob.rotation_euler = (0, math.radians(90 if side > 0 else -90), 0)
    return ob, (side, y_center, z)


class Phone:
    def __init__(self, key, root, parts, screen_emission, screen_tex, rear=None):
        self.key, self.root, self.parts = key, root, parts
        self.screen_emission, self.screen_tex = screen_emission, screen_tex
        self.rear = rear  # (emission socket, image node) for Xiaomi rear display


def _place_side(ob, root, W, side_info):
    side, yc, z = side_info
    ob.location = (side * W / 2 * MM, yc * MM, z * MM)
    ob.parent = root


def _antenna_frame(name, color, rough, aniso, bands_y, bands_x, W, H, band_color=(0.06, 0.06, 0.065)):
    """Frame metal with plastic antenna bands (thin, colour-matched like the real phones)."""
    mat = M.metal(name, color, rough=rough, aniso=aniso, brushed=aniso > 0)
    nt = mat.node_tree
    p = nt.nodes.get("Principled BSDF")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])

    def band(axis_out, value, other_out, other_min, half=0.00022):
        a = nt.nodes.new("ShaderNodeMath"); a.operation = "ABSOLUTE"
        nt.links.new(axis_out, a.inputs[0])
        d = nt.nodes.new("ShaderNodeMath"); d.operation = "SUBTRACT"
        nt.links.new(a.outputs[0], d.inputs[0]); d.inputs[1].default_value = value
        ad = nt.nodes.new("ShaderNodeMath"); ad.operation = "ABSOLUTE"
        nt.links.new(d.outputs[0], ad.inputs[0])
        lt = nt.nodes.new("ShaderNodeMath"); lt.operation = "LESS_THAN"
        nt.links.new(ad.outputs[0], lt.inputs[0]); lt.inputs[1].default_value = half
        o = nt.nodes.new("ShaderNodeMath"); o.operation = "ABSOLUTE"
        nt.links.new(other_out, o.inputs[0])
        gt = nt.nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"
        nt.links.new(o.outputs[0], gt.inputs[0]); gt.inputs[1].default_value = other_min
        m = nt.nodes.new("ShaderNodeMath"); m.operation = "MULTIPLY"
        nt.links.new(lt.outputs[0], m.inputs[0]); nt.links.new(gt.outputs[0], m.inputs[1])
        return m.outputs[0]

    masks = [band(sep.outputs["Y"], y * MM, sep.outputs["X"], (W / 2 - 2.0) * MM) for y in bands_y]
    masks += [band(sep.outputs["X"], x * MM, sep.outputs["Y"], (H / 2 - 2.0) * MM) for x in bands_x]
    acc = masks[0]
    for m in masks[1:]:
        mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"
        nt.links.new(acc, mx.inputs[0]); nt.links.new(m, mx.inputs[1]); acc = mx.outputs[0]
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    ins = [s for s in mix.inputs if s.enabled]
    nt.links.new(acc, ins[0])
    ins[1].default_value = (*color, 1)
    ins[2].default_value = (*band_color, 1)
    nt.links.new([s for s in mix.outputs if s.enabled][0], p.inputs["Base Color"])
    met = nt.nodes.new("ShaderNodeMath"); met.operation = "SUBTRACT"
    met.inputs[0].default_value = 1.0
    nt.links.new(acc, met.inputs[1])
    nt.links.new(met.outputs[0], p.inputs["Metallic"])
    return mat


def _body(name, W, H, T, R, back_r, front_r, root, mat, front_z_top):
    """Unibody frame: back edge round, straight wall, front edge round up to the glass seat."""
    z0, z1 = -T / 2, front_z_top
    prof = []
    for k in range(10):  # back edge
        a = math.pi / 2 * k / 9
        prof.append((back_r * (1 - math.sin(a)), z0 + back_r * (1 - math.cos(a))))
    for k in range(10):  # front edge
        a = math.pi / 2 * k / 9
        prof.append((front_r * (1 - math.cos(a)), z1 - front_r + front_r * math.sin(a)))
    ob = sweep(name, lambda i: rrect_outline(W - 2 * i, H - 2 * i, R - i), prof)
    return _link(ob, root, mat)


def _front(prefix, W, H, T, R, glass_inset, root, scr_w, scr_h, scr_r, wallpaper, bezel_mat):
    zt = T / 2
    prof = [(glass_inset, zt - 0.75)]
    for k in range(9):  # 2.5D curved glass edge
        a = math.pi / 2 * k / 8
        prof.append((glass_inset + 0.7 * (1 - math.cos(a)), zt - 0.7 + 0.7 * math.sin(a)))
    glass = sweep(prefix + "_FrontGlass", lambda i: rrect_outline(W - 2 * i, H - 2 * i, R - i), prof)
    _link(glass, root, bezel_mat)
    mat, tex, em = M.screen(prefix + "_Screen", wallpaper, strength=1.0)
    scr = flat_rrect(prefix + "_Screen", scr_w, scr_h, scr_r, zt + 0.004)
    _link(scr, root, mat)
    return glass, scr, em, tex


def _lens_internals(prefix, cx, cy, z_glass, r_glass, root, mats, depth_dir):
    """Real lens depth under the cover glass: black barrel, metal retaining ring, coated
    front element (thin-film coating reflections) and the dark aperture.
    depth_dir = +1: into the phone is +Z."""
    parts = []
    floor = disc(prefix + "_Floor", r_glass, z_glass + depth_dir * 1.6, cx, cy)
    parts.append(_link(floor, root, mats["black_matte"]))
    wall = sweep(prefix + "_Barrel", lambda i: circle_outline(r_glass - 0.02, cx, cy),
                 [(0, z_glass + depth_dir * 0.05), (0, z_glass + depth_dir * 1.6)], cap_start=False, cap_end=False)
    parts.append(_link(wall, root, mats["black_matte"]))
    ring = sweep(prefix + "_Ring", lambda i: circle_outline(r_glass * 0.86 - i, cx, cy),
                 [(0, z_glass + depth_dir * 0.55), (r_glass * 0.18, z_glass + depth_dir * 0.55)], cap_start=False, cap_end=False)
    parts.append(_link(ring, root, mats["ring_metal"]))
    re = r_glass * 0.62
    prof = []
    for k in range(13):  # convex front element (dome)
        a = math.pi / 2 * k / 12
        prof.append((re * (1 - math.cos(a)), z_glass + depth_dir * (0.95 - 0.45 * math.sin(a))))
    dome = sweep(prefix + "_Element", lambda i: circle_outline(max(re - i, 0.01), cx, cy), prof, cap_start=False)
    parts.append(_link(dome, root, mats["element"]))
    ap = disc(prefix + "_Aperture", r_glass * 0.22, z_glass + depth_dir * 0.48, cx, cy)
    parts.append(_link(ap, root, mats["aperture"]))
    return parts


def lens_mats(prefix):
    return {
        "black_matte": M.principled(prefix + "_BlackMatte", Base_Color=(0.01, 0.01, 0.011, 1), Roughness=0.55)[0],
        "ring_metal": M.metal(prefix + "_LensRing", (0.05, 0.05, 0.055), rough=0.3),
        "element": M.gloss_black(prefix + "_LensElement", rough=0.03, thin_film=290.0),
        "aperture": M.gloss_black(prefix + "_Aperture", rough=0.08, thin_film=0.0),
        "cover": M.clear_glass(prefix + "_CoverGlass", rough=0.01),
    }


def _bottom_ports(prefix, root, W, H, T, port_mat, hole_mat, speaker_xs, mic_xs, usb_center=0.0):
    """USB-C opening + speaker and microphone holes on the bottom wall (faces -Y)."""
    parts = []
    y = -H / 2
    usb = sweep(prefix + "_USBC", lambda i: rrect_outline(8.4 - 2 * i, 2.6 - 2 * i, 1.3 - i, 0, 0, seg=12),
                [(-0.25, 0.08), (0.0, -0.15), (0.0, -3.0)], cap_start=False)
    from geo import flip_normals
    flip_normals(usb)
    usb.rotation_euler = (math.radians(90), 0, 0)
    usb.location = (usb_center * MM, y * MM, 0)
    parts.append(_link(usb, root, port_mat))
    tongue = sweep(prefix + "_USBC_Tongue", lambda i: rrect_outline(6.6 - 2 * i, 0.7 - 2 * i, 0.3 - i, 0, 0, seg=6),
                   [(0, -1.2), (0, -3.0)])
    tongue.rotation_euler = (math.radians(90), 0, 0)
    tongue.location = (usb_center * MM, y * MM, 0)
    parts.append(_link(tongue, root, hole_mat))
    for i, x in enumerate(speaker_xs + mic_xs):
        r = 0.55 if x in speaker_xs else 0.4
        h = disc(f"{prefix}_Hole{i}", r, 0.0, 0, 0, seg=24)
        h.rotation_euler = (math.radians(90), 0, 0)
        h.location = (x * MM, (y - 0.004) * MM, 0)
        parts.append(_link(h, root, hole_mat))
    return parts


# --------------------------------------------------------------------------------------
def build_iphone(color_name="Burgundy", wallpaper=None, collection=None):
    meas = MEASUREMENTS["iphone"]
    W, H, T = 78.0, 163.4, 8.75
    R = meas["corner_radius"]
    colors = {"Burgundy": (0.072, 0.016, 0.024), "Black": (0.03, 0.03, 0.032),
              "Silver": (0.75, 0.75, 0.74), "Glacier": (0.42, 0.55, 0.72)}
    col = colors[color_name]
    root = bpy.data.objects.new("IPHONE", None)
    (collection or bpy.context.scene.collection).objects.link(root)
    parts = []

    frame_mat = _antenna_frame("IP_Aluminum", col, rough=0.34, aniso=0.0,
                               bands_y=[H / 2 - 13.0, -(H / 2 - 13.0)], bands_x=[], W=W, H=H,
                               band_color=tuple(c * 0.8 for c in col))
    parts.append(_body("IP_Body", W, H, T, R, back_r=1.5, front_r=0.9, root=root, mat=frame_mat,
                       front_z_top=T / 2 - 0.62))
    bezel = M.gloss_black("IP_Bezel", rough=0.03)
    glass, scr, em, tex = _front("IP", W, H, T, R, 0.75, root, 72.8, 158.3, 11.6, wallpaper, bezel)
    parts += [glass, scr]
    # Dynamic Island: black pill on top of the screen content
    di = flat_rrect("IP_DynamicIsland", 18.4, 5.4, 2.7, T / 2 + 0.012, 0.0, H / 2 - 7.4)
    parts.append(_link(di, root, M.gloss_black("IP_DI", rough=0.03)))

    # back window: ceramic shield glass panel below the plateau
    back_glass = M.matte_glass("IP_BackGlass", tuple(c * 0.8 for c in col), rough=0.52)
    pb = meas["plateau"]["bottom_from_top"]
    win_top = H / 2 - pb - 2.6
    win_bottom = -H / 2 + 3.8
    win = flat_rrect("IP_BackWindow", W - 7.6, win_top - win_bottom, 10.4, 0.0,
                     0.0, (win_top + win_bottom) / 2, uv=False)
    win.rotation_euler = (math.radians(180), 0, 0)  # face -Z; mirrored centre is moved back below
    win.location = (0, (win_top + win_bottom) * MM, (-T / 2 - 0.006) * MM)
    parts.append(_link(win, root, back_glass))

    # camera plateau (raised part of the unibody, full width)
    ph = pb
    p_h = meas["plateau"]["height"]
    pc_y = H / 2 - ph / 2
    rb = meas["plateau"]["bottom_corner_r"]
    zb = -T / 2
    prof = [(1.0, zb + 0.4)]
    for k in range(9):
        a = math.pi / 2 * k / 8
        prof.append((1.0 + 0.7 * (1 - math.cos(a)), zb - p_h + 0.7 - 0.7 * math.sin(a)))
    plateau = sweep("IP_Plateau", lambda i: rrect_outline(W - 2 * i, ph - 2 * i, 0, 0, pc_y,
                                                          radii=(rb - i, R - i, R - i, rb - i)), prof)
    parts.append(_link(plateau, root, frame_mat))
    z_p = zb - p_h  # plateau top surface (cameras face -Z)

    lm = lens_mats("IP")
    ring_mat = M.metal("IP_LensCollar", tuple(min(c * 1.25, 1) for c in col), rough=0.18)
    for key, (lx, ly) in meas["lenses_from_top_left"].items():
        cx, cy = W / 2 - lx, H / 2 - ly  # back side: photo-left = local +X
        rc = meas["lens_collar_d"] / 2
        rr = meas["lens_ring_d"] / 2
        rg = meas["lens_glass_d"] / 2
        ch = meas["collar_height"]
        prof = [(0.0, z_p + 0.3), (0.0, z_p - 0.55)]
        for k in range(7):  # base collar top edge
            a = math.pi / 2 * k / 6
            prof.append((0.35 * (1 - math.cos(a)), z_p - 0.55 - 0.35 * math.sin(a)))
        prof.append((rc - rr, z_p - 0.9))
        for k in range(7):  # raised ring
            a = math.pi / 2 * k / 6
            prof.append((rc - rr + 0.3 * (1 - math.cos(a)), z_p - ch + 0.3 - 0.3 * math.sin(a)))
        for k in range(7):  # ring inner edge, polished chamfer down to the glass
            a = math.pi / 2 * k / 6
            prof.append((rc - rr + 0.3 + (rr - rg - 0.3) * math.sin(a), z_p - ch + 0.35 * (1 - math.cos(a))))
        prof.append((rc - rg, z_p - ch + 0.6))
        collar = sweep(f"IP_Collar_{key}", lambda i, cx=cx, cy=cy, rc=rc: circle_outline(rc - i, cx, cy), prof,
                       cap_end=False)
        parts.append(_link(collar, root, ring_mat))
        zg = z_p - ch + 0.42
        cover = disc(f"IP_Cover_{key}", rg, zg, cx, cy)
        parts.append(_link(cover, root, lm["cover"]))
        parts += _lens_internals(f"IP_Lens_{key}", cx, cy, zg, rg, root, lm, depth_dir=+1)

    fx, fy, fd = meas["flash"]
    fl = sweep("IP_Flash", lambda i: circle_outline(fd / 2 - i, W / 2 - fx, H / 2 - fy),
               [(0, z_p + 0.2), (0, z_p - 0.05), (0.25, z_p - 0.12)])
    parts.append(_link(fl, root, M.flash_diffuser("IP_FlashDiffuser")))
    lx, ly, ld = meas["lidar"]
    li = sweep("IP_LiDAR", lambda i: circle_outline(ld / 2 - i, W / 2 - lx, H / 2 - ly),
               [(0, z_p + 0.2), (0, z_p - 0.05), (0.25, z_p - 0.1)])
    parts.append(_link(li, root, M.gloss_black("IP_LiDARGlass", rough=0.04, thin_film=300.0)))
    mx, my, md = meas["mic"]
    mic = disc("IP_Mic", md / 2, z_p - 0.003, W / 2 - mx, H / 2 - my, seg=20)
    parts.append(_link(mic, root, M.gloss_black("IP_MicHole", rough=0.6)))

    # buttons: left = Action, Volume up, Volume down, lower flush key; right = Side button, Camera Control
    btn = frame_mat
    for nm, side, yc, ln, pr in [("Action", -1, H / 2 - 30, 7.0, 0.55), ("VolUp", -1, H / 2 - 46, 11.5, 0.55),
                                 ("VolDown", -1, H / 2 - 61, 11.5, 0.55), ("LowerKey", -1, H / 2 - 98, 17.0, 0.12),
                                 ("Side", +1, H / 2 - 60, 19.0, 0.55)]:
        ob, info = _side_button("IP_Btn_" + nm, root, btn, side, yc, ln, 2.3, pr)
        _place_side(ob, root, W, info)
        _link(ob, root, btn)
        parts.append(ob)
    cc, info = _side_button("IP_CameraControl", root, None, +1, -(H / 2 - 45.4), 17.0, 2.6, 0.06, r_top=0.05)
    _place_side(cc, root, W, info)
    _link(cc, root, M.gloss_black("IP_Sapphire", rough=0.02, thin_film=200.0))
    parts.append(cc)

    port_mat = M.metal("IP_PortMetal", (0.05, 0.05, 0.05), rough=0.4)
    hole = M.principled("IP_Hole", Base_Color=(0.004, 0.004, 0.004, 1), Roughness=0.8)[0]
    parts += _bottom_ports("IP", root, W, H, T, port_mat, hole,
                           speaker_xs=[x for x in (13.0, 15.0, 17.0, 19.0, 21.0, 23.0)],
                           mic_xs=[-13.0, -15.0, -17.0, -19.0, -21.0, -23.0])
    return Phone("iphone", root, parts, em, tex)


# --------------------------------------------------------------------------------------
def build_xiaomi(color_name="Black", wallpaper=None, rear_image=None, collection=None):
    meas = MEASUREMENTS["xiaomi"]
    W, H, T = 77.6, 163.39, 8.39
    R = meas["corner_radius"]
    colors = {"Black": (0.016, 0.017, 0.019), "White": (0.82, 0.82, 0.8),
              "Cosmic Blue": (0.03, 0.05, 0.25), "Velvet Red": (0.33, 0.02, 0.03)}
    col = colors[color_name]
    root = bpy.data.objects.new("XIAOMI", None)
    (collection or bpy.context.scene.collection).objects.link(root)
    parts = []

    frame_mat = _antenna_frame("XI_Frame", tuple(c * 1.6 for c in col), rough=0.3, aniso=0.35,
                               bands_y=[H / 2 - 12.0, -(H / 2 - 12.0)], bands_x=[-20.0, 20.0], W=W, H=H,
                               band_color=(0.05, 0.05, 0.055))
    parts.append(_body("XI_Body", W, H, T, R, back_r=1.3, front_r=0.8, root=root, mat=frame_mat,
                       front_z_top=T / 2 - 0.6))
    bezel = M.gloss_black("XI_Bezel", rough=0.03)
    glass, scr, em, tex = _front("XI", W, H, T, R, 0.7, root, 73.3, 159.2, 11.0, wallpaper, bezel)
    parts += [glass, scr]
    ph = disc("XI_PunchHole", 1.6, T / 2 + 0.012, 0.0, H / 2 - 6.4, seg=48)
    parts.append(_link(ph, root, M.gloss_black("XI_Punch", rough=0.03)))

    back = M.matte_glass("XI_BackGlass", col, rough=0.5)
    bg = flat_rrect("XI_BackGlass", W - 2.6, H - 2.6, R - 1.3, 0.0, 0, 0, uv=False)
    bg.rotation_euler = (math.radians(180), 0, 0)
    bg.location = (0, 0, (-T / 2 - 0.004) * MM)
    parts.append(_link(bg, root, back))

    # camera island: metal surround + fully flat glass, lenses do not protrude
    io = meas["island_outer"]
    iw, ih = io["x"][1] - io["x"][0], io["y"][1] - io["y"][0]
    icx = (io["x"][0] + io["x"][1]) / 2 - W / 2
    icy = H / 2 - (io["y"][0] + io["y"][1]) / 2
    zb = -T / 2
    z_top = zb - io["height"]
    prof = [(0.0, zb + 0.4), (0.0, zb - 0.2)]
    for k in range(9):
        a = math.pi / 2 * k / 8
        prof.append((0.55 * (1 - math.cos(a)), zb - 0.2 - (io["height"] - 0.2 - 0.55) - 0.55 * math.sin(a)))
    gi = meas["island_glass"]
    prof.append(((iw - gi["w"]) / 2 - 0.15, z_top))
    prof.append(((iw - gi["w"]) / 2, z_top + 0.12))
    surround = sweep("XI_IslandSurround",
                     lambda i: rrect_outline(iw - 2 * i, ih - 2 * i, max(io["r"] - i, 0.2), icx, icy), prof,
                     cap_end=False)
    parts.append(_link(surround, root, M.metal("XI_IslandMetal", tuple(c * 2.2 for c in col), rough=0.2, aniso=0.3)))
    island_glass = flat_rrect("XI_IslandGlass", gi["w"], gi["h"], gi["r"], 0.0, icx, icy, uv=False)
    island_glass.rotation_euler = (math.radians(180), 0, 0)
    island_glass.location = (0, 2 * icy * MM, (z_top + 0.04) * MM)
    parts.append(_link(island_glass, root, M.clear_glass("XI_IslandCoverGlass", rough=0.012)))
    # lens openings (back side: photo-left = local +X), cut cleanly into ink layer and display
    holes = [(W / 2 - lx, H / 2 - ly, meas["lens_d"] / 2 - 0.05) for lx, ly in meas["lenses_from_top_left"].values()]
    mask = keyhole_face("XI_IslandMask", gi["w"], gi["h"], gi["r"], icx, icy, holes, z_top + 0.62, facing=-1, uv=False)
    parts.append(_link(mask, root, M.gloss_black("XI_IslandInk", rough=0.25)))

    # rear display (2.9" AMOLED, 976 x 596) under the island glass
    rw, rh = meas["rear_display_mm"]
    rmat, rtex, rem = M.screen("XI_RearScreen", rear_image, strength=1.0)
    # screen() adds its own glass specular; under real cover glass keep it matte-black base only
    rear = keyhole_face("XI_RearDisplay", rw, rh, 4.4, icx, icy, holes, z_top + 0.5, facing=-1, uv=True, uv_flip_x=True)
    parts.append(_link(rear, root, rmat))

    lm = lens_mats("XI")
    lens_ring = M.gloss_black("XI_LensRingInk", rough=0.12)
    for key, (lx, ly) in meas["lenses_from_top_left"].items():
        cx, cy = W / 2 - lx, H / 2 - ly  # back side: photo-left = local +X
        ring = sweep(f"XI_LensRing_{key}", lambda i, cx=cx, cy=cy: circle_outline(meas["lens_d"] / 2 - i, cx, cy),
                     [(0, z_top + 0.3), (1.3, z_top + 0.3)], cap_start=False, cap_end=False)
        parts.append(_link(ring, root, lens_ring))
        rg = meas["lens_d"] / 2 - 1.3
        parts += _lens_internals(f"XI_Lens_{key}", cx, cy, z_top + 0.3, rg, root, lm, depth_dir=+1)
    sx, sy, sw, sh = meas["sensor_pill"]
    pill = sweep("XI_SensorPill", lambda i: rrect_outline(sw - 2 * i, sh - 2 * i, sh / 2 - i, W / 2 - sx, H / 2 - sy),
                 [(0, zb + 0.1), (0, zb - 0.06), (0.2, zb - 0.1)])
    parts.append(_link(pill, root, M.gloss_black("XI_PillGlass", rough=0.03, thin_film=260.0)))
    fx, fy, fd = meas["flash"]
    fl = sweep("XI_Flash", lambda i: circle_outline(fd / 2 - i, W / 2 - fx, H / 2 - fy),
               [(0, zb + 0.1), (0, zb - 0.06), (0.2, zb - 0.1)])
    parts.append(_link(fl, root, M.flash_diffuser("XI_FlashDiffuser")))

    # buttons on the right side: volume rocker + power key (red accent on the Black model)
    ob, info = _side_button("XI_Btn_Volume", root, None, +1, H / 2 - 58, 22.0, 2.3, 0.55)
    _place_side(ob, root, W, info); _link(ob, root, frame_mat); parts.append(ob)
    pk_mat = M.metal("XI_PowerKey", (0.55, 0.04, 0.03), rough=0.25)
    ob, info = _side_button("XI_Btn_Power", root, None, +1, H / 2 - 86, 10.0, 2.3, 0.55)
    _place_side(ob, root, W, info); _link(ob, root, pk_mat); parts.append(ob)

    port_mat = M.metal("XI_PortMetal", (0.05, 0.05, 0.05), rough=0.4)
    hole = M.principled("XI_Hole", Base_Color=(0.004, 0.004, 0.004, 1), Roughness=0.8)[0]
    parts += _bottom_ports("XI", root, W, H, T, port_mat, hole,
                           speaker_xs=[11.0, 12.8, 14.6, 16.4, 18.2, 20.0, 21.8], mic_xs=[-12.0])
    sim = sweep("XI_SIMTray", lambda i: rrect_outline(15.0 - 2 * i, 1.6 - 2 * i, 0.7 - i, 0, 0, seg=8),
                [(0, -0.2), (0, 0.02)], cap_start=False)
    sim.rotation_euler = (math.radians(90), 0, 0)
    sim.location = (-22.0 * MM, (-H / 2 - 0.001) * MM, 0)
    parts.append(_link(sim, root, M.metal("XI_SIMMetal", tuple(c * 1.4 for c in col), rough=0.35)))
    # top edge: IR blaster window + top speaker + mic
    ir = sweep("XI_IRBlaster", lambda i: rrect_outline(3.2 - 2 * i, 1.6 - 2 * i, 0.8 - i, 0, 0, seg=8),
               [(0, -0.2), (0, 0.03)], cap_start=False)
    ir.rotation_euler = (math.radians(-90), 0, 0)
    ir.location = (-14.0 * MM, (H / 2 + 0.001) * MM, 0)
    parts.append(_link(ir, root, M.gloss_black("XI_IRWindow", rough=0.05, thin_film=420.0)))
    for i, x in enumerate([8.0, 9.6, 11.2, 12.8, 14.4]):
        h = disc(f"XI_TopHole{i}", 0.45, 0.0, 0, 0, seg=20)
        h.rotation_euler = (math.radians(-90), 0, 0)
        h.location = (x * MM, (H / 2 + 0.004) * MM, 0)
        parts.append(_link(h, root, hole))
    return Phone("xiaomi", root, parts, em, tex, rear=(rem, rtex))
