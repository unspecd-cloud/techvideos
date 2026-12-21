"""Print row/column edge profiles of an image against a background colour, for measuring.

blender -b --factory-startup -P blender/tools/profile.py -- <img> <bg r,g,b 0-255> <tol> [rows y1,y2,..] [cols x1,x2,..]
For each requested row/column prints the runs of foreground pixels.
"""
import sys
import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:]
img = bpy.data.images.load(a[0])
w, h = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1, :, :3] * 255
bg = np.array([float(v) for v in a[1].split(",")])
tol = float(a[2])
fg = np.abs(px - bg).max(axis=2) > tol
print("SIZE", w, h)
ys, xs = np.nonzero(fg)
print("BBOX", xs.min(), ys.min(), xs.max(), ys.max())


def runs(v):
    out, start = [], None
    for i, b in enumerate(v):
        if b and start is None:
            start = i
        if not b and start is not None:
            out.append((start, i - 1)); start = None
    if start is not None:
        out.append((start, len(v) - 1))
    return out


if len(a) > 3 and a[3]:
    for y in a[3].split(","):
        print("ROW", y, runs(fg[int(y)]))
if len(a) > 4 and a[4]:
    for x in a[4].split(","):
        print("COL", x, runs(fg[:, int(x)]))
