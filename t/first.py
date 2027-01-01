# The whole first visit, full motion: lesson 1, then into the first full game, real clicks. python3 t/first.py PORT W H [url]
import sys,os; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); url=sys.argv[4] if len(sys.argv)>4 else ''; s=None if url else serve(port)
try:
  with sync_playwright() as p:
    kw=dict(proxy={'server':os.environ['HTTPS_PROXY']}) if url else {}
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',**kw); c=b.new_context(viewport={'width':w,'height':h}); url or route(c); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)+str(e.stack)[:300])); g.on('console',lambda m:m.type=='error' and er.append(m.text[:200])); g.goto(url or f'http://localhost:{port}/')
    g.locator('[data-k=learnplay]').click(); g.wait_for_selector('.hello:visible'); g.locator('.hello button').click(timeout=3000)
    for n in range(300):
      g.wait_for_timeout(150)
      if g.locator('.over:visible').count(): break
      if g.locator('.watch').count(): continue
      l=g.locator('.tip .glow, .shelf .glow, .hand .glow, .board .glow'); l=l if l.count() else g.locator('.tip button, .board button.lit:visible')
      try: l.count() and l.nth(n%l.count()).click(timeout=600,position={'x':12,'y':30})
      except Exception: pass
    g.wait_for_timeout(800); print('OVER:',g.inner_text('#sheet').replace('\n',' / ')); g.screenshot(path='t/s/first1.png')
    B=lambda:[(e.get_attribute('data-k'),e.get_attribute('data-a'),e.inner_text().replace('\n',' ')) for e in g.query_selector_all('button[data-a]') if e.is_visible()][:14]
    print(B())
    for i in range(7):
      l=g.locator('#sheet .b:visible') if g.locator('#sheet:visible').count() else g.locator('.b.main:visible')
      if not l.count(): break
      q=g.locator('#sheet [data-a^=practice]:visible, #sheet [data-a^=first]:visible'); l=q if q.count() else l; 
      if i and g.locator('.b.main:visible').count(): l=g.locator('.b.main:visible')
      print('CLICK',l.first.inner_text().replace('\n',' '),l.first.get_attribute('data-a')); before=g.inner_text('body'); l.first.click(timeout=5000)
      g.wait_for_timeout(2500); g.screenshot(path=f'/home/user/grudge-chair/t/s/first{i+2}.png'); print('  changed',before!=g.inner_text('body'),B()[:8])
      if g.locator('.table:not(.basics)').count(): break
    for k in range(8): g.wait_for_timeout(1500); print(g.locator('.setting').count(), g.inner_text('.do').replace('\n',' / ')[:120] if g.locator('.do').count() else 'no panel')
    print(er); b.close()
finally: s and s.terminate()
