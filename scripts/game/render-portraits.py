"""Render bust portraits of the playable avatars with Blender Cycles.
Usage: python scripts/game/render-portraits.py <rocketbox-dir> <out-dir> <Model_Name>..."""
import bpy, glob, math, os, sys
from mathutils import Vector
face = "--face" in sys.argv  # tight square crop for avatars
args = [a for a in sys.argv[1:] if a != "--face"]
src, out, names = args[0], args[1], args[2:]
os.makedirs(out, exist_ok=True)
for name in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    bpy.ops.import_scene.fbx(filepath=glob.glob(f"{src}/{name}/*_facial.fbx")[0], use_anim=False)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); arm.name = "char"
    mesh = next(o for o in bpy.data.objects if o.type == "MESH")
    for k in mesh.data.shape_keys.key_blocks:
        k.value = 0.45 if k.name == "HB_07_MouthSmile" else 0
    for m in mesh.data.materials:
        part = next(p for p in ("opacity", "head", "body") if p in m.name.lower())
        m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        o = nt.nodes.new("ShaderNodeOutputMaterial"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); nt.links.new(b.outputs[0], o.inputs[0])
        b.inputs["Roughness"].default_value = 0.6
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.abspath(glob.glob(f"{src}/{name}/*{part}_color.*")[0])); nt.links.new(t.outputs[0], b.inputs["Base Color"])
        if part == "opacity": nt.links.new(t.outputs[1], b.inputs["Alpha"])
        else:
            n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(os.path.abspath(glob.glob(f"{src}/{name}/*{part}_normal.*")[0])); n.image.colorspace_settings.name = "Non-Color"
            nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(n.outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=f"{src}/anim/{'f' if 'Female' in name else 'm'}_idle_neutral_01.fbx")
    pose = next(o for o in bpy.data.objects if o.type == "ARMATURE" and o not in before)
    for o in set(bpy.data.objects) - before:
        if o.type == "MESH": o.hide_render = True
    for pb in arm.pose.bones:
        if pb.name in pose.pose.bones and not any(x in pb.name for x in ("Eye", "Lip", "lip", "Jaw", "Mouth", "Cheek", "Nose", "Tongue", "Masseter", "Caninus")):
            c = pb.constraints.new("COPY_ROTATION"); c.target = pose; c.subtarget = pb.name
    sc.frame_set(20); bpy.context.view_layer.update()
    head = arm.matrix_world @ arm.pose.bones["Bip01 Head"].head
    # Find which way the avatar looks from its eyes.
    eyes = (arm.matrix_world @ arm.pose.bones["Bip01 REye"].head + arm.matrix_world @ arm.pose.bones["Bip01 LEye"].head) / 2
    f = Vector((eyes.x - head.x, eyes.y - head.y, 0)).normalized(); s = Vector((f.y, -f.x, 0))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 130 if face else 80
    aim = Vector((head.x, head.y, head.z + (0.05 if face else -0.07))); cam.location = aim + f * 1.75 + s * 0.35 + Vector((0, 0, 0.05))
    cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
    def light(pos, power, size, color):
        l = bpy.data.lights.new("l", "AREA"); l.energy = power; l.size = size; l.color = color
        o = bpy.data.objects.new("l", l); o.location = aim + pos; o.rotation_euler = (-pos).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
    light(f * 1.6 + s * 1.2 + Vector((0, 0, 0.9)), 42, 1.0, (1, 0.86, 0.7)); light(f * 0.4 - s * 1.7 + Vector((0, 0, 0.4)), 26, 1.0, (0.95, 0.45, 0.65)); light(-f * 1.5 + s * 0.8 + Vector((0, 0, 1)), 60, 0.8, (1, 0.7, 0.35))
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.12, 0.3, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.9
    sc.render.engine = "CYCLES"; sc.cycles.samples = 96; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = (256, 256) if face else (600, 680)
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.filepath = os.path.abspath(f"{out}/{name.lower()}.png"); bpy.ops.render.render(write_still=True)
    print("OK", name)
