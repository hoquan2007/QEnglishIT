import bpy,sys,os,glob
os.makedirs('anim_raw',exist_ok=True)
for f in sorted(glob.glob('rb/anim/*.fbx')):
    n=os.path.basename(f)[:-4]; dst=f'anim_raw/{n}.glb'
    if os.path.exists(dst): continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=f)
    fps=bpy.context.scene.render.fps
    for o in list(bpy.data.objects):
        if o.type=='MESH': bpy.data.objects.remove(o)
    a=max(bpy.data.actions,key=lambda a:len(a.fcurves)); 
    print('ANIM',n,fps,a.frame_range[:],len(bpy.data.actions),[o.name for o in bpy.data.objects][:4])
    bpy.context.scene.frame_start=int(a.frame_range[0]);bpy.context.scene.frame_end=int(a.frame_range[1])
    bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_animations=True,export_animation_mode='ACTIVE_ACTIONS',export_force_sampling=True,export_frame_step=2 if 'walk' not in n and 'run' not in n else 1,export_optimize_animation_size=True,export_yup=True)
