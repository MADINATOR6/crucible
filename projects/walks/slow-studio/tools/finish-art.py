# Local, edge-aware grain reduction for the CPU-rendered stills.
from PIL import Image, ImageFilter
import numpy as np
from scipy.ndimage import uniform_filter as uf, gaussian_filter as gf, median_filter as mf
import sys
im=np.asarray(Image.open(sys.argv[1]).convert('RGB'),dtype=np.float32)/255
def mean(a,k):return uf(a,(k,k,1),mode='nearest')
# Crop the 23 mm overscan to a 28.75 mm-equivalent gate (64.1° horizontal FOV).
w=im.shape[1]; im=im[:,int(.1*w):int(.9*w)]
G=gf(im,(1.,1.,0));gm=mean(G,9);imn=mean(im,9);cov=mean(im*G,9)-imn*gm;var=mean(G*G,9)-gm*gm
A=cov/(var+.00055);B=imn-A*gm;out=np.clip(mean(A,9)*G+mean(B,9),0,1)
# Lift the room without bleaching the maple, retain a trace of the fine linen grain.
out=(out*.965+im*.035)**.91
Image.fromarray(np.uint8(np.clip(out*255,0,255))).filter(ImageFilter.UnsharpMask(radius=1.1,percent=88,threshold=2)).save(sys.argv[2],quality=85,method=5)
