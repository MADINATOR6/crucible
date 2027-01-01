# Offline proof: use the trusted file: URL viewer. No server or runtime requests.
from pathlib import Path
from PIL import Image
import subprocess,sys,time,tempfile,re,json,os
root=Path(__file__).resolve().parents[1];out=root/'shots'
renderer=Path(os.environ.get('RENDER_PAGE','render-page.sh'))
def run_checked(args):
 for attempt in range(2):
  proc=subprocess.run(args,capture_output=True,text=True)
  if proc.returncode==0:return proc
  time.sleep(.4)
 raise RuntimeError(proc.stdout[-800:]+' '+proc.stderr[-1000:])
with tempfile.TemporaryDirectory(prefix='pleatmere-capture-') as tmp:
 tmp=Path(tmp)
 def shot(name,w,h,script='',index=None,wait=430):
  p=tmp/(name+'.png');js=tmp/(name+'.js');args=[str(renderer),str(index or root/'index.html'),str(w),str(h),str(p),str(wait)]
  if script:js.write_text(script);args+=[str(js)]
  ctr=run_checked(args);log=next(z for z in ctr.stdout.splitlines() if z.startswith('Document title:'))
  if 'FAIL' in log:raise RuntimeError(log)
  im=Image.open(p).convert('RGB');im.save(out/(name+'.webp'),quality=78,method=5)
  print(name,log,flush=True)
 action="document.dispatchEvent(new Event('click',{bubbles:true}));"
 if 'views' in sys.argv:
  for w,h in ((360,740),(390,844),(720,900),(1440,900),(1200,560),(1920,940),(844,390)):
   shot('viewport-%dx%d'%(w,h),w,h,action+"document.title=(!document.getElementById('picture').naturalWidth||document.documentElement.scrollWidth>innerWidth)?'FAIL viewport':'PASS full landing';")
 if 'pre' in sys.argv:
  # This temporary page is the HTML exactly as delivered, except its three scripts are omitted.
  with tempfile.NamedTemporaryFile(dir=root,suffix='.html',mode='w') as f:
   f.write(re.sub(r'<script[^>]*>\s*</script>','', (root/'index.html').read_text()));f.flush();shot('before-scripts',720,900,index=Path(f.name),wait=650)
 if 'states' in sys.argv:
  shot('stretch-setup',720,900,action+"document.querySelector('[data-mode=stretch]').click();document.title=document.querySelector('#places').textContent==='2 of 4 places free'?'PASS stretch setup':'FAIL stretch';")
  shot('enquiry-review',390,844,action+"""document.querySelector('[data-mode=stretch]').click();document.querySelector('.enquire').click();document.querySelector('#experience').value='New to this practice';document.querySelector('#days button').click();document.querySelector('#first').value='Yes';document.querySelector('#review').click();document.title=document.querySelector('#draft').textContent.includes('Not said yet: injury to discuss privately.')?'PASS actual enquiry draft':'FAIL review';""")
  shot('enquiry-input',360,740,action+"document.querySelector('.enquire').click()")
  shot('directory-menu',390,844,action+"document.querySelector('#rooms').click()")
 if 'rooms' in sys.argv:
  for room in ['entry','reformer','yoga','quiet','change-a','change-b']:
   shot('room-'+room,1280,760,action+("document.querySelector('[data-mode=mat]').click();" if room=='yoga' else '')+"document.querySelector('#rooms').click();document.querySelector('[data-room=\""+room+"\"]').click();document.title='Room: '+document.querySelector('#heading').textContent;")
 if 'qa' in sys.argv:
  for w,h in ((360,740),(390,844),(720,900),(1440,900),(1200,560),(1920,940),(844,390)):
   pp=tmp/'probe.png';args=[str(renderer),str(root/'index.html'),str(w),str(h),str(pp),'600',str(root/'tools/verify-ui.js')];res=run_checked(args);s=next(z for z in res.stdout.splitlines() if z.startswith('Document title:'));print(s,flush=True);assert 'PASS' in s
