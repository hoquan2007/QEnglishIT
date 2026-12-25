"""For scans whose UV seams stop meshoptimizer: collapse edges in Blender first, then run build-props.mjs.
Usage: python scripts/game/decimate-props.py <dir with <Model>/<Model>.gltf> <Model>=<triangles>..."""
import bpy, sys
src = sys.argv[1]
for name, tris in (a.split("=") for a in sys.argv[2:]):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f"{src}/{name}/{name}.gltf")
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    now = sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons)
    for o in meshes:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=0.0001); bpy.ops.object.mode_set(mode="OBJECT")
        m = o.modifiers.new("d", "DECIMATE"); m.ratio = min(1, int(tris) / now); bpy.ops.object.modifier_apply(modifier="d")
    bpy.ops.export_scene.gltf(filepath=f"{src}/{name}/{name}.gltf", export_format="GLTF_SEPARATE", export_yup=True)
    print("OK", name, now, "->", sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons))
