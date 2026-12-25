import bpy,sys,json,math,os,time
from mathutils import Vector
from pathlib import Path
P=Path(__file__).parent; args=sys.argv[sys.argv.index('--')+1:]; mode=int(args[0]); zones=list(map(int,args[1:])) if len(args)>1 else list(range(5))
D=json.load(open(P/'checks'/('bake%d.json'%mode)))
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=int(os.getenv('CAFE_SAMPLES','15'));s.cycles.use_denoising=False;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=1;s.cycles.transparent_max_bounces=6
s.render.threads_mode='FIXED';s.render.threads=2
s.render.resolution_x=int(os.getenv('CAFE_W','1040'));s.render.resolution_y=round(s.render.resolution_x*0.58);s.render.resolution_percentage=100
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=90;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.3
s.world=bpy.data.worlds.new('Warm light off pavement');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.70,.78,.8,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.72
def col(hex):
 vals=[int(hex[1+i:3+i],16)/255 for i in (0,2,4)] if len(hex)>4 else [1,1,1];return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals)+(1,)
for name,g in D['geo'].items():
 if name=='glass': continue # clear window, no reflective pane across the late sun
 me=bpy.data.meshes.new(name);vv=g['v'];tris=g['i'];me.from_pydata(list(zip(vv[::3],vv[1::3],vv[2::3])),[],list(zip(tris[::3],tris[1::3],tris[2::3])));me.update()
 obj=bpy.data.objects.new(name,me);s.collection.objects.link(obj)
 mat=bpy.data.materials.new(name);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=col(D['palette'][name]);bs.inputs['Roughness'].default_value=.68
 if name in ['zinc','steel','lip']:bs.inputs['Metallic'].default_value=.53;bs.inputs['Roughness'].default_value=.35
 if name=='white':bs.inputs['Emission Color'].default_value=(1,.70,.36,1);bs.inputs['Emission Strength'].default_value=.48
 if name in ['print','sign','floor']:
  uv=me.uv_layers.new();uu=g['uv']
  for l in me.loops:uv.data[l.index].uv=(uu[l.vertex_index*2],uu[l.vertex_index*2+1])
  node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.load(str(P/'pictures'/({'floor':'terrazzo'}.get(name,name)+'.webp')))
  mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
 if name in ['wood','woodend','zinc','plaster','tile']:
  nt=mat.node_tree;noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=120 if name=='wood' else 80;noise.inputs['Detail'].default_value=2
  bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.004;nt.links.new(noise.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
 obj.data.materials.append(mat)
def light(name,t,loc,aim,power,color,size):
 d=bpy.data.lights.new(name,t);d.energy=power;d.color=color
 if t=='SUN':d.angle=math.radians(size)
 if t=='AREA':d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
light('Raking afternoon sun','SUN',(-11,-5,6),(3,6,0),3.3,(1,.81,.59),3.0)
light('Warm return off west glazing','AREA',(-2.2,2,3.1),(4,4.5,1.0),270,(1,.85,.66),5.5)
light('Ambient bounce across ceiling','AREA',(3.8,4.6,3.3),(3.8,4.6,0),160,(1,.85,.67),5)
light('Kitchen bounce','AREA',(9.3,4.5,3.1),(8.5,4.5,.5),50,(1,.93,.84),2.0)
c=bpy.data.cameras.new('Eye');cam=bpy.data.objects.new('Eye',c);s.collection.objects.link(cam);s.camera=cam;c.sensor_fit='HORIZONTAL';c.angle=math.radians(62);c.clip_start=.04
for j in zones:
 zone=D['zones'][j];x,z=zone['point'];lx,lz=zone['look'];cam.location=(x/1000,z/1000,1.6);cam.rotation_euler=(Vector((lx/1000,lz/1000,zone['lookY']/1000))-cam.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=str(P/'checks'/('scene-%d-%d.jpg'%(mode,j)));bpy.ops.render.render(write_still=True)
