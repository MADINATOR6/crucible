# Original material tiles and painted signs. Run from project root.
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import random,math
import numpy as np
random.seed(31); rng=np.random.default_rng(31)
n=512
font='/usr/share/fonts/truetype/artifacts/barlow-condensed/BarlowCondensed_700Bold.ttf'
def texture(key,arr):
 Image.fromarray(np.uint8(np.clip(arr,0,255))).convert('RGB').save('art/'+key+'.jpg',quality=84)
def noise(h,w):return rng.normal(0,1,(h,w,1))
def base(c,sc):return np.array(c)+noise(n,n)*sc
brick=Image.new('RGB',(n,n),(99,81,67));d=ImageDraw.Draw(brick)
for j in range(8):
 for i in range(-1,5):
  x=i*128+(j%2)*64;y=j*64;v=random.randint(-16,17)
  d.rounded_rectangle((x+2,y+2,x+125,y+60),radius=4,fill=tuple(a+v for a in (143,76,52)))
  d.line((x+6,y+4,x+120,y+4),fill=tuple(a+v for a in (162,95,70)),width=2)
grain=np.array(Image.fromarray(np.uint8(np.clip(127+noise(48,48)[:,:,0]*40,0,255))).resize((n,n),Image.Resampling.BICUBIC))[:,:,None]-127.
texture('brick',np.array(brick)+grain*.15+noise(n,n)*8)
texture('floor',base((57,57,53),8)+grain*.18);texture('rubber',base((49,50,48),9)+grain*.1)
wood=base((164,117,76),3)+rng.normal(0,5,(n,1,1))+np.cos(np.arange(n)[:,None,None]*.19+np.sin(np.arange(n)[None,:,None]/42)*.4)*6
for y in range(0,n,94):wood[y:y+2]-=30
texture('timber',wood)
texture('turf',base((73,82,62),11)+grain*.2+np.sin(np.arange(n)[:,None,None]*.7)*3)
def sign(key,title,bg,fg,w,h,small=None):
 im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im);f=ImageFont.truetype(font,int(h*(.7 if small else .86)))
 if d.textlength(title,font=f)>w*.93:f=ImageFont.truetype(font,int(f.size*w*.93/d.textlength(title,font=f)))
 d.text((w/2,h*(.405 if small else .47)),title,font=f,fill=fg,anchor='mm',stroke_width=0)
 if small:d.text((w/2,h*.83),small,font=ImageFont.truetype(font,int(h*.13)),fill=fg,anchor='mm')
 arr=np.array(im).astype(float)+noise(h,w)*3;texture(key,arr)
sign('wordmark','PURLIN NINE',(60,54,44),(238,224,191),1024,320,'I N D E P E N D E N T    S T R E N G T H')
for k,s in [('bay','01 / RACKS'),('machine','03 / CABLES'),('lane','04 / TURF'),('change','CHANGE'),('desk','FRONT DESK')]:sign(k,s,(211,87,38),(28,30,25),384,96)
