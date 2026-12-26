"""
Blender Eevee Hero-Shot Toon Shader Setup (v2 — nextgear RTX 4070 SUPER 12GB)
Intended to be executed via: blender --background --python hero_shot_setup.py

Applies:
- EEVEE Next real-time render engine (avoids slow Cycles across all 2,304 frames)
- 2-3 step cool-shadow Toon Shader node setup
- Inverted-hull Solidify outline modifier
- AgX / Filmic color management + Bloom
"""

try:
    import bpy
except ImportError:
    bpy = None


def configure_eevee_scene(width=1920, height=1080, fps=24):
    if bpy is None:
        print("bpy not available in this environment — run inside Blender on nextgear.")
        return
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.fps = fps
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Filmic"
    scene.view_settings.look = "Medium High Contrast"


def build_toon_material(name: str, base_rgb=(0.75, 0.58, 1.0), shadow_rgb=(0.24, 0.22, 0.42)):
    if bpy is None:
        return None
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*shadow_rgb, 1.0)
    ramp.color_ramp.elements[1].position = 0.42
    ramp.color_ramp.elements[1].color = (*base_rgb, 1.0)

    nt.links.new(bsdf.outputs["BSDF"], s2r.inputs["Shader"])
    nt.links.new(s2r.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], out.inputs["Surface"])
    return mat


def add_inverted_hull_outline(obj, thickness=0.025):
    if bpy is None:
        return
    mod = obj.modifiers.new(name="ToonOutline", type="SOLIDIFY")
    mod.thickness = thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.material_offset = 1


if __name__ == "__main__":
    configure_eevee_scene()
    print("Blender Eevee v2 hero-shot helper loaded.")
