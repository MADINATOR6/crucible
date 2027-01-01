"""Rebuild the eight authored views. Blender 4.3.2 / CPU Cycles, same geometry as WebGL."""
import bpy,json,os,math,sys
from mathutils import Vector
base=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(base)
p=json.load(open('plan.json'));m=json.load(open('tools/.mesh.json'))
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=12;s.cycles.use_denoising=False;s.cycles.max_bounces=3;s.render.threads_mode='FIXED';s.render.threads=2
s.render.resolution_x=1040;s.render.resolution_y=600;s.render.resolution_percentage=100;s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=78
s.world=bpy.data.worlds.new('Cool roof light');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.74,.83,1,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.65
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.20
def lin(s):
 v=int(s,16)/255;return ((v+.055)/1.055)**2.4 if v>.04045 else v/12.92
for key,g in m['groups'].items():
 v=g['v'];ii=g['i'];vs=list(zip(v[0::3],v[1::3],v[2::3]));faces=list(zip(ii[0::3],ii[1::3],ii[2::3]));me=bpy.data.meshes.new(key);me.from_pydata(vs,[],faces);me.update();ob=bpy.data.objects.new(key,me);s.collection.objects.link(ob)
 mat=bpy.data.materials.new(key);mat.use_nodes=True;nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');c=m['materials'][key][0][1:];rgb=tuple(lin(c[a:a+2]) for a in [0,2,4])+(1,);bs.inputs['Base Color'].default_value=rgb
 bs.inputs['Roughness'].default_value=.36 if key=='chrome' else .72;bs.inputs['Metallic'].default_value=.64 if key in ['chrome','edge','iron','steel'] else .03
 if len(m['materials'][key])>1:
  tex=nt.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(base+'/art/'+m['materials'][key][1]+'.jpg');nt.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
  layer=me.uv_layers.new(name='map');uv=g['uv'];layer.data.foreach_set('uv',[z for i in ii for z in uv[i*2:i*2+2]])
  if key in ['brick','timber','floor','turf','rubber']:
   bu=nt.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.18;bu.inputs['Distance'].default_value=.015;nt.links.new(tex.outputs['Color'],bu.inputs['Height']);nt.links.new(bu.outputs[0],bs.inputs['Normal'])
 if key=='glass':
  out=nt.nodes.get('Material Output');transparent=nt.nodes.new('ShaderNodeBsdfTransparent');transparent.inputs[0].default_value=(.89,.94,.99,1);nt.links.new(transparent.outputs[0],out.inputs['Surface'])
 if key=='light':bs.inputs['Emission Color'].default_value=(1,.82,.53,1);bs.inputs['Emission Strength'].default_value=3
 me.materials.append(mat)
def light(name,typ,loc,direction,energy,size,col):
 data=bpy.data.lights.new(name,typ);data.energy=energy;data.color=col
 if typ=='AREA':data.shape='DISK';data.size=size
 if typ=='SUN':data.angle=math.radians(3)
 ob=bpy.data.objects.new(name,data);s.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler()
light('Raking daylight','SUN',(0,0,8),(-1,.42,-.56),3.8,0,(1,.81,.62))
for i in range(3):light('Window bounce','AREA',(13.4,1.8+i*5,2.9),(-1,0,-.38),680,3.0,(.78,.86,1))
for i in range(3):light('Roof bounce','AREA',(5.0,1.8+i*5,3.34),(0,0,-1),360,4,(1,.90,.74))
light('Change light','AREA',(1.6,2.1,2.54),(0,0,-1),85,1.1,(1,.91,.81))
cam=bpy.data.cameras.new('Eye 1600');camob=bpy.data.objects.new('Walk camera',cam);s.collection.objects.link(camob);s.camera=camob;cam.type='PERSP';cam.lens_unit='FOV';cam.sensor_fit='VERTICAL';cam.angle_y=math.radians(p['fov']);cam.clip_start=.06;cam.clip_end=65
for k,z in p['zones'].items():
 if '--' in sys.argv and k not in sys.argv[sys.argv.index('--')+1:]:continue
 x,y=z['at'];lx,h,ly=z['look'];camob.location=Vector((x/1000,y/1000,p['eye']/1000));camob.rotation_euler=(Vector((lx/1000,ly/1000,h/1000))-camob.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=base+'/art/view-'+k+'.webp';bpy.ops.render.render(write_still=True)
