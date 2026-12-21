"""Render every phone shot with one command.

  blender -b --factory-startup -P blender/render.py -- --mode preview
  blender -b --factory-startup -P blender/render.py -- --mode final --shots hook,outro
  blender -b --factory-startup -P blender/render.py -- --mode final --frames 3   (timing probe)

preview: 50 % resolution, 32 samples (Cycles) / 16 (EEVEE), every second frame.
final:   1080x1920, adaptive Cycles (threshold 0.02, max 256, OptiX denoiser) / EEVEE 64.
Output:  public/renders/<mode>/<shot>/<global frame>.png  (RGBA, transparent background)
         public/renders/<mode>/anchors/<shot>.json        (screen positions for Remotion)
"""
import argparse
import json
import math
import os
import sys
import time

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.dirname(HERE)
import studio  # noqa: E402
import phones  # noqa: E402
import materials as M  # noqa: E402
import shots as S  # noqa: E402
from geo import MM, sweep, rrect_outline, circle_outline  # noqa: E402

PUB = os.path.join(ROOT, "public")
SCREENS = os.path.join(PUB, "screens")


def args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--mode", default="preview", choices=["preview", "final"])
    p.add_argument("--shots", default="all")
    p.add_argument("--frames", type=int, default=0, help="render only N frames per shot (timing probe)")
    p.add_argument("--probe-offset", type=float, default=0.5, help="where in the shot the probe frames sit (0..1)")
    return p.parse_args(argv)


def quad(name, w, h):
    bm = bmesh.new()
    vs = [bm.verts.new((x * w / 2, y * h / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UVMap")
    for loop, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uv].uv = c
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def build_cable(name, phone, H):
    """USB-C cable in phone-local space, parented to the phone root, plugged from below."""
    parts = []
    shell = sweep(name + "_Shell", lambda i: rrect_outline(8.25 - 2 * i, 2.4 - 2 * i, 1.2 - i, seg=10),
                  [(0.25, 0.0), (0.0, 0.3), (0.0, 6.6)])
    boot_prof = [(1.2, 6.6)]
    for k in range(7):
        a = math.pi / 2 * k / 6
        boot_prof.append((1.2 * (1 - math.sin(a)), 6.6 + 1.2 * (1 - math.cos(a))))
    boot_prof += [(0.0, 24.0), (1.6, 27.0)]
    boot = sweep(name + "_Boot", lambda i: rrect_outline(11.0 - 2 * i, 6.0 - 2 * i, 3.0 - i, seg=12), boot_prof)
    wire = sweep(name + "_Wire", lambda i: circle_outline(1.9 - i, 0, 0, 32), [(0.0, 26.0), (0.0, 320.0)])
    mats = [M.metal(name + "_Steel", (0.62, 0.62, 0.63), rough=0.22),
            M.principled(name + "_Plastic", Base_Color=(0.78, 0.78, 0.77, 1), Roughness=0.42)[0],
            M.principled(name + "_Jacket", Base_Color=(0.75, 0.75, 0.74, 1), Roughness=0.5)[0]]
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    root.parent = phone.root
    root.rotation_euler = (math.radians(90), 0, 0)  # build-Z -> phone -Y (out of the bottom)
    for ob, m in zip((shell, boot, wire), mats):
        ob.data.materials.append(m)
        ob.parent = root
        parts.append(ob)
    return root, parts


def set_movie(tex, path, start_frame, length):
    img = bpy.data.images.load(path, check_existing=True)
    img.source = "MOVIE"
    img.colorspace_settings.name = "sRGB"
    tex.image = img
    iu = tex.image_user
    iu.frame_start = start_frame
    iu.frame_duration = length
    iu.frame_offset = 0
    iu.use_auto_refresh = True
    iu.use_cyclic = False


def set_still(tex, path):
    img = bpy.data.images.load(path, check_existing=True)
    img.source = "FILE"
    tex.image = img


def build_scene():
    studio.reset()
    sc = bpy.context.scene
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    studio.studio_world()
    rig = studio.light_rig(center=(0, 0, 0.085))
    sweep_l = studio.sweep_light()
    wp = os.path.join(PUB, "wallpapers")
    xi = phones.build_xiaomi("Black", os.path.join(wp, "xiaomi18promax.png"),
                             rear_image=os.path.join(SCREENS, "rear_clock.png"))
    ip = phones.build_iphone("Burgundy", os.path.join(wp, "iphone18promax.png"))
    cam = studio.camera("Cam", 85.0)
    # soft contact shadows + screen light spill (decals on the invisible floor)
    deco = {}
    for key, w in (("xi", 77.6), ("ip", 78.0)):
        mat, op, em = M.shadow_decal(f"Shadow_{key}", opacity=0.6)
        sh = quad(f"Shadow_{key}", 0.105, 0.03)
        sh.data.materials.append(mat)
        mat2, op2, em2 = M.shadow_decal(f"Spill_{key}", opacity=0.0)
        em2.inputs["Color"].default_value = (1.0, 0.42, 0.12, 1) if key == "xi" else (0.95, 0.45, 0.55, 1)
        em2.inputs["Strength"].default_value = 1.2
        sp = quad(f"Spill_{key}", 0.16, 0.12)
        sp.data.materials.append(mat2)
        deco[key] = {"shadow": sh, "shadow_op": op, "spill": sp, "spill_op": op2}
    cables = {"xi": build_cable("CableXI", xi, 163.39), "ip": build_cable("CableIP", ip, 163.4)}
    return {"sc": sc, "xi": xi, "ip": ip, "cam": cam, "rig": rig, "sweep": sweep_l, "deco": deco,
            "cables": cables}


H = {"xi": S.H_XI, "ip": S.H_IP}


def apply(ctx, st, f):
    cam = ctx["cam"]
    c = st["cam"]
    cam.location = Vector(c["loc"])
    studio.look_at(cam, c["target"])
    cam.data.lens = c["lens"]
    cam.data.shift_x, cam.data.shift_y = c["shift"]
    dof = cam.data.dof
    dof.use_dof = c["fstop"] is not None
    if c["fstop"] is not None:
        fp = Vector(c["focus"] if c["focus"] else c["target"])
        dof.focus_distance = (fp - cam.location).length
        dof.aperture_fstop = c["fstop"]
    for prop in ("location", "rotation_euler"):
        cam.keyframe_insert(prop, frame=f)
    cam.data.keyframe_insert("lens", frame=f)
    cam.data.keyframe_insert("shift_x", frame=f)
    cam.data.keyframe_insert("shift_y", frame=f)
    if dof.use_dof:
        dof.keyframe_insert("focus_distance", frame=f)
        dof.keyframe_insert("aperture_fstop", frame=f)
    for key in ("xi", "ip"):
        ph = ctx[key]
        p = st[key]
        x, y, lift = p["loc"]
        ph.root.location = (x, y, H[key] / 2 + lift)
        ph.root.rotation_euler = (math.radians(90 + p.get("tilt", 0.0)), 0, math.radians(p["rotz"]))
        ph.root.keyframe_insert("location", frame=f)
        ph.root.keyframe_insert("rotation_euler", frame=f)
        ph.screen_emission.default_value = st[key + "_em"]
        ph.screen_emission.keyframe_insert("default_value", frame=f)
        d = ctx["deco"][key]
        d["shadow"].location = (x, y, 0.0002)
        d["shadow"].rotation_euler = (0, 0, math.radians(p["rotz"]))
        d["shadow"].keyframe_insert("location", frame=f)
        d["shadow"].keyframe_insert("rotation_euler", frame=f)
        d["shadow_op"].default_value = 0.6 * st["shadow"]
        d["shadow_op"].keyframe_insert("default_value", frame=f)
        d["spill"].location = (x, y - 0.075, 0.0001)
        d["spill"].keyframe_insert("location", frame=f)
        d["spill_op"].default_value = st["spill"][0 if key == "xi" else 1]
        d["spill_op"].keyframe_insert("default_value", frame=f)
        croot, cparts = ctx["cables"][key]
        if st.get("cable") is not None:
            # plug tip sits 6.6 mm inside the port when fully inserted (cable = 0)
            croot.location = (0, (-H[key] * 1000 / 2 + 6.6 + st["cable"]) * MM, 0)
            croot.keyframe_insert("location", frame=f)
    sw = ctx["sweep"]
    if st["sweep"] is not None:
        sw.location = (st["sweep"][0], -0.13, 0.12)
        studio.look_at(sw, (st["sweep"][0], 0.0, 0.12))
        sw.data.energy = st["sweep"][1]
    else:
        sw.data.energy = 0.0
    sw.keyframe_insert("location", frame=f)
    sw.keyframe_insert("rotation_euler", frame=f)
    sw.data.keyframe_insert("energy", frame=f)


def clear_anim(ctx):
    obs = [ctx["cam"], ctx["sweep"], ctx["xi"].root, ctx["ip"].root]
    for d in ctx["deco"].values():
        obs += [d["shadow"], d["spill"]]
    obs += [ctx["cables"][k][0] for k in ("xi", "ip")]
    for ob in obs:
        ob.animation_data_clear()
        if getattr(ob, "data", None) is not None and hasattr(ob.data, "animation_data_clear"):
            ob.data.animation_data_clear()
    for m in bpy.data.materials:
        if m.node_tree and m.node_tree.animation_data:
            m.node_tree.animation_data_clear()


def configure_textures(ctx, shot, start, length):
    st0 = S.SHOTS[shot](0.0)
    xi, ip = ctx["xi"], ctx["ip"]
    wp = os.path.join(PUB, "wallpapers")
    if st0.get("screen_tex") == "charge":
        set_movie(xi.screen_tex, os.path.join(SCREENS, "charge_xiaomi.mp4"), start, length)
        set_movie(ip.screen_tex, os.path.join(SCREENS, "charge_iphone.mp4"), start, length)
    else:
        set_still(xi.screen_tex, os.path.join(wp, "xiaomi18promax.png"))
        set_still(ip.screen_tex, os.path.join(wp, "iphone18promax.png"))
    rear = st0.get("rear_tex", "clock")
    if rear == "charge":
        set_movie(xi.rear[1], os.path.join(SCREENS, "rear_charge.mp4"), start, length)
    else:
        set_still(xi.rear[1], os.path.join(SCREENS, f"rear_{rear}.png"))
    cab = st0.get("cable") is not None
    for k in ("xi", "ip"):
        root, parts = ctx["cables"][k]
        for p_ in parts:
            p_.hide_render = not cab
        d = ctx["deco"][k]
        d["spill"].hide_render = True  # screen spill decal disabled: looked artificial in look-dev


def export_anchors(ctx, shot, frames, out_dir):
    if shot not in S.ANCHORS:
        return
    sc = ctx["sc"]
    res = {"width": 1080, "height": 1920, "frames": {}}
    for f in frames:
        sc.frame_set(f)
        row = {}
        for name, (key, local) in S.ANCHORS[shot].items():
            ph = ctx[key]
            w = ph.root.matrix_world @ (Vector(local) * MM)
            co = world_to_camera_view(sc, ctx["cam"], w)
            row[name] = [round(co.x * 1080, 2), round((1 - co.y) * 1920, 2)]
        res["frames"][str(f)] = row
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, f"{shot}.json"), "w") as fh:
        json.dump(res, fh)


def render_shot(ctx, shot, mode, probe=0, probe_offset=0.5):
    sc = ctx["sc"]
    if shot == "still":
        start, end, engine = 0, 1, "EEVEE"
    else:
        sec = S.SECTIONS[shot]
        start = int(round(sec["start"] * S.FPS))
        end = int(round(sec["end"] * S.FPS))
        engine = sec["engine"]
    clear_anim(ctx)
    configure_textures(ctx, shot, start, end - start)
    fn = S.SHOTS[shot]
    for f in range(start, end):
        apply(ctx, fn((f - start) / S.FPS), f)
    dev = studio.render_settings("CYCLES" if engine == "CYCLES" else "EEVEE", mode)
    sc.frame_start, sc.frame_end = start, end - 1
    out = os.path.join(PUB, "renders", mode, shot)
    os.makedirs(out, exist_ok=True)
    export_anchors(ctx, shot, range(start, end, sc.frame_step), os.path.join(PUB, "renders", mode, "anchors"))
    t0 = time.time()
    if shot == "still":
        sc.render.use_motion_blur = False
        sc.frame_set(0)
        sc.render.filepath = os.path.join(out, "still.png")
        bpy.ops.render.render(write_still=True)
        n = 1
    elif probe:
        mid = start + int((end - start) * probe_offset)
        n = 0
        for f in range(mid, min(mid + probe, end)):
            sc.frame_set(f)
            sc.render.filepath = os.path.join(out, f"{f:06d}.png")
            bpy.ops.render.render(write_still=True)
            n += 1
    else:
        sc.render.filepath = os.path.join(out, "######")
        bpy.ops.render.render(animation=True)
        n = len(range(start, end, sc.frame_step))
    dt = time.time() - t0
    print(f"SHOT {shot} engine={engine}/{dev} frames={n} seconds={dt:.1f} per_frame={dt / max(n, 1):.2f}")
    return dt, n


def main():
    a = args()
    ctx = build_scene()
    names = [s["id"] for s in S.TL["sections"] if s["engine"] != "STILL"] + ["still"]
    if a.shots != "all":
        names = a.shots.split(",")
    log = {}
    for n in names:
        log[n] = render_shot(ctx, n, a.mode, a.frames, a.probe_offset)
    print("TIMING " + json.dumps({k: {"sec": round(v[0], 1), "frames": v[1]} for k, v in log.items()}))


if __name__ == "__main__":
    main()
