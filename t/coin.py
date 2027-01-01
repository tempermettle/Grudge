# The coin flip and the table after it, at several sizes. python3 t/coin.py PORT
import sys; sys.path.insert(0,'t'); from lib import *
s=serve(int(sys.argv[1]))
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in((1440,900),(1000,800),(390,664)):
      c=b.new_context(viewport={'width':w,'height':h}); route(c); g=c.new_page(); g.goto(f'http://localhost:{sys.argv[1]}/')
      k=lambda x:g.locator(f'[data-k="{x}"]:visible').first.click(timeout=15000)
      OFF="()=>[...document.querySelectorAll('.coinv>*')].map(e=>{const r=e.getBoundingClientRect();return Math.round((r.left+r.right-innerWidth)/2)+(r.left<0||r.right>innerWidth||r.bottom>innerHeight+1?' OUT':'')})"
      k('practice'); k('startbot'); g.wait_for_timeout(500); g.screenshot(path=f't/s/coin{w}a.png'); print(w,'off centre by',g.evaluate(OFF)); k('flipbot:heads'); g.wait_for_selector('[data-k=sit]'); g.wait_for_timeout(700); g.screenshot(path=f't/s/coin{w}b.png'); print(w,g.evaluate(OFF)); c.close()
    b.close()
finally: s.terminate()
