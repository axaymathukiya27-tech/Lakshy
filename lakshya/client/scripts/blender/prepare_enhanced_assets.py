"""
Lakshya 3.0 — Enhanced Above Asset Optimizer & Sanctuary Kit Builder (Blender 5.3.0)
1. Decimates raw Poly Haven photogrammetry glTFs -> compact .glb in public/assets/models/
2. Resizes cape_hill_backdrop.jpg (5MB -> 2048x1024 ~250KB)
3. Builds grounded, multi-material waterfront sanctuary modules (Promenade_Left, Colonnade_Pavilion, Sanctuary_Dais)
   exported with PLACEHOLDER materials (zero duplicate embedded textures).
"""

import bpy
import bmesh
import math
import os

import sys

# Project-relative: client/ is two levels above this script.
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW_DIR = os.path.join(ROOT, "assets_src", "raw")
OUT_DIR = os.path.join(ROOT, "public", "assets", "models")
HDRI_DIR = os.path.join(ROOT, "public", "assets", "hdri")
BLEND_OUT = os.path.join(ROOT, "assets_src", "lakshya3_enhanced_above.blend")
# Checkpoint A3 detailed kit (named materials) — new files, the A2 GLBs/.blend stay untouched.
KIT_OUT = os.path.join(ROOT, "public", "assets", "l3", "models")
KIT_BLEND_OUT = os.path.join(ROOT, "assets_src", "lakshya3_above_a3_kit.blend")

os.makedirs(OUT_DIR, exist_ok=True)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def decimate_and_export(gltf_path, out_glb, target_tris, norm_max_dim=None):
    clear()
    bpy.ops.import_scene.gltf(filepath=gltf_path)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    total_tris = sum(len(o.data.polygons) for o in meshes)
    print(f"IMPORTED {os.path.basename(gltf_path)}: {len(meshes)} meshes, {total_tris} tris")

    if total_tris > target_tris and total_tris > 0:
        ratio = max(0.01, min(1.0, target_tris / total_tris))
        for o in meshes:
            mod = o.modifiers.new("Decimate", "DECIMATE")
            mod.ratio = ratio
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)

    if norm_max_dim is not None and meshes:
        # Join if multiple, center & normalize scale
        bpy.ops.object.select_all(action="DESELECT")
        for o in meshes:
            o.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        if len(meshes) > 1:
            bpy.ops.object.join()
        obj = bpy.context.active_object
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
        obj.location = (0, 0, 0)
        dims = obj.dimensions
        m = max(dims.x, dims.y, dims.z, 0.001)
        s = norm_max_dim / m
        obj.scale = (s, s, s)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Resize embedded textures to 1024 max & export as compact GLB
    out_path = os.path.join(OUT_DIR, out_glb)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_jpeg_quality=78,
    )
    after_tris = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
    print(f"EXPORTED {out_glb}: {after_tris} tris, {os.path.getsize(out_path)} bytes")


def optimize_backdrop():
    src = os.path.join(HDRI_DIR, "cape_hill_backdrop.jpg")
    dst = os.path.join(HDRI_DIR, "cape_hill_backdrop_2k.jpg")
    if os.path.exists(src):
        clear()
        img = bpy.data.images.load(src)
        img.scale(2048, 1024)
        bpy.context.scene.render.image_settings.file_format = "JPEG"
        bpy.context.scene.render.image_settings.quality = 82
        img.save_render(dst)
        print(f"BACKDROP_2K: {dst} ({os.path.getsize(dst)} bytes)")


def apply_box_uv(obj, scale=0.35):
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


def make_mat(name):
    return bpy.data.materials.new(name=name)


def add_box(name, size_xyz, loc_xyz, mat, bevel=0.025, uv_scale=0.35):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc_xyz)
    o = bpy.context.active_object
    o.name = name
    o.scale = size_xyz
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        m = o.modifiers.new("Bevel", "BEVEL")
        m.width = bevel
        m.segments = 2
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(30)
    bpy.ops.object.convert(target="MESH")
    o.data.materials.append(mat)
    apply_box_uv(o, uv_scale)
    return o


def join_parts(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    res = bpy.context.active_object
    res.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return res


def build_sanctuary_kit():
    clear()
    mats = {
        "concrete": make_mat("Mat_Concrete"),
        "travertine": make_mat("Mat_Travertine"),
        "marble": make_mat("Mat_Marble"),
        "bronze": make_mat("Mat_Bronze"),
    }

    # 1. Grounded Waterfront Promenade + Stepped Water Stairs (18m x 9m)
    prom_parts = []
    # Submerged concrete foundation base (-0.9 to +0.25)
    prom_parts.append(add_box("Prom_SubBase", (18.5, 9.2, 1.15), (0, 0, -0.32), mats["concrete"], 0.03, 0.25))
    # Upper travertine deck (+0.25 to +0.52)
    prom_parts.append(add_box("Prom_Deck", (17.8, 8.6, 0.27), (0, 0, 0.385), mats["travertine"], 0.025, 0.3))
    # Water-descending stairs on front edge (+Y/+X side)
    for i in range(4):
        step_w = 8.4
        step_d = 0.65
        step_h = 0.22
        y_off = -4.6 - i * 0.58
        z_off = 0.30 - i * 0.20
        prom_parts.append(add_box(f"Prom_Step_{i}", (step_w, step_d, step_h), (1.5, y_off, z_off), mats["marble"], 0.02, 0.35))
    # Low architectural parapet wall along back edge
    prom_parts.append(add_box("Prom_Parapet", (17.8, 0.55, 0.72), (0, 4.0, 0.88), mats["concrete"], 0.025, 0.3))
    prom_parts.append(add_box("Prom_BronzeTrim", (17.85, 0.12, 0.06), (0, -4.32, 0.53), mats["bronze"], 0.01, 0.5))
    prom = join_parts(prom_parts, "Promenade_Left")

    # 2. Interconnected Architectural Loggia / Cantilevered Colonnade (15m span)
    col_parts = []
    # Continuous concrete plinth beam
    col_parts.append(add_box("Log_Base", (15.6, 3.6, 0.55), (0, 0, 0.275), mats["concrete"], 0.03, 0.25))
    # Solid architectural end-bastion wall (anchors into cliff)
    col_parts.append(add_box("Log_Bastion", (3.4, 3.3, 6.2), (-6.0, 0, 3.65), mats["concrete"], 0.035, 0.25))
    col_parts.append(add_box("Log_BastionTrim", (3.52, 3.42, 0.14), (-6.0, 0, 5.95), mats["bronze"], 0.015, 0.5))
    # Recessed back colonnade wall with rhythmic vertical piers
    col_parts.append(add_box("Log_BackWall", (12.2, 0.75, 5.6), (1.5, 1.35, 3.35), mats["travertine"], 0.03, 0.3))
    # 4 Fluted/chamfered front piers
    for x in (-2.2, 1.0, 4.2, 7.2):
        col_parts.append(add_box(f"Log_PierBase_{x}", (1.15, 1.15, 0.32), (x, -1.05, 0.71), mats["marble"], 0.02, 0.35))
        col_parts.append(add_box(f"Log_Pier_{x}", (0.78, 0.78, 4.95), (x, -1.05, 3.34), mats["travertine"], 0.03, 0.35))
        col_parts.append(add_box(f"Log_PierCap_{x}", (1.08, 1.08, 0.22), (x, -1.05, 5.92), mats["marble"], 0.02, 0.35))
    # Cantilevered roof entablature + coffered soffit ribs
    col_parts.append(add_box("Log_Roof", (16.4, 4.4, 0.65), (0.3, -0.1, 6.36), mats["concrete"], 0.035, 0.25))
    col_parts.append(add_box("Log_RoofTrim", (16.5, 4.5, 0.10), (0.3, -0.1, 6.02), mats["bronze"], 0.015, 0.5))
    loggia = join_parts(col_parts, "Colonnade_Loggia")

    # 3. Grounded Sanctuary Dais (6.6m diameter stepped concrete + marble water court)
    dais_parts = []
    tiers = [
        (3.4, 3.7, 0.75, -0.25, mats["concrete"]),
        (2.7, 2.95, 0.34, 0.29, mats["travertine"]),
        (2.05, 2.22, 0.24, 0.58, mats["marble"]),
    ]
    for rt, rb, h, z, m in tiers:
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=rb, radius2=rt, depth=h, location=(0, 0, z))
        c = bpy.context.active_object
        mod = c.modifiers.new("Bevel", "BEVEL")
        mod.width = 0.025
        mod.segments = 2
        bpy.ops.object.convert(target="MESH")
        c.data.materials.append(m)
        apply_box_uv(c, 0.35)
        dais_parts.append(c)

    bpy.ops.mesh.primitive_torus_add(major_radius=1.98, minor_radius=0.055, major_segments=48, minor_segments=12, location=(0, 0, 0.72))
    col = bpy.context.active_object
    col.data.materials.append(mats["bronze"])
    apply_box_uv(col, 0.5)
    dais_parts.append(col)
    dais = join_parts(dais_parts, "Sanctuary_Dais")

    # Export each individually with PLACEHOLDER materials
    for obj, fname in [
        (prom, "promenade_left.glb"),
        (loggia, "colonnade_loggia.glb"),
        (dais, "sanctuary_dais.glb"),
    ]:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        out_p = os.path.join(OUT_DIR, fname)
        bpy.ops.export_scene.gltf(
            filepath=out_p,
            use_selection=True,
            export_format="GLB",
            export_apply=True,
            export_texcoords=True,
            export_normals=True,
            export_materials="PLACEHOLDER",
        )
        print(f"EXPORTED {fname}: {os.path.getsize(out_p)} bytes")

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print(f"SAVED_BLEND: {BLEND_OUT}")


def build_detailed_kit():
    """Checkpoint A3: same promenade / loggia / dais composition, with real architectural
    detailing and NAMED materials (Mat_Concrete / Mat_Travertine / Mat_Marble / Mat_Bronze),
    so the runtime can map each part to its own shared PBR material."""
    clear()
    mats = {k: make_mat(f"Mat_{k.capitalize()}") for k in ("concrete", "travertine", "marble", "bronze", "glass")}
    C, T, M, B = mats["concrete"], mats["travertine"], mats["marble"], mats["bronze"]

    # 1. Promenade: paved deck over a concrete sub-base, stairs descending into the water,
    #    flanking cheek walls, pilastered parapet, bronze joint inlay, and a low water terrace.
    p = [add_box("Prom_SubBase", (18.5, 9.2, 1.15), (0, 0, -0.32), C, 0.03, 0.25)]
    sw, sd, gap = (17.8 - 5 * 0.06) / 6, (8.6 - 2 * 0.06) / 3, 0.06
    for r in range(3):
        for c in range(6):
            x = -8.9 + sw / 2 + c * (sw + gap)
            y = -4.3 + sd / 2 + r * (sd + gap)
            p.append(add_box(f"Prom_Slab_{r}_{c}", (sw, sd, 0.27), (x, y, 0.385), T, 0.012, 0.3))
    p.append(add_box("Prom_BronzeInlay", (17.6, 0.05, 0.03), (0, -4.3 + sd + gap / 2, 0.495), B, 0.004, 0.5))
    p.append(add_box("Prom_CopingL", (6.2, 0.5, 0.1), (-5.8, -4.1, 0.57), M, 0.015, 0.35))
    p.append(add_box("Prom_CopingR", (3.2, 0.5, 0.1), (7.3, -4.1, 0.57), M, 0.015, 0.35))
    for i in range(7):  # solid marble flight running down below the waterline
        top = 0.42 - i * 0.2
        p.append(add_box(f"Prom_Step_{i}", (8.4, 0.62, top + 1.4), (1.5, -4.6 - i * 0.58, (top - 1.4) / 2), M, 0.015, 0.35))
    for side in (-1, 1):
        for j in range(3):
            top = 0.78 - j * 0.45
            p.append(add_box(f"Prom_Cheek_{side}_{j}", (0.5, 1.4, top + 1.4), (1.5 + side * 4.45, -4.95 - j * 1.35, (top - 1.4) / 2), C, 0.02, 0.3))
    p.append(add_box("Prom_Parapet", (17.8, 0.55, 0.72), (0, 4.0, 0.88), C, 0.02, 0.3))
    p.append(add_box("Prom_ParapetCoping", (17.95, 0.7, 0.08), (0, 4.0, 1.28), M, 0.012, 0.35))
    for k in range(6):
        p.append(add_box(f"Prom_Pilaster_{k}", (0.36, 0.66, 0.8), (-7.4 + k * 2.96, 4.0, 0.9), M, 0.012, 0.35))
    p.append(add_box("Prom_WaterTerrace", (5.5, 3.4, 0.6), (-5.6, -6.1, -0.1), C, 0.025, 0.25))
    p.append(add_box("Prom_WaterTerraceEdge", (5.6, 0.18, 0.06), (-5.6, -7.75, 0.23), B, 0.006, 0.5))
    prom = join_parts(p, "Promenade_Left")

    # 2. Loggia (V1): an open pavilion instead of a walled box. A slotted limestone pylon at the
    #    land end, round columns, a low back wall topped by a screen of vertical concrete fins
    #    (sky and terrain read through them) in front of a recessed glass bay, a thin cantilevered
    #    canopy with a bronze light line, and a set-back roof pavilion with a glass ribbon window.
    g = [add_box("Log_BaseCourse", (15.9, 3.9, 0.12), (0, 0, 0.06), M, 0.012, 0.35)]
    g.append(add_box("Log_Base", (15.6, 3.6, 0.55), (0, 0, 0.395), C, 0.025, 0.25))
    g.append(add_box("Log_Floor", (15.2, 3.3, 0.06), (0.2, 0, 0.7), T, 0.006, 0.3))
    for k, (x, w) in enumerate(((-7.25, 0.55), (-6.35, 0.65))):  # pylon split by a full-height slot
        g.append(add_box(f"Log_Pylon_{k}", (w, 3.2, 5.6), (x, 0, 3.5), T, 0.02, 0.3))
    g.append(add_box("Log_PylonCap", (1.75, 3.3, 0.12), (-6.8, 0, 6.32), B, 0.01, 0.5))
    g.append(add_box("Log_StepA", (13.6, 0.4, 0.24), (1.4, -2.0, 0.55), M, 0.012, 0.35))
    g.append(add_box("Log_StepB", (13.6, 0.4, 0.24), (1.4, -2.38, 0.33), M, 0.012, 0.35))
    for x in (-4.4, -1.4, 1.6, 4.6, 7.6):
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.3, depth=5.12, location=(x, -1.05, 3.29))
        col = bpy.context.active_object
        col.data.materials.append(T)
        apply_box_uv(col, 0.35)
        g.append(col)
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.4, depth=0.09, location=(x, -1.05, 0.77))
        ring = bpy.context.active_object
        ring.data.materials.append(B)
        apply_box_uv(ring, 0.5)
        g.append(ring)
        g.append(add_box(f"Log_ColCap_{x}", (0.78, 0.78, 0.1), (x, -1.05, 5.9), M, 0.01, 0.35))
    g.append(add_box("Log_LowWall", (15.0, 0.42, 1.3), (1.4, 1.42, 1.35), T, 0.015, 0.3))
    g.append(add_box("Log_LowWallCap", (15.1, 0.5, 0.06), (1.4, 1.42, 2.03), B, 0.006, 0.5))
    k = 0
    x = -5.6
    while x < 8.7:  # vertical fin screen
        g.append(add_box(f"Log_Fin_{k}", (0.13, 0.7, 3.84), (x, 1.42, 3.98), C, 0.008, 0.25))
        x += 0.52
        k += 1
    g.append(add_box("Log_GlassBay", (6.6, 0.06, 3.8), (5.0, 1.86, 3.96), mats["glass"], 0.0, 0.5))
    g.append(add_box("Log_Canopy", (19.4, 4.6, 0.26), (1.7, -0.1, 6.08), C, 0.012, 0.25))
    g.append(add_box("Log_CanopyEdge", (19.45, 0.06, 0.1), (1.7, -2.41, 6.08), M, 0.004, 0.35))
    g.append(add_box("Log_LightLine", (18.6, 0.05, 0.03), (1.7, -2.05, 5.94), B, 0.0, 0.5))
    g.append(add_box("Log_RoofPavilion", (7.4, 2.0, 1.35), (-2.6, 0.55, 6.88), T, 0.02, 0.3))
    g.append(add_box("Log_RoofRibbon", (7.0, 0.05, 0.6), (-2.6, -0.47, 6.92), mats["glass"], 0.0, 0.5))
    g.append(add_box("Log_RoofCap", (7.7, 2.3, 0.1), (-2.6, 0.55, 7.6), C, 0.01, 0.25))
    loggia = join_parts(g, "Colonnade_Loggia")

    # 3. Dais: stepped tiers + travertine inner court, bronze meridian ring and 8 markers.
    d = []
    for rt, rb, h, z, m in ((3.4, 3.7, 0.75, -0.25, C), (2.7, 2.95, 0.34, 0.29, T), (2.05, 2.22, 0.24, 0.58, M)):
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=rb, radius2=rt, depth=h, location=(0, 0, z))
        c = bpy.context.active_object
        mod = c.modifiers.new("Bevel", "BEVEL")
        mod.width = 0.025
        mod.segments = 2
        bpy.ops.object.convert(target="MESH")
        c.data.materials.append(m)
        apply_box_uv(c, 0.35)
        d.append(c)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1.3, depth=0.03, location=(0, 0, 0.715))
    disc = bpy.context.active_object
    disc.data.materials.append(T)
    apply_box_uv(disc, 0.35)
    d.append(disc)
    for r, minor in ((1.98, 0.055), (1.33, 0.03)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=minor, major_segments=48, minor_segments=10, location=(0, 0, 0.72))
        t = bpy.context.active_object
        t.data.materials.append(B)
        apply_box_uv(t, 0.5)
        d.append(t)
    for k in range(8):
        a = k * math.pi / 4
        mk = add_box(f"Dais_Marker_{k}", (0.22, 0.06, 0.035), (1.66 * math.cos(a), 1.66 * math.sin(a), 0.718), B, 0.005, 0.5)
        mk.rotation_euler[2] = a
        d.append(mk)
    dais = join_parts(d, "Sanctuary_Dais")

    os.makedirs(KIT_OUT, exist_ok=True)
    for obj, fname in ((prom, "promenade.glb"), (loggia, "loggia.glb"), (dais, "dais.glb")):
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        out_p = os.path.join(KIT_OUT, fname)
        bpy.ops.export_scene.gltf(filepath=out_p, use_selection=True, export_format="GLB", export_apply=True,
                                  export_texcoords=True, export_normals=True, export_materials="EXPORT")
        print(f"EXPORTED {fname}: {len(obj.data.polygons)} faces, {os.path.getsize(out_p)} bytes")
    bpy.ops.wm.save_as_mainfile(filepath=KIT_BLEND_OUT)
    print(f"SAVED_BLEND: {KIT_BLEND_OUT}")


if __name__ == "__main__":
    # blender -b --python prepare_enhanced_assets.py -- kit   -> only the A3 detailed kit
    if "kit" in (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []):
        build_detailed_kit()
        sys.exit(0)
    decimate_and_export(os.path.join(RAW_DIR, "coastal_cliff_01", "coastal_cliff_01_1k.gltf"), "coastal_cliff_opt.glb", 12000, norm_max_dim=24.0)
    decimate_and_export(os.path.join(RAW_DIR, "namaqualand_cliff_01", "namaqualand_cliff_01_1k.gltf"), "namaqualand_cliff_opt.glb", 8000, norm_max_dim=14.0)
    decimate_and_export(os.path.join(RAW_DIR, "fern_02", "fern_02_1k.gltf"), "fern_opt.glb", 3500, norm_max_dim=1.6)
    optimize_backdrop()
    build_sanctuary_kit()
    print("ENHANCED_ASSETS_READY")

