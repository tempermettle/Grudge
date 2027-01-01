# The first lesson opens on the table with a welcome. python3 t/hello.py PORT W H
import sys; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); m=w<999; c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m); route(c); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.goto(f'http://localhost:{port}/')
    g.locator('[data-k=learnplay]').click(); g.wait_for_selector('.hello:visible',timeout=5000); g.wait_for_timeout(700); g.screenshot(path=f't/s/hello{w}.png'); print(g.inner_text('.hello'))
    g.locator('.hello button').click(); g.wait_for_timeout(900); g.screenshot(path=f't/s/hello{w}b.png'); print(g.inner_text('.tip'))
    g.goto(f'http://localhost:{port}/?a#learn'); g.wait_for_selector('.hello:visible'); print('#learn ok',er); b.close()
finally: s.terminate()
