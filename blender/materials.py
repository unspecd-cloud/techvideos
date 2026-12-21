"""Physically based materials shared by both phones (identical recipes, only colours differ)."""
import bpy


def _set(node, name, value):
    if name in node.inputs:
        node.inputs[name].default_value = value


def principled(name, **kw):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    p = nt.nodes.get("Principled BSDF")
    for k, v in kw.items():
        _set(p, k.replace("_", " "), v)
    return mat, p, nt


def add_micro_bump(nt, p, scale=900.0, strength=0.04, aniso_stretch=None):
    """Fine surface variation so metal/glass never looks like flat CG plastic.
    aniso_stretch: stretch the noise along X for brushed metal."""
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    bp = nt.nodes.new("ShaderNodeBump")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 6.0
    if aniso_stretch:
        mp.inputs["Scale"].default_value = (1.0, aniso_stretch, aniso_stretch)
    bp.inputs["Strength"].default_value = strength
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], p.inputs["Normal"])
    return nz


def metal(name, color, rough=0.28, aniso=0.0, brushed=False):
    mat, p, nt = principled(name, Base_Color=(*color, 1), Metallic=1.0, Roughness=rough,
                            Anisotropic=aniso)
    add_micro_bump(nt, p, scale=1400 if brushed else 700, strength=0.025,
                   aniso_stretch=40 if brushed else None)
    return mat


def matte_glass(name, color, rough=0.42):
    """Frosted back glass: dielectric IOR 1.5, coloured, fine roughness + micro texture."""
    mat, p, nt = principled(name, Base_Color=(*color, 1), Metallic=0.0, Roughness=rough, IOR=1.5,
                            Specular_IOR_Level=0.28, Coat_Weight=0.0)
    add_micro_bump(nt, p, scale=2600, strength=0.05)
    return mat


def gloss_black(name, rough=0.05, thin_film=0.0):
    mat, p, nt = principled(name, Base_Color=(0.006, 0.006, 0.007, 1), Roughness=rough, IOR=1.5,
                            Thin_Film_Thickness=thin_film, Thin_Film_IOR=1.38)
    return mat


def clear_glass(name, tint=(1, 1, 1), rough=0.015, thin_film=0.0):
    """Thin cover glass: Fresnel-weighted (IOR 1.5) reflection over full transmission.

    Built as Transparent + Glossy mixed by Fresnel so it behaves identically in Cycles and
    EEVEE (a sub-millimetre pane has no visible refraction offset)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    tr.inputs["Color"].default_value = (*tint, 1)
    if thin_film > 0:
        gl = nt.nodes.new("ShaderNodeBsdfPrincipled")
        _set(gl, "Base Color", (0, 0, 0, 1))
        _set(gl, "Roughness", rough)
        _set(gl, "IOR", 1.5)
        _set(gl, "Thin Film Thickness", thin_film)
        _set(gl, "Thin Film IOR", 1.38)
        mix = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(tr.outputs[0], mix.inputs[0])
        nt.links.new(gl.outputs[0], mix.inputs[1])
        # transparency scaled by (1 - fresnel) is approximated by the black-base principled on top
    else:
        gl = nt.nodes.new("ShaderNodeBsdfGlossy")
        gl.inputs["Roughness"].default_value = rough
        fr = nt.nodes.new("ShaderNodeFresnel")
        fr.inputs["IOR"].default_value = 1.5
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(fr.outputs[0], mix.inputs[0])
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    try:
        mat.surface_render_method = "DITHERED"
    except Exception:
        pass
    return mat


def screen(name, image_path=None, strength=1.0):
    """Emissive display content under a glass layer.

    Base is black, specular is the cover glass (IOR 1.5, roughness 0.02) so the studio
    lights reflect off the screen like on a real phone. Emission strength is keyed per
    shot for the brightness animation. Returns (material, image texture node, emission
    strength socket)."""
    mat, p, nt = principled(name, Base_Color=(0.0, 0.0, 0.0, 1), Roughness=0.02, IOR=1.5,
                            Specular_IOR_Level=0.5, Coat_Weight=0.0)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.interpolation = "Cubic"
    tex.extension = "EXTEND"
    if image_path:
        img = bpy.data.images.load(image_path, check_existing=True)
        img.colorspace_settings.name = "sRGB"
        tex.image = img
    uv = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = strength
    return mat, tex, p.inputs["Emission Strength"]


def flash_diffuser(name):
    mat, p, nt = principled(name, Base_Color=(0.85, 0.83, 0.78, 1), Roughness=0.35,
                            Subsurface_Weight=0.3, Coat_Weight=1.0, Coat_Roughness=0.02)
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "RINGS"
    wave.inputs["Scale"].default_value = 18.0
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.25
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], p.inputs["Normal"])
    return mat


def shadow_decal(name, opacity=0.55):
    """Soft contact shadow / light spill decal: colour * radial falloff as alpha."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (0.5, 0.5, 0)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    # UV centred: spherical gradient expects -1..1, map 0..1 -> -1..1
    mp.inputs["Location"].default_value = (-1, -1, 0)
    mp.inputs["Scale"].default_value = (2, 2, 1)
    nt.links.new(mp.outputs["Vector"], grad.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = opacity
    nt.links.new(ramp.outputs["Color"], mul.inputs[0])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (0, 0, 0, 1)
    em.inputs["Strength"].default_value = 0.0
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mul.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    try:
        mat.surface_render_method = "BLENDED"
    except Exception:
        pass
    return mat, mul.inputs[1], em
