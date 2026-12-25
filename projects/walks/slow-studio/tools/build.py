"""Generate local plan and mesh descriptions. Coordinates: X west, Y south, Z up. All dims millimetres."""
from pathlib import Path
import json, math, random
root=Path(__file__).resolve().parents[1]
random.seed(424)
rooms=[
 ('reformer','Carriage room',[0,0,10000,8400],[9010,680],[3700,5720,770],'Eight maple carriages, two quiet rows.'),
 ('entry','Arrival shelf',[10000,0,16800,3250],[11100,970],[15700,1400,1100],'Leave your shoes at the slatted maple shelf.'),
 ('yoga','Mat room',[10000,3250,16800,11600],[11000,4290],[14200,9500,790],'Linen curtains frame a floor that changes with the practice.'),
 ('quiet','Quiet corner',[0,8400,5400,11600],[4500,9000],[1700,10600,850],'A low window seat sits outside the class rooms.'),
 ('change-a','Changing room A',[5400,8400,7700,11600],[6850,9050],[6000,10900,1260],'A low bench and brass pegs for a coat or towel.'),
 ('change-b','Changing room B',[7700,8400,10000,11600],[8910,9080],[9400,11050,1100],'A second changing room with its own bench.')]
plan=dict(units='mm',ceiling=3250,doorClearHeight=2220,doorMinimum=820,eye=1600,bodyRadius=210,knee=470,head=1750,fov=60,footprint=[0,0,16800,11600],entrance=[12500,450],rooms=[dict(id=r[0],name=r[1],bounds=r[2],stand=r[3],look=r[4],caption=r[5]) for r in rooms],walls=[],doors=[],obstacles=[],windows=[])
plan['setups']={
 'reformer':dict(label='Reformer',room='reformer',free=3,max=8,detail='Three folded towels mark the example places.'),
 'mat':dict(label='Mat',room='yoga',free=4,max=6,detail='Six mats are out; four have a block and linen.'),
 'stretch':dict(label='Stretch',room='yoga',free=2,max=4,detail='Four mats are set with bolsters for stretch.')}
materials={'clay':'c99980','plaster':'dfc9b4','ceiling':'f2e5d4','maple':'d0a777','oak':'b7845a','floor':'dbbb98','flax':'e7d6b8','linen':'ddcfb6','cream':'efe7d1','terr':'a55940','cider':'b77a55','umber':'704c3d','blue':'4e646d','sea':'78878a','night':'384b54','steel':'8a8580','dark':'463b37','brass':'ab8554','leaf':'74775b','stalk':'725c45','stone':'cab59f','shadow':'8a7163','glass':'f4e4c7','glow':'fff3d9','outside':'b4b1a0','sky':'d7ddda'}
spec=[]; active='all'
def add(t,m,p,s,**kw):spec.append(dict(t=t,m=m,p=list(p),s=list(s),a=active,**kw))
def box(m,x,y,z,w,d,h,b=0,rot=0):add('box',m,[x,y,z],[w,d,h],b=b,r=rot)
def ell(m,x,y,z,w,d,h):add('ell',m,[x,y,z],[w,d,h])
def cyl(m,x,y,z,w,d,h):add('cyl',m,[x,y,z],[w,d,h])
def bar(m,a,b,r):add('bar',m,a,b,rad=r)
def obs(id,x,y,w,d,z0=0,z1=900,a='all'):plan['obstacles'].append(dict(id=id,rect=[x-w/2,y-d/2,x+w/2,y+d/2],z=[z0,z1],mode=a))
def wall(axis,at,v1,v2,lower=0,upper=3250,mat='plaster'):
 x,y,w,d=(at,(v1+v2)/2,130,v2-v1) if axis=='x' else ((v1+v2)/2,at,v2-v1,130)
 box(mat,x,y,(upper+lower)/2,w,d,upper-lower,4); plan['walls'].append(dict(rect=[x-w/2,y-d/2,x+w/2,y+d/2],z=[lower,upper]))
 if lower==0:box('oak',x,y,40,w+14,d+14,80,4)
def line(axis,at,lo,hi,openings,mat='plaster'):
 p=lo
 for ca,wd,typ in openings:
  a,b=ca-wd/2,ca+wd/2; wall(axis,at,p,a,mat=mat);p=b
  def local(v,z,long,thick,h,m,offset=0):
   if axis=='x':box(m,at+offset,v,z,thick,long,h,4)
   else:box(m,v,at+offset,z,long,thick,h,4)
  if typ=='door':
   wall(axis,at,a,b,2220,3250,mat); local(a+18,1100,36,165,2200,'oak');local(b-18,1100,36,165,2200,'oak');local(ca,2200,wd,165,40,'oak')
   for vj in [a+18,b-18]:
    xj,yj,wj,dj=(at,vj,165,36) if axis=='x' else (vj,at,36,165)
    obs('door jamb',xj,yj,wj,dj,0,2200)
   plan['doors'].append(dict(axis=axis,at=at,center=ca,clear=wd-72,height=2180))
   # open doors sit back against the adjacent wall outside the opening (sliding leaf)
   local(b+wd/2,1080,wd-90,42,2150,'maple',95);local(b+160,1050,24,28,190,'brass',131)
   x,y,w,d=(at+95,b+wd/2,80,wd-90) if axis=='x' else (b+wd/2,at+95,wd-90,80)
   obs('sliding door',x,y,w,d,0,2155)
  else:
   wall(axis,at,a,b,0,640,mat);wall(axis,at,a,b,2830,3250,mat)
   for v in [a+22,ca,b-22]:local(v,1740,44,110,2200,'maple')
   for z in (640,2550,2820):local(ca,z,wd+30,170,50,'maple')
   plan['windows'].append([axis,at,a,b,640,2830])
 wall(axis,at,p,hi,mat=mat)
line('x',0,0,11600,[(2900,3950,'win'),(6900,2840,'win'),(10000,2200,'win')])
line('x',16800,0,11600,[(1790,2100,'win'),(7380,4700,'win')])
line('y',0,0,16800,[(12350,1320,'door')],'clay')
line('y',11600,0,16800,[(3250,2500,'win'),(15100,2050,'win')],'clay')
line('x',10000,0,11600,[(1430,1450,'door'),(7700,1160,'door')])
line('y',8400,0,10000,[(4360,1100,'door'),(6700,1140,'door'),(8920,1140,'door')],'clay')
for x in (5400,7700):wall('x',x,8400,11600)
line('y',3250,10000,16800,[(11900,1300,'door')],'clay')
box('floor',8400,5800,-80,16800,11600,160,10)
box('ceiling',8400,5800,3310,17000,11800,120)
# timber plank seams, end joints; long enough to read as grain without a noisy checkerboard
for x in range(180,16800,226):
 box('stone',x,5800,1,2,11600,2)
 for y in range(400+(x*13)%2600,11600,3100):box('stone',x-113,y,1,223,3,2)
# linen drops along the morning and garden windows; folded surfaces with a real lower hem
def curtain(x,y,w,axis='y',h=2540,bottom=210):
 add('cloth','linen',[x,y,bottom],[w,110,h],axis=axis,n=int(w/82))
for y,w in [(1210,660),(4300,580),(5610,620),(7960,610),(8910,680)]:curtain(140,y,w)
curtain(16625,5360,860);curtain(16625,9190,690)
# framed signature textile relief: overlapping topographic arcs made from curved reeds on a linen ground
def art(x,y,z,w,h):
 box('oak',x,y,z,w+85,46,h+85,12);box('flax',x,y-30,z,w,28,h,5)
 for i in range(11):
  rad=w*(.14+i*.024); cX=x-w*.08; cZ=z-h*.12
  points=[(cX-rad,y-55,z-h*.43),(cX-rad,y-55,cZ)]
  points += [(cX+math.cos(math.pi-j*math.pi/22)*rad,y-55,cZ+math.sin(math.pi-j*math.pi/22)*rad) for j in range(1,23)]
  points += [(cX+rad,y-55,z-h*.43)];add('path','terr' if i in [2,3,4,8] else 'cider',[0,0,0],[],pts=points,rad=w*.0065)
art(2200,8299,1670,2200,1950);art(13090,11499,1710,1640,1590)
# reformer, 2360 mm long and 700 mm wide; exposed rails and floating padded carriage
for row,cy in enumerate((2970,6460)):
 for col,cx in enumerate((1500,3750,6000,8250)):
  obs('reformer '+str(row*4+col+1),cx,cy,740,2360,0,850)
  for sx in [-1,1]:
   box('maple',cx+sx*329,cy,260,48,2360,200,13)
   box('steel',cx+sx*285,cy,340,20,2170,19,6)
   for sy in [-1,1]:
    box('oak',cx+sx*300,cy+sy*1050,86,102,136,172,15)
    cyl('dark',cx+sx*300,cy+sy*1050,10,78,95,17)
   bar('steel',(cx+sx*267,cy+1000,290),(cx+sx*267,cy+1090,688),19)
   ell('dark',cx+sx*267,cy+1090,688,43,53,47)
   bar('umber',(cx+sx*267,cy+1090,688),(cx+sx*187,cy+400,416),6)
   bar('steel',(cx+sx*315,cy-959,275),(cx+sx*315,cy-855,664),19)
  box('maple',cx,cy+1150,260,688,60,204,13);box('maple',cx,cy-1110,260,688,140,200,13)
  box('night',cx,cy-1070,367,666,190,33,10)
  box('oak',cx,cy+140,365,594,1170,30,8);box('blue',cx,cy+140,408,610,1180,83,28)
  box('blue',cx,cy+800,407,280,270,55,19)
  for sx in [-1,1]:
   box('blue',cx+sx*191,cy+600,507,91,135,137,23)
  bar('night',(cx-326,cy-855,664),(cx+326,cy-855,664),30)
  for j in range(5):bar('steel',(cx-135+j*66,cy-987,302),(cx-135+j*66,cy-398,316),7)
  if (row,col) in ((0,2),(1,1),(1,3)):
   active='reformer';box('cream',cx,cy-260,472,480,258,49,14);box('flax',cx,cy-266,499,472,248,24,12)
   for j in [-1,1]:box('cider',cx,cy-266+j*83,512,456,8,2)
   active='all'
# yoga room modes: four/six mats; each useable but footprints blocked from walk
for i,(x,y) in enumerate([(12150,5640),(14930,5640),(12150,8000),(14930,8000),(12150,10230),(14930,10230)]):
 for mode in ('mat','stretch'):
  if mode=='stretch' and i>=4:continue
  active=mode;box('sea' if mode=='mat' else 'blue',x,y,11,730,1740,21,11)
  for off in [-685,685]:box('flax',x,y+off,22,700,7,2)
  obs('mat '+str(i),x,y,730,1740,0,22,mode)
  if mode=='stretch':
   bar('terr',(x-250,y+510,143),(x+250,y+510,143),128);box('flax',x,y-550,57,370,230,70,11)
   obs('bolster '+str(i),x,y+510,770,370,0,280,mode)
  elif i<4:
   box('cider',x+215,y+610,65,220,140,95,11);box('flax',x-100,y+610,49,240,160,52,8)
  active='all'
# a generous cubby wall, two entrance benches, shoe shapes inside the bays
for y in [180,3040]:
 cx=14750; box('maple',cx,y,600,3340,380,50,14);box('maple',cx,y,260,3340,380,46,13);obs('shoe ledge',cx,y,3340,410,0,720)
 for dx in range(-1500,1601,500):box('oak',cx+dx,y,316,38,365,564,8)
 for j in range(5):
  for s in [-1,1]:ell('cream' if j%2 else 'blue',cx-1220+j*500+s*54,y,320,72,205,78)
# feature shelving wall ends with planter; bench and cushions
def bench(x,y,w,d,mat):
 box('maple',x,y,386,w,d,84,22)
 for xoff in [-w*.35,w*.35]:box('oak',x+xoff,y,182,68,d*.78,365,12)
 box(mat,x,y,458,w-45,d-18,88,30);obs('bench',x,y,w,d,0,540)
bench(2050,11240,2850,560,'sea');bench(5900,11210,790,490,'flax');bench(9110,11340,1310,390,'blue')
for x in [1250,1850,2700]:ell('clay' if x==1850 else 'flax',x,11370,637,472,172,400)
# changing mirrors, recessed trim; wall pegs and a hanging linen towel
for x in [5840,9530]:
 box('oak',x,11505,1780,635,42,1370,19);box('sea',x,11476,1780,596,15,1332,12)
 for dx in (-190,0,190):bar('brass',(x+dx,11480,900),(x+dx,11415,930),15)
 curtain(x-120,11420,230,'x',470,412)
# organic floor urns, sparse sculptural branch sprays
def plant(x,y,sc):
 def S(n):return n*sc
 cyl('terr',x,y,S(270),S(405),S(405),S(530));cyl('umber',x,y,S(533),S(370),S(370),12)
 for i in range(8):
  a=random.uniform(0,6.28);r=random.uniform(190,420)*sc
  tx=x+math.cos(a)*r;ty=y+math.sin(a)*r;top=S(random.randint(1030,1660))
  bar('stalk',(x,y,S(495)),(tx,ty,top),S(8))
  for j in range(4):
   f=.57+j*.12;lx=x+(tx-x)*f;ly=y+(ty-y)*f;lz=S(495)+(top-S(495))*f
   ell('leaf',lx+math.cos(a)*S(31),ly+math.sin(a)*S(26),lz,S(84),S(52),S(99))
 obs('urn',x,y,S(475),S(475),0,S(1600))
for pp in [(550,7800,1.05),(490,10990,.95),(16190,2880,.9),(16150,10900,1.0)]:plant(*pp)
# lower half of original outside scenery behind actual open windows
for i in range(15):
 x=-3100-random.random()*1200;y=i*1050-1300;h=random.uniform(2600,3900)
 bar('stalk',(x,y,0),(x+90,y,h),37)
 for j in range(5):ell('outside',x+random.uniform(-590,590),y+random.uniform(-520,520),h+random.uniform(-360,270),1000,870,750)
# The garden windows look onto a slatted privacy garden, not a featureless sky.
box('plaster',20150,5800,530,120,15400,1060,14)
for j in range(73):
 yy=-500+j*176
 box('oak' if j%5 else 'maple',19100,yy,865+(j%3)*12,58,36,1730+(j%3)*24,5)
for yv in [1100,5500,9300]:
 for k in range(6):
  cx=19800+random.uniform(-200,200);cy=yv+random.uniform(-610,610);height=random.uniform(1800,2950)
  bar('stalk',(cx,cy,700),(cx-100,cy+110,height),13)
  for n in range(4):
   ell('leaf',cx+random.uniform(-115,115),cy+random.uniform(-180,180),height-random.uniform(0,450),144,96,202)
for x in [2600,7600,13400]:
 for y in [2850,6530,10200]:
  cyl('oak',x,y,3225,152,152,38);cyl('glow',x,y,3199,124,124,12)
(root/'plan.json').write_text(json.dumps(plan,indent=1))
(root/'scene.js').write_text('window.STUDIO='+json.dumps(dict(plan=plan,mats=materials,parts=spec),separators=(',',':'))+';')
print(len(spec),'parts')
