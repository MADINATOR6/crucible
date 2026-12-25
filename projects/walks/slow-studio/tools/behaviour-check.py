"""Checks the two intro exits in Qt. One test explicitly simulates the reduced-motion media query."""
import tempfile, subprocess, os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
runner=os.environ.get('RENDER_PAGE','render-page.sh')
for name,prelude in [
 ('reduce',"""var original=window.matchMedia.bind(window);window.matchMedia=function(s){return s.indexOf('prefers-reduced-motion')>=0?{matches:true,addEventListener:function(){}}:original(s)};"""),
 ('input',"""setTimeout(function(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true}));},225);""")]:
 with tempfile.NamedTemporaryFile(dir=root,suffix='.html',mode='w') as temp, tempfile.TemporaryDirectory() as d:
  source=(root/'index.html').read_text().replace('<script src="scene.js"',"<script>"+prelude+"</script><script src=\"scene.js\"")
  temp.write(source);temp.flush()
  check=Path(d)/'check.js';check.write_text("document.title=(document.querySelector('#heading').textContent==='Carriage room'&&!document.querySelector('.preview')&&document.querySelector('#class').value==='')?'PASS "+name+" suppressed example':'FAIL "+name+"';")
  p=subprocess.run([runner,temp.name,'390','844',str(Path(d)/'shot.png'),'1550',str(check)],capture_output=True,text=True,check=True)
  info=next(s for s in p.stdout.splitlines() if s.startswith('Document title:'));print(info);assert 'PASS' in info
