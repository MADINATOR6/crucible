"""Rebuild original stills from exported scene, using Blender 4.3 CPU Cycles. x,z plan -> x,y Blender."""
import bpy,sys,os,json,math,random
from mathutils import Vector,Matrix
from math import sin,cos,pi
os.chdir(os.path.dirname(os.path.realpath(__file__)))
P=json.load(open('plan.json')); mode,ids=sys.argv[sys.argv.index('--')+1:]; A=json.load(open('render-'+mode+'.json'))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=9;sc.cycles.diffuse_bounces=0;sc.cycles.max_bounces=4;sc.cycles.use_denoising=False
sc.render.threads_mode='FIXED';sc.render.threads=2;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='WEBP';sc.render.image_settings.quality=82
sc.world=bpy.data.worlds.new('Noon sky');sc.world.use_nodes=True
nt=sc.world.node_tree;out=nt.nodes.get('World Output');bg=nt.nodes.get('Background');bg.inputs[0].default_value=(.77,.87,1,1);bg.inputs[1].default_value=.82
sky=nt.nodes.new('ShaderNodeBackground');sky.inputs[0].default_value=(.33,.69,.83,1);sky.inputs[1].default_value=.95
mix=nt.nodes.new('ShaderNodeMixShader');rays=nt.nodes.new('ShaderNodeLightPath');nt.links.new(rays.outputs['Is Camera Ray'],mix.inputs[0]);nt.links.new(bg.outputs[0],mix.inputs[1]);nt.links.new(sky.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],out.inputs[0])
def light(name,kind,pos,target,energy,size,color):
 d=bpy.data.lights.new(name,kind);o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.energy=energy;d.color=color
 if kind=='SUN':d.angle=size
 else:d.shape='DISK';d.size=size
light('Sidelight','SUN',(8,-4,13),(0,0,0),3.6,.047,(1,.89,.72))
# Interior bounce cards, broad low fill not points.
for z in (1.7,4.9):
 for h in (2.52,5.15):light('Reflected daylight','AREA',(3.2,z,h),(3.1,z,0),75,2.4,(1,.94,.84))
light('Air by kitchen','AREA',(4.2,5,2.55),(4.4,5,.5),43,1.5,(1,.95,.86))
def lin(t):return ((t+.055)/1.055)**2.4 if t>.04045 else t/12.92
M={}; meshes={}
def mat(color):
 if color in M:return M[color]
 m=bpy.data.materials.new(color);rgb=tuple(lin(int(color[i:i+2],16)/255) for i in (1,3,5));m.diffuse_color=(*rgb,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=.73;bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=.32
 # fine concrete/wood roughness, no external textures
 tex=m.node_tree.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=95;tex.inputs['Detail'].default_value=2;bump=m.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.025;bump.inputs['Distance'].default_value=.0018;m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal']);M[color]=m;return m
def template(a):
 w,h,d,v=[a[k]/1000 for k in ('w','h','d','bevel')];key=(a['shape'],round(w,4),round(h,4),round(d,4),v,a['c'])
 if key in meshes:return meshes[key]
 if a['shape']=='box':bpy.ops.mesh.primitive_cube_add(size=1)
 elif a['shape']=='cyl':bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.5,depth=1)
 else:bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.5)
 o=bpy.context.object;mesh=o.data;mesh.transform(Matrix.Diagonal(Vector((w,d,h,1))))
 if a['shape']!='box':
  for poly in mesh.polygons:poly.use_smooth=True
 if v>.004 and a['shape']=='box' and min(w,h,d)>.018:
  mod=o.modifiers.new('Eased corner','BEVEL');mod.width=min(v,min(w,h,d)*.24);mod.segments=2
  mod=o.modifiers.new('Face normals','WEIGHTED_NORMAL');dep=bpy.context.evaluated_depsgraph_get();mesh=bpy.data.meshes.new_from_object(o.evaluated_get(dep))
 mesh.materials.clear();mesh.materials.append(mat(a['c']));meshes[key]=mesh;bpy.data.objects.remove(o,do_unlink=True);return mesh
for a in A:
 o=bpy.data.objects.new(a['name'],template(a));sc.collection.objects.link(o);o.location=(a['x']/1000,a['z']/1000,(a['y']+a['h']/2)/1000);o.rotation_euler[2]=a['rot'];o.rotation_euler[1]=1.5707963 if a.get('side') else a.get('tilt',0);o.rotation_euler[0]=1.5707963 if a.get('facing') else a.get('pitch',0)
light('Bath daylight','AREA',(1.1,1.25,5.22),(.65,.56,3.15),69,1.2,(1,.95,.86))
light('Workroom daylight','AREA',(2.3,4.6,2.5),(1.4,5.6,.52),42,1.3,(1,.91,.81))
# Exterior context for depth: no imaginary neighbouring buildings, just a neutral background plane.
bpy.ops.mesh.primitive_plane_add(size=300);o=bpy.context.object;o.location.z=-.16;o.data.materials.append(mat('#c9ba9d'))
cam=bpy.data.cameras.new('Walk stills');obj=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(obj);sc.camera=obj;cam.clip_start=.035
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
for room in P['rooms']:
 id=room['id']
 if ids!='all' and id not in ids.split(','):continue
 x,z,h,tx,tz,th=room['photo'];obj.location=(x/1000,z/1000,h/1000);obj.rotation_euler=(Vector((tx/1000,tz/1000,th/1000))-obj.location).to_track_quat('-Z','Y').to_euler()
 cam.lens=34 if id=='front' else 18;cam.sensor_width=36;sc.render.resolution_x=1100 if id=='front' else 850;sc.render.resolution_y=680 if id=='front' else 550
 sc.render.filepath=os.path.abspath('pictures/'+id+('-'+mode if id in ('flex','sleep','living') else '')+'.webp');bpy.ops.render.render(write_still=True)
