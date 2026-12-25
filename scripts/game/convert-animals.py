"""Rocketbox animals → rigged GLB. They ship without clips; engine/animals.ts moves the bones.
Usage: python scripts/game/convert-animals.py <Animal_Name>...   (run next to rb/<Animal_Name>/)"""
import bpy, glob, os, sys
os.makedirs("animal_raw", exist_ok=True)
for name in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=glob.glob(f"rb/{name}/*.fbx")[0], use_anim=False)
    for m in bpy.data.materials:
        m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        o = nt.nodes.new("ShaderNodeOutputMaterial"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); nt.links.new(b.outputs[0], o.inputs[0])
        b.inputs["Roughness"].default_value = 0.85; b.inputs["Metallic"].default_value = 0
        img = bpy.data.images.load(os.path.abspath(glob.glob(f"rb/{name}/*_color.*")[0])); img.scale(512, 512); img.pack()
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; nt.links.new(t.outputs[0], b.inputs["Base Color"])
    bpy.ops.export_scene.gltf(filepath=f"animal_raw/{name}.glb", export_format="GLB", export_animations=False, export_skins=True, export_influence_nb=4, export_yup=True)
    print("OK", name)
