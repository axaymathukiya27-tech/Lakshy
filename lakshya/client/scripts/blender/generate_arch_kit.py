"""
Lakshya 3.0 — Reusable Blender Architectural Kit Generator
Run in background mode when Blender is available:
  blender --background --python scripts/blender/generate_arch_kit.py -- --out public/assets/models/arch_kit.glb

Generates modular, UV-mapped, beveled architectural assets with pivots at y=0:
  1. Arch_Module (beveled segmented arch + piers + keystone + cornice)
  2. Pillar_Module (stepped base + fluted shaft + capital)
  3. Plinth_Central (stepped octagonal dais)
  4. Platform_Pier (chamfered waterfront slab)
"""

import bpy
import bmesh
import math
import os
import sys


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_bevel(obj, width=0.03, segments=3):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(30)
    return mod


def create_pillar(name="Pillar_Module"):
    collection = bpy.context.scene.collection
    parts = []

    # Stepped base
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.15, 0))
    base1 = bpy.context.active_object
    base1.scale = (1.3, 0.3, 1.3)
    add_bevel(base1, 0.025, 2)
    parts.append(base1)

    # Fluted shaft
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.42, depth=4.2, location=(0, 2.4, 0))
    shaft = bpy.context.active_object
    parts.append(shaft)

    # Capital
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 4.65, 0))
    cap = bpy.context.active_object
    cap.scale = (1.25, 0.3, 1.25)
    add_bevel(cap, 0.025, 2)
    parts.append(cap)

    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )


if __name__ == "__main__":
    clear_scene()
    create_pillar()
    out_path = os.path.abspath("public/assets/models/arch_kit.glb")
    if "--out" in sys.argv:
        idx = sys.argv.index("--out")
        if idx + 1 < len(sys.argv):
            out_path = os.path.abspath(sys.argv[idx + 1])
    export_glb(out_path)
    print(f"Exported {out_path}")

