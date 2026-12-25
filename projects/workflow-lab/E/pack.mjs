// Packaging helpers. Only read explicitly referenced, ordinary presentation assets.
import fs from 'node:fs';
import path from 'node:path';
export const SIZES=[[360,740],[390,844],[720,900],[1440,900],[1200,560],[1920,940],[844,390],[320,568]];
export const POLICY="default-src 'none'; script-src 'unsafe-inline'; script-src-attr 'none'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'";
const MIME={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.avif':'image/avif','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'};
// Fail closed for restricted-looking names, even when they use a presentation extension.
// The caller must also supply an ordinary public demo root; filenames cannot prove content is public.
const forbidden=(component)=>/(?:^|[ ._-])(?:private|confidential|restricted|sensitive|secrets?|passwords?|credentials?|tokens?|keys?|workbooks?|records?)(?:$|[ ._-])/i.test(component);
export function reader(folder){
  const root=fs.realpathSync(folder), cache=new Map(); let bytes=0;
  return (ref,base='',kind='asset')=>{
    if(typeof ref!=='string'||!ref.trim()||/[\\?#:\u0000-\u001f]/.test(ref)||ref.startsWith('/')||ref.includes('%')) throw Error('Use a plain local asset path: '+ref);
    if(ref.split('/').some(p=>p.startsWith('.')&&p!=='.'&&p!=='..')) throw Error('Hidden asset not allowed');
    const rel=path.posix.normalize(path.posix.join(base,ref)), parts=rel.split('/'),ext=path.posix.extname(rel).toLowerCase();
    if(parts.some(p=>!p||p.startsWith('.')||forbidden(p))||!Object.hasOwn(MIME,ext)) throw Error('Not an ordinary local presentation asset: '+ref);
    if((kind==='script'&&ext!=='.js')||(kind==='css'&&ext!=='.css')||(kind==='asset'&&!/^(image|font)\//.test(MIME[ext])))throw Error('Wrong asset type for '+kind+': '+ref);
    let file=root;for(const p of parts){file=path.join(file,p);if(fs.lstatSync(file).isSymbolicLink()) throw Error('Linked assets are not packed: '+rel);}
    if(!cache.has(rel)){const st=fs.statSync(file);if(!st.isFile()||st.size>20*1024*1024||(bytes+=st.size)>60*1024*1024)throw Error('Asset or bundle exceeds safety budget: '+rel);cache.set(rel,fs.readFileSync(file));}
    const buf=cache.get(rel);return kind==='asset'?{rel,uri:'data:'+MIME[ext]+';base64,'+buf.toString('base64')}:{rel,data:buf.toString('utf8')};
  };
}
export function css(text,base,read){
  if(/@import\b|(?:image-set|-webkit-image-set)\s*\(/i.test(text))throw Error('Inline CSS imports/image-set first.');
  return text.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^()'"]+?))\s*\)/gi,(_,a,b,c)=>{
    const ref=(a??b??c).trim();if(/^(data:(?:image|font)\/|#)/i.test(ref))return 'url("'+ref+'")';
    return 'url("'+read(ref,base).uri+'")';
  });
}
export function fixedFile(root,name,max){const p=path.join(root,name),s=fs.lstatSync(p);if(!s.isFile()||s.isSymbolicLink()||s.size>max)throw Error('Expected plain, size-bounded '+name);return fs.readFileSync(p,'utf8');}
export function wrapper(doc,live=true){
  const safe=doc.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+POLICY.replace("frame-src 'none'","frame-src about:")+'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline preview</title><style>*{box-sizing:border-box}html,body,iframe{margin:0;border:0;width:100%;height:100%;display:block}</style><iframe title="Page preview" sandbox="'+(live?'allow-scripts':'')+'" referrerpolicy="no-referrer" srcdoc="'+safe+'"></iframe></html>';
}
// Use Chromium's HTML parser. Do not launch, evaluate or import code from the target on Node.
export async function pack(parser,html,read){
  const records=await parser.evaluate(input=>{
    const d=new DOMParser().parseFromString(input,'text/html'), rows=[];
    for(const [i,n] of [...d.querySelectorAll('*')].entries()){
      const tag=n.localName, attr=k=>n.getAttribute(k), add=(k,v)=>rows.push({i,k,v});
      if(['base','iframe','frame','object','embed','portal'].includes(tag)||tag==='meta'&&/refresh/i.test(attr('http-equiv')||''))throw Error('Unsupported embedded document, base or refresh');
      if(tag==='template'&&n.innerHTML.trim())throw Error('Prepack template assets explicitly');
      if(attr('srcset')||attr('imagesrcset'))throw Error('Prepack responsive srcset explicitly');
      if(tag==='script'&&attr('src')){if((attr('type')||'').toLowerCase()==='module'||n.hasAttribute('async')||n.hasAttribute('integrity')||n.hasAttribute('nomodule'))throw Error('Module, async, integrity or alternate script: supply a prebundled entry');add('script',attr('src'));}
      if(tag==='link'&&n.relList.contains('stylesheet')){if(n.hasAttribute('integrity')||n.disabled||n.relList.contains('alternate'))throw Error('Prebundle alternate or integrity-managed stylesheet');add('css',attr('href'));}
      else if(tag==='link'&&n.relList.contains('icon')&&attr('href'))add('href',attr('href'));
      else if(tag==='link'&&attr('href'))throw Error('Unsupported linked resource: '+n.rel);
      if((tag==='img'||tag==='input'&&n.type==='image')&&attr('src'))add('src',attr('src'));
      if(tag==='image'){for(const k of ['href','xlink:href'])if(attr(k))add(k,attr(k));}
      if(tag==='video'&&attr('poster'))add('poster',attr('poster'));
      if(tag==='style')add('styleText',n.textContent);
      if(attr('style'))add('styleAttr',attr('style'));
    }
    return rows;
  },html);
  for(const row of records){
    let p;if(row.k==='script'){p=read(row.v,'','script');row.v=p.data;if(/<\/script[\s/>]/i.test(row.v))throw Error('Inline script closing delimiter: prebundle '+p.rel);}
    else if(row.k==='css'){p=read(row.v,'','css');row.v=css(p.data,path.posix.dirname(p.rel),read);if(/<\/style[\s/>]/i.test(row.v))throw Error('Inline style closing delimiter: prebundle '+p.rel);}
    else if(row.k.startsWith('style'))row.v=css(row.v,'',read);
    else if(!/^(data:image\/|#)/i.test(row.v))row.v=read(row.v).uri;
  }
  return parser.evaluate(({html,records,policy})=>{
    const d=new DOMParser().parseFromString(html,'text/html'), nodes=[...d.querySelectorAll('*')], deferred=[];
    for(const {i,k,v} of records){const n=nodes[i];if(k==='script'){n.removeAttribute('src');n.textContent=v;if(n.hasAttribute('defer')){n.removeAttribute('defer');deferred.push(n);}}
      else if(k==='css'){const s=d.createElement('style');if(n.media)s.media=n.media;s.textContent=v;n.replaceWith(s);}
      else if(k==='styleText')n.textContent=v;else n.setAttribute(k==='styleAttr'?'style':k,v);}
    d.body.append(...deferred);
    // Existing policies are left in place: this one can restrict, never relax them.
    const meta=d.createElement('meta');meta.httpEquiv='Content-Security-Policy';meta.content=policy;d.head.prepend(meta);
    return '<!doctype html>\n'+d.documentElement.outerHTML;
  },{html,records,policy:POLICY});
}
