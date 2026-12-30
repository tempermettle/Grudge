# Random games with the ready-made decks against a surprise deck. python3 t/new.py PORT WIDTH HEIGHT DECKS(comma) SECONDS
import sys; sys.path.insert(0,'t'); from monkey import *
import json
ODD=[dict(id='odd',name='Odd',deck=dict(home=['Naming','Signwork'],spells=[k+' Rune' for k in('Beast','Shade','Golem','Devil') for _ in range(4)]+[n for n in('I Know What You Did','I’d Know It Anywhere','Plan B','Tripwire','Doorbell Camera','Restraining Order','Good as New','Don’t Call Me That','Tool Belt','Peel It Off','Who’s There?','Wet Paint') for _ in range(2)],familiars=['The City Clerk','Phone Book','The Locksmith','Cuckoo','Hedgehog','The Understudy','Pigeon','The Intern','Mailbox','Moss’s Dog','The Old Caretaker','Imaginary Friend'],haunts=['The Rooftop','The Drained Pool','The Lost and Found','The Tattoo Parlour','The All-Night Diner']))]
port,w,h=map(int,sys.argv[1:4]); ds=sys.argv[4].split(','); sec=int(sys.argv[5]); s=serve(port)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[]; rnd=random.Random(port); won=0; asks={}; wide=set(); shots=set()
    t=time.time(); n=0
    while time.time()-t<sec:
      d=ds[n%len(ds)]; n+=1; own=json.dumps(ODD) if d=='odd' else '[]'; g=new(b,er,d+' ',w,h); g.add_init_script('localStorage["grudge.decks"]='+json.dumps(own)); g.add_init_script(f"localStorage['grudge.motion']='\"off\"';localStorage['grudge.deck']='\"{d}\"';localStorage['grudge.rdeck']='\"any\"'"); g.goto(f'http://localhost:{port}/')
      for k in('practice','startbot','flipbot:heads'): g.locator(f'[data-k="{k}"]').first.click()
      idle=0; r_=[]
      while time.time()-t<sec:
        r=step(g,rnd); r_.append(r); g.wait_for_timeout(8); idle=0 if r else idle+1
        if len(r_)==1800: er.append(d+' LONG '+str(r_[-14:])+g.inner_text('.do')[:300]); g.screenshot(path=f't/s/long{port}.png'); break
        if idle==400: er.append(d+' STUCK '+g.inner_text('.do')[:200]); g.screenshot(path=f't/s/stuck{port}.png'); break
        if r.startswith('over'): won+=1; break
        if r and (rnd.random()<.12 or g.evaluate("()=>/^(Butt in|The City Clerk|I Know What|Phone Book|Plan B|Doorbell Camera|Getaway|Restraining|Tripwire|Present|The Rooftop|Ana wants)/.test(document.querySelector('.do h2')?.innerText||'')")):
          x=g.evaluate("()=>{const h=document.querySelector('.do h2');const a=document.querySelector('.do');return [h?h.innerText:'',document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]}")
          asks[x[0]]=1
          if x[1]>1 or (w<1000 and x[2]>1): wide.add(tuple(x))
          for o in g.evaluate(OVER): wide.add(o)
          if x[0] in('Butt in','The City Clerk','I Know What You Did','Phone Book','Plan B','Doorbell Camera','Getaway Car','Restraining Order','Tripwire','I’d Know It Anywhere') and x[0] not in shots: shots.add(x[0]); g.screenshot(path=f't/s/new{w}-{x[0].replace(" ","")}.png')
      hist=r_[-6:]; g.close()
    print('last game steps',len(r_),r_[-12:]);
    print(w,'games finished',won,'started',n,'errors',er[:4],'overflow',list(wide)[:8]); print('  asked by',[a for a in asks if a and not a.startswith(('Your','Rival','Day'))][:60]); b.close()
finally: s.terminate()
