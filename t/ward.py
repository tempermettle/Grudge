# The step where you set a ward, in the lesson. python3 t/ward.py PORT W H
import sys; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':w,'height':h}); g.goto(f'http://localhost:{port}/#how-to-play'); g.locator('[data-k="stage:wards"]').click(); g.wait_for_timeout(1500)
    g.locator('.hand .glow').first.click(); g.wait_for_timeout(1200); g.screenshot(path=f't/s/ward{w}.png'); print(g.inner_text('.tip')); g.locator('.slot.none').click(); g.wait_for_timeout(1500); print(g.inner_text('.zone.wards >> nth=1').replace('\n',' ')); b.close()
finally: s.terminate()
