import bpy,os,sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=sys.argv[-1])
palette={'Jacket':(0.085,.135,.048),'Gloves':(.028,.027,.019),'Jeans':(.10,.092,.043),'Backpack':(.058,.065,.032),'Shoes':(.045,.026,.014),'Eye':(.015,.01,.006),'Eyebrows':(.025,.012,.006)}
for o in list(bpy.context.scene.objects):
 if o.type!='MESH': continue
 if o.name in ['Mouth1','Eyeleash','Hair']:
  bpy.data.objects.remove(o,do_unlink=True)
  continue
 mat=bpy.data.materials.new('Ranger_'+o.name)
 mat.diffuse_color=(*palette.get(o.name,(.34,.145,.07)),1)
 mat.roughness=.88
 o.data.materials.clear()
 o.data.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('docs/assets/rescueLead.glb'),export_format='GLB',export_animations=False,export_morph=False,export_texcoords=False,export_yup=True)
