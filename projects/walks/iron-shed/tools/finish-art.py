# Edge-preserving spatial denoise, keeping material texture and geometry edges.
from PIL import Image,ImageFilter
import numpy as np,glob,os
for f in glob.glob('art/view-*.webp'):
 im=Image.open(f).convert('RGB')
 a=np.array(im).astype(np.float32);guide=np.array(im.filter(ImageFilter.MedianFilter(3))).astype(np.float32)
 g=np.pad(guide,((2,2),(2,2),(0,0)),mode='edge');raw=np.pad(a,((2,2),(2,2),(0,0)),mode='edge');h,w,c=a.shape
 acc=np.zeros_like(a);ww=np.zeros((h,w,1),'float32')
 for yy in range(-2,3):
  for xx in range(-2,3):
   gi=g[2+yy:2+yy+h,2+xx:2+xx+w];b=raw[2+yy:2+yy+h,2+xx:2+xx+w];d=np.mean((gi-guide)**2,axis=2,keepdims=True);weight=np.exp(-(xx*xx+yy*yy)/5.2-d/180)
   acc+=weight*b;ww+=weight
 out=np.uint8(np.clip(acc/ww*.85+guide*.15,0,255));Image.fromarray(out).save(f,quality=83,method=5)
 print(os.path.basename(f),os.path.getsize(f),flush=True)
