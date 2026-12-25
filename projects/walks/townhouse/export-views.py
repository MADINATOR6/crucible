"""Export the original offline ray renders to small local pictures for the walkthrough."""
from pathlib import Path
from PIL import Image,ImageFilter
D=Path(__file__).parent
import os
for f in (D/os.getenv('OUTDIR','.work')).glob('*.ppm'):
 out=D/'views'/(f.stem+'.webp')
 if out.exists() and out.stat().st_mtime>=max(f.stat().st_mtime,Path(__file__).stat().st_mtime):continue
 try:
  im=Image.open(f).convert('RGB')
  # Sky-fill grade: even internal rooms change subtly without inventing a direct window.
  if f.stem.endswith('-late') or f.stem.endswith('-early'):
   mult=(1.023,.992,.946) if f.stem.endswith('-late') else (1.002,1.008,1.016)
   im=Image.merge('RGB',tuple(ch.point([min(255,round(v*k)) for v in range(256)]) for ch,k in zip(im.split(),mult)))
  size=(1170,731) if f.name.startswith('living-') else (768,499)
  if im.width>=size[0]:im=im.resize(size,Image.Resampling.LANCZOS)
  im.save(out,'WEBP',quality=83,method=6)
  print(out.name,out.stat().st_size)
 except OSError:continue
