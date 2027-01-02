# The clash result banner when you win, lose and tie: your number blue, the rival's red. python3 t/outcome.py PORT W H
import sys; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':w,'height':h}); route(g.context); g.goto(f'http://localhost:{port}/'); g.wait_for_timeout(600)
    for n,t,m,r in(('me','You win the clash',9,5),('rv','Sorrel wins the clash',5,9),('','A tie',7,7)):
      g.evaluate("""([n,t,m,r])=>{document.querySelector('.outcome')?.remove();const e=document.createElement('div');e.className='outcome '+n;e.style.cssText='left:50%;top:50%';e.innerHTML=`<span class="me">${m}</span><div><b>${t}</b><small>Sorrel loses a life.</small></div><span class="rv">${r}</span>`;document.body.append(e)}""",[n,t,m,r])
      print(t,[g.locator(f'.outcome span.{c}').evaluate("e=>getComputedStyle(e).color") for c in('me','rv')]); g.locator('.outcome').screenshot(path=f't/s/out{w}_{n or "tie"}.png')
    b.close()
finally: s.terminate()
