"""Build shared parametric parts and offline JS payload from the drawing in millimetres."""
import json,random,math
from pathlib import Path
p=json.loads(Path('plan.json').read_text()); random.seed(17)
m={'plaster':'e9e5d8','trim':'f5ecd7','ceiling':'f6f2e7','oak':'ba8756','oaklight':'cda777','oakdark':'9a704c','oakfloor':'b99570','joint':'776853','clay':'a85338','rose':'bd7254','brick':'a96e54','mortar':'d6ac93','green':'5c6242','leaf':'7e8856','forest':'3e5036','moss':'9a9a72','linen':'d8cfad','ivory':'e4dcbe','steel':'8c928a','iron':'343b35','brass':'95734e','stone':'e0d7bc','old':'a5b4af','tile':'bec9c6','grout':'869795','ash':'758681','ink':'33456e','paper':'e8d9af','glaze':'cc9353','sky':'d6e1da','sage':'abb6a3','glass':'b4c8bd','soil':'5c4637','rust':'b76341','sun':'f2d694','path':'c5b398','fabric':'9b9b77','stoneblue':'788a91','enamel':'e8e4d4','charcoal':'303632','lemon':'dbaa4a','bookred':'954740','bark':'938774','canopyA':'a6aa8c','canopyB':'879777','canopyC':'b9b99d','cedar':'795a43'}
L=[];state='both'
def r(v):return [round(a,2) if isinstance(a,(float,int)) else a for a in v]
def add(t,mat,*v): L.append([t,mat,state,*r(v)])
def box(mat,x,z,h,w,d,t,rad=0,a=0):add('b',mat,x,z,h,w,d,t,rad,a)
def mid(mat,x0,z0,y0,x1,z1,y1,rad=0):box(mat,(x0+x1)/2,(z0+z1)/2,(y0+y1)/2,x1-x0,z1-z0,y1-y0,rad)
def rod(mat,a,b,bottom,top=None):add('r',mat,*a,*b,bottom,top if top!=None else bottom)
def ell(mat,x,z,h,w,d,t,a=0):add('e',mat,x,z,h,w,d,t,a)
def pot(mat,x,z,h,k=1,shape=0):add('v',mat,x,z,h,k,shape)
# Radii and heights lathed in millimetres, broad, physically hollow lips.
profiles=[[[77,0],[93,9],[113,65],[128,135],[119,190],[72,217],[50,253],[50,269],[39,269],[39,252],[49,235]],[[51,0],[89,12],[141,89],[149,134],[136,174],[77,200],[47,199],[45,189]],[[111,0],[127,8],[146,174],[154,180],[154,198],[142,201],[134,187]],[[100,0],[132,5],[189,36],[229,79],[224,92],[212,91],[175,59],[122,28],[66,19]],[[0,0],[253,0],[258,12],[234,61],[190,103],[121,146],[43,165],[17,164]]]
O={o[0]:o[1:] for o in p['objects']}; H=p['height']; W=p['width']; D=p['depth']; wp=p['opening']; Z=wp['z']
def edges(o):return O[o]
def wall(x0,z0,y0,x1,z1,y1,mat='plaster'):mid(mat,x0,z0,y0,x1,z1,y1)
# External walls split where the joiner would see a window or door.
def strip(axis,pos,span,holes):
    bounds=sorted({0,span,*[v for h in holes for v in h[:2]]})
    def piece(a,b,l,u):
      if axis=='x':wall(a,pos-70,l,b,pos+70,u)
      else:wall(pos-70,a,l,pos+70,b,u)
    for a,b in zip(bounds,bounds[1:]):
      hole=next((i for i in holes if a>=i[0] and b<=i[1]),None)
      if hole:
        if hole[2]>0:piece(a,b,0,hole[2])
        if hole[3]<H:piece(a,b,hole[3],H)
      else:piece(a,b,0,H)
def win(axis,pos,a,b,low,hi,n):
    def beam(mat,q,s,bot,top,w,off=0):
      if axis=='x':mid(mat,q,pos-w/2+off,bot,s,pos+w/2+off,top,3)
      else:mid(mat,pos-w/2+off,q,bot,pos+w/2+off,s,top,3)
    for t in [a,b]:beam('trim',t-39,t+39,low-25,hi+18,172)
    beam('trim',a-29,b+29,low-39,low+22,230)
    beam('trim',a-29,b+29,hi-20,hi+50,170)
    for i in range(n+1):
      t=a+(b-a)*i/n;beam('oakdark',t-17,t+17,low+13,hi-18,77)
    for hh in [low+25,hi-32,hi-365]:beam('oakdark',a+16,b-16,hh-12,hh+12,65)
    for i in range(n):
      t=a+(b-a)*(i+.65)/n;beam('brass',t-26,t+26,low+46,low+57,34,51)
strip('x',0,W,[(830,3440,990,2260),(4610,7280,500,2390)])
strip('z',0,D,[(1230,2470,1050,2180),(4420,6270,1100,2280)])
strip('z',W,D,[(490,2940,650,2340),(4200,6350,680,2250)])
en=p['entrance'];strip('x',D,W,[(en['left'],en['right'],0,en['top'])])
for args in [('x',0,830,3440,990,2260,3),('x',0,4610,7280,500,2390,3),('z',0,1230,2470,1050,2180,2),('z',0,4420,6270,1100,2280,2),('z',W,490,2940,650,2340,3),('z',W,4200,6350,680,2250,2)]:win(*args)
for x in [en['left']-30,en['right']+30]:box('trim',x,D-49,1050,60,166,2100,3)
box('trim',1200,D-45,2120,940,160,60,4)
# door open flat against south wall, handle and panels.
box('oakdark',en['right']+410,D-105,1030,820,42,2060,5)
for h in [535,1490]:box('oak',en['right']+410,D-132,h,644,20,736,6)
rod('brass',(2320,D-125,990),(2320,D-190,990),17);rod('brass',(2320,D-190,990),(2220,D-190,990),12)
box('ceiling',W/2,D/2,H+42,W+150,D+150,84)
for x in [68,W-68]:
 box('trim',x,D/2,60,70,D,120,3);box('trim',x,D/2,H-39,85,D,78,9)
for z in [66,D-66]:
 box('trim',W/2,z,H-38,W,85,76,9)
for a,b in [(0,en['left']),(en['right'],W)]:box('trim',(a+b)/2,D-67,60,b-a,64,120,4)
box('trim',W/2,67,60,W,64,120,4)
# Actual opening and full beam in both states.
for a,b in [(0,wp['left']),(wp['right'],wp['right']+210)]:
 mid('plaster',a,Z-75,0,b,Z+75,wp['top'])
 mid('trim',a,Z-101,0,b,Z+101,120,3)
mid('oakdark',0,Z-103,wp['top'],wp['right']+210,Z+103,H,8)
# historic masonry in reveal, a retained brick spine on the eastern face of the pier
for i in range(31):
 h=44+78*i
 box('brick' if i%3 else 'rose',wp['right']+105,Z+80,h,195,10,71,2)
for sta,spans in [('closed',[(wp['left'],wp['existingLeft']),(wp['existingRight'],wp['right'])])]:
 state=sta
 for a,b in spans:
  mid('plaster',a,Z-74,0,b,Z+74,wp['top'])
  mid('trim',a,Z-97,0,b,Z+97,117,3)
 for x in [wp['existingLeft']-26,wp['existingRight']+26]: box('trim',x,Z,1218,52,183,2436,3)
 box('trim',(wp['existingRight']+wp['existingLeft'])/2,Z,wp['top']-31,924,182,62,3)
 # framed lino print on kitchen wall toward living
 for x in [1240,1840]:
  box('cedar',x,Z+98,1590,480,18,625,2);box('paper',x,Z+110,1590,447,8,590);box('ink',x,Z+116,1580,298,5,390);ell('rose',x,Z+121,1590,219,4,237)
state='both'
# floor in actual position; joints from seeded run offsets, old kitchen ceramic tiles.
box('joint',W/2,D/2,-29,W,D,52)
for row in range(math.ceil(W/170)):
 x=row*170
 for z0,z1,sta in ([(0,Z-75,'open'),(Z-75,D,'both')] if x<wp['right'] else [(0,D,'both')]):
  state=sta
  start=z0; cut=z0+random.randint(200,1450)
  while start<z1:
   end=min(z1,cut); 
   if end-start>3:mid(random.choice(['oakfloor','oaklight','oakfloor','oakfloor']),x+1,start+1,-6,min(W,x+169),end-1,0,1)
   start=end;cut+=random.randint(1220,2100)
state='closed'
for x in range(0,wp['right'],320):
 for z in range(0,Z-75,320):mid('tile',x+2,z+2,-4,min(wp['right'],x+318),min(Z-75,z+318),1,1)
state='both'
# joinery faces/edge pulls face into room. Caps exactly bench height.
for sta,face,work in [('open','oak','stone'),('closed','old','tile')]:
 state=sta
 for name in ['benchNorth','benchWest']:
  x0,z0,x1,z1,_,ht=O[name]
  mid('iron',x0+33,z0+31,0,x1-36,z1-38,111,2)
  mid(face,x0+4,z0+5,103,x1-3,z1-3,ht-38,7)
  mid(work,x0,z0,ht-38,x1,z1,ht,8)
  span=(x1-x0) if name=='benchNorth' else z1-z0
  n=round(span/590)
  for i in range(n):
   a0=(x0 if name=='benchNorth' else z0)+i*span/n; b=a0+span/n
   if name=='benchNorth':
    mid(face,a0+3,z1,117,b-3,z1+19,ht-44,4)
    box('brass',(b+a0)/2,z1+30,810,167,13,12,4)
   else:
    mid(face,x1,a0+3,117,x1+18,b-3,ht-44,4)
    box('brass',x1+29,(a0+b)/2,810,13,167,12,4)
 # splashback smaller green-grey tiles vs limestone
 for x in range(0,3650,150 if sta=='closed' else 550):
  w=min(3650-x,150 if sta=='closed' else 550)
  box(work,x+w/2,86,1014,w-3,25,224,2)
state='both'
x0,z0,x1,z1,_,hh=O['larder'];mid('oakdark',x0,z0,0,x1,z1,hh,6)
box('brass',x1+15,z1-85,1100,14,18,290,3)
# Kitchen hero: aged oak tall shelves enclosing a stack of cups; basin, tap, stove, crock.
for h in [1460,1860]:
 box('oakdark',455,224,h,680,307,30,5)
 for k in range(3):pot('ivory',240+k*154,240,h+16,.32,1)
box('steel',1900,380,901,620,358,9,12);box('iron',1900,380,905,542,287,7,18);box('steel',1900,380,908,429,205,3,9)
rod('brass',(1880,172,900),(1880,172,1220),15);rod('brass',(1880,172,1220),(1880,304,1220),15);rod('brass',(1880,304,1220),(1880,304,1174),15)
box('iron',345,1950,907,455,690,14,8)
for z in [1790,2110]:
 for x in [236,453]:rod('steel',(x,z,914),(x,z,919),80);rod('iron',(x,z,919),(x,z,921),68)
for x,z,k,mat in [(3150,248,.5,'ivory'),(3320,255,.38,'clay'),(835,343,.57,'glaze')]:pot(mat,x,z,900,k)
# Dining area: solid timber oval table, four bentwood chairs with splayed legs.
x0,z0,x1,z1,_,hh=O['table'];cx=(x0+x1)/2; cz=(z0+z1)/2
box('oakdark',cx,cz,hh-22,x1-x0,z1-z0,44,60)
for z in [cz-495,cz+495]:box('oak',cx,z,365,580,112,723,22)
for name in ['chairA','chairB','chairC','chairD']:
 x0,z0,x1,z1,_,hh=O[name];x=(x0+x1)/2;z=(z0+z1)/2;sg= -1 if x<cx else 1
 box('cedar',x,z,427,430,432,48,35);box('fabric',x,z,455,414,411,32,36)
 for sx in [-1,1]:
  for sz in [-1,1]:rod('cedar',(x+sx*216,z+sz*209,15),(x+sx*153,z+sz*155,430),21,25)
 for sz in [-1,1]:rod('cedar',(x+sg*146,z+sz*169,417),(x+sg*230,z+sz*191,799),16)
 box('oakdark',x+sg*218,z,749,54,405,135,16)
pot('clay',cx,cz-160,hh,.81,1)
for j in range(9):
 xx=cx+random.randint(-240,255); zz=cz-170+random.randint(-170,180); yy=random.randint(1300,1480)
 rod('cedar',(cx,cz-160,900),(xx,zz,yy),3,2)
 for k in [.55,.76,.94]:
  a=cx+(xx-cx)*k;b=cz-160+(zz-cz+160)*k;c=900+(yy-900)*k
  ell('leaf',a+17,b,c,77,32,20,random.randint(-65,65))
pot('ivory',cx-55,cz+270,hh,.61,3)
# linen drum pendants: coloured spun shades with inset ivory lenses.
for x,z,sz in [(cx,cz,.96),(1280,1460,.59)]:
 rod('iron',(x,z,2795),(x,z,2020),5);pot('green',x,z,1840,sz,4)
 ell('ivory',x,z,1841,480*sz,480*sz,9)
# living: rug & crimped border, deep upholstered sofa, solid timber coffee table, objects
box('linen',6220,4470,7,2930,2390,12,18)
for k in range(7):
 for z in [3325+k*18,5610-k*18]:box('fabric',6220,z,15,2850,5,4)
for i in range(35):
 x=4805+i*82
 for z in [3260,5680]:box('linen',x,z,6,19,70,8,3)
x0,z0,x1,z1,_,hh=O['sofa'];cx=(x0+x1)/2;cz=(z0+z1)/2
box('cedar',cx,cz,130,2090,870,124,20)
for x in [x0+128,x1-128]:
 for z in [z0+133,z1-133]:rod('cedar',(x,z,22),(x,z,118),31,26)
box('green',cx,cz,275,2170,945,237,72)
for i in [-1,0,1]:
 box('moss',cx+i*651,cz-50,445,648,712,160,64)
 box('green',cx+i*651,cz+318,643,652,212,349,74)
for x in [x0+86,x1-86]:box('green',x,cz,470,180,953,430,70)
box('linen',x0+406,cz+154,647,388,156,295,62,-11)
box('rust',x1-387,cz+142,631,327,163,266,55,14)
x0,z0,x1,z1,_,hh=O['coffee'];cx=(x0+x1)/2;cz=(z0+z1)/2
box('stone',cx,cz,410,1210,635,50,43)
for xx in [cx-341,cx+341]:rod('oakdark',(xx,cz,21),(xx,cz,393),127)
for n in range(3):box(['ink','paper','cedar'][n],cx-220,cz+68,450+n*23,300,212,22,3,7)
pot('glaze',cx+223,cz-50,435,.6,3)
# sideboard, framed original graphic, small ceramic vessel. retained living room.
x0,z0,x1,z1,_,hh=O['sideboard'];mid('cedar',x0+35,z0+40,100,x1-21,z1-40,hh-30,8);mid('oakdark',x0,z0,hh-35,x1,z1,hh,9)
for i in range(4):box('oakdark',x1-6,z0+225+i*435,431,30,415,600,6);box('brass',x1+15,z0+225+i*435,663,19,55,14,4)
pot('clay',251,5420,hh,.82);pot('ivory',281,5630,hh,.53,1)
# plant in dining (asymmetrical paper leaves and arcing stems)
px,pz=7270,640;pot('clay',px,pz,0,1.54,2)
for j in range(19):
 ang=j*2.399;rr=120+(j%4)*57;xx=px+math.cos(ang)*rr;zz=pz+math.sin(ang)*rr;yy=675+(j%7)*130
 rod('forest',(px,pz,208),(xx,zz,yy),6,3)
 ell(['green','leaf','moss'][j%3],xx,zz,yy,211,70,51,math.degrees(ang))
# garden beyond glazing; fence pales, pale sky and layered olive trees, brick garden wall
box('moss',3800,-4100,-105,29000,8700,185)
box('sage',11200,2900,-95,6900,17900,154)
for x in range(-3300,11800,185):
 box('sage',x,-2970,650+random.randint(-20,20),177,35,1380,3)
for z in range(-3800,8500,200):box('sage',10550,z,630,37,194,1320,3)
for ax,az,base,k in [(120,-3210,2580,.95),(3950,-3970,2930,1.07),(8000,-3010,2860,.95),(9860,1760,2800,1.0),(-2130,2400,2790,1.1)]:
 rod('bark',(ax,az,0),(ax+140,az+15,base+740),46,18)
 for j in range(14):
  an=j*2.4;rr=random.uniform(500,1570)*k
  xx=ax+math.sin(an)*rr; zz=az+math.cos(an)*rr; yy=base+random.uniform(-680,720)
  rod('bark',(ax+64,az,base-990),(xx,zz,yy),13,4)
  for ii in range(6):
   dx=random.randrange(-320,320);dz=random.randrange(-270,270);dy=random.randrange(-160,220)
   if ii%2==0:rod('bark',(xx,zz,yy),(xx+dx,zz+dz,yy+dy),4,2)
   ell(random.choice(['canopyA','canopyB','canopyC']),xx+dx,zz+dz,yy+dy,random.randrange(240,516)*k,random.randrange(135,380)*k,random.randrange(115,253)*k,j*17+ii*33)
# Closely observed kitchen details: oven, splash plates, boards, tea towel and glazed bowls.
box('steel',649,1944,491,12,615,561,4)
box('charcoal',660,1944,489,12,552,412,8)
box('ash',667,1944,472,5,434,307,8)
box('steel',681,1944,670,27,483,18,4)
for zz in [1748,1827,2048,2132]:rod('iron',(653,zz,745),(668,zz,745),21)
# A light striped towel actually folded over the handle.
box('ivory',696,2033,516,10,126,292,5)
for zz in [1984,1994,2070,2080]:box('ink',702,zz,516,3,4,289)
# tapered pantry jars with their lids
for x,z,mat,k in [(2890,186,'ivory',.51),(3043,184,'ivory',.43)]:
 rod(mat,(x,z,900),(x,z,900+237*k),71*k,77*k)
 rod('cedar',(x,z,900+237*k),(x,z,910+237*k),79*k)
for x,wi,hi,ma in [(1123,270,328,'oakdark'),(1275,218,236,'oaklight')]:
 box(ma,x,146,901+hi/2,wi,24,hi,12);rod(ma,(x,146,901+hi),(x,146,937+hi),27,19)
# A glazed soft blue carafe and yellow pears on a serving dish.
pot('stoneblue',2760,391,900,.59,1)
pot('ivory',3280,420,900,.64,3)
for j in range(3):
 ell('lemon',3207+j*66,425+(j%2)*28,964,81,67,69,-13+j*15)
# Print by the dining window: stacked ochre, rust and slate shapes cut from the same paper.
box('cedar',4090,89,1570,441,30,710,3);box('paper',4090,107,1570,410,8,677)
box('bookred',4100,113,1445,270,3,151)
ell('stoneblue',4040,117,1620,170,3,185)
box('glaze',4149,119,1710,99,3,228)
def save():
 Path('floorplan.js').write_text('window.WALL_PLAN='+json.dumps(p,separators=(',',':'))+';\n')
 data={'plan':p,'materials':m,'profiles':profiles,'parts':L}
 Path('drawing.js').write_text('window.DRAWING='+json.dumps(data,separators=(',',':'))+';\n')
if __name__=='__main__':save();print(len(L),'parts')
