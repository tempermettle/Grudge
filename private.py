# The private page's copy of docs/: the same site with the 374 card pictures packed into 9 style sheets, because one update there takes at most 256 files.
# python3 private.py  makes a/private/. Upload everything in it.
import os,re,base64,shutil
O='a/private'; shutil.rmtree(O,ignore_errors=True); os.makedirs(O)
for f in os.listdir('docs'):
    if os.path.isfile('docs/'+f) and 'peer' not in f and not f.startswith('.'): shutil.copy('docs/'+f,O)
P=sorted(f'{d}/{f}' for d in('art','frame') for f in os.listdir('docs/look/'+d)); N=9; V=lambda p:'--'+p[:-5].replace('/','-')
for i in range(N): open(f'{O}/pack{i}.css','w').write(':root{'+';'.join(f'{V(p)}:url(data:image/webp;base64,{base64.b64encode(open("docs/look/"+p,"rb").read()).decode()})' for p in P[i::N])+'}')
def sub(f,a,b,n=1):
    s=open(f'{O}/{f}').read(); assert s.count(a)==n,(f,a,s.count(a)); open(f'{O}/{f}','w').write(s.replace(a,b))
sub('ui.js','url(look/frame/${frame}.webp),url(look/art/${slug(n)}.webp)','var(--frame-${frame}),var(--art-${slug(n)})')
sub('style.css','url(look/art/back-spells.webp)','var(--art-back-spells)',3); sub('style.css','url(look/art/back-familiars.webp)','var(--art-back-familiars)')
sub('index.html','</body>',''.join(f'<link rel="stylesheet" href="pack{i}.css">' for i in range(N))+'</body>')
assert not [f for f in os.listdir(O) if f.endswith(('.js','.css','.html')) and 'look/' in open(f'{O}/{f}').read()]
i=open(f'{O}/index.html').read(); i=re.sub(r'<script type="importmap">.*?</script>\n?','',i); open(f'{O}/index.html','w').write(re.sub(r'\.(js|css)\?v=[\w-]+',r'.\1',i))
print(len(os.listdir(O)),'files')
s=open(f'{O}/style.css').read(); open(f'{O}/style.css','w').write(re.sub(r'\.webp\?v=[\w-]+','.webp',s))
