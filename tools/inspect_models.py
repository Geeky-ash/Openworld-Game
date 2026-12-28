import bpy as b, math,glob
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
xs=['player','man-in-polo-shirt','woman-in-summer-dress','man-in-flannel-shirt','woman-in-tracksuit','man-in-shorts-and-cap','white-sports-car','red-sports-car','silver-sedan-car','realistic-modern-car','1990s-tuner-coupe','black-and-white-police-car']
world=b.data.worlds.new('Sky');sc.world=world
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.56,.62,.72,1)
b.ops.object.light_add(type='SUN',rotation=(.35,-.55,-.3))
b.context.object.data.energy=2.25
b.ops.object.camera_add(location=(0,0,0))
cam=b.context.object;sc.camera=cam
cam.data.type='ORTHO'
sc.render.engine='CYCLES';sc.cycles.samples=2;sc.cycles.use_denoising=True;sc.render.image_settings.file_format='JPEG';sc.render.resolution_x=1280;sc.render.resolution_y=520;sc.render.resolution_percentage=100
for i,n in enumerate(xs):
 b.ops.object.select_all(action='DESELECT');b.ops.import_scene.gltf(filepath=b.path.abspath('//assets/'+n+'.glb') if False else __import__('os').path.abspath('assets/'+n+'.glb'))
 objs=list(b.context.selected_objects);meshes=[o for o in objs if o.type=='MESH']
 b.context.view_layer.update()
 v=[o.matrix_world @ Vector(p) for o in meshes for p in o.bound_box]
 lo=Vector([min(p) for p in zip(*v)]);hi=Vector([max(p) for p in zip(*v)])
 scale=1 if i<6 else 4.65/(hi-lo).y
 print('QA',n,hi-lo,scale,'tris',sum(len(f.vertices)-2 for o in meshes for f in o.data.polygons),'uv',all(o.data.uv_layers for o in meshes),'slots',sum(len(o.material_slots) for o in meshes),flush=True)
 for o in objs:
  if o.parent is None:
   o.location=(o.location-Vector(((hi.x+lo.x)/2,(hi.y+lo.y)/2,lo.z)))*scale+Vector((((i%3)-1)*(2.3 if i<6 else 6),0,(1-((i%6)//3))*3))
   o.scale*=scale
 if i in [5,11]:
  for tag,dir in [('front',(.28,1,.19)),('back',(-.43,-1,.22)),('side',(1,.15,.2))]:
   cam.data.ortho_scale=13 if i==5 else 20
   if tag=='side':continue
   cam.location=Vector((0,0,2.35))+Vector(dir)*30
   cam.rotation_euler=(-Vector(dir)).to_track_quat('-Z','Y').to_euler()
   sc.render.filepath=__import__('os').path.abspath('checks/'+str(i)+tag+'.jpg')
   b.ops.render.render(write_still=True)
  for o in list(sc.objects):
   if o.type in ['MESH','ARMATURE','EMPTY']:b.data.objects.remove(o,do_unlink=True)
