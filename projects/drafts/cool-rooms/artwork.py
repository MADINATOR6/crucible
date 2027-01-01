"""Original, deterministic sectional illustration. Run with python3 artwork.py to replace the SVG in index.html."""
from math import sin, cos, radians
from random import Random
from pathlib import Path
rng=Random(7321)
def path(d,fill,extra=''):return f'<path d="{d}" fill="{fill}" {extra}/>'
def rect(x,y,w,h,c,extra=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {extra}/>'
def line(x,y,x2,y2,c,w=1):return f'<path d="M{x} {y}L{x2} {y2}" fill="none" stroke="{c}" stroke-width="{w}"/>'
def poly(pts,c):return '<polygon points="'+' '.join(f'{x:.1f},{y:.1f}' for x,y in pts)+f'" fill="{c}"/>'
def ell(x,y,rx,ry,c,extra=''):return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}" {extra}/>'
def g(o,at=''):return f'<g {at}>{o}</g>'
def tr(o,x,y,s=1):return g(o,f'transform="translate({x} {y}) scale({s})"')
def box(x,y,w,h,dx,dy,front,side,top):
 return rect(x,y,w,h,front)+poly([(x+w,y),(x+w+dx,y+dy),(x+w+dx,y+h+dy),(x+w,y+h)],side)+poly([(x,y),(x+dx,y+dy),(x+w+dx,y+dy),(x+w,y)],top)
def blinds(x,y,w,h):
 o=rect(x-3,y-3,w+6,h+6,'#593e33')+rect(x,y,w,h,'url(#glass)')+path(f'M{x} {y+h-6} q{w*.2} -19 {w*.5} -12 t{w*.5} 3 v15 h-{w}z','#71877c')
 for i in range(0,int(h),6):o+=rect(x,y+i,w,2,'#f7cea0')+line(x,y+i+2,x+w,y+i+2,'#665e4d',.8)
 return o+rect(x+w*.49,y,2,h,'#473f36')+box(x-5,y+h+2,w+9,3,4,-2,'#a77857','#755440','#f3ce9e')
def leaves(x,y,s=1):
 o=''
 for i in range(13):
  a=rng.uniform(-1.35,1.35);h=rng.uniform(16,50);x2=sin(a)*h;y2=-cos(a)*h
  o+=path(f'M0 0 Q{x2*.25:.1f} {y2*.75:.1f} {x2:.1f} {y2:.1f} Q{x2*.82:.1f} {y2*.3:.1f} 0 0Z',rng.choice(['#294439','#445643','#79804c','#5d6540']))
 o+=path('M-9 -2H10L7 13Q0 16 -6 13Z','#aa5e3b')+ell(0,-2,10,2,'#dc9060')+path('M-8 0H-5L-3 13L-6 12Z','#ebac74')
 return tr(o,x,y,s)
def lamp(x,y,h=29):
 return line(x,y,x,y+h,'#493c32',1.5)+path(f'M{x-15} {y+h+11} q4 -15 15 -15 t15 15z','#af7855')+ell(x,y+h+11,15,2.1,'#ffe0a0')
def wallart(x,y,w,h):
 return rect(x,y,w,h,'#704f39')+rect(x+2,y+2,w-4,h-4,'#ded3ac')+path(f'M{x+5} {y+h-5}l{w*.28} -{h*.54} l{w*.25} {h*.21}l{w*.21} -{h*.14}v{h*.47}z','#4d6758')+ell(x+w*.66,y+h*.34,w*.075,w*.075,'#b86d4a')
def bed():
 o=ell(75,91,80,7,'url(#shadow)')+box(4,44,9,44,30,-13,'#704830','#93603e','#b5885f')
 for n in range(5):o+=line(13+n*5,45-n*2,13+n*5,64-n*2,'#c89868',1)
 o+=box(5,86,121,7,24,-12,'#80563b','#513e30','#b08660')
 for x in [10,120]:o+=rect(x,93,5,5,'#554132')
 o+=box(3,74,124,13,25,-12,'#e4c9a0','#b08f6c','#f7e2bb')
 for d in (0,12):
  o+=path(f'M{9+d} {72-d*.45}l7 -9q2 -3 8 -3h12q4 0 5 3l-9 9q-10 3 -23 0z','#faf0cc')
 o+=poly([(49,74),(74,62),(150,62),(127,74),(127,86),(49,86)],'#91705a')+poly([(49,74),(74,62),(150,62),(127,74)],'#bd9270')
 for n in range(8):
  x=52+n*9;o+=line(x,75,x-2,84,'#755b4c',.9)+line(x,73,x+19,64,'#d5ac87',.9)
 o+=path('M45 72l25 -12l8 1l-25 13v13h-8z','#d9b28b')
 return o
def sofa():
 o=ell(78,84,85,9,'#715947','opacity=".32"')+box(0,30,140,43,7,-5,'#a0744f','#855535','#cf9a68')+rect(4,73,6,9,'#4f352a')+rect(132,73,6,9,'#4f352a')
 for x in [4,49,94]:
  o+=rect(x,30,43,28,'#c49364','rx="4"')+path(f'M{x+4} 33q18 3 33 -1','none','stroke="#dbb682" stroke-width="1"')+box(x,57,43,8,5,-4,'#b48159','#946344','#e5b782')
 for x in [-3,136]:o+=box(x,45,9,23,6,-4,'#aa7753','#7a543a','#d8a570')
 o+=path('M15 37l18 -6l8 18l-18 8z','#576957')+path('M107 35l18 2l-2 17l-18 -1z','#ecc799')
 for old,new in {'#a0744f':'#5c7365','#855535':'#34483e','#cf9a68':'#9aa693','#c49364':'#819486','#dbb682':'#aeb9a6','#b48159':'#526e61','#946344':'#334c41','#e5b782':'#a2af95','#aa7753':'#637d6c','#7a543a':'#3c584b','#d8a570':'#9eaf99','#576957':'#b4714e','#ecc799':'#f3d59c'}.items():o=o.replace(old,new)
 return o
def desk():
 o=box(8,40,110,5,10,-6,'#b18153','#75573d','#e3bd89')
 for x in [12,111]:o+=box(x,45,4,38,3,-1,'#76583c','#513d2d','#a37d53')
 o+=rect(31,20,27,17,'#3d514e','rx="1.5"')+box(27,38,32,1.5,6,-3,'#5b6258','#333c34','#899487')+rect(97,31,8,7,'#d49a68')+path('M105 32q9 -2 3 5h-3','none','stroke="#c88c62" stroke-width="2"')
 o+=line(71,63,65,87,'#444a3c',3)+line(90,61,97,86,'#444a3c',3)+path('M63 57q-8 -20 0 -23q11 -4 24 -2q6 0 7 4l-2 20q-1 7 -8 8h-15q-5 -1 -6 -7z','#727c64')+path('M64 53q16 4 28 -1l-1 5q-16 4 -28 0z','#9eaa89')
 return o
# Defining the structure rather than relying on external imagery keeps all rooms live.
defs='''<defs>
<linearGradient id="plaster" x1="0%" y1="100%" x2="95%" y2="12%"><stop stop-color="#ac795b"/><stop offset=".52" stop-color="#e9c398"/><stop offset="1" stop-color="#f5d4a6"/></linearGradient>
<linearGradient id="coolWall" x1="0%" y1="0%" x2="100%" y2="85%"><stop stop-color="#416f69"/><stop offset=".58" stop-color="#72a396"/><stop offset="1" stop-color="#97b99f"/></linearGradient>
<linearGradient id="timber" x2="0" y2="1"><stop stop-color="#91633f"/><stop offset="1" stop-color="#e0ac76"/></linearGradient>
<linearGradient id="glass" x2="0" y2="1"><stop stop-color="#7daca6"/><stop offset="1" stop-color="#f1c888"/></linearGradient>
<linearGradient id="light" x2="1" y2=".2"><stop stop-color="#fff1b5" stop-opacity=".62"/><stop offset="1" stop-color="#ffe2ab" stop-opacity="0"/></linearGradient>
<linearGradient id="cornice" x2="0%" y2="100%"><stop stop-color="#3a2a1d" stop-opacity=".38"/><stop offset="1" stop-color="#3a2a1d" stop-opacity="0"/></linearGradient>
<linearGradient id="edge" x2="100%"><stop stop-color="#44311f" stop-opacity=".34"/><stop offset="1" stop-color="#44311f" stop-opacity="0"/></linearGradient>
<pattern id="grain" width="23" height="13" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r=".58" fill="#533722" opacity=".28"/><circle cx="13" cy="9" r=".48" fill="#533722" opacity=".21"/><path d="M10 3l3 -.3m3 9h2M1 7l2 .1" stroke="#fff3c3" stroke-opacity=".23" stroke-width=".65"/></pattern>
<pattern id="brick" width="20" height="10" patternUnits="userSpaceOnUse"><path d="M0 0h20M0 5h20M1 0v5m10 0v5" fill="none" stroke="#e39f76" stroke-width=".8"/></pattern>
<pattern id="metal" width="5" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><path d="M0 0v7" stroke="#ebe4c3" stroke-opacity=".39" stroke-width="1.1"/></pattern>
<radialGradient id="shadow"><stop stop-color="#392d27" stop-opacity=".5"/><stop offset="1" stop-color="#492e29" stop-opacity="0"/></radialGradient>
<linearGradient id="flow"><stop stop-color="#94e5cd" stop-opacity=".25"/><stop offset=".42" stop-color="#a2ffeb"/><stop offset="1" stop-color="#76ffdf" stop-opacity=".4"/></linearGradient>
</defs>'''
def room(roomid,x,y,w,h,doorx,art):
 # The cut plane is at y = h. Back wall is inset, revealing reveals and floorboards.
 o=rect(0,0,w,h,'url(#plaster)')+rect(0,0,w,h,'url(#coolWall)','class="wash"')+rect(0,0,w,h,'url(#grain)')
 o+=poly([(0,0),(17,10),(17,h-14),(0,h)],'#9e775e')+poly([(w,0),(w-9,9),(w-9,h-14),(w,h)],'#896246')+poly([(0,0),(w,0),(w-9,9),(17,10)],'#a17b5f')
 o+=poly([(0,h),(17,h-14),(w-9,h-14),(w,h)],'url(#timber)')
 for i in range(10,int(w),17):o+=line(i,h,i+9,h-14,'#916a4b',.65)
 o+=path(f'M17 {h-16}h{w-26}v2H17Z','#80674d')
 # Each doorway has a deep air shaft behind its leaf.
 dx=doorx;dy=h-100
 door=rect(-4,-5,43,92,'#8a6347')+rect(-2,-3,39,89,'#ecc89a')+rect(0,0,35,85,'#1c514f')+rect(4,4,28,81,'#32736c')+path('M0 0l7 6v72L0 85Z','#20433d')
 sl=rect(0,0,34,85,'#ae8257')+rect(3,3,28,79,'#bd966c')+rect(5,6,24,72,'#b48962')
 for xx in [9,16,23]:sl+=line(xx,6,xx,76,'#9e7655',.8)
 sl+=line(29,44,24,44,'#574e3c',2.5)+ell(29,44,1.7,1.7,'#e0bd7e')
 door+=g(sl,'class="leaf"')
 o+=tr(door,dx,dy)
 # Fixed low-angle louvre highlights: no airflow computation.
 wx={'bedroom':182,'study':117,'living':32}[roomid]
 o+=rect(17,9,w-26,18,'url(#cornice)')+rect(17,9,14,h-24,'url(#edge)')
 for n in range(4):
  o+=poly([(wx+8+n*13,h-42),(wx+14+n*13,h-42),(max(18,wx-46+n*13),h-14),(max(16,wx-60+n*13),h-14)],'#f5e9b6').replace('/>',' opacity=".26"/>')
 if roomid=='living':
  o+=poly([(37,126),(58,107),(214,106),(196,127)],'#9b6c53')+poly([(43,124),(60,109),(208,109),(193,124)],'#c69a70')
  for n in range(11):o+=line(53+n*12,124,66+n*12,110,'#ae805e',.8)
 if roomid=='study':o+=ell(161,124,63,5,'url(#shadow)')
 o+=art
 o+=path(f'M0 0h{w}v5l-{w-15} 3z','#664c3c','opacity=".44"')
 flow=''
 for i in range(3):
  start=dx+16
  sign=-1 if dx>w/2 else 1
  n=lambda a:round(start+a*sign,1)
  yy=h-40+i*5
  curve=f'M{start} {yy} C{n(29)} {yy+8} {n(47)} {yy-6} {n(69)} {yy-4} S{n(115)} {yy+10} {n(138)} {yy-2}'
  flow+=path(curve,'none','stroke="url(#flow)" stroke-width="2.5" stroke-linecap="round"')
  flow+=path(f'M{n(136)} {yy-6}l{6*sign} 3l{-5*sign} 5','none','stroke="#b2f5dc" stroke-width="1.7"')
 o+=g(flow,'class="flow"')
 return g(tr(o,x,y),f'id="art-{roomid}" class="room {"open" if roomid=="living" else ""}"')
living=blinds(32,21,82,36)+wallart(169,28,26,34)+tr(sofa(),45,45,.92)+tr(leaves(0,0),220,112,.78)
living+=ell(163,129,48,4,'#7e6146','opacity=".4"')+line(121,118,118,130,'#795a3d',3)+line(181,117,185,129,'#795a3d',3)+ell(153,115,39,8,'#d1aa78')+ell(153,112,39,6,'#edc895')+ell(162,110,9,2.4,'#9a744f')
bedroom=tr(bed(),35,13,1.08)+blinds(182,24,62,37)+tr(leaves(0,0),227,113,.64)+lamp(139,7,13)
study=blinds(117,20,98,43)+tr(desk(),101,42,.99)+wallart(247,29,35,41)+tr(leaves(0,0),275,109,.8)
study+=rect(66,52,23,3,'#946e4c')+rect(68,44,5,8,'#bc8e62')+rect(74,40,3,12,'#657363')+rect(79,42,4,10,'#d8ac70')
o=ell(460,420,413,27,'url(#shadow)')+poly([(77,402),(760,398),(865,419),(298,421)],'#876656')
# Main frame terracotta facing, end wall with brick coursing.
o+=rect(86,100,365,290,'#946046')+rect(95,247,695,145,'#a86d4e')
o+=poly([(790,216),(825,201),(825,373),(790,395)],'#b97c56')+poly([(790,216),(825,201),(825,373),(790,395)],'url(#brick)')
o+=poly([(445,74),(480,59),(480,237),(445,255)],'#b9825b')+poly([(445,74),(480,59),(480,237),(445,255)],'url(#brick)')
o+=room('bedroom',100,111,337,124,270,bedroom)+room('living',100,255,337,129,269,living)+room('study',451,255,326,129,28,study)
for x,y,h in [(87,104,288),(437,105,288),(777,246,147)]:
 o+=box(x,y,12,h,3,-3,'#ce966d','#6b4937','#ebbe93')+rect(x+3,y+3,8,h-3,'url(#brick)')
# Front sections show a dark structural edge and honey-coloured sawn joists.
def slab(x,y,w):
 o=rect(x,y,w,15,'#624b39')+rect(x,y,w,4,'#f0c495')+rect(x,y+4,w,8,'#bd8b61')+rect(x,y+4,w,8,'url(#grain)')
 for k in range(x+6,x+w-5,26):o+=rect(k,y+5,4,6,'#855f44')
 return o
o+=slab(82,237,369)+slab(80,385,720)
for x in (96,147,402,445,564,747,785):o+=box(x,400,8,12,6,-3,'#886449','#5c4938','#bc8a64')
def roof(x,y,w,rise,depth=23):
 pts=[(x,y),(x+depth,y-14),(x+w+depth,y-rise-14),(x+w,y-rise)]
 o=poly(pts,'#617c73')
 for i in range(3,w-2,6):
  yy=y-rise*i/w;o+=line(x+i,yy,x+i+depth,yy-14,'#aeb6a0',.85)+line(x+i+1.5,yy,x+i+depth+1.5,yy-14,'#50695f',.65)
 o+=poly([(x,y),(x+w,y-rise),(x+w,y-rise+13),(x,y+13)],'#624533')+poly([(x,y),(x+w,y-rise),(x+w,y-rise+4),(x,y+4)],'#e8c093')
 for i in range(7,w-5,19):
  yy=y-rise*i/w;o+=poly([(x+i,yy+5),(x+i+6,yy+5),(x+i+6,yy+11),(x+i,yy+11)],'#be936a')
 return o
# Upper raked infill follows the roofline.
o+=poly([(91,107),(445,76),(445,111),(91,111)],'#bf8d65')
for i in range(95,440,9):o+=line(i,108-(i-94)*.09,i,111,'#976a4d',1)
o+=roof(68,97,404,36,31)
o+=poly([(449,241),(790,214),(790,254),(449,254)],'#b48964')
for i in range(450,790,9):o+=line(i,241-(i-449)*.08,i,254,'#8d674b',1)
o+=roof(443,232,360,30,28)
# External air-con unit: coil grille, fan and conduit.
o+=path('M823 356h13v-11h14','none','stroke="#715c46" stroke-width="3"')+box(823,345,40,39,7,-4,'#c8c2a4','#8d876f','#e6d4aa')+ell(840,364,13,13,'#6d7768')
for r in (11,8,5):o+=ell(840,364,r,r,'none', 'stroke="#bdc0a5" stroke-width="1"')
for a in range(0,360,45):o+=line(840,364,840+cos(radians(a))*12,364+sin(radians(a))*12,'#b3b59a',.8)
o+=rect(821,383,47,4,'#967854')
# Verandah low steps.
for i in range(3):o+=box(50-i*10,391+i*7,37+i*8,5,8,-4,'#af8b68','#795d49','#ddb58b')
# Architectural model ground plants.
for x,s in [(16,.65),(32,.4),(69,.42),(809,.37),(869,.68),(883,.4)]:
 grass=''
 for k in range(14):
  h=rng.uniform(11,31);dx=rng.uniform(-28,28)
  grass+=path(f'M0 0Q{dx*.4:.1f} {-h*.75:.1f} {dx:.1f} {-h:.1f}Q{dx*.25:.1f} {-h*.25:.1f} 1 0Z',rng.choice(['#5c6748','#706e44','#4b5944','#899269']))
 o+=tr(grass,x,406,s)
# Graphic ecology: a lone eucalyptus in open air, not a borrowed silhouette.
def gum(x,y,s):
 z=''
 for i in range(8):
  bx=rng.uniform(-42,43);by=rng.uniform(-154,-90)
  z+=path(f'M-2 0Q5 -65 {bx*.5:.1f} -89T{bx:.1f} {by:.1f} M0 -60Q-8 -88 {bx+12:.1f} {by-5:.1f}','none','stroke="#6e6652" stroke-width="2"')
  for j in range(40):
   a=rng.uniform(-3.14,3.14); k=rng.random()**.5
   xx=bx+cos(a)*23*k;yy=by+sin(a)*15*k
   z+=ell(round(xx,1),round(yy,1),rng.choice([1.5,2,3]),rng.choice([3,4,5]),rng.choice(['#5f715c','#718068','#78876a','#505f50']),f'transform="rotate({rng.randrange(-62,62)} {xx:.1f} {yy:.1f})"')
 z+=path('M-5 1q4 -34 0 -63l-6 -26q7 18 10 18l3 -29q-1 35 2 56l1 44z','#786d56')+path('M-3 1q4 -31 2 -62l2 18l2 44z','#af9372')
 return tr(z,x,y,s)
# A strip of graded soil anchors piers, trees and condenser on the same ground plane.
earth=poly([(1,402),(42,384),(833,381),(899,399),(853,415),(46,420)],'#b88762')+poly([(1,402),(46,420),(853,415),(899,399),(853,423),(45,429)],'#92674e')
for n in range(110):
 xx=rng.uniform(35,865);yy=rng.uniform(401,416);earth+=line(round(xx,1),round(yy,1),round(xx+rng.uniform(1.2,5),1),round(yy-.3,1),rng.choice(['#c39874','#a37d5f','#cfaa88']),rng.choice([.5,.8]))
o=earth+gum(45,404,.76)+gum(876,398,1.13)+o
svg=f'''<svg class="model" viewBox="0 33 900 405" xmlns="http://www.w3.org/2000/svg" aria-labelledby="art-title art-desc" role="img"><title id="art-title">Three-room house cutaway</title><desc id="art-desc">Bedroom above the living room, study in the lower right wing. Open doors have a teal wall and a ribbon of air.</desc>{defs}{o}</svg>'''
p=Path(__file__).with_name('index.html');html=p.read_text();start=html.index('<!-- MODEL -->')+len('<!-- MODEL -->');end=html.index('<!-- /MODEL -->');p.write_text(html[:start]+svg+html[end:])
