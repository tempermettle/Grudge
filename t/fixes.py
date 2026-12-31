# Pictures of the playtest fixes in a random practice game. python3 t/fixes.py PORT W H SEED
import sys,random; sys.path.insert(0,'t'); from monkey import *
port,w,h=map(int,sys.argv[1:4]); rnd=random.Random(int(sys.argv[4]) if len(sys.argv)>4 else 2); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[]; c=b.new_context(viewport={'width':w,'height':h}); route(c); c.add_init_script("{const s=window.setTimeout;window.setTimeout=(f,t,...a)=>s(f,(t||0)/6,...a);const p=performance.now.bind(performance);performance.now=()=>p()*6}"); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e)[:300])); g.goto(f'http://localhost:{port}/')
    for k in ('practice','startbot','flipbot:heads'): g.locator(f'[data-a="{k}"]').first.click()
    g.locator('[data-k=sit]').click(timeout=20000); got={}; t0=time.time(); alarms=0
    def shot(n):
      if n not in got: got[n]=1; g.wait_for_timeout(500); g.screenshot(path=f't/s/fx{w}-{n}.png')
    while time.time()-t0<85 and not g.locator('.over').count() :
      if g.locator('.alarm').count(): alarms+=1; shot('alarm'); g.evaluate("document.querySelector('.alarm .b')?.click()"); g.wait_for_timeout(80); continue
      if g.locator('.haunt .wtag').count(): shot('ward')
      if g.locator('button.wtag').count(): shot('use')
      if g.locator('.unit.small .tags em').count(): shot('token')
      if g.locator('.row.seen1').count(): shot('hand')
      l=g.evaluate("[...document.querySelectorAll('.do .b:not([aria-disabled=true]),.hand .card.lit,.unit.lit,.here,.sin.lit')].map(e=>e.dataset.k).filter(k=>!/^(back|undo|menu|auto|act:draw|act:brood|act:send)$/.test(k))")
      k='act:ward' if 'act:ward' in l else 'go' if 'go' in l and rnd.random()<.6 else rnd.choice(l) if l else None
      if k: g.evaluate("k=>document.querySelector(`[data-k=\"${CSS.escape(k)}\"]`)?.click()",k)
      g.wait_for_timeout(60)
    print(list(got),'alarms',alarms,'over',g.locator('.over').count(),er); b.close()
finally: s.terminate()
