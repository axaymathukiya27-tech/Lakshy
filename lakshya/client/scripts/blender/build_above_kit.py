"""
Lakshya 3.0 — Phase 02B Milestone A: Architectural Kit & Above Composition
Blender 5.3.0 Background Python Script (Native Blender Z-Up; glTF exporter auto-converts to Y-Up)

Outputs:
  - Editable .blend: client/assets_src/lakshya3_above_scene.blend
  - Modular GLBs:   client/public/assets/models/{arch_monumental,pillar_fluted,plinth_central,platform_terrace}.glb
  - EEVEE Previews: <artifact_screenshots>/{blender_above_desktop_1920x1080,blender_above_portrait_768x1024,blender_above_closeup_arch}.png
"""

import bpy
import bmesh
import math
import os
from mathutils import Vector

# Project-relative: client/ is two levels above this script.
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEX_DIR = os.path.join(ROOT, "public", "assets", "textures")
HDRI_PATH = os.path.join(ROOT, "public", "assets", "hdri", "kloofendal_48d_partly_cloudy_puresky_1k.hdr")
ROCK_GLTF = os.path.join(ROOT, "public", "assets", "models", "rock_07", "rock_07_1k.gltf")
MODELS_OUT = os.path.join(ROOT, "public", "assets", "models")
BLEND_OUT = os.path.join(ROOT, "assets_src", "lakshya3_above_scene.blend")
# Gitignored preview folder (override with LAKSHYA3_PREVIEW_OUT); never writes into older evidence folders.
PREVIEW_OUT = os.environ.get("LAKSHYA3_PREVIEW_OUT", os.path.join(ROOT, "verification-runs", "blender-previews"))

os.makedirs(MODELS_OUT, exist_ok=True)
os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
os.makedirs(PREVIEW_OUT, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load_pbr_material(name, color_path, normal_path, rough_path, metallic=0.0, rough_mult=1.0, uv_scale=0.35):
    mat = bpy.data.materials.new(name=name)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (uv_scale, uv_scale, uv_scale)
    links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])

    if color_path and os.path.exists(color_path):
        img_c = bpy.data.images.load(color_path, check_existing=True)
        tex_c = nodes.new("ShaderNodeTexImage")
        tex_c.image = img_c
        links.new(mapping.outputs["Vector"], tex_c.inputs["Vector"])
        links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])

    if rough_path and os.path.exists(rough_path):
        img_r = bpy.data.images.load(rough_path, check_existing=True)
        img_r.colorspace_settings.name = "Non-Color"
        tex_r = nodes.new("ShaderNodeTexImage")
        tex_r.image = img_r
        links.new(mapping.outputs["Vector"], tex_r.inputs["Vector"])
        if rough_mult != 1.0:
            math_n = nodes.new("ShaderNodeMath")
            math_n.operation = "MULTIPLY"
            math_n.inputs[1].default_value = rough_mult
            links.new(tex_r.outputs["Color"], math_n.inputs[0])
            links.new(math_n.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])

    if normal_path and os.path.exists(normal_path):
        img_n = bpy.data.images.load(normal_path, check_existing=True)
        img_n.colorspace_settings.name = "Non-Color"
        tex_n = nodes.new("ShaderNodeTexImage")
        tex_n.image = img_n
        norm_node = nodes.new("ShaderNodeNormalMap")
        norm_node.inputs["Strength"].default_value = 0.85
        links.new(mapping.outputs["Vector"], tex_n.inputs["Vector"])
        links.new(tex_n.outputs["Color"], norm_node.inputs["Color"])
        links.new(norm_node.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def apply_box_uv(obj, scale=0.4):
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.active
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale, co.y * scale
            elif ax >= ay and ax >= az:
                u, v = co.y * scale, co.z * scale
            else:
                u, v = co.x * scale, co.z * scale
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(mesh)
    bm.free()


def add_bevel(obj, width=0.025, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(30)
    return mod


def join_objects(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    res = bpy.context.active_object
    res.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return res


def create_box(name, size_xyz, loc_xyz, mat, bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc_xyz)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size_xyz
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        add_bevel(obj, bevel, 2)
    bpy.ops.object.convert(target="MESH")
    obj.data.materials.append(mat)
    apply_box_uv(obj, scale=0.35)
    return obj


def build_pillar_module(mats):
    """Z-up fluted architectural pillar with stepped base, torus molding, bronze collar, and capital."""
    parts = []
    parts.append(create_box("P_Base1", (1.42, 1.42, 0.28), (0, 0, 0.14), mats["travertine"], 0.025))
    parts.append(create_box("P_Base2", (1.18, 1.18, 0.18), (0, 0, 0.37), mats["marble"], 0.02))

    # Molded torus base (horizontal in XY plane at z=0.51)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.47, minor_radius=0.075, major_segments=32, minor_segments=12, location=(0, 0, 0.51))
    torus_b = bpy.context.active_object
    torus_b.data.materials.append(mats["marble"])
    apply_box_uv(torus_b, 0.5)
    parts.append(torus_b)

    # 16-fluted tapered shaft along Z
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.44, radius2=0.39, depth=4.1, location=(0, 0, 2.6))
    shaft = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(shaft.data)
    for v in bm.verts:
        r = math.hypot(v.co.x, v.co.y)
        if r > 0.1:
            ang = math.atan2(v.co.y, v.co.x)
            flute = math.cos(ang * 16) * 0.014
            s = (r + flute) / r
            v.co.x *= s
            v.co.y *= s
    bm.to_mesh(shaft.data)
    bm.free()
    shaft.data.materials.append(mats["travertine"])
    apply_box_uv(shaft, 0.35)
    parts.append(shaft)

    # Bronze necking collar
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.415, depth=0.08, location=(0, 0, 4.68))
    neck = bpy.context.active_object
    neck.data.materials.append(mats["bronze"])
    apply_box_uv(neck, 0.5)
    parts.append(neck)

    # Capital echinus & abacus
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.40, radius2=0.58, depth=0.26, location=(0, 0, 4.85))
    ech = bpy.context.active_object
    ech.data.materials.append(mats["marble"])
    apply_box_uv(ech, 0.4)
    parts.append(ech)

    parts.append(create_box("P_Abacus", (1.30, 1.30, 0.22), (0, 0, 5.09), mats["travertine"], 0.025))
    return join_objects(parts, "Pillar_Fluted")


def build_arch_module(mats, span=4.8, pier_h=4.0):
    """
    Z-up monumental arch in XZ plane (extruded along Y depth) with FULL SPANDREL MASONRY
    so the upper entablature and cornice are structurally supported.
    """
    parts = []
    half = span * 0.5
    pier_w = 1.15
    pier_d = 1.25
    inner_r = half - pier_w * 0.5
    outer_r = half + pier_w * 0.5
    spring_z = 0.36 + pier_h + 0.22
    spandrel_top_z = spring_z + outer_r + 0.28

    for sx in (-half, half):
        parts.append(create_box("A_Base", (pier_w + 0.32, pier_d + 0.32, 0.36), (sx, 0, 0.18), mats["marble"], 0.025))
        parts.append(create_box("A_Pier", (pier_w, pier_d, pier_h), (sx, 0, 0.36 + pier_h * 0.5), mats["travertine"], 0.03))
        parts.append(create_box("A_Impost", (pier_w + 0.26, pier_d + 0.26, 0.22), (sx, 0, 0.36 + pier_h + 0.11), mats["marble"], 0.02))

    # Solid Spandrel Wall in XZ plane, extruded along Y
    mesh = bpy.data.meshes.new("SpandrelMesh")
    spandrel = bpy.data.objects.new("A_Spandrel", mesh)
    bpy.context.scene.collection.objects.link(spandrel)

    bm = bmesh.new()
    segs = 36
    top_verts, arc_verts = [], []
    for i in range(segs + 1):
        ang = math.pi * (1.0 - i / segs)
        x = math.cos(ang) * inner_r
        z = spring_z + math.sin(ang) * inner_r
        arc_verts.append(bm.verts.new((x, 0, z)))
        top_verts.append(bm.verts.new((x, 0, spandrel_top_z)))

    tl = bm.verts.new((-outer_r, 0, spandrel_top_z))
    bl = bm.verts.new((-outer_r, 0, spring_z))
    tr = bm.verts.new((outer_r, 0, spandrel_top_z))
    br = bm.verts.new((outer_r, 0, spring_z))

    bm.faces.new((bl, arc_verts[0], top_verts[0], tl))
    bm.faces.new((arc_verts[-1], br, tr, top_verts[-1]))
    for i in range(segs):
        bm.faces.new((arc_verts[i], arc_verts[i + 1], top_verts[i + 1], top_verts[i]))

    res = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    ex_v = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=ex_v, vec=(0, pier_d - 0.14, 0))
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, -(pier_d - 0.14) * 0.5, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()

    add_bevel(spandrel, 0.025, 2)
    bpy.ops.object.select_all(action="DESELECT")
    spandrel.select_set(True)
    bpy.context.view_layer.objects.active = spandrel
    bpy.ops.object.convert(target="MESH")
    spandrel.data.materials.append(mats["travertine"])
    apply_box_uv(spandrel, 0.35)
    parts.append(spandrel)

    # Projecting Archivolt Rim
    ring_mesh = bpy.data.meshes.new("ArchivoltMesh")
    ring = bpy.data.objects.new("A_Archivolt", ring_mesh)
    bpy.context.scene.collection.objects.link(ring)
    bm = bmesh.new()
    r_in = inner_r - 0.02
    r_out = inner_r + 0.34
    in_v, out_v = [], []
    for i in range(segs + 1):
        ang = math.pi * (1.0 - i / segs)
        in_v.append(bm.verts.new((math.cos(ang) * r_in, 0, spring_z + math.sin(ang) * r_in)))
        out_v.append(bm.verts.new((math.cos(ang) * r_out, 0, spring_z + math.sin(ang) * r_out)))
    for i in range(segs):
        bm.faces.new((in_v[i], in_v[i + 1], out_v[i + 1], out_v[i]))
    res = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    ex_v = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=ex_v, vec=(0, pier_d + 0.06, 0))
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, -(pier_d + 0.06) * 0.5, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(ring_mesh)
    bm.free()
    ring.data.materials.append(mats["marble"])
    apply_box_uv(ring, 0.4)
    parts.append(ring)

    # Keystone + Supported Entablature
    parts.append(create_box("A_Keystone", (0.48, pier_d + 0.16, 0.68), (0, 0, spring_z + inner_r + 0.22), mats["marble"], 0.025))
    parts.append(create_box("A_BronzeTrim", (outer_r * 2 + 0.18, pier_d + 0.16, 0.08), (0, 0, spandrel_top_z + 0.04), mats["bronze"], 0.01))
    parts.append(create_box("A_Cornice", (outer_r * 2 + 0.52, pier_d + 0.46, 0.34), (0, 0, spandrel_top_z + 0.25), mats["travertine"], 0.03))

    return join_objects(parts, "Arch_Monumental")


def build_central_plinth(mats):
    parts = []
    tiers = [
        (2.45, 2.65, 0.46, -0.18, mats["travertine"]),
        (1.88, 2.04, 0.28, 0.19, mats["marble"]),
        (1.42, 1.56, 0.22, 0.44, mats["marble"]),
    ]
    for rt, rb, h, z, m in tiers:
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=rb, radius2=rt, depth=h, location=(0, 0, z))
        c = bpy.context.active_object
        add_bevel(c, 0.02, 2)
        bpy.ops.object.convert(target="MESH")
        c.data.materials.append(m)
        apply_box_uv(c, 0.35)
        parts.append(c)

    bpy.ops.mesh.primitive_torus_add(major_radius=1.38, minor_radius=0.045, major_segments=48, minor_segments=12, location=(0, 0, 0.56))
    collar = bpy.context.active_object
    collar.data.materials.append(mats["bronze"])
    apply_box_uv(collar, 0.5)
    parts.append(collar)

    return join_objects(parts, "Plinth_Central")


def build_meridian_astrolabe(mats):
    """Z-up Meridian Astrolabe centerpiece rising above the central plinth (z = 0.56 .. 4.9)."""
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.045, depth=2.3, location=(0, 0, 1.72))
    needle = bpy.context.active_object
    needle.data.materials.append(mats["bronze"])
    parts.append(needle)

    def add_ring_blade(rx, rz, thick, mat, rot_euler):
        bpy.ops.curve.primitive_bezier_circle_add(radius=1.0, location=(0, 0, 2.75))
        curve = bpy.context.active_object
        curve.scale = (rx, rz, 1.0)
        curve.rotation_euler = rot_euler
        curve.data.dimensions = "3D"
        curve.data.bevel_depth = thick
        curve.data.bevel_resolution = 2
        curve.data.extrude = thick * 0.65
        bpy.ops.object.convert(target="MESH")
        curve.data.materials.append(mat)
        apply_box_uv(curve, 0.5)
        return curve

    # Upright elliptical blades (rotated 90° around X so XY circle stands vertically in XZ)
    parts.append(add_ring_blade(1.52, 2.08, 0.075, mats["titanium"], (math.radians(90), math.radians(-10), math.radians(22))))
    parts.append(add_ring_blade(1.22, 1.75, 0.055, mats["bronze"], (math.radians(90), math.radians(14), math.radians(-35))))
    parts.append(add_ring_blade(0.96, 0.96, 0.032, mats["titanium"], (math.radians(58), math.radians(18), math.radians(12))))
    parts.append(add_ring_blade(0.72, 0.72, 0.026, mats["bronze"], (math.radians(-42), math.radians(32), math.radians(-18))))

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.34, location=(0, 0, 2.75))
    core = bpy.context.active_object
    core.scale = (0.75, 0.75, 1.45)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    core.data.materials.append(mats["bronze"])
    parts.append(core)

    return join_objects(parts, "Meridian_Astrolabe_Preview")


def export_glb(obj, filename):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    orig_loc = obj.location.copy()
    orig_rot = obj.rotation_euler.copy()
    obj.location = (0, 0, 0)
    obj.rotation_euler = (0, 0, 0)
    out_path = os.path.join(MODELS_OUT, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        use_selection=True,
        export_format="GLB",
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="PLACEHOLDER",
    )
    obj.location = orig_loc
    obj.rotation_euler = orig_rot
    print(f"EXPORTED_GLB: {out_path} ({os.path.getsize(out_path)} bytes)")


def render_view(cam_loc, target_loc, res_x, res_y, lens, out_name):
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = lens
    cam_obj = bpy.data.objects.new("CamObj", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector(cam_loc)
    direction = Vector(target_loc) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam_obj

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.filepath = os.path.join(PREVIEW_OUT, out_name)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main():
    clear_scene()

    mats = {
        "travertine": load_pbr_material(
            "Mat_Travertine",
            os.path.join(TEX_DIR, "stone", "Travertine001_1K-JPG_Color.jpg"),
            os.path.join(TEX_DIR, "stone", "Travertine001_1K-JPG_NormalGL.jpg"),
            os.path.join(TEX_DIR, "stone", "Travertine001_1K-JPG_Roughness.jpg"),
            metallic=0.0,
            rough_mult=0.95,
            uv_scale=0.5,
        ),
        "marble": load_pbr_material(
            "Mat_Marble",
            os.path.join(TEX_DIR, "marble", "marble_01_diffuse_1k.jpg"),
            os.path.join(TEX_DIR, "marble", "marble_01_nor_gl_1k.jpg"),
            os.path.join(TEX_DIR, "marble", "marble_01_rough_1k.jpg"),
            metallic=0.0,
            rough_mult=0.75,
            uv_scale=0.5,
        ),
        "titanium": load_pbr_material(
            "Mat_Titanium",
            os.path.join(TEX_DIR, "metal", "Metal049A_1K-JPG_Color.jpg"),
            os.path.join(TEX_DIR, "metal", "Metal049A_1K-JPG_NormalGL.jpg"),
            os.path.join(TEX_DIR, "metal", "Metal049A_1K-JPG_Roughness.jpg"),
            metallic=0.96,
            rough_mult=0.55,
            uv_scale=1.0,
        ),
        "bronze": load_pbr_material(
            "Mat_Bronze",
            os.path.join(TEX_DIR, "metal", "Metal008_1K-JPG_Color.jpg"),
            os.path.join(TEX_DIR, "metal", "Metal008_1K-JPG_NormalGL.jpg"),
            os.path.join(TEX_DIR, "metal", "Metal008_1K-JPG_Roughness.jpg"),
            metallic=0.92,
            rough_mult=0.65,
            uv_scale=1.0,
        ),
    }

    pillar_proto = build_pillar_module(mats)
    arch_proto = build_arch_module(mats, span=4.8, pier_h=4.0)
    plinth_proto = build_central_plinth(mats)
    platform_proto = create_box("Platform_Terrace", (9.5, 4.8, 0.55), (0, 0, 0), mats["travertine"], 0.03)

    export_glb(pillar_proto, "pillar_fluted.glb")
    export_glb(arch_proto, "arch_monumental.glb")
    export_glb(plinth_proto, "plinth_central.glb")
    export_glb(platform_proto, "platform_terrace.glb")

    # Assemble Asymmetrical Z-Up Architectural Sanctuary
    # Note: In Blender Z-up, camera looks from -Y toward +Y!
    plinth_proto.location = (0, 0, 0)
    build_meridian_astrolabe(mats)

    def inst_copy(src, loc_xyz, rot_z_deg=0, scale=1.0):
        c = src.copy()
        c.data = src.data
        c.location = loc_xyz
        c.rotation_euler = (0, 0, math.radians(rot_z_deg))
        c.scale = (scale, scale, scale)
        bpy.context.scene.collection.objects.link(c)
        return c

    # Left Foreground/Midground Promenade (oblique, grounded at z = 0..0.28)
    platform_proto.location = (-8.8, -1.2, 0.05)
    platform_proto.rotation_euler = (0, 0, math.radians(-22))

    arch_proto.location = (-8.2, 3.2, 0.25)
    arch_proto.rotation_euler = (0, 0, math.radians(-32))

    pillar_proto.location = (-6.0, -4.8, 0.25)
    inst_copy(pillar_proto, (-9.8, -2.2, 0.25), 0, 1.0)
    inst_copy(pillar_proto, (-11.8, 0.8, 0.25), 0, 1.05)

    # Right Midground Terrace (lower, open skyline)
    inst_copy(platform_proto, (9.4, -2.4, -0.02), 26, 0.85)
    inst_copy(pillar_proto, (6.8, -4.4, 0.18), 0, 0.92)
    inst_copy(pillar_proto, (10.6, -1.8, 0.18), 0, 0.95)
    inst_copy(arch_proto, (11.2, 6.5, 0.22), 38, 1.0)

    # Offset Background Colonnade (left-shifted so center sky above sculpture stays OPEN for LAKSHYA 3.0)
    inst_copy(platform_proto, (-5.5, 16.5, 0.10), -6, 1.4)
    inst_copy(arch_proto, (-6.8, 16.2, 0.34), -8, 1.15)
    inst_copy(pillar_proto, (-1.8, 16.4, 0.34), 0, 1.15)
    inst_copy(pillar_proto, (12.5, 15.5, 0.22), 0, 1.08)

    # Normalized CC0 Rock 07 shoreline clusters at waterline (z = -0.15)
    if os.path.exists(ROCK_GLTF):
        bpy.ops.import_scene.gltf(filepath=ROCK_GLTF)
        imported = [o for o in bpy.context.selected_objects if o.type == "MESH"]
        if imported:
            rock_src = imported[0]
            dims = rock_src.dimensions
            max_d = max(dims.x, dims.y, dims.z, 0.001)
            norm_s = 1.8 / max_d
            rock_src.scale = (norm_s, norm_s, norm_s)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            rock_src.location = (-4.2, -5.4, -0.15)
            inst_copy(rock_src, (-5.1, -6.2, -0.22), 45, 0.72)
            inst_copy(rock_src, (4.8, -5.8, -0.18), 130, 0.88)
            inst_copy(rock_src, (7.4, 2.4, -0.20), 210, 1.15)
            inst_copy(rock_src, (-3.6, 8.5, -0.22), 80, 1.25)

    # Reflective Water Plane at z = 0
    bpy.ops.mesh.primitive_plane_add(size=220, location=(0, 0, 0))
    water = bpy.context.active_object
    water.name = "Water_Surface"
    w_mat = bpy.data.materials.new("Mat_Water")
    w_nodes = w_mat.node_tree.nodes
    w_links = w_mat.node_tree.links
    w_bsdf = w_nodes.get("Principled BSDF")
    w_bsdf.inputs["Base Color"].default_value = (0.015, 0.055, 0.085, 1.0)
    w_bsdf.inputs["Metallic"].default_value = 0.15
    w_bsdf.inputs["Roughness"].default_value = 0.045
    w_bsdf.inputs["IOR"].default_value = 1.333
    wn_path = os.path.join(TEX_DIR, "water", "waternormals.jpg")
    if os.path.exists(wn_path):
        img_w = bpy.data.images.load(wn_path, check_existing=True)
        img_w.colorspace_settings.name = "Non-Color"
        tc = w_nodes.new("ShaderNodeTexCoord")
        mp = w_nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (20, 20, 20)
        tw = w_nodes.new("ShaderNodeTexImage")
        tw.image = img_w
        nw = w_nodes.new("ShaderNodeNormalMap")
        nw.inputs["Strength"].default_value = 0.18
        w_links.new(tc.outputs["UV"], mp.inputs["Vector"])
        w_links.new(mp.outputs["Vector"], tw.inputs["Vector"])
        w_links.new(tw.outputs["Color"], nw.inputs["Color"])
        w_links.new(nw.outputs["Normal"], w_bsdf.inputs["Normal"])
    water.data.materials.append(w_mat)

    # HDRI World + Sunlight
    world = bpy.data.worlds.new("LakshyaWorld")
    bpy.context.scene.world = world
    wnodes = world.node_tree.nodes
    wlinks = world.node_tree.links
    wnodes.clear()
    wout = wnodes.new("ShaderNodeOutputWorld")
    wbg = wnodes.new("ShaderNodeBackground")
    wbg.inputs["Strength"].default_value = 1.0
    wlinks.new(wbg.outputs["Background"], wout.inputs["Surface"])
    if os.path.exists(HDRI_PATH):
        env_img = bpy.data.images.load(HDRI_PATH, check_existing=True)
        env_tex = wnodes.new("ShaderNodeTexEnvironment")
        env_tex.image = env_img
        wlinks.new(env_tex.outputs["Color"], wbg.inputs["Color"])

    bpy.ops.object.light_add(type="SUN", location=(14, -12, 18))
    sun = bpy.context.active_object
    sun.data.energy = 3.2
    sun.data.color = (1.0, 0.94, 0.84)
    sun.rotation_euler = (math.radians(52), math.radians(15), math.radians(-38))

    bpy.context.scene.view_settings.view_transform = "AgX"

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print(f"SAVED_BLEND: {BLEND_OUT} ({os.path.getsize(BLEND_OUT)} bytes)")

    render_view((0.0, -15.5, 3.2), (0.0, 0.0, 2.3), 1920, 1080, 35, "blender_above_desktop_1920x1080.png")
    render_view((0.0, -19.0, 3.8), (0.0, 0.0, 2.5), 768, 1024, 34, "blender_above_portrait_768x1024.png")
    render_view((-3.2, -7.8, 3.8), (-7.8, 2.5, 3.4), 1280, 720, 42, "blender_above_closeup_arch.png")

    print("MILESTONE_A_COMPLETE")


if __name__ == "__main__":
    main()
