# Pictures of the Power step and of each part of the attack you do on your own. python3 t/power.py PORT W H
import sys; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); m=w<999; c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m); route(c); g=c.new_page(); g.goto(f'http://localhost:{port}/#learn'); last=''; k=0
    for n in range(400):
      g.wait_for_timeout(90)
      if g.locator('.over:visible').count(): break
      if g.locator('.watch').count() or not g.locator('.tip:visible').count(): continue
      t=g.inner_text('.tip').replace('\n',' ')
      if t!=last:
        last=t; print(t[:170])
        if any(x in t for x in('Every familiar','Now attack.','Now tap a motive','Now pick a','Now tap Attack')): k+=1; g.wait_for_timeout(600); g.screenshot(path=f't/s/pow{w}_{k}.png')
      l=g.locator('.tip button:visible'); l=l if l.count() else g.locator('.shelf .glow, .hand .glow, .board .glow')
      if not l.count(): l=g.locator('.board .arena .lit:visible') if 'Tap your fam' in t or 'attack' in t.lower() else g.locator('.board button.lit:visible')
      if 'tap a motive' in t and 'Now tap' in t: l=g.locator('.sin.lit:visible')
      try: l.count() and (lambda e:(e.tap if m else e.click)(timeout=600,position={'x':12,'y':20}))(l.nth(n%l.count()))
      except Exception: pass
    print('end',g.locator('.over').count()); b.close()
finally: s.terminate()
