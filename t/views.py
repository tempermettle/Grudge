# Every screen that isn't the table. python3 t/views.py PORT W H
import sys; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':w,'height':h}); route(c); g=c.new_page(); n=0
    k=lambda x:g.locator(f'[data-k="{x}"]:visible').first.click(timeout=6000)
    def shot(t):
        g.wait_for_timeout(700); g.screenshot(path=f't/s/view_{t}.png'); print(t,g.evaluate("()=>[document.documentElement.scrollWidth>innerWidth?'SCROLLS SIDEWAYS':'',...[...document.querySelectorAll('button,h1,h2,p')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)&&!e.closest('[data-scroll],.tabs')}).map(e=>e.textContent.slice(0,40))].filter(Boolean).slice(0,4)"))
    for t,l in (('home',[]),('practice',['practice']),('online',['online']),('host',['online','host']),('build',['build']),('help',['help']),('story',['story:intro'])):
        g.goto(f'http://localhost:{port}/?{t}{os.environ.get("LOOK","")}'); 
        try:
            for x in l: k(x)
        except Exception: print(t,'could not open',[e.get_attribute('data-k') for e in g.query_selector_all('button')][:14])
        shot(t)
    b.close()
finally: s.terminate()
