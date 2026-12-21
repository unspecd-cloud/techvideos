"""Crop + enlarge a reference image for measurement (nearest-neighbour, with a 10 px grid).

blender -b --factory-startup -P blender/tools/crop.py -- <in> <out> x0 y0 x1 y1 scale
Coordinates are image pixels, origin top-left.
"""
import sys
import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:]
src, dst = a[0], a[1]
x0, y0, x1, y1, scale = (int(v) for v in a[2:7])
img = bpy.data.images.load(src)
w, h = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1]  # top-left origin
crop = px[y0:y1, x0:x1]
big = crop.repeat(scale, axis=0).repeat(scale, axis=1).copy()
# grid every 10 source px (dim), every 50 px (bright)
for i in range(0, y1 - y0, 10):
    c = 0.9 if (y0 + i) % 50 == 0 else 0.35
    big[i * scale, :, :3] = big[i * scale, :, :3] * 0.4 + c * 0.6
for j in range(0, x1 - x0, 10):
    c = 0.9 if (x0 + j) % 50 == 0 else 0.35
    big[:, j * scale, :3] = big[:, j * scale, :3] * 0.4 + c * 0.6
big[..., 3] = 1
H, W = big.shape[:2]
out = bpy.data.images.new("crop", W, H, alpha=True)
out.pixels[:] = big[::-1].ravel()
out.filepath_raw = dst
out.file_format = "PNG"
out.save()
print("CROP", W, H)
