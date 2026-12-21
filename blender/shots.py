"""Shot definitions. Every shot is a pure function of time t (seconds, section-relative)
returning the full scene state; render.py bakes it to keyframes on every frame.

World: Z up, floor at z = 0, camera on the -Y side. Xiaomi always left, iPhone always right
(phones turn in place, the camera never crosses to the other side).
"""
import json
import math
import os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TL = json.load(open(os.path.join(ROOT, "src", "videos", "xiaomi18promax-vs-iphone18promax", "timeline.json")))
FPS = TL["fps"]
SECTIONS = {s["id"]: s for s in TL["sections"]}

H_XI, H_IP = 0.16339, 0.1634
XI_X, IP_X = -0.052, 0.052


# ---------------------------------------------------------------- easing (same curve as Remotion)
def _bez(p1, p2, t):
    return 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3


def ease(x):
    """cubic-bezier(TL.ease) — the one easing curve of the whole video."""
    x = min(max(x, 0.0), 1.0)
    x1, y1, x2, y2 = TL["ease"]
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if _bez(x1, x2, mid) < x:
            lo = mid
        else:
            hi = mid
    return _bez(y1, y2, (lo + hi) / 2)


def seg(t, t0, t1):
    """Eased progress 0..1 of t inside [t0, t1]."""
    if t1 <= t0:
        return 1.0 if t >= t1 else 0.0
    return ease((t - t0) / (t1 - t0))


def lerp(a, b, k):
    if isinstance(a, (tuple, list)):
        return tuple(lerp(x, y, k) for x, y in zip(a, b))
    return a + (b - a) * k


def keys(t, ks):
    """Piecewise eased interpolation through [(t, value), ...]; each segment eases in/out."""
    if t <= ks[0][0]:
        return ks[0][1]
    for (ta, va), (tb, vb) in zip(ks[:-1], ks[1:]):
        if t <= tb:
            return lerp(va, vb, seg(t, ta, tb))
    return ks[-1][1]


def catmull(points, u):
    """Uniform Catmull-Rom through points, u in [0, 1] over the whole curve (C1 continuous)."""
    n = len(points) - 1
    u = min(max(u, 0.0), 1.0) * n
    i = min(int(u), n - 1)
    f = u - i
    p0 = Vector(points[max(i - 1, 0)]); p1 = Vector(points[i])
    p2 = Vector(points[i + 1]); p3 = Vector(points[min(i + 2, n)])
    return tuple(0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f
                        + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f))


def drift(t, amp=0.004, period=9.0, phase=0.0):
    """Very slow sine drift so there is always movement, never hectic."""
    return amp * math.sin(2 * math.pi * (t / period) + phase)


# ---------------------------------------------------------------- framing helpers
PAIR_SHIFT = (0.01, -0.14)  # phones sit in the upper part, text block below them


def pair_cam(dist=1.0, zt=0.085, x=0.0, lens=85.0, shift=PAIR_SHIFT, fstop=None, focus=None):
    return {"loc": (x, -dist, zt), "target": (x, 0.0, zt), "lens": lens, "shift": shift,
            "fstop": fstop, "focus": focus}


def base_state(t):
    return {
        "cam": pair_cam(),
        "xi": {"loc": (XI_X, 0.0, 0.0), "rotz": 0.0, "tilt": 0.0},
        "ip": {"loc": (IP_X, 0.0, 0.0), "rotz": 0.0, "tilt": 0.0},
        "xi_em": 1.0, "ip_em": 1.0, "rear_em": 1.0,
        "sweep": None, "spill": (0.0, 0.0), "cable": None,
        "shadow": 1.0,
    }


# ---------------------------------------------------------------- hook + outro (one continuous camera path)
# Loop: the outro's last frame is the hook's first frame. The camera runs one Catmull-Rom path
# from the outro's wide shot through B (close on the Xiaomi island = frame 0) to C (iPhone
# plateau), with a single eased parameter spanning both sections, so frame 0 is mid-motion.
LOOP_A = ((0.0, -0.95, 0.11), (0.0, 0.0, 0.1))           # wide on both backs
LOOP_A2 = ((-0.03, -0.55, 0.13), (-0.03, 0.0, 0.125))
LOOP_B = ((-0.07, -0.30, 0.145), (-0.05, 0.0, 0.137))     # close: Xiaomi island + rear display
LOOP_C = ((0.035, -0.30, 0.14), (0.045, 0.0, 0.137))      # close: iPhone camera plateau
HOOK_D = ((0.0, -1.0, 0.085), (0.0, 0.0, 0.085))         # pulled back, both side by side
OUTRO_LEN = SECTIONS["outro"]["end"] - SECTIONS["outro"]["start"]
GLIDE_T1 = 1.5  # hook time when the glide reaches the iPhone plateau


def _solve_glide_start():
    """Choose the glide start (inside the outro) so the eased path passes point B exactly at
    hook time 0. One smooth eased curve: no speed kink at the loop point."""
    lo, hi = 0.0, 1.0
    for _ in range(50):
        mid = (lo + hi) / 2
        if ease(mid) < 2 / 3:
            lo = mid
        else:
            hi = mid
    xb = (lo + hi) / 2  # ease(xb) = 2/3  ->  B is curve parameter 2/3
    return -xb * GLIDE_T1 / (1 - xb)


GLIDE_T0 = _solve_glide_start()


def loop_cam(th):
    """th = hook time; negative inside the outro. Same function for both shots."""
    s = seg(th, GLIDE_T0, GLIDE_T1)
    locs = [LOOP_A[0], LOOP_A2[0], LOOP_B[0], LOOP_C[0]]
    tgts = [LOOP_A[1], LOOP_A2[1], LOOP_B[1], LOOP_C[1]]
    return catmull(locs, s), catmull(tgts, s)


def sweep_x(th):
    # travelling reflection: left -> right across both backs, continuous through the loop point
    return lerp(-0.32, 0.36, seg(th, GLIDE_T0, 2.6))


def shot_hook(t):
    s = base_state(t)
    s["xi"]["rotz"] = s["ip"]["rotz"] = 180.0
    if t <= 1.5:
        loc, tgt = loop_cam(t)
        lens = 100.0
    else:
        k = seg(t, 1.5, 4.0)
        loc0, tgt0 = loop_cam(1.5)
        loc, tgt = lerp(loc0, HOOK_D[0], k), lerp(tgt0, HOOK_D[1], k)
        lens = lerp(100.0, 85.0, k)
    k_shift = seg(t, 1.5, 4.0)
    s["cam"] = {"loc": loc, "target": tgt, "lens": lens, "shift": lerp((0.0, 0.0), PAIR_SHIFT, k_shift),
                "fstop": lerp(4.0, 11.0, k_shift), "focus": None}
    s["sweep"] = (sweep_x(t), 1.2)
    return s


def shot_outro(t):
    s = base_state(t)
    s["xi"]["rotz"] = s["ip"]["rotz"] = 180.0
    th = t - OUTRO_LEN  # hook time: -OUTRO_LEN .. 0
    if th < GLIDE_T0:  # slow push-in on the wide shot before the glide begins
        k0 = seg(th, -OUTRO_LEN, GLIDE_T0)
        loc = lerp((0.0, -1.05, 0.1), LOOP_A[0], k0)
        tgt = lerp((0.0, 0.0, 0.092), LOOP_A[1], k0)
    else:
        loc, tgt = loop_cam(th)
    k = seg(th, GLIDE_T0, 0.0)
    s["cam"] = {"loc": loc, "target": tgt, "lens": lerp(85.0, 100.0, k),
                "shift": lerp(PAIR_SHIFT, (0.0, 0.0), k), "fstop": lerp(11.0, 4.0, k), "focus": None}
    s["sweep"] = (sweep_x(th), 1.2)
    return s


# ---------------------------------------------------------------- design
def shot_design(t):
    s = base_state(t)
    d = TL["design"]
    rot = keys(t, [(0.0, 180.0), (d["turnEnd"], 450.0)])
    s["xi"]["rotz"] = s["ip"]["rotz"] = rot
    s["cam"] = pair_cam(dist=keys(t, [(0.0, 1.0), (8.0, 0.88)]), x=drift(t, 0.006, 16.0))
    return s


# ---------------------------------------------------------------- display (brightness)
def screen_level(t, which):
    b = TL["brightness"]
    end = b["xiaomiRiseEnd"] if which == "xi" else b["iphoneRiseEnd"]
    mx = b["xiaomiMax"] if which == "xi" else b["iphoneMax"]
    if t < b["dimStart"]:
        return b["normal"]
    if t < b["riseStart"]:
        return lerp(b["normal"], b["dim"], seg(t, b["dimStart"], b["dimEnd"]))
    return lerp(b["dim"], mx, seg(t, b["riseStart"], end))


def shot_display(t):
    s = base_state(t)
    s["cam"] = pair_cam(dist=keys(t, [(0.0, 0.96), (10.0, 0.9)]), zt=0.085, x=drift(t, 0.005, 18.0))
    s["xi_em"], s["ip_em"] = screen_level(t, "xi"), screen_level(t, "ip")
    b = TL["brightness"]
    s["spill"] = (max(0.0, (s["xi_em"] - 0.3) / (b["xiaomiMax"] - 0.3)) * 0.55,
                  max(0.0, (s["ip_em"] - 0.3) / (b["xiaomiMax"] - 0.3)) * 0.55)
    return s


# ---------------------------------------------------------------- rear display
def shot_rear(t):
    s = base_state(t)
    k = seg(t, 0.0, 1.6)
    s["xi"] = {"loc": lerp((XI_X, 0.0, 0.0), (XI_X + 0.02, -0.07, 0.0), k), "rotz": lerp(0.0, 180.0, k), "tilt": 0.0}
    s["ip"] = {"loc": (IP_X + 0.03, 0.16, 0.0), "rotz": 0.0, "tilt": 0.0}
    focus_pt = (XI_X + 0.02, -0.07 - 0.005, 0.137)
    s["cam"] = {"loc": keys(t, [(0.0, (0.0, -0.9, 0.084)), (6.0, (-0.012, -0.8, 0.084))]),
                "target": keys(t, [(0.0, (0.0, 0.0, 0.082)), (6.0, (-0.012, 0.0, 0.082))]),
                "lens": 85.0, "shift": PAIR_SHIFT, "fstop": 2.0, "focus": focus_pt}
    s["rear_tex"] = "wallpaper"
    return s


# ---------------------------------------------------------------- performance
def shot_performance(t):
    s = base_state(t)
    close_x = (XI_X + 0.045, -0.75, 0.082), (XI_X + 0.045, 0.0, 0.082)
    close_i = (IP_X - 0.045, -0.75, 0.082), (IP_X - 0.045, 0.0, 0.082)
    wide = (0.0, -0.98, 0.085), (0.0, 0.0, 0.085)
    loc = keys(t, [(0.0, (XI_X + 0.045, -0.8, 0.082)), (2.4, close_x[0]),
                   (3.6, close_i[0]), (4.6, close_i[0]), (7.0, wide[0])])
    tgt = keys(t, [(0.0, close_x[1]), (2.4, close_x[1]), (3.6, close_i[1]), (4.6, close_i[1]), (7.0, wide[1])])
    loc = (loc[0] + drift(t, 0.003, 7.0), loc[1], loc[2] + drift(t, 0.002, 9.0, 1.0))
    s["cam"] = {"loc": loc, "target": tgt, "lens": 85.0, "shift": PAIR_SHIFT, "fstop": None, "focus": None}
    return s


# ---------------------------------------------------------------- camera systems (macro)
def shot_camera(t):
    s = base_state(t)
    s["xi"]["rotz"] = s["ip"]["rotz"] = 180.0
    zc = 0.137
    xi_l, xi_r = XI_X - 0.03, XI_X + 0.012
    ip_l, ip_r = IP_X - 0.03, IP_X + 0.012
    cx = keys(t, [(0.0, xi_l), (3.6, xi_r), (4.4, ip_l), (8.0, ip_r)])
    tx = keys(t, [(0.0, XI_X - 0.012), (3.6, XI_X + 0.004), (4.4, IP_X - 0.02), (8.0, IP_X - 0.006)])
    s["cam"] = {"loc": (cx, -0.17, zc + 0.012 + drift(t, 0.002, 6.0)), "target": (tx, 0.0, zc - 0.004),
                "lens": 100.0, "shift": (0.0, -0.05), "fstop": 4.0, "focus": None}
    # the strip light passes over each camera system so the lenses catch it one after another
    sx = keys(t, [(0.0, XI_X - 0.09), (3.8, XI_X + 0.06), (4.2, IP_X - 0.09), (8.0, IP_X + 0.06)])
    s["sweep"] = (sx, 3.0)
    return s


# ---------------------------------------------------------------- battery + charging
def shot_battery(t):
    s = base_state(t)
    c = TL["charging"]
    lift = 0.035
    rot = keys(t, [(0.0, 0.0), (c["turnStart"], 0.0), (c["turnEnd"], 180.0)])
    s["xi"] = {"loc": (XI_X, 0.0, lift), "rotz": rot, "tilt": 0.0}
    s["ip"] = {"loc": (IP_X, 0.0, lift), "rotz": rot, "tilt": 0.0}
    s["cam"] = pair_cam(dist=keys(t, [(0.0, 1.0), (9.0, 0.92)]), zt=0.085 + lift * 0.6, x=drift(t, 0.004, 14.0))
    # plug: short smooth motion up into the port (offset in mm below the inserted position)
    s["cable"] = keys(t, [(0.0, -16.0), (c["plugStart"], -16.0), (c["plugEnd"], 0.0)])
    s["cable_vis"] = 1.0
    s["shadow"] = 0.45
    s["screen_tex"] = "charge"
    s["rear_tex"] = "charge"
    return s


# ---------------------------------------------------------------- extras (only-one features)
def shot_extras(t):
    s = base_state(t)
    # Xiaomi: IR blaster on the top edge (local x = -14 mm). iPhone: Camera Control (right side)
    ir = (XI_X - 0.014, 0.0, H_XI)
    cc = (IP_X + 0.039, 0.0, 0.0454)
    loc = keys(t, [(0.0, (XI_X - 0.02, -0.26, H_XI + 0.10)), (2.6, (XI_X - 0.016, -0.2, H_XI + 0.075)),
                   (3.4, (IP_X + 0.13, -0.17, 0.07)), (6.5, (IP_X + 0.11, -0.15, 0.06))])
    tgt = keys(t, [(0.0, ir), (2.6, ir), (3.4, cc), (6.5, cc)])
    s["cam"] = {"loc": loc, "target": tgt, "lens": 100.0, "shift": (0.0, -0.13), "fstop": 4.0, "focus": None}
    return s


# ---------------------------------------------------------------- still for price / who
def shot_still(t):
    s = base_state(t)
    s["cam"] = pair_cam(dist=1.45, zt=0.085, shift=(0.01, -0.22))
    return s


SHOTS = {
    "hook": shot_hook, "design": shot_design, "display": shot_display, "rear": shot_rear,
    "performance": shot_performance, "camera": shot_camera, "battery": shot_battery,
    "extras": shot_extras, "outro": shot_outro, "still": shot_still,
}

# points (phone-local mm) whose screen positions Remotion needs, per shot
ANCHORS = {
    "design": {"xi_front": ("xi", (0.0, -40.0, 4.195)), "xi_back": ("xi", (0.0, -40.0, -4.195)),
               "ip_front": ("ip", (0.0, -40.0, 4.375)), "ip_back": ("ip", (0.0, -40.0, -4.375)),
               "xi_bottom": ("xi", (0.0, -81.7, 0.0)), "ip_bottom": ("ip", (0.0, -81.7, 0.0))},
    "rear": {"xi_rear": ("xi", (8.0, 55.15, -6.1))},
    "extras": {"xi_ir": ("xi", (-14.0, 81.7, 0.0)), "ip_cc": ("ip", (39.0, -36.3, 0.0))},
}
