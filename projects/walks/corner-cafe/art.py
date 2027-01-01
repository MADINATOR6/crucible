from PIL import Image, ImageDraw as D, ImageFont as F
import random,math
from pathlib import Path
P=Path(__file__).parent/'pictures'; R=random.Random(39)
def font(s,face='/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf'):return F.truetype(face,s)
im=Image.new('RGB',(1650,480),'#efe1bf');d=D.Draw(im)
d.rectangle((12,12,1638,468),outline='#a72920',width=4);d.rectangle((26,26,1624,454),outline='#a72920',width=2)
d.text((790,207),'ESPRESSO',font=font(217),anchor='mm',fill='#a52d22',stroke_width=1)
d.line((115,353,1535,353),fill='#a52d22',width=3)
for x,t in [(372,'CAFFÈ AL BANCO'),(832,'•'),(1230,'COLD  /  HOT')]:d.text((x,400),t,font=font(36,'/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'),anchor='mm',fill='#632e25')
im.save(P/'sign.webp',quality=90)
im=Image.new('RGB',(360,520),'#b13628');d=D.Draw(im)
d.ellipse((51,78,291,315),fill='#f0ba72');d.pieslice((96,88,337,328),0,90,fill='#602e29')
d.line((38,356,322,356),fill='#f5ddba',width=5);d.text((174,402),'APERTO',font=font(58),anchor='mm',fill='#f5ddba');im.save(P/'print.webp',quality=86)
im=Image.new('RGB',(480,480),'#d6bca1');d=D.Draw(im)
base=[(99,86,77),(168,134,109),(218,198,172),(188,154,131),(238,219,190),(223,194,164),(156,122,107),(192,161,132)]
for i in range(8700):
 x,y=R.randrange(480),R.randrange(480);s=R.uniform(.45,4.1) if i%4 else R.uniform(2,7); col=R.choice(base); pts=[(x+math.cos(n*1.57+.3)*R.uniform(.45,1)*s,y+math.sin(n*1.57+.3)*R.uniform(.45,1)*s*.68) for n in range(4)];d.polygon(pts,fill=col)
im.save(P/'terrazzo.webp',quality=80)
