"""Original concept, x across, z toward garden, y up. All model lengths in mm."""
import json, math, random
from pathlib import Path
random.seed(21)
P={'name':'Wattlefold Mews','builder':'Threadclay Works','units':'mm','width':6000,'length':12600,'gardenEnd':15700,'storey':2880,'eye':1600,'fov':61,'doorClear':820,'benchTop':900,'stair':{'x0':4690,'x1':5870,'z0':1980,'going':265,'rise':180,'count':16},'pal':{},'pieces':[],'walls':[],'solids':[],'doors':[],'rooms':[]}
for v in """chalk e4d8bd
plaster f2e9d4
edge cfc0aa
brick a85643
mortar c49779
clay c1775c
rose b16a57
ox 924b40
green 26493b
leaf 64764b
lime 99a774
olive 70835b
slate 56634c
coal 32372f
brass b18e56
walnut 875538
oak b08760
lightwood caa37c
stone d7cdb6
flax d0bf9f
cream ebe1c8
rust b45135
linen a3aa92
pot a96143
tile a2b1a4
bone e7e2cf
paper e6d8bd
sand c9b695
blue 758f90
shadow 6a604c""".splitlines():
 k,c=v.split();P['pal'][k]=c
PC=P['pieces'];S=P['solids']
def box(mat,x,y,z,w,h,d,b=4,rot=0,obs=False):
 PC.append(['b',mat,*map(round,(x,y,z,w,h,d,b,rot))])
 if obs:
  assert rot==0
  S.append([round(x-w/2),round(y-h/2),round(z-d/2),round(x+w/2),round(y+h/2),round(z+d/2)])
def cyl(mat,x,y,z,r0,r1,h,seg=20,obs=False):
 PC.append(['c',mat,*map(round,(x,y,z,r0,r1,h,seg))])
 if obs:S.append([x-max(r0,r1),y-h/2,z-max(r0,r1),x+max(r0,r1),y+h/2,z+max(r0,r1)])
def ell(mat,x,y,z,w,h,d,rot=0):
 PC.append(['e',mat,*map(round,(x,y,z,w,h,d,rot))])
def rod(mat,a,b,r,n=8):
 PC.append(['r',mat,*map(round,(*a,*b,r,n))])
def vase(mat,x,y,z,r,h):
 for t0,t1,r0,r1 in [(0,.1,.5,.75),(.1,.28,.75,1),(.28,.52,1,.94),(.52,.8,.94,.54),(.8,1,.54,.52)]:
  cyl(mat,x,y+h*(t0+t1)/2,z,r*r0,r*r1,h*(t1-t0))
 cyl('coal',x,y+h+1,z,r*.4,r*.4,2)
def plant(x,y,z,h,spread,base='pot'):
 vase(base,x,y,z,spread*.32,h*.3)
 for i in range(12):
  ang=i*2.399+random.random()*.2;out=spread*random.uniform(.5,1);top=y+h*random.uniform(.55,1)
  bx=x+math.cos(ang)*out;bz=z+math.sin(ang)*out
  rod('walnut',(x,y+h*.27,z),(bx,top,bz),8,6)
  for j in range(3):
   t=.55+j*.18;lx=x+(bx-x)*t;lz=z+(bz-z)*t;ly=y+h*.27+(top-y-h*.27)*t
   ell(random.choice(['leaf','lime','olive','slate']),lx,ly,lz,spread*.40,spread*.13,spread*.21,math.degrees(-ang))
def wall(axis,coord,start,end,low,high,mat='plaster',thick=110,trim=True):
 if end<=start or high<=low:return
 q=(start+end)/2; yy=(low+high)/2
 x,w,z,d=(coord,thick,q,end-start) if axis=='x' else(q,end-start,coord,thick)
 box(mat,x,yy,z,w,high-low,d,2,obs=True);P['walls'].append([axis,coord,start,end,low,high,thick])
 if trim and low in (0,2880):
  box('edge',x,low+39,z,w+(8 if axis=='x' else 0),78,d+(8 if axis=='z' else 0),3)
def opening(axis,c,a,b,lo,hi,base,yend):
 # timber lining on sides outside the measured clear opening
 for v in (a-13,b+13):
  if axis=='z':box('oak',v,(lo+hi)/2,c,26,hi-lo,150)
  else:box('oak',c,(lo+hi)/2,v,150,hi-lo,26)
 if axis=='z':box('oak',(a+b)/2,hi+13,c,b-a+52,26,150)
 else:box('oak',c,hi+13,(a+b)/2,150,26,b-a+52)
def partition(axis,c,s,e,a,b,lo,mat='plaster'):
 wall(axis,c,s,a,lo,lo+2660,mat);wall(axis,c,b,e,lo,lo+2660,mat);wall(axis,c,a,b,lo+2140,lo+2660,mat)
 opening(axis,c,a,b,lo,lo+2140,lo,lo+2660);P['doors'].append([axis,c,a,b,lo])
def window(axis,c,s,e,a,b,lo,sill,head,mat='plaster',floorh=2660):
 wall(axis,c,s,a,lo,lo+floorh,mat,180);wall(axis,c,b,e,lo,lo+floorh,mat,180)
 wall(axis,c,a,b,lo,lo+sill,mat,180);wall(axis,c,a,b,lo+head,lo+floorh,mat,180,False)
 for v in (a+20,(a+b)/2,b-20):
  if axis=='z':box('green',v,lo+(sill+head)/2,c,38,head-sill,72)
  else:box('green',c,lo+(sill+head)/2,v,72,head-sill,38)
 for y in (sill+22,head-22):
  if axis=='z':box('green',(a+b)/2,lo+y,c,b-a,44,108)
  else:box('green',c,lo+y,(a+b)/2,108,44,b-a)
 if axis=='z':box('oak',(a+b)/2,lo+sill-12,c,b-a+66,24,250)
 else:box('oak',c,lo+sill-12,(a+b)/2,250,24,b-a+66)
def planks(x0,x1,z0,z1,y):
 box('oak',(x0+x1)/2,y-72,(z0+z1)/2,x1-x0,142,z1-z0,1)
 # broad oak boards, irregular running joints, sparse individual grain strokes
 x=x0
 while x<x1:
  w=min(187,x1-x); zz=z0; first=random.randint(600,2250)
  while zz<z1:
   d=min(z1-zz,first);mat=random.choices(['lightwood','oak'],[6,1])[0]
   box(mat,x+w/2,y-3,zz+d/2,w-2,6,d-3,1);zz+=d;first=random.randint(1700,2600)
  x+=w
box('stone',3600,-66,-320,1600,132,890,10);planks(0,6000,0,12600,0);planks(0,4620,0,12600,2880);planks(4620,6000,0,1700,2880);planks(4620,6000,6220,12600,2880)
# White plaster soffits seal against the full-height walls, including the stair void.
for xa,xb,za,zb in ((0,4620,0,12600),(4620,6000,0,1700),(4620,6000,6220,12600)):
 box('plaster',(xa+xb)/2,2703,(za+zb)/2,xb-xa,86,zb-za,2)
box('plaster',3000,5660,6300,6000,240,12600,3)
box('olive',3000,-305,5200,32000,380,36000,8)
for floor in (0,2880):
 # left side windows with side sun, right stair lit from side
 window('x',90,0,12600,4100 if floor==0 else 5720,7500 if floor==0 else 6900,floor,1120 if floor==0 else 1510,2280)
 window('x',5910,0,12600,2200,5900,floor,1260,2380)
if True:
 # front entrance 820 mm clear, open door leaf folded inside
 partition('z',90,0,6000,3200,4020,0)
 box('green',3174,1050,524,46,2100,820,6,obs=True);box('brass',3220,1010,795,52,20,125)
 window('z',90,0,6000,720,3800,2880,770,2300)
 # garden wall partly open, retracted sliders with a fixed leaf at one end
 wall('z',12510,0,520,0,2660,'brick',180);wall('z',12510,5240,6000,0,2660,'brick',180)
 wall('z',12510,520,5240,2340,2660,'brick',180)
 for v in (560,1510,5200):box('green',v,1170,12510,54,2340,104)
 box('green',1020,50,12510,1000,85,96);box('green',2880,2314,12510,4660,52,100)
 S.append([520,0,12460,1540,2340,12562])
 window('z',12510,0,6000,700,5050,2880,760,2300)
# laundry left front wall with doorway in x-segment
partition('x',2200,0,3090,1720,2540,0);wall('z',3090,0,2255,0,2660)
# stair stringer side / baluster barrier + floor opening guard
for i in range(16):
 top=(i+1)*180;z=1980+i*265+132.5
 box('oak',5280,top/2,z,1180,top,265,3)
 box('lightwood',5280,top-13,z-8,1200,26,280,4)
 for j in range(2):
  zz=1980+i*265+j*132.5+32
  rod('green',(4694,top,zz),(4694,top+880,zz),12,8)
rod('oak',(4694,1035,1980),(4694,3820,6220),35,14)
S.append([4635,0,1970,4740,4000,6220])
# upper floor guards along open stair edge (handrail and balusters)
for i in range(31):
 z=1720+i*144
 rod('green',(4570,2880,z),(4570,3810,z),10)
rod('oak',(4570,3810,1690),(4570,3810,6220),32)
S.append([4530,2880,1670,4630,3840,6220])
wall('z',1700,4620,6000,2880,3880,'plaster')
# upper rooms: ensuite has side glazing, hall continuous
partition('z',3980,0,4560,3190,4010,2880);partition('x',2680,3980,7810,5150,5970,2880)
wall('z',7810,0,2680,2880,5540);partition('z',8020,0,6000,3520,4340,2880)
# panel leaf fixed open in room; matching grip
for axis,c,a,b,y in P['doors'][1:]:
 if axis=='x':
  box('chalk',c-416,y+1040,a-24,820,2080,44,4,obs=True);box('brass',c-720,y+1010,a+8,112,18,54)
 else:
  zd=1 if c==8020 else -1
  box('chalk',a-25,y+1040,c+zd*421,44,2080,820,4,obs=True);box('brass',a+12,y+1000,c+zd*718,70,18,97)
# wall tile grid using mm sizes
def tiled_x(x,y0,z0,z1,h,tw=150,th=75):
 box('edge',x,y0+h/2,(z0+z1)/2,24,h,z1-z0)
 for row in range(math.ceil(h/th)):
  z=z0
  while z<z1:
   w=min(tw,z1-z);box(random.choice(['tile','tile','linen']),x+15,y0+th*(row+.5),z+w/2,8,th-4,w-4,2);z+=w
def counter(x,z,d,y=0):
 box('coal',x,60+y,z,560,120,d-70)
 box('green',x,476+y,z,590,730,d,5,obs=True);box('stone',x,875+y,z,660,50,d+45,8,obs=True)
 n=max(1,round(d/610))
 for i in range(n):
  zz=z-d/2+(i+.5)*d/n
  box('green',x+307,y+477,zz,24,701,d/n-8,4);box('brass',x+332,y+735,zz,25,17,115,4)
counter(475,5480,4080)
tiled_x(190,900,3450,7500,225,170,75)
# sink inset, faucet with curved return, hob, hood
box('coal',485,902,4730,395,8,565,32);box('slate',485,909,4730,335,9,494,24)
rod('brass',(285,900,4770),(285,1250,4770),13,12);rod('brass',(285,1250,4770),(475,1250,4770),13,12);rod('brass',(475,1250,4770),(475,1200,4770),13,12)
box('coal',510,907,6430,444,14,650,14)
for zz in (6270,6570):
 for xx in (392,632):cyl('slate',xx,915,zz,74,74,4)
# kitchen island / stools, fluted oak end, ceramic vessel/paper
box('green',2200,438,5670,770,830,1840,20,obs=True);box('stone',2200,875,5670,925,50,1990,22,obs=True)
for i in range(20):box('oak',1834+i*39,462,4742,24,765,24,10)
vase('pot',2170,901,6090,125,270);plant(2220,901,5330,295,105,'bone')
def stool(x,z):
 cyl('oak',x,655,z,173,169,60,28,True)
 for dx,dz in ((-90,-90),(-90,90),(90,-90),(90,90)):
  rod('walnut',(x+dx*1.22,0,z+dz*1.22),(x+dx*.76,630,z+dz*.76),24)
for zz in (5300,6080):stool(2910,zz)
# laundry appliances, circular porthole model by concentric flattened ellipsoids oriented toward room
counter(500,1340,1780)
box('bone',535,430,1190,595,850,635,12,obs=True)
for xx,mat,sz in ((837,'coal',430),(861,'edge',374),(875,'blue',318)):
 ell(mat,xx,415,1190,22,sz,sz)
box('stone',760,760,1210,165,68,470,5);plant(460,900,1700,270,108,'pot')
# living room oak-slat plinth daybed on left wall, generous cushions on feet.
box('walnut',840,177,10110,1130,185,2780,45,obs=True)
box('flax',860,367,10110,1070,245,2720,82,obs=True)
box('flax',455,590,10110,280,660,2700,100,obs=True)
for i in range(3):box('cream',900,509,9200+i*900,935,152,865,60)
for zz,mat in [(9200,'rust'),(9810,'linen'),(10620,'cream')]:box(mat,604,739,zz,242,448,510,77,9)
box('flax',850,485,8735,1110,400,200,69);box('flax',850,485,11485,1110,400,200,69)
# woven rug striped edge, round pedestal table, stacked books and a dish
box('sand',2440,8,9980,2650,16,3100,26)
for side in (-1,1):
 for off,w in ((0,18),(40,11),(84,15)):
  box('walnut',2440+side*(1230-off),18,9980,w,3,2930,1)
cyl('walnut',2380,206,10080,270,203,398,36,True)
cyl('oak',2380,428,10080,560,560,64,48,True)
box('paper',2260,474,10170,319,33,238,3,-13);box('green',2265,496,10162,300,15,218,2,-9)
vase('bone',2540,460,9885,85,109)
# brick framed woodcut on left wall and arch-colour composition
box('walnut',195,1650,10010,65,1150,1020,6);box('paper',235,1650,10010,12,1080,950)
box('rust',245,1520,9950,7,602,340,45);ell('ox',251,1790,10025,12,450,450);box('sand',256,1390,10150,10,240,336)
# detail feature brick wall in garden; brick stretcher bond and irregular colour
def brickwallz(x0,x1,z,y0,h,depth=100):
 box('mortar',(x0+x1)/2,y0+h/2,z,x1-x0,h,depth,1,obs=True)
 for row in range(math.ceil(h/79)):
  x=x0;w=119 if row%2 else 238;hh=min(69,h-row*79)
  if hh<1:continue
  while x<x1:
   ww=min(w,x1-x)
   if ww>11:box(random.choice(['clay','brick','rose','brick','ox']),x+ww/2,y0+row*79+hh/2,z-depth/2-4,ww-8,hh,10,3)
   x+=ww;w=238
brickwallz(0,6000,15660,0,1660);wall('x',90,12550,15700,0,1570,'brick',170);wall('x',5910,12550,15700,0,1570,'brick',170)
# garden paving stones and bench with cast plinth and oak slats
box('slate',3000,-42,14125,6000,80,3150,1)
for j in range(6):
 for i in range(10):box(random.choice(['stone','sand','edge']),300+i*600,-7,12850+j*500,592,14,494,3)
for x in (2350,3820):box('stone',x,175,15030,200,350,540,10,obs=True)
for z in (14880,15025,15170):box('oak',3100,401,z,2080,90,127,14,obs=True)
for x,z,h,sp in [(830,14580,2280,520),(1360,15100,1560,340),(5130,14620,1870,450),(4650,15180,1370,315)]:
 plant(x,0,z,h,sp);S.append([x-sp*.53,0,z-sp*.53,x+sp*.53,h*.65,z+sp*.53])
# Potted specimen & external canopy, visible from both storeys
plant(4350,0,11610,1490,380,'bone');S.append([4140,0,11400,4560,1050,11820])
def canopy_tree(x,z,h,s):
 rod('walnut',(x,-100,z),(x+75,h*.75,z-45),s*.055,10)
 for i in range(10):
  an=i*2.399;reach=s*random.uniform(.55,.96);xx=x+math.cos(an)*reach;zz=z+math.sin(an)*reach;yy=h*(.70+.30*random.random())
  rod('walnut',(x+40,h*.43,z),(xx,yy,zz),s*.024,8)
  for j in range(4):
   u=an+j*1.72;rr=s*(.48+.19*random.random())
   ell(random.choice(['olive','leaf','slate','lime']),xx+math.cos(u)*rr*.4,yy+j*s*.055,zz+math.sin(u)*rr*.4,rr*1.48,rr*.78,rr,math.degrees(u))
for x,z,h,s in [(900,16900,4900,1950),(6660,16400,5100,1750),(-3200,4700,4400,1660),(7900,2500,4800,1540),(-1500,-3700,5600,2200)]:canopy_tree(x,z,h,s)
wall('x',-2460,1000,9950,0,1560,'mortar',160,False)
# Fine-brass reading light and a tapered paper shade give the sofa corner scale.
cyl('walnut',950,30,11960,172,177,60,32);rod('brass',(950,62,11960),(950,1610,11960),13,12)
cyl('paper',950,1595,11960,220,127,330,48);S.append([795,0,11810,1105,1720,12110])
# two bedrooms, beds with fluted headboards, stitched quilts, pillow rolls, ledges
def bed(x,z,w,reverse=False,quilt='linen'):
 y=2880;sg=-1 if reverse else 1;L=2020
 box('oak',x,y+190,z,w+100,300,L+75,36,obs=True)
 box('cream',x,y+429,z,w,288,L,65,obs=True)
 box(quilt,x,y+565,z+sg*250,w+38,115,L-540,43)
 for dx in range(-int(w/2)+78,int(w/2),140):box(quilt,x+dx,y+627,z+sg*280,12,11,1400,4)
 hz=z-sg*1040
 box('walnut',x,y+534,hz,w+125,1050,76,20,obs=True)
 for dx in range(-int(w/2),int(w/2)+1,51):box('oak',x+dx,y+565,hz+sg*42,26,935,22,10)
 for dx in (-w*.24,w*.24):box('cream',x+dx,y+622,z-sg*690,w*.46,185,371,62)
 for dx in (-1,1):
  xx=x+dx*(w/2+280)
  cyl('oak',xx,y+216,hz+sg*273,152,134,410,26,True)
  cyl('bone',xx,y+470,hz+sg*273,105,58,100);ell('paper',xx,y+613,hz+sg*273,202,215,202)
bed(1610,1860,1480);bed(1770,10520,1550,True,'rust')
# wardrobes + panel pulls
for x,z,w,d in [(4180,1750,580,1830),(5170,11200,850,2030)]:
 box('green',x,4040,z,w,2280,d,15,obs=True)
 for dz in (-d*.25,d*.25):
  box('green',x-w/2-12,4038,z+dz,18,2210,d/2-10,5);box('brass',x-w/2-29,3910,z+dz,26,190,16,5)
# tiled bathroom: vanity, terracotta vessel, mirror, shower and WC
tiled_x(187,2880,4040,7770,1120,170,140)
counter(510,4635,1040,2880)
for i in range(6):
 for j in range(8):
  box('stone' if (i+j)%5 else 'edge',385+i*410,2888,4295+j*450,405,16,445,2)
rod('brass',(380,3780,4390),(380,4080,4390),12,10);rod('brass',(380,4080,4390),(510,4080,4490),12,10)
cyl('bone',530,3840,4635,150,222,125);cyl('stone',530,3906,4635,178,178,3)
box('oak',215,4490,4635,53,860,630,72);box('blue',247,4490,4635,9,803,574,72)
box('stone',851,2904,7010,1280,48,1320,15)
rod('brass',(220,4420,7150),(220,4930,7150),17);rod('brass',(220,4930,7150),(510,4930,7150),17);cyl('brass',510,4900,7150,126,126,36)
box('bone',2050,3340,7255,460,788,220,45,obs=True);ell('bone',2043,3280,6860,478,310,665);S.append([1810,2880,6520,2290,3600,7250])
# stair portrait abstract hanging, landing seat
box('walnut',5880,4230,6810,36,1090,745,4);box('paper',5857,4230,6810,11,1035,688,4);ell('rust',5844,4300,6800,12,508,490);box('coal',5835,4100,6900,9,221,331)
# pendant shade
for x,z in ((2190,5280),(2190,6130)):
 rod('coal',(x,2210,z),(x,2655,z),5,6);cyl('pot',x,2140,z,142,73,150,32);cyl('bone',x,2064,z,131,131,4)
def room(id,label,level,pt,look,desc):
 P['rooms'].append(dict(id=id,label=label,level=level,at=pt,look=look,desc=desc))
room('living','Living room',0,[4100,1600,8320],[2060,1330,11960],'Low oak seating faces the brick-walled garden.')
room('entry','Entry',0,[3610,1600,1130],[4370,1380,4680],'The stair sits beside a clear route through the house.')
room('kitchen','Kitchen',0,[3620,1600,7330],[900,1190,5050],'A dark-green island meets a 900 mm worktop.')
room('garden','Walled garden',0,[4090,1600,13020],[2520,1090,15010],'A slatted timber seat sits between two planted corners.')
room('laundry','Laundry',0,[1740,1600,1080],[510,950,1450],'A compact wash bay tucks beside the front entry.')
room('stairs','Stair & landing',0,[5250,1600,1420],[5290,2960,4750],'Sixteen solid oak treads join the two storeys.')
room('bed1','Front bedroom',1,[2780,4480,3230],[1420,3870,1450],'A fluted oak bedhead catches the front light.')
room('bath','Bathroom',1,[2010,4480,5560],[580,3970,4940],'Sage wall tiles frame a ceramic basin and timber mirror.')
room('bed2','Garden bedroom',1,[3810,4480,8920],[1830,3840,11270],'The upper window looks into the tree canopy.')
P['noCast']=['tile','edge','clay','rose','ox','lime','brass'] # finish layers sit on existing structural casters
P['solids']=[[round(a) for a in r] for r in S]
base=Path(__file__).parent
data=json.dumps(P,separators=(',',':'))
(base/'plan.json').write_text(data);(base/'plan.js').write_text('window.WALK_PLAN='+data+';')
print(len(PC),'primitives;',len(S),'solids;',len(data),'bytes')
