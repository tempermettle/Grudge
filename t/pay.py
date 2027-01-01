# Pay for things from both piles, and for a boost. python3 t/pay.py PORT W H
import sys; sys.path.insert(0,'t'); from lib import *
port,w,h=map(int,sys.argv[1:4]); s=serve(port)
PUT="""()=>{ const a=st.match, b=st.bot.m, me=a.seat; for (const m of [a,b]) { const g=m.g,S=g.S,q=S.p[me], mk=(n,pub)=>{const id=g.mint(me,n); S.pub[id]=!!pub; if(!pub&&m===b) S.name[id]=null; return id;};
  q.hand=['Lucky Penny','Evil Eye','Spit','Beast Rune','Chalk Dust','Right Now','Deadbolt','You Can Leave Now'].map(n=>mk(n)); q.gr=['Spit','Shade Rune','Evil Eye','Spit','Chalk Dust','Spit','Add Fuel','Spit','Spit'].map(n=>mk(n,1)); q.circ=['Beast','Beast','Shade'].map(k=>({id:mk(k+' Rune',1),k,up:true}));
  q.fdeck=['Moose','Somebody\u2019s Bear','Pigeon','Pack Mule','Pilot Light','Nosy Neighbour'].map(n=>mk(n)); S.f=S.f.filter(f=>f.own!==me); } }"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); m=w<999; c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m); route(c); g=c.new_page(); g.set_default_timeout(5000); er=[]; g.on('pageerror',lambda e:er.append(str(e)+str(e.stack)[:300]))
    def ui(r):
        x=r.fetch(); r.fulfill(response=x,body=x.text().replace('const st = {','const st = window.st = {',1).replace('function draw() {','window.redrawTable = () => draw(); function draw() {',1))
    g.route('**/ui.js*',ui); g.add_init_script("localStorage['grudge.motion']='\"off\"';localStorage['grudge.tips']=JSON.stringify(['start','draw','rest','ward','charm','motive','set','theirset','hex','leaving','boost','block','life'])"); g.goto(f'http://localhost:{port}/')
    for k in('practice','startbot','flipbot:heads'): g.locator(f'[data-k="{k}"]:visible').first.click()
    g.wait_for_selector('[data-k=sit]'); g.locator('[data-k=sit]').click(); i=0
    def turn():
        for _ in range(300):
            if g.locator('.do [data-k^="redraw:no"]').count(): g.locator('.do [data-k="redraw:no"]').click()
            if g.locator('[data-k^=heed]:visible').count(): g.locator('[data-k^=heed]:visible').first.click()
            if g.evaluate("st.match.g.d&&st.match.g.d.who===st.match.seat&&!st.setup"):
                k=g.evaluate("st.match.g.d.k"); 
                if k in('ritual','act') : return k
                if k=='block': g.locator('.do [data-k=go]').click()
            g.wait_for_timeout(50)
    def shot(n): g.wait_for_timeout(150); g.screenshot(path=f't/s/pay{w}_{n}.png'); print(n,'|',g.inner_text('.do').replace('\n',' / ')[:330])
    hd=lambda n: g.locator(f'.hand .card[data-card="{n}"]').first.click(position={'x':14,'y':30})
    paycard=lambda k=0: g.locator('.shelf .card.lit:not(.on)').nth(k).click()
    turn(); g.evaluate(PUT); g.evaluate("redrawTable()"); shot('0turn')
    g.locator('[data-k=cBeast]').click(); shot('1which'); g.locator('.shelf .card[data-card="Somebody\u2019s Bear"]').click(); shot('2cost')
    hd('Spit'); shot('2b'); paycard(); shot('3paid'); paycard(); shot('4half'); print('go off', g.locator('[data-k=shgo]').get_attribute('aria-disabled')); paycard(); hd('Right Now'); shot('5boost'); g.locator('[data-k=shgo]').click(); print(turn()); shot('6bear')
    hd('Lucky Penny'); g.locator('.arena.me .unit.lit').first.click(); shot('7charm'); paycard(); g.locator('[data-k=shgo]').click(); print(turn()); shot('8worn')
    g.locator('.arena.me .unit.lit').first.click(); g.locator('.sin.lit').first.click(); g.locator('.do [data-k=go]').click(); print(turn()); shot('9act')
    hd('Evil Eye'); shot('10hex'); hd('Chalk Dust'); paycard(); shot('11paid'); g.locator('[data-k=shgo]').click(); print(turn()); shot('12end'); print(g.evaluate("st.match.g.S.log.slice(-14).map(l=>l.p+' '+l.t)"),er); b.close()
finally: s.terminate()
