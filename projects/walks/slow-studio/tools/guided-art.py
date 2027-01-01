"""Edge-preserving shading using a separate noiseless render of the same geometry."""
import numpy as np,sys
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter
def load(p):return np.asarray(Image.open(p).convert('RGB'),dtype=np.float32)/255
im,G=load(sys.argv[1]),load(sys.argv[2]);h,w=G.shape[:2];C=im.copy()
soft=gaussian_filter(im,(2.3,2.3,0))
for step in (1,2,4,7):
 pad=step*2
 def ext(arr):return np.pad(arr,[(pad,pad),(pad,pad),(0,0)],mode='edge')
 buf,gref,sref=ext(C),ext(G),ext(soft)
 acc=C*0.;total=np.zeros((h,w,1),dtype=np.float32)
 weights=[1,4,6,4,1]
 for j in range(-2,3):
  for i in range(-2,3):
   cut=(slice(pad+j*step,pad+j*step+h),slice(pad+i*step,pad+i*step+w))
   gd=np.sum((G-gref[cut])**2,axis=2);sd=np.sum((soft-sref[cut])**2,axis=2)
   weight=(weights[i+2]*weights[j+2]*np.exp(-gd/.00065-sd/(.018/(step**.65))))[:,:,None]
   total+=weight;acc+=buf[cut]*weight
 C=acc/np.maximum(total,1e-10)
C=np.clip((.994*C+.006*im)**.89,0,1);C=C[:,int(.1*w):int(.9*w)]
Image.fromarray((255*C).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1,65,3)).save(sys.argv[3],quality=88,method=5)
