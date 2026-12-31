# python3 bump.py 31v : sets BUILD and stamps every file address with it, so a browser never mixes old files with new ones.
import re,sys,os
v=sys.argv[1]; p='docs/build.js'; s=open(p).read(); open(p,'w').write(re.sub(r"(\d{4}-\d\d-)[0-9a-z]+'",lambda m:m[1]+v+"'",s))
js=sorted(f for f in os.listdir('docs') if f.endswith('.js') and 'peer' not in f and f!='ui.js')
m='<script type="importmap">{"imports":{'+','.join(f'"./{f}":"./{f}?v={v}"' for f in js)+'}}</script>'
p='docs/index.html'; s=open(p).read(); s=re.sub(r'<script type="importmap">.*?</script>\n?','',s)
s=re.sub(r'href="style\.css[^"]*"',f'href="style.css?v={v}"',s); s=re.sub(r'<script type="module" src="ui\.js[^"]*"></script>',m+f'\n<script type="module" src="ui.js?v={v}"></script>',s); open(p,'w').write(s)
p='docs/style.css'; s=open(p).read(); open(p,'w').write(re.sub(r'\.webp\?v=\w+',f'.webp?v={v}',s))
