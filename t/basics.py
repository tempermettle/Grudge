# The short version from start to end, a picture of every step. python3 t/basics.py PORT W H [full]
import sys,time; sys.path.insert(0,'t'); from monkey import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port)
OVER="""()=>{const t=document.querySelector('.tip');if(!t)return ['no tip'];const a=t.getBoundingClientRect(),o=[];if(a.left<0||a.top<0||a.right>innerWidth+1||a.bottom>innerHeight+1)o.push('off screen');
for(const g of document.querySelectorAll('.glow,.seen')){if(t.contains(g))continue;const r=g.getBoundingClientRect();if(r.width&&Math.min(a.right,r.right)-Math.max(a.left,r.left)>3&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>3)o.push('covers '+(g.dataset.k||g.className))}return o}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[]; c=b.new_context(viewport={'width':w,'height':h},has_touch=w<999,is_mobile=w<999); route(c); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e)[:300])); g.goto(f'http://localhost:{port}/#basics'); g.wait_for_timeout(900)
    g.screenshot(path=f't/s/b{w}_00a.png'); [(g.locator('[data-k=say]').click(), g.wait_for_timeout(900), g.screenshot(path=f't/s/b{w}_00{q}.png')) for q in 'bc']; g.locator('[data-k=say]').click()
    n=0; words=0
    while n<50 and not g.locator('.over').count():
      g.wait_for_timeout(150); w0=time.time()
      while g.locator('.watch').count(): g.wait_for_timeout(100)
      waited=time.time()-w0; g.wait_for_timeout(450)
      if g.locator('.over').count(): break
      if not g.locator('.glow').count(): g.wait_for_timeout(800); n+=1; continue
      n+=1; t=g.locator('.tip p').inner_text(); words+=len(t.split()); print(n,f'{waited:.1f}s',g.evaluate(OVER) or 'ok',t[:70]); g.screenshot(path=f't/s/b{w}_{n:02}.png'); e=g.locator('.tip .glow:visible, .shelf .glow:visible, .glow:visible').first; e.click(**({'position':{'x':12,'y':60}} if e.evaluate("e=>!!e.closest('.hand')") else {}))
    g.wait_for_timeout(500); g.screenshot(path=f't/s/b{w}_end.png'); print('taps',n,'words',words,g.locator('.over').inner_text()[:60] if g.locator('.over').count() else 'STUCK',er); b.close()
finally: s.terminate()
