# First-time tips in a practice game: python3 t/tips.py PORT W H
import sys,random; sys.path.insert(0,'t'); from monkey import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port); rnd=random.Random(5)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[]; c=b.new_context(viewport={'width':w,'height':h}); route(c); c.add_init_script("{localStorage.setItem('grudge.basics','true');const s=window.setTimeout;window.setTimeout=(f,t,...a)=>s(f,(t||0)/6,...a);const p=performance.now.bind(performance);performance.now=()=>p()*6}"); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e)[:300])); g.goto(f'http://localhost:{port}/'); g.screenshot(path=f't/s/home{w}.png')
    for k in ('practice','startbot','flipbot:heads'): g.locator(f'[data-a="{k}"]').first.click()
    g.locator('[data-k=sit]').click(timeout=20000); seen={}; t0=time.time()
    while time.time()-t0<80 and not g.locator('.over').count():
      t=g.locator('.tip')
      if t.count():
        say=t.inner_text(); g.wait_for_timeout(250)
        if say not in seen: seen[say]=1; g.screenshot(path=f't/s/tip{w}_{len(seen):02}.png'); r=g.evaluate("()=>{const a=document.querySelector('.tip')?.getBoundingClientRect();return a&&[a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight]}"); print(len(seen),r,say[:70].replace('\n',' '))
        if g.locator('[data-k=gotit]').count(): g.evaluate("document.querySelector('[data-k=gotit]')?.click()"); g.wait_for_timeout(60); continue
      l=g.evaluate("[...document.querySelectorAll('.do .b:not([aria-disabled=true]),.hand .card.lit,.unit.lit,.slot.lit,.sin.lit')].map(e=>e.dataset.k).filter(k=>!/^(back|undo|menu|auto|act:draw|act:brood)$/.test(k))")
      if l: g.evaluate("k=>document.querySelector(`[data-k=\"${CSS.escape(k)}\"]`)?.click()",'go' if 'go' in l and rnd.random()<.6 else rnd.choice(l))
      g.wait_for_timeout(60)
    print('tips',len(seen),er); b.close()
finally: s.terminate()
