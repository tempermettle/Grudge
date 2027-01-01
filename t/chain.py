# All five lessons in a row in one browser, full motion, real clicks, using the button at the end of each. Reports every click on a button that changes nothing. python3 t/chain.py PORT W H [url] [from]
import sys,os,time; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); url=sys.argv[4] if len(sys.argv)>4 and sys.argv[4]!='-' else ''; done=sys.argv[5].split(',') if len(sys.argv)>5 else []; s=None if url else serve(port)
SIG="()=>document.querySelector('#app').innerHTML+document.querySelector('#sheet').innerHTML"
try:
  with sync_playwright() as p:
    kw=dict(proxy={'server':os.environ['HTTPS_PROXY']}) if url else {}
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',**kw); c=b.new_context(viewport={'width':w,'height':h}); url or route(c); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)+str(e.stack)[:300])); home=url or f'http://localhost:{port}/'; g.goto(home)
    if done: import json; g.evaluate("d=>{localStorage['grudge.stages']=d;localStorage['grudge.basics']='true'}",json.dumps(done)); g.reload()
    g.locator('[data-k=learnplay]').click(); g.wait_for_timeout(300)
    if done: g.locator('#sheet .up').click()
    t0=time.time(); dead=0; steps=0
    while time.time()-t0<100:
      g.wait_for_timeout(60)
      if g.locator('#sheet .over:visible, .over:visible').count():
        print('%.0fs END'%(time.time()-t0),g.inner_text('#sheet').replace('\n',' / ')[:260]); n=g.locator('#sheet [data-k=morestage]')
        if not n.count(): print('NO NEXT LESSON BUTTON'); break
        x=n.bounding_box(); a=g.evaluate(SIG); g.mouse.click(x['x']+x['width']/2,x['y']+x['height']/2); g.wait_for_timeout(1500); print('   after click: changed',a!=g.evaluate(SIG),'| sheet open',g.locator('#sheet:visible').count(),'| parts',g.locator('.parts').count() and g.inner_text('.parts').replace('\n',', '),'| tip',g.locator('.tip:visible').count() and g.inner_text('.tip')[:70].replace('\n',' ')); g.screenshot(path=f't/s/chain{steps}.png'); continue
      if g.locator('.watch').count(): continue
      l=g.locator('.tip button:visible'); 
      if not l.count(): l=g.locator('.shelf .glow, .hand .glow, .board .glow')
      own=not l.count()
      if own: l=g.locator('.board button.lit:visible')
      if not l.count(): continue
      e=l.nth(steps%l.count()); steps+=1
      try: what=e.inner_text()[:40].replace('\n',' '); tip=g.inner_text('.tip p')[:60]; a=g.evaluate(SIG); e.click(timeout=900,**({'position':{'x':12,'y':30}} if e.evaluate("e=>!!e.closest('.hand')") else {}))
      except Exception as x:
        if 'intercepts' in str(x) or 'inert' in str(x): dead+=1; print('BLOCKED',what,'|',tip,'|',[y for y in str(x).split('\n') if 'intercept' in y or 'inert' in y][0][:200]); g.screenshot(path=f't/s/chainbad{dead}.png')
        continue
      g.wait_for_timeout(120)
      if a==g.evaluate(SIG) and not own:
        g.wait_for_timeout(500)
        if a==g.evaluate(SIG): dead+=1; print('DEAD CLICK',what,'|',tip); g.screenshot(path=f't/s/chainbad{dead}.png')
    print('clicks',steps,'dead',dead,er); b.close()
finally: s and s.terminate()
