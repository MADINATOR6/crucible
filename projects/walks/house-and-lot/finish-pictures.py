"""Denoise low-cost CPU path traces, preserve edges & local colour; output original-size WebP."""
from PIL import Image
import numpy as np
from scipy.ndimage import median_filter,gaussian_filter,uniform_filter
from pathlib import Path
import sys
def finish(p,out):
 a=np.array(Image.open(p).convert('RGB')).astype(np.float32)/255
 med=median_filter(a,size=(3,3,1));base=gaussian_filter(med,(1.5,1.5,0))
 # guided smoothing from a robust edge guide; avoids random Cycles speckles becoming texture.
 l=(base@np.array([.299,.587,.114],dtype=np.float32));rad=11
 mu=uniform_filter(l,rad);variance=np.maximum(0,uniform_filter(l*l,rad)-mu*mu);ch=[]
 for i in range(3):
  v=med[:,:,i];m=uniform_filter(v,rad);cov=uniform_filter(l*v,rad)-mu*m
  slope=cov/(variance+.00018);q=uniform_filter(slope,rad)*l+uniform_filter(m-slope*mu,rad);ch.append(q)
 res=np.stack(ch,axis=2)*.70+med*.27+a*.03
 if Path(p).stem!='front':
  # A 3% optical crop keeps the still-camera vertical FOV below 65 degrees, like the walk.
  ih,iw=res.shape[:2];dh=round(ih*.015);dw=round(iw*.015);res=res[dh:ih-dh,dw:iw-dw]
 Image.fromarray(np.uint8(np.clip(res,0,1)*255+.5)).save(out,quality=88,method=4)
if __name__=='__main__':
 if len(sys.argv)>2:finish(sys.argv[1],sys.argv[2])
 else:
  for p in Path('pictures').glob('*.webp'):finish(p,p)
