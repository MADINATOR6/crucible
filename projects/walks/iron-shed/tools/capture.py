"""Capture the actual page using a caller-supplied local render-page.sh-compatible browser."""
import subprocess,sys,tempfile,json,os
from pathlib import Path
from PIL import Image
site=Path(__file__).resolve().parent.parent;harness=Path(sys.argv[1]).resolve()
sizes=[(360,740),(390,844),(720,900),(1440,900),(1200,560),(1920,940),(844,390)]
zones=list(json.loads((site/'plan.json').read_text())['zones']); results=[]
audit="""let scrollOk=document.documentElement.scrollWidth<=innerWidth+1, c=document.querySelector('.model-label').getBoundingClientRect(), visible=c.width>0&&c.height>0&&c.left>=0&&c.right<=innerWidth+1 && c.right+2<document.querySelector('.transport').getBoundingClientRect().left;
let allOk=[...document.querySelectorAll('button,select')].filter(b=>b.offsetWidth&&b.offsetHeight).every(b=>b.offsetHeight>=44&&parseFloat(getComputedStyle(b).fontSize)>=14),mode=document.querySelector('#mode').textContent;
document.title=JSON.stringify({zone:document.querySelector('#zone').value,overflow:!scrollOk,label:visible,controls:allOk,mode:mode,width:innerWidth,height:innerHeight});"""
with tempfile.TemporaryDirectory(prefix='.proof-',dir=site/'tools') as t:
 tmp=Path(t)
 for name,w,h,key in [(f'entry-{w}x{h}',w,h,'entry') for w,h in sizes]+[(f'zone-{k}',960,640,k) for k in zones if k!='entry']:
  pre='' if key=='entry' else "let z=document.querySelector('#zone');z.value='"+key+"';z.dispatchEvent(new Event('change'));"
  f=tmp/'test.js';f.write_text(pre+audit);png=tmp/'shot.png'
  cp=subprocess.run([str(harness),str(site/'index.html'),str(w),str(h),str(png),'2650',str(f)],capture_output=True,text=True,timeout=30)
  if cp.returncode:raise RuntimeError(cp.stdout+cp.stderr)
  tit=next(x[16:] for x in cp.stdout.splitlines() if x.startswith('Document title: '));d=json.loads(tit)
  assert not d['overflow'] and d['label'] and d['controls'] and d['zone']==key and 'unavailable' in d['mode'],d
  # Browser-native OS warnings do not imply page JS errors. Capture known page console diagnostics.
  errs=[s for s in cp.stderr.splitlines() if 'CONSOLE(' in s and ('Uncaught' in s or 'Error:' in s)];assert not errs,errs
  im=Image.open(png).convert('RGB');assert im.size==(w,h);im.save(site/'shots'/f'{name}.webp',quality=61,method=5)
  results.append(dict(file=name+'.webp',viewport=[w,h],**d));print(name,flush=True)
 (site/'proof'/'checks.json').write_text(json.dumps(results,indent=1)+'\n')
