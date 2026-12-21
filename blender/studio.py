"""Studio: neutral procedural studio environment, area-light rig, render settings.

Both phones always get the identical rig (same lights, same exposure).
"""
import math
import bpy
from mathutils import Vector

ENGINES = {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
EEVEE = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in ENGINES else "BLENDER_EEVEE"


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.scale_length = 1.0
    return sc


def studio_world(strength=1.0):
    """Neutral studio 'HDRI' built procedurally: black for camera rays, and for reflections
    a dark room with a large soft overhead box and two tall soft strip boxes (left/right).
    These produce the long, soft gradient reflections that glide over glass and metal."""
    w = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])  # world 'Generated' = view direction

    def node(op, a=None, b=None, va=None, vb=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        if a is not None:
            nt.links.new(a, n.inputs[0])
        elif va is not None:
            n.inputs[0].default_value = va
        if b is not None:
            nt.links.new(b, n.inputs[1])
        elif vb is not None:
            n.inputs[1].default_value = vb
        return n.outputs[0]

    def smooth_band(x, lo, hi, soft):
        # smoothstep(lo-soft, lo+soft, x) * (1 - smoothstep(hi-soft, hi+soft, x))
        m1 = nt.nodes.new("ShaderNodeMapRange"); m1.interpolation_type = "SMOOTHERSTEP"
        nt.links.new(x, m1.inputs["Value"]); m1.inputs["From Min"].default_value = lo - soft
        m1.inputs["From Max"].default_value = lo + soft
        m2 = nt.nodes.new("ShaderNodeMapRange"); m2.interpolation_type = "SMOOTHERSTEP"
        nt.links.new(x, m2.inputs["Value"]); m2.inputs["From Min"].default_value = hi + soft
        m2.inputs["From Max"].default_value = hi - soft
        return node("MULTIPLY", m1.outputs[0], m2.outputs[0])

    x, y, z = sep.outputs["X"], sep.outputs["Y"], sep.outputs["Z"]
    top = smooth_band(z, 0.55, 1.2, 0.18)                     # overhead softbox
    left = node("MULTIPLY", smooth_band(x, -1.2, -0.62, 0.12), smooth_band(z, -0.15, 0.75, 0.2))
    right = node("MULTIPLY", smooth_band(x, 0.66, 1.2, 0.14), smooth_band(z, -0.1, 0.6, 0.2))
    env = node("ADD", node("MULTIPLY", top, vb=1.6), node("ADD", node("MULTIPLY", left, vb=1.1),
                                                             node("MULTIPLY", right, vb=0.55)))
    base = node("ADD", env, vb=0.012)
    bg = nt.nodes.new("ShaderNodeBackground")
    nt.links.new(base, bg.inputs["Strength"])
    bg.inputs["Color"].default_value = (0.92, 0.94, 1.0, 1)
    black = nt.nodes.new("ShaderNodeBackground")
    black.inputs["Strength"].default_value = 0.0
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(bg.outputs[0], mix.inputs[1])
    nt.links.new(black.outputs[0], mix.inputs[2])
    sc = nt.nodes.new("ShaderNodeMath")  # global strength
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return w


def area(name, loc, target, size, energy, color=(1, 1, 1), shape="RECTANGLE", size_y=None, spread=180):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = shape
    ld.size = size
    if size_y is not None:
        ld.size_y = size_y
    ld.energy = energy
    ld.color = color
    try:
        ld.spread = math.radians(spread)
    except Exception:
        pass
    ob = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob


def light_rig(center=(0, 0, 0.08)):
    """Product-shoot rig: big soft key (upper left front), fill (right, low), two rims behind
    that trace the frame edges against the dark background. Positions in metres."""
    c = Vector(center)
    rig = {
        "key": area("Key", c + Vector((-0.55, -0.75, 0.55)), c, 0.9, 24.0, size_y=0.6),
        "fill": area("Fill", c + Vector((0.7, -0.6, 0.1)), c, 1.0, 9.0, color=(0.95, 0.97, 1.0), size_y=0.8),
        "rim_l": area("RimL", c + Vector((-0.45, 0.55, 0.25)), c, 0.12, 60.0, shape="RECTANGLE", size_y=0.9),
        "rim_r": area("RimR", c + Vector((0.45, 0.55, 0.25)), c, 0.12, 60.0, shape="RECTANGLE", size_y=0.9),
        "top": area("Top", c + Vector((0.0, -0.1, 0.9)), c, 1.2, 22.0, size_y=0.5),
    }
    return rig


def sweep_light(name="Sweep"):
    """Tall narrow strip light used for the travelling reflection (hook/outro, camera)."""
    ob = area(name, (0, -0.4, 0.1), (0, 0, 0.1), 0.05, 0.0, size_y=1.2)
    # reflection only: it must never light the surfaces diffusely or shine through glass
    for attr in ("visible_diffuse", "visible_transmission", "visible_volume_scatter"):
        if hasattr(ob, attr):
            setattr(ob, attr, False)
    for attr in ("diffuse_factor", "transmission_factor", "volume_factor"):
        if hasattr(ob.data, attr):
            setattr(ob.data, attr, 0.0)
    return ob


def camera(name="Cam", lens=85.0):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = 36.0
    cd.clip_start = 0.005
    cd.clip_end = 20.0
    ob = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    return ob


def look_at(ob, target, roll=0.0):
    d = Vector(target) - ob.location
    q = d.to_track_quat("-Z", "Y")
    ob.rotation_euler = q.to_euler()
    if roll:
        ob.rotation_euler.rotate_axis("Z", roll)


def enable_gpu():
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA", "HIP", "METAL"):
        try:
            prefs.compute_device_type = t
            prefs.get_devices()
            devs = [d for d in prefs.devices if d.type == t]
            if devs:
                for d in prefs.devices:
                    d.use = d.type == t
                return t
        except Exception:
            continue
    return "CPU"


def render_settings(engine, mode, res=(1080, 1920), fps=60):
    sc = bpy.context.scene
    r = sc.render
    r.resolution_x, r.resolution_y = res
    r.resolution_percentage = 50 if mode == "preview" else 100
    r.fps = fps
    r.film_transparent = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "8"
    r.image_settings.compression = 15
    r.use_persistent_data = True
    sc.frame_step = 2 if mode == "preview" else 1
    vs = sc.view_settings
    vs.view_transform = "AgX"
    for look in ("AgX - Medium High Contrast", "AgX - Base Contrast", "Medium High Contrast"):
        try:
            vs.look = look
            break
        except Exception:
            continue
    vs.exposure = 0.0
    r.use_motion_blur = True
    r.motion_blur_shutter = 0.5
    if engine == "CYCLES":
        r.engine = "CYCLES"
        dev = enable_gpu()
        cy = sc.cycles
        cy.device = "GPU" if dev != "CPU" else "CPU"
        cy.use_adaptive_sampling = True
        cy.adaptive_threshold = 0.02
        cy.samples = 32 if mode == "preview" else 256
        cy.adaptive_min_samples = 16 if mode == "preview" else 32
        cy.use_denoising = True
        cy.denoiser = "OPTIX" if dev == "OPTIX" else "OPENIMAGEDENOISE"
        try:
            cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        except Exception:
            pass
        cy.max_bounces = 6
        cy.diffuse_bounces = 3
        cy.glossy_bounces = 4
        cy.transmission_bounces = 8
        cy.transparent_max_bounces = 12
        cy.volume_bounces = 0
        cy.caustics_reflective = False
        cy.caustics_refractive = False
        cy.sample_clamp_indirect = 6.0
        cy.blur_glossy = 1.0
        return dev
    r.engine = EEVEE
    ee = sc.eevee
    ee.taa_render_samples = 16 if mode == "preview" else 64
    for attr, val in (("use_raytracing", True), ("use_shadows", True), ("shadow_ray_count", 2),
                      ("shadow_step_count", 8), ("use_gtao", True), ("fast_gi_method", "GLOBAL_ILLUMINATION")):
        try:
            setattr(ee, attr, val)
        except Exception:
            pass
    try:
        ro = ee.ray_tracing_options
        ro.resolution_scale = "2" if mode == "preview" else "1"
        ro.use_denoise = True
        ro.trace_max_roughness = 0.6
    except Exception:
        pass
    try:
        ee.ray_tracing_method = "SCREEN"
    except Exception:
        pass
    return "EEVEE"
