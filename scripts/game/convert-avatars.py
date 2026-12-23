import bpy,sys,os,glob
KEEP={'AA_VI_10_aa':'aa','AA_VI_13_O':'oh','AA_VI_12_I':'ee','AA_VI_01_PP':'pp','AU_45_Blink':'blink','HB_07_MouthSmile':'smile'}
out='glb_raw'; os.makedirs(out,exist_ok=True)
for name in sys.argv[sys.argv.index('--')+1:]:
    dst=f'{out}/{name}.glb'
    if os.path.exists(dst): continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    fbx=glob.glob(f'rb/{name}/*_facial.fbx')
    if not fbx: print('NOFBX',name); continue
    bpy.ops.import_scene.fbx(filepath=fbx[0],use_anim=False)
    texs={os.path.basename(t).lower():t for t in glob.glob(f'rb/{name}/*.*') if t.lower().endswith(('.tga','.png','.jpg'))}
    def find(*keys):
        for k,v in texs.items():
            if all(x in k for x in keys) and ('glasses' not in k or 'glasses' in keys): return v
    for o in list(bpy.data.objects):
        if o.type!='MESH': continue
        sk=o.data.shape_keys
        if sk:
            for k in list(sk.key_blocks)[1:]:
                if k.name in KEEP: k.name=KEEP[k.name]; k.value=0
                else: o.shape_key_remove(k)
        # Sunglasses indoors and a police pistol do not fit a friendly learning game.
        drop={i for i,m in enumerate(o.data.materials) if any(x in m.name.lower() for x in ('glasses','pistol'))}
        if drop:
            import bmesh
            bm=bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in drop],context='FACES')
            bm.to_mesh(o.data); bm.free()
        for i,m in enumerate(o.data.materials):
            if i in drop: continue
            part='equipment' if 'equipment' in m.name.lower() else 'opacity' if 'opacity' in m.name.lower() else 'head' if 'head' in m.name.lower() else 'body'
            m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
            outn=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0],outn.inputs[0])
            b.inputs['Roughness'].default_value={'opacity':.6,'head':.55}.get(part,.82); b.inputs['Metallic'].default_value=0
            c=find(part,'color') or find(part,'diff')
            if not c: print('NOTEX',name,m.name,list(texs)); continue
            size=512 if part=='opacity' else 1024
            img=bpy.data.images.load(os.path.abspath(c)); img.scale(size,size); img.pack()
            t=nt.nodes.new('ShaderNodeTexImage'); t.image=img; nt.links.new(t.outputs[0],b.inputs['Base Color'])
            if part=='opacity': nt.links.new(t.outputs[1],b.inputs['Alpha'])
            n=find(part,'normal')
            if n and part!='opacity':
                im=bpy.data.images.load(os.path.abspath(n)); im.colorspace_settings.name='Non-Color'; im.scale(512,512); im.pack()
                tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=im; nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
            m.name=part
    bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_animations=False,export_morph=True,export_morph_normal=False,export_skins=True,export_influence_nb=4,export_image_format='AUTO',export_yup=True)
    print('OK',name,os.path.getsize(dst)//1024,'KB')
