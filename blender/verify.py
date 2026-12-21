"""Model verification: render each phone from the reference photo's angle and blend the
render at 50 % over the photo.

blender -b --factory-startup -P blender/verify.py
Output: review/overlays/<phone>_<view>.png (overlay) and _render.png.

The straight-on reference photos are product shots with very long lenses, so they are
matched with an orthographic camera (equivalent to an extreme focal length); the photo's
phone bounding box gives the exact mm/px scale.
"""
import os
import sys
import math
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.dirname(HERE)
import studio  # noqa: E402
import phones  # noqa: E402

OUT = os.path.join(ROOT, "review", "overlays")
os.makedirs(OUT, exist_ok=True)
REF = os.path.join(ROOT, "references")
WP = os.path.join(ROOT, "public", "wallpapers")

# phone bbox in photo pixels: (x0, y0, x1, y1) = left, top, right, bottom of the phone body
VIEWS = [
    ("iphone", "back", os.path.join(REF, "iphone18promax", "iphone_back.png"), (0, 0, 232, 477)),
    ("iphone", "front", os.path.join(REF, "iphone18promax", "iphone_front_with_wallpaper.png"), None),
    ("xiaomi", "back", os.path.join(REF, "xiaomi18promax", "xiaomi_retail_graphic.png"), (290, 75.5, 447.7, 407.5)),
    ("xiaomi", "front", os.path.join(REF, "xiaomi18promax", "xiaomi_retail_graphic.png"), None),
]
DIMS = {"iphone": (78.0, 163.4), "xiaomi": (77.6, 163.39)}


def load_px(path):
    img = bpy.data.images.load(path, check_existing=True)
    w, h = img.size
    a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, img.channels)[::-1]
    if a.shape[2] == 3:
        a = np.concatenate([a, np.ones((h, w, 1), np.float32)], 2)
    return a


def save_px(a, path):
    h, w = a.shape[:2]
    img = bpy.data.images.new(os.path.basename(path), w, h, alpha=True)
    img.pixels[:] = np.ascontiguousarray(a[::-1]).ravel()
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()


def auto_bbox(px, x0=0, x1=None, bg=None, tol=0.12):
    """Bounding box of the non-background region inside columns [x0, x1)."""
    sub = px[:, x0:x1, :3]
    if bg is None:
        bg = px[3, 3, :3]
    fg = np.abs(sub - bg).max(axis=2) > tol
    ys, xs = np.nonzero(fg)
    return (xs.min() + x0, ys.min(), xs.max() + x0 + 1, ys.max() + 1)


def main():
    studio.reset()
    sc = bpy.context.scene
    studio.studio_world()
    studio.light_rig(center=(0, 0, 0))
    studio.render_settings("CYCLES", "final")
    sc.cycles.samples = 48
    sc.render.use_motion_blur = False
    sc.render.film_transparent = True
    sc.render.resolution_percentage = 100

    ip = phones.build_iphone("Burgundy", os.path.join(WP, "iphone18promax.png"))
    xi = phones.build_xiaomi("Black", os.path.join(WP, "xiaomi18promax.png"),
                             rear_image=os.path.join(WP, "xiaomi18promax.png"))
    cam = studio.camera("VerifyCam")
    cam.data.type = "ORTHO"
    report = []
    for key, view, path, bbox in VIEWS:
        photo = load_px(path)
        ph_h, ph_w = photo.shape[:2]
        if bbox is None:
            if key == "xiaomi":
                bbox = auto_bbox(photo, 412, None)
            else:
                bbox = auto_bbox(photo)
        x0, y0, x1, y1 = bbox
        W, H = DIMS[key]
        mmpx_x = W / (x1 - x0)
        mmpx_y = H / (y1 - y0)
        # phone poses: stand the phone up (local Y -> world Z), screen toward -Y
        for ph in (ip, xi):
            ph.root.location = (0, 0, -5)
            ph.root.hide_render = True
            for p in ph.parts:
                p.hide_render = True
        ph = ip if key == "iphone" else xi
        for p in ph.parts:
            p.hide_render = False
        ph.root.location = (0, 0, 0)
        ph.root.rotation_euler = (math.radians(90), 0, 0)  # screen faces -Y, back faces +Y
        cam.location = (0, -1.0 if view == "front" else 1.0, 0)
        studio.look_at(cam, (0, 0, 0))
        # render window: the photo's full frame mapped to mm, at 3x photo resolution
        scale = 3
        s = min(mmpx_x, mmpx_y) / scale  # mm per render pixel (square pixels)
        win_w_mm = ph_w * mmpx_x
        win_h_mm = ph_h * mmpx_y
        rw, rh = int(round(win_w_mm / s)), int(round(win_h_mm / s))
        sc.render.resolution_x, sc.render.resolution_y = rw, rh
        cam.data.ortho_scale = max(win_w_mm, win_h_mm) / 1000.0
        # shift so the phone centre lands where the photo's phone centre is
        cxp, cyp = (x0 + x1) / 2, (y0 + y1) / 2
        big = max(win_w_mm, win_h_mm)
        cam.data.shift_x = -((cxp - ph_w / 2) * mmpx_x) / big
        cam.data.shift_y = ((cyp - ph_h / 2) * mmpx_y) / big
        rpath = os.path.join(OUT, f"{key}_{view}_render.png")
        sc.render.filepath = rpath
        bpy.ops.render.render(write_still=True)
        rend = load_px(rpath)
        # upsample photo (nearest) to render size and blend 50 %
        yi = (np.arange(rh) * s / mmpx_y).astype(int).clip(0, ph_h - 1)
        xi_ = (np.arange(rw) * s / mmpx_x).astype(int).clip(0, ph_w - 1)
        pbig = photo[yi][:, xi_]
        a = rend[..., 3:4]
        rgb = rend[..., :3] * a + 0.5 * (1 - a)  # render over mid grey where empty
        over = pbig.copy()
        over[..., :3] = 0.5 * pbig[..., :3] + 0.5 * rgb
        # silhouette outline of the render in accent blue for easy edge comparison
        edge = (np.abs(np.diff(a[..., 0], axis=0, prepend=0)) > 0.5) | (np.abs(np.diff(a[..., 0], axis=1, prepend=0)) > 0.5)
        over[edge, :3] = (0.18, 0.5, 1.0)
        over[..., 3] = 1
        opath = os.path.join(OUT, f"{key}_{view}_overlay.png")
        save_px(over, opath)
        report.append(f"{key} {view}: bbox={tuple(round(float(v),1) for v in bbox)} mm/px x={mmpx_x:.4f} y={mmpx_y:.4f}")
    print("VERIFY\n" + "\n".join(report))


main()

