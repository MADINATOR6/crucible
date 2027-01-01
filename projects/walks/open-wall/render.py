"""Recreate the six local Cycles views, no downloaded models or textures. blender -b -t 2 -P render.py"""
import bpy, math, os, sys, random
from pathlib import Path
base=Path(__file__).resolve().parent;os.chdir(base);sys.path.insert(0,str(base))
from author import m,L,p,profiles
from mathutils import Vector,Quaternion,Matrix
from collections import defaultdict
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=int(os.getenv('WALL_SAMPLES',10));sc.cycles.use_denoising=False;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=1;sc.render.threads_mode='FIXED';sc.render.threads=2
sc.render.resolution_x=int(os.getenv('WALL_WIDTH',1180));sc.render.resolution_y=round(sc.render.resolution_x*0.595);sc.render.resolution_percentage=100
sc.render.image_settings.file_format='WEBP';sc.render.image_settings.quality=83;sc.render.image_settings.color_mode='RGB'
sc.world=bpy.data.worlds.new('Garden sky');sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.78,.91,1,1);bg.inputs[1].default_value=.69
sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.44
def linear(c):v=int(c,16)/255;return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
materials={}
for name,hx in m.items():
 col=[linear(hx[s:s+2]) for s in (0,2,4)]
 mat=bpy.data.materials.new(name);mat.diffuse_color=(*col,1);mat.use_nodes=True;nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=.71
 if name in ['brass','steel']:bs.inputs['Metallic'].default_value=.55;bs.inputs['Roughness'].default_value=.3
 if name in ['glaze','stone','iron']:bs.inputs['Roughness'].default_value=.37
 wood=name in ['oak','oakdark','oaklight','oakfloor','cedar']; textured= wood or name in ['stone','linen','green','moss','fabric','plaster','clay','brick','tile']
 if textured:
  coord=nt.nodes.new('ShaderNodeNewGeometry');scale=nt.nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(41,1.9,12) if wood else ((56,54,65) if name in ['green','moss','fabric','linen'] else (13,13,13))
  nt.links.new(coord.outputs['Position'],scale.inputs[0])
  tex=nt.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=1.1;tex.inputs['Detail'].default_value=3.5;tex.inputs['Roughness'].default_value=.77
  nt.links.new(scale.outputs[0],tex.inputs['Vector'])
  ramp=nt.nodes.new('ShaderNodeValToRGB');fac=.53 if wood else .83;up=1.27 if wood else 1.13
  ramp.color_ramp.elements[0].position=.21;ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[0].color=(*[t*fac for t in col],1);ramp.color_ramp.elements[1].color=(*[min(1,t*up) for t in col],1)
  nt.links.new(tex.outputs['Fac'],ramp.inputs[0]);nt.links.new(ramp.outputs[0],bs.inputs['Base Color'])
  bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.0008 if wood else .0014
  nt.links.new(tex.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs[0],bs.inputs['Normal'])
 materials[name]=mat
# Merge all components by material + state for modest memory/render builds.
groups=defaultdict(lambda:[[],[],[]])
def append(key,vs,fs,smooth=False):
 V,F,S=groups[key];n=len(V);V.extend(vs);F.extend([tuple(i+n for i in f) for f in fs]);S.extend([smooth]*len(fs))
def XYZ(x,z,h):return Vector((x/1000,-z/1000,h/1000))
def ring_mesh(rings,n):
 vs=[];fs=[]
 for rad,h in rings:
  for j in range(n):
   a=j*2*math.pi/n;vs.append(Vector((math.cos(a)*rad,math.sin(a)*rad,h)))
 for i in range(len(rings)-1):
  for j in range(n):fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
 fs.append(tuple(reversed(range(n))));fs.append(tuple(range(len(vs)-n,len(vs))))
 return vs,fs
for t,mat,st,*d in L:
 key=(st,mat)
 if t=='b':
  x,z,h,w,dep,ht,rr,rot=d;origin=XYZ(x,z,h);hw,hd,hh=w/2000,dep/2000,ht/2000
  a=-math.radians(rot);c=math.cos(a);s=math.sin(a);R=min(rr/1000,hw*.83,hd*.83,hh*.83)
  # Face grids include a 3-piece bevel normal; material remains flat away from edge.
  ext=[hw,hd,hh];vs=[];fs=[]
  for ax,u,v,sg in [(0,1,2,1),(0,2,1,-1),(1,2,0,1),(1,0,2,-1),(2,0,1,1),(2,1,0,-1)]:
   def axis(e):return [-e,-e+R,e-R,e] if R>.0001 else [-e,e]
   aa=axis(ext[u]);bb=axis(ext[v]);start=len(vs)
   for bv in bb:
    for av in aa:
     pt=[0,0,0];pt[ax]=sg*ext[ax];pt[u]=av;pt[v]=bv
     if R>.0001:
      lim=[min(max(o,-e+R),e-R) for o,e in zip(pt,ext)]; delta=Vector(pt)-Vector(lim);pt=Vector(lim)+delta.normalized()*R
     xx,yy,zz=pt;vs.append(origin+Vector((c*xx-s*yy,s*xx+c*yy,zz)))
   n=len(aa)
   for j in range(len(bb)-1):
    for i in range(n-1):
     k=start+j*n+i;fs.append((k,k+1,k+1+n,k+n))
  append(key,vs,fs)
 elif t=='r':
  a=XYZ(*d[:3]);b=XYZ(*d[3:6]);v=b-a;q=v.to_track_quat('Z','Y')
  vs,fs=ring_mesh([(d[6]/1000,0),(d[7]/1000,v.length)],14);append(key,[a+q@vv for vv in vs],fs,True)
 elif t=='v':
  x,z,h,k,shape=d;c=XYZ(x,z,h);vs,fs=ring_mesh([(rad*k/1000,y*k/1000) for rad,y in profiles[shape]],28)
  append(key,[c+v for v in vs],fs,True)
 elif t=='e':
  x,z,h,w,dep,ht,rot=d;c=XYZ(x,z,h);vs,fs=ring_mesh([(max(.001,math.sin(math.pi*i/10)), -math.cos(math.pi*i/10)) for i in range(11)],18)
  a=-math.radians(rot);co,si=math.cos(a),math.sin(a)
  append(key,[c+Vector((co*v.x*w/2000-si*v.y*dep/2000,si*v.x*w/2000+co*v.y*dep/2000,v.z*ht/2000)) for v in vs],fs,True)
for (st,mat),(vs,fs,sm) in groups.items():
 me=bpy.data.meshes.new(st+' '+mat); me.from_pydata(vs,[],fs);me.update();ob=bpy.data.objects.new(st+' '+mat,me);sc.collection.objects.link(ob);me.materials.append(materials[mat]);me.polygons.foreach_set('use_smooth',sm);ob['state']=st
def light(name,typ,pos,target,energy,col,size):
 data=bpy.data.lights.new(name,typ);o=bpy.data.objects.new(name,data);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();data.energy=energy;data.color=col
 if typ=='SUN':data.angle=size
 else:data.shape='DISK';data.size=size
light('Side sun','SUN',(-12,3,7),(2,-2,0),5.4,(1,.88,.69),.037)
light('Cool living bounce','AREA',(3.9,-5.3,2.68),(3,-3,0),176,(.82,.89,1),3.7)
light('Warm kitchen bounce','AREA',(2.2,-1.8,2.69),(1,-.4,0),112,(1,.94,.81),2)
light('Dining bounce','AREA',(6,-2.2,2.7),(6,-2.2,0),96,(1,.95,.85),2)
cam=bpy.data.cameras.new('eye');ob=bpy.data.objects.new('eye',cam);sc.collection.objects.link(ob);sc.camera=ob
cam.sensor_fit='VERTICAL';cam.sensor_height=24;cam.lens=24/(2*math.tan(math.radians(p['fov']/2)));cam.clip_start=.035
for st in ['open','closed']:
 for n in sc.objects:
  if 'state' in n:n.hide_render=n['state'] not in ('both',st)
 for room,r in p['rooms'].items():
  if os.getenv('WALL_ONLY') and room+'-'+st not in os.environ['WALL_ONLY'].split(','):continue
  x,z=r['eye'];xx,zz=r['look'];ob.location=XYZ(x,z,p['eye']);target=XYZ(xx,zz,1375 if room=='living' else 1210);ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
  sc.render.filepath=str(Path(os.getenv('WALL_OUT',str(base/'views')))/(room+'-'+st+'.webp'));bpy.ops.render.render(write_still=True)
