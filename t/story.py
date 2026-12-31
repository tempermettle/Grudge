# Clicks through the longer story from start to end. python3 t/story.py PORT
import sys; sys.path.insert(0,'t'); from monkey import *
port=int(sys.argv[1]); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[]; g=b.new_page(viewport={'width':1280,'height':720}); g.on('pageerror',lambda e:er.append(str(e))); g.goto(f'http://localhost:{port}/'); g.wait_for_timeout(500); g.screenshot(path='t/s/st_home.png'); g.goto(f'http://localhost:{port}/#story'); g.reload(); g.wait_for_timeout(500); n=0
    while n<70 and g.locator('.vn').count():
      g.wait_for_timeout(420); n+=1
      if n in(10,11,12): g.screenshot(path=f't/s/st_{n}.png')
      if g.locator('.faces').count(): g.locator('.faces button').nth(4).click()
      else: g.locator('[data-k=say]').click()
    print('lines',n,er); b.close()
finally: s.terminate()
