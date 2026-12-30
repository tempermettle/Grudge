# Pictures of the costs: big cards, a full hand, the deck builder, How to play. python3 t/costs.py PORT
import sys
from playwright.sync_api import sync_playwright
port=sys.argv[1]; NAMES=['Furnace Hound','Fair Trade','Short Leash','Take a Walk','Everything Must Go','Evil Eye','Spit','Wick','The Condemned Fire Hall','Beast Rune','Hitchhiker','The Last Bus Stop']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((390,844),(1440,900)):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=w<999,is_mobile=w<999,reduced_motion='reduce'); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:300]))
        src=[]
        g.route('**/ui.js*',lambda r:(lambda x:r.fulfill(response=x,body=x.text()+'\nwindow.__face=face;window.__st=st;'))(r.fetch()))
        k=lambda x:g.locator(f'[data-k="{x}"]:visible').first.click(); s=lambda n:g.screenshot(path=f't/s/cost-{w}-{n}.png')
        g.goto(f'http://localhost:{port}/'); g.wait_for_timeout(500); k('build'); g.wait_for_timeout(200); s('build0'); k('pickhero:Gil'); g.wait_for_timeout(200); s('build1'); k('trim'); k('filter:Tethering'); g.wait_for_timeout(200); g.evaluate("document.querySelectorAll('.lib')[2]?.scrollIntoView()"); s('build')
        g.goto(f'http://localhost:{port}/#how-to-play'); g.reload(); g.wait_for_timeout(400); g.evaluate("[...document.querySelectorAll('h2')].find(x=>x.textContent=='Paying')?.scrollIntoView()"); s('rules'); g.get_by_role('button',name='Next: Basics').click(); g.wait_for_timeout(300); g.evaluate("[...document.querySelectorAll('h2')].find(x=>x.textContent=='Paying').scrollIntoView()"); s('pay')
        g.goto(f'http://localhost:{port}/#x'); g.reload(); g.wait_for_timeout(300); k('practice'); g.wait_for_timeout(200); k('rdeck:s6'); k('startbot'); k('flipbot:heads'); g.wait_for_selector('[data-k=sit]',timeout=15000); k('sit'); g.wait_for_timeout(1500); s('table')
        g.locator('.hand').screenshot(path=f't/s/cost-{w}-hand.png')
        if w>999:
            g.evaluate("n=>{document.body.innerHTML='<div style=\"display:flex;flex-wrap:wrap;gap:12px;padding:10px;background:#222\">'+n.map(x=>'<div style=\"width:340px\">'+window.__face(x)+'</div>').join('')+'</div>'}",NAMES); g.wait_for_timeout(300); g.screenshot(path='t/s/cost-faces.png',full_page=True)
        print(w,er); c.close()
    b.close()
