"""Offline Cycles CPU, no downloads. blender -b -t 2 -P tools/render.py [-- id ...]"""
import bpy, json, math, sys, bmesh
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
D=json.loads((root/'scene.js').read_text().split('=',1)[1][:-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
def sr(c):
 v=int(c,16)/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def col(c):return [sr(c[i:i+2]) for i in [0,2,4]]+[1.]
mats={}
for k,v in D['mats'].items():
 m=bpy.data.materials.new(k);m.use_nodes=True;mat=m.node_tree;n=mat.nodes;L=mat.links.new;bs=n.get('Principled BSDF');base=col(v);bs.inputs['Base Color'].default_value=base;bs.inputs['Roughness'].default_value=.75
 tex=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';L(tex.outputs['Object'],mapping.inputs[0]);mapping.inputs[1].default_value=(3.5,20,12) if k in ('floor','oak','maple') else (1,1,1)
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=2.4 if k in ('floor','oak','maple') else 8;noise.inputs['Detail'].default_value=3.2;L(mapping.outputs[0],noise.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB');r=ramp.color_ramp
 r.elements[0].position=.12;r.elements[0].color=[q*.77 for q in base[:3]]+[1]
 r.elements[1].position=.85;r.elements[1].color=[min(q*1.16,1) for q in base[:3]]+[1];L(noise.outputs['Fac'],ramp.inputs['Fac']);L(ramp.outputs[0],bs.inputs['Base Color'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.0025;L(noise.outputs['Fac'],bump.inputs['Height']);L(bump.outputs[0],bs.inputs['Normal'])
 if k in ('steel','brass'):bs.inputs['Metallic'].default_value=.71;bs.inputs['Roughness'].default_value=.33
 if k=='glow':bs.inputs['Emission Color'].default_value=col('fff0ca');bs.inputs['Emission Strength'].default_value=1.2
 mats[k]=m
cache={}
def object3(mesh,k,loc):
 ob=bpy.data.objects.new(k,mesh);bpy.context.collection.objects.link(ob);ob.location=[v/1000 for v in loc];return ob
def solid(t,s,m,b):
 key=(t,tuple(s),m,b)
 if key in cache:return cache[key]
 bm=bmesh.new()
 if t=='box':bmesh.ops.create_cube(bm,size=1)
 elif t=='ell':bmesh.ops.create_uvsphere(bm,u_segments=14,v_segments=8,radius=.5)
 else:bmesh.ops.create_cone(bm,cap_ends=True,segments=20,radius1=.5,radius2=.5,depth=1)
 for v in bm.verts:v.co=Vector([v.co[i]*s[i]/1000 for i in range(3)])
 if b and min(s)>2*b:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=b/1000,segments=3,affect='EDGES',profile=.5)
 if t=='ell':
  for f in bm.faces:f.smooth=True
 if t=='cyl':
  for f in bm.faces:f.smooth=len(f.verts)<=4
 bm.normal_update();me=bpy.data.meshes.new(t);bm.to_mesh(me);bm.free();me.materials.append(mats[m]);cache[key]=me;return me
def path(pts,m,r):
 curve=bpy.data.curves.new('tube','CURVE');curve.dimensions='3D';curve.bevel_depth=r/1000;curve.bevel_resolution=2;curve.use_fill_caps=True;sp=curve.splines.new('POLY');sp.points.add(len(pts)-1)
 for p,co in zip(sp.points,pts):p.co=(*[v/1000 for v in co],1)
 curve.materials.append(mats[m]);return object3(curve,'seam',(0,0,0))
groups={}
for p in D['parts']:
 t,m,v,s=p['t'],p['m'],p['p'],p['s']
 if t in ('box','ell','cyl'):
  ob=object3(solid(t,s,m,p.get('b',0)),m,v);ob.rotation_euler[2]=p.get('r',0)
 elif t=='bar':ob=path([v,s],m,p['rad'])
 elif t=='path':ob=path(p['pts'],m,p['rad'])
 else:
  verts=[];faces=[];N=max(24,p['n']*9);w,d,h=s
  for i in range(N+1):
   u=i/N;wave=math.sin(u*2*math.pi*p['n']);trans=d*wave/2
   for j in range(5):
    f=j/4;along=(u-.5)*w*(.98+.02*(1-f));offs=trans*(1.15-.15*f)+10*math.sin(f*math.pi+u*5);zz=h*f+8*wave*(1-f)
    verts.append(tuple(q/1000 for q in ((along,offs,zz) if p['axis']=='x' else (offs,along,zz))))
    if j and i:
     k=i*5+j;faces.append((k-6,k-5,k,k-1))
  me=bpy.data.meshes.new('pleats');me.from_pydata(verts,[],faces);me.materials.append(mats[m]);ob=object3(me,'pleated linen',v)
  for f in me.polygons:f.use_smooth=True
 if p['a']!='all':groups.setdefault(p['a'],[]).append(ob)
# morning light through the east-facing linen windows (+x,+y,-z), and a broad cool sky
s=bpy.context.scene;s.world=bpy.data.worlds.new('studio sky');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.84,.88,1,1);bg.inputs[1].default_value=1.05
def light(name,kind,loc,target,power,color,size):
 d=bpy.data.lights.new(name,kind);d.energy=power;d.color=color;ob=bpy.data.objects.new(name,d);s.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
 if kind=='SUN':d.angle=size
 else:d.shape='DISK';d.size=size
light('window sun','SUN',(-7,1,6),(5,5,0),3.4,(1,.83,.63),math.radians(2.1))
for x,y,a,b in [(7.3,1,4.2,5),(14.2,6.8,14.2,9.2),(13.3,.85,15.2,1.8),(3.6,9,1.3,10.9),(6.6,9,6.1,11.2),(8.5,9,9.1,11.2)]:light('soft ceiling bounce','AREA',(x,y,2.98),(a,b,.5),145 if x<10 else 230,(1,.93,.84),3.2)
d=bpy.data.cameras.new('eye');cam=bpy.data.objects.new('eye',d);s.collection.objects.link(cam);s.camera=cam;d.clip_start=.04;d.lens=23;d.sensor_width=36
s.render.engine='CYCLES';s.cycles.device='CPU';s.render.threads_mode='FIXED';s.render.threads=2;s.cycles.samples=32;s.cycles.use_denoising=False;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=3;s.cycles.adaptive_threshold=.075
s.render.resolution_x=1120;s.render.resolution_y=694;s.render.resolution_percentage=100;s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=84;s.view_settings.view_transform='AgX';s.view_settings.exposure=.35
targets=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
quick='quick' in targets
if quick:
 targets.remove('quick');s.cycles.samples=12
guide='guide' in targets
if guide:
 targets.remove('guide')
 # A noiseless geometry-and-material guide lets the offline filter protect the edges of the rails, cloth and seams.
 s.cycles.samples=2;s.cycles.max_bounces=0;s.view_settings.view_transform='Standard';s.view_settings.exposure=0
 for k,m in mats.items():
  nt=m.node_tree;nt.nodes.clear();out=nt.nodes.new('ShaderNodeOutputMaterial');em=nt.nodes.new('ShaderNodeEmission');norm=nt.nodes.new('ShaderNodeNewGeometry');mix=nt.nodes.new('ShaderNodeVectorMath');mix.operation='SCALE';mix.inputs['Scale'].default_value=.18;nt.links.new(norm.outputs['Normal'],mix.inputs[0]);add=nt.nodes.new('ShaderNodeVectorMath');add.operation='ADD';add.inputs[1].default_value=tuple(.20+x*.58 for x in col(D['mats'][k])[:3]);nt.links.new(mix.outputs[0],add.inputs[0]);nt.links.new(add.outputs[0],em.inputs[0]);nt.links.new(em.outputs[0],out.inputs[0])
for r in D['plan']['rooms']:
 for mode in (['reformer','bare'] if r['id']=='reformer' else ['mat','stretch','bare-yoga'] if r['id']=='yoga' else [r['id']]):
  if targets and mode not in targets:continue
  for a,obs in groups.items():
   for ob in obs:ob.hide_render=(a!=mode)
  x,y=r['stand'];cam.location=(x/1000,y/1000,1.6);cam.rotation_euler=(Vector([k/1000 for k in r['look']])-cam.location).to_track_quat('-Z','Y').to_euler()
  s.render.filepath=str(Path('/tmp')/('pleatmere-guide-'+mode+'.png') if guide else root/'art'/(mode+'.webp'));s.render.image_settings.file_format='PNG' if guide else 'WEBP';bpy.ops.render.render(write_still=True)
