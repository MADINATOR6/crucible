"""Remove Cycles sampling grain offline; usage: python finish-views.py SOURCE_DIR [file.webp ...]."""
from pathlib import Path
from PIL import Image
import subprocess,sys,tempfile
src=Path(sys.argv[1]);target=Path(__file__).resolve().parent/'views'
for f in ([src/v for v in sys.argv[2:]] if len(sys.argv)>2 else sorted(src.glob('*.webp'))):
 with tempfile.TemporaryDirectory() as d:
  png=Path(d)/'clean.png'
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-filter_threads','2','-i',str(f),'-vf','nlmeans=s=9.0:p=5:r=15,eq=contrast=1.06:brightness=0.018,unsharp=3:3:0.25:3:3:0','-threads','1','-frames:v','1','-y',str(png)],check=True)
  with Image.open(png) as im:im.save(target/f.name,quality=86,method=6)
