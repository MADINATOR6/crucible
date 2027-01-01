# Original illustration source

The two WebP layers are already rendered. This offline source is included for reproducibility only; the page itself needs no packages or build. Place the script beside the two art files before running it with Python, Pillow and NumPy.

```python
"""Original parametric strand painting; optional offline source, not a runtime dependency."""
import numpy as np
from PIL import Image, ImageDraw
from pathlib import Path
S=2
im=Image.new('RGBA',(600*S,720*S)); d=ImageDraw.Draw(im)
N=1200; M=172
for side in [1,-1]:
    u=np.linspace(-.014,1,N)[:,None]; t=np.linspace(0,1,M)[None,:]
    rng=np.random.default_rng(8943+side)
    ta=np.clip(t/.29,0,1); tb=np.clip((t-.29)/.71,0,1)
    # Longitudinal fibres fan from a lightly off-centre whorl, towards the nape.
    x0=282-7*u+side*1.5; y0=99-47*u
    x1=283+side*(10+49*u); y1=125-73*u
    x2=283+side*(13+133*u); y2=153-42*u
    x3=281+side*(7+136*u); y3=194+4*u
    def bez(q,a,b,c,d):return (1-q)**3*a+3*q*(1-q)**2*b+3*q*q*(1-q)*c+q*q*q*d
    xA=bez(ta,x0,x1,x2,x3); yA=bez(ta,y0,y1,y2,y3)
    # Underlying waves alter both direction and reflection; the two sides are not mirrors.
    wave=(3+12*u)*np.sin(2*np.pi*(tb*1.18+u*.60+side*.10))*np.sin(np.pi*tb)
    drift=-12*np.sin(tb*np.pi*.90)-10*tb**3
    xB=281+side*(7+136*u+7*u*tb+8*u*tb*tb)+wave+drift
    xB+=side*4*np.sin(u*12+tb*3)*np.minimum(tb*7,1)*np.sin(tb*np.pi)
    yB=y3+(616+12*np.sin(u*7+side)+9*np.sin(u*21+.9)-y3)*tb
    X=281+(np.where(t<.29,xA,xB)-281)*(.89+.035*t);Y=np.where(t<.29,yA,yB)
    # Some pathways cross the nominal part so the rear curtain has no seam.
    X-=side*(1-u)**6*(3+9*ta)
    # Stroke families share bends, whereas individual flyaways catch the rim light.
    phase=u+(np.sin(t*10+u*8+side)*.018)*t
    ridge=(.5+.5*np.cos(2*np.pi*(phase*9+.05*np.sin(phase*37))))**2.1
    wide=.5+.5*np.cos(2*np.pi*(phase*3.1+t*.15+side*.19))
    slope=np.exp(-((t-(.19+.066*np.sin(u*4+side*.42)))/.059)**2)
    belt=np.exp(-((t-(.52+.052*np.sin(u*9+side)))/.088)**2)
    belt2=np.exp(-((t-(.84+.07*np.cos(u*5+side)))/.065)**2)
    lit=(.18+.82*ridge)*(.40+.60*wide)
    strand=rng.normal(0,1.0,(N,1))*5.0
    line=(np.sin(2*np.pi*(u*107+.12*np.sin(u*64)))*1.9+np.sin(2*np.pi*u*310)*1.5)
    # Espresso midtones, a copper reflected band, and a neutral pale key.
    light=(17+20*wide+19*ridge+(106*slope+74*belt+37*belt2)*(.25+.75*lit)
           +13*np.exp(-((u-.86)/.14)**2)+strand+line)
    light+=side*(3+5*ridge)
    light*=(.72+.28*np.clip((u+.09)*5.0,0,1))
    hue=np.exp(-((u-(.52 if side==1 else .76))/.21)**2)
    rgb=np.uint8(np.clip(np.stack([light*1.12+8+hue*8,light*.85+5+hue*2,light*.76+7],axis=-1),0,255))
    xi=np.int32(np.round(X*S));yi=np.int32(np.round(Y*S))
    for i in range(N-2,-1,-1):
        for j in range(M-1):
            d.polygon([(int(xi[i,j]),int(yi[i,j])),(int(xi[i+1,j]),int(yi[i+1,j])),(int(xi[i+1,j+1]),int(yi[i+1,j+1])),(int(xi[i,j+1]),int(yi[i,j+1]))], fill=tuple(rgb[i,j]))
    for k in range(500):
        i=int(rng.integers(1,N-1)); j=int(rng.integers(2,M-18)); end=min(M,j+int(rng.integers(12,78)))
        tweak=rng.uniform(.9,1.9) if k%3 else rng.uniform(.4,.7)
        for n in range(j,end-1):
            fade=np.sin(np.pi*(n-j)/(end-j))
            col=tuple(np.uint8(np.clip(rgb[i,n]*(1+(tweak-1)*fade),0,255)))
            d.line([(int(xi[i,n]),int(yi[i,n])),(int(xi[i,n+1]),int(yi[i,n+1]))],fill=col,width=1)
    for k in range(36):
        i=rng.integers(N-42,N-1); curl=rng.uniform(1,12)
        ofs=(np.sin(t.ravel()*rng.uniform(5,20)+rng.uniform(-2,2))*.6+.8)*curl
        cx=xi[i,:]/S+side*ofs*np.sin(np.pi*t.ravel())**.7
        start=rng.integers(0,92); end=rng.integers(max(start+12,98),172)
        d.line([(int(x*S),int(y)) for x,y in zip(cx[start:end],yi[i,start:end])],fill=(91,60,57,int(rng.integers(85,175))),width=int(rng.choice([1,1,2])))
im.resize((900,1080),Image.Resampling.LANCZOS).save(Path(__file__).with_name('hair.webp'),quality=89,method=6)

# Smooth radial cloth pleats. Width of each fold grows down from the collar.
yy,xx=np.mgrid[315:727:.65,-35:635:.65]
dy=np.maximum(4,yy-328)
spread=48+.84*dy
u=(xx-282)/spread
fold0=np.zeros(xx.shape); light=np.zeros(xx.shape)
for centre,amp,wide,bend in [(-2.0,21,.13,-.19),(-1.43,17,.18,.042),(-.96,25,.12,-.09),(-.56,13,.12,.07),(-.21,12,.10,.08),(.15,13,.15,-.12),(.61,26,.12,.14),(1.09,18,.15,-.11),(1.85,19,.19,.14),(2.4,20,.13,-.09)]:
    off=u-centre-bend*np.sin(dy/85+centre*2)
    fold0-=amp*np.exp(-(off/wide)**2)
    light+=amp*.62*np.exp(-((off+wide*.84)/(wide*1.32))**2)
g=.62+.38*np.sin((xx+50)/161)
shine=12*np.exp(-((yy-422-(xx-275)*.09)/27)**2)*g
shoulder=17*np.exp(-((yy-(385+.0014*(xx-277)**2))/13)**2)
colour=fold0+light+shine+shoulder+5*np.sin(u*5.5+dy/147)
grain=np.random.default_rng(5).normal(0,1.8,xx.shape)
col=np.stack([108+colour*1.09+18*g+grain,66+colour*.93+11*g+grain,81+colour*.97+9*g+grain],axis=-1)
Image.fromarray(np.uint8(np.clip(col,0,255))).save(Path(__file__).with_name('cape.webp'),quality=84,method=6)

```
