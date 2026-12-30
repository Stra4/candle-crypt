# Build 44 (v1.1)
# - a player who has never finished a run: short title, dark first room; everyone else: as before
# - no relic or curse beyond its max, counting what already lies on the floor, also after Continue
# - touch controls hidden while a menu is open; every button of pause / defeat / victory can be reached on phones
import os
os.environ['CC_NEW']='1'   # these pages start without a save (see hook.py)
import sys, json, urllib.request
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off'
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+"window.__ev=s=>eval(s);"+body[i:],content_type='application/javascript')
KEY='candlecrypt.save.v1'
IG='Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 360.0.0.30.108 Android'
DENY="Element.prototype.requestFullscreen=function(){window.__asked=(window.__asked||0)+1;return Promise.reject(new Error('denied'))};"
NOAPI="for(const k of ['requestFullscreen','webkitRequestFullscreen','webkitRequestFullScreen'])delete Element.prototype[k];for(const k of ['fullscreenEnabled','webkitFullscreenEnabled'])delete Document.prototype[k];"
SIZES=[(844,390),(734,331),(390,664)]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def page(w=1280,h=860,touch=False,save=None,init='',ua=None,url=GAME):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,**({'user_agent':ua} if ua else {}));c.route('**/js/game.js',patch)
        if save is not None:c.add_init_script(f"if(!localStorage.getItem('{KEY}'))localStorage.setItem('{KEY}',{json.dumps(json.dumps(save))});")
        if init:c.add_init_script(init)
        g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(url);g.wait_for_timeout(350);return g,(lambda s:g.evaluate(f"__ev({json.dumps(s)})"))
    vis=lambda g,s:g.locator(s).count()>0 and g.locator(s).first.is_visible()
    OLD=['#ov .pick','#cs','[data-a=prev]','[data-a=fsplay]']
    def is_new(g):return not any(vis(g,s) for s in OLD+['#ov .keys','#ov .tk','#ov .padk','#ov .copy']) and vis(g,'#ov .story') and g.locator('#ov .btn').all_inner_texts()==['Play'] and g.locator('#ov .links .lnk').all_inner_texts()==['Achievements','Save code','Feedback']
    # build 51: with a run to continue there is no Play full screen (New run opens it on a phone)
    def is_old(g,run=False):return all(vis(g,s) for s in OLD if not(run and 'fsplay' in s)) and not(run and vis(g,'[data-a=fsplay]'))
    # --- 1. the title
    for n,k in [('desktop',{}),*[(f'{w}x{h}',dict(w=w,h=h,touch=True)) for w,h in SIZES]]:
        g,ev=page(**k);check(f'new player, {n}: name, story, Play, three links',is_new(g) and ev('isNew()'))
        fit=g.evaluate("(()=>{const o=ov.getBoundingClientRect();return [...ov.querySelectorAll('h2,.story,.btn,.links')].every(e=>{const r=e.getBoundingClientRect();return r.top>=o.top&&r.bottom<=o.bottom+.5&&r.left>=o.left&&r.right<=o.right})&&ov.scrollHeight<=ov.clientHeight+1})()")
        check(f'new player, {n}: it all fits',fit)
        s=g.evaluate("[parseFloat(getComputedStyle(ov.querySelector('h2')).fontSize),ov.querySelector('.btn').offsetHeight]");check(f'new player, {n}: big title and Play',s[0]>=36 and s[1]>=50,str(s))
        g.keyboard.press('KeyD');check(f'new player, {n}: no hidden hero change',ev('ci')==0)
        g.click('[data-a=achs]');g.click('#ov [data-a=title]');check(f'new player, {n}: back from Achievements',is_new(g));g.context.close()
    # full screen only on touch devices that have it
    for n,k,want in [('desktop',dict(init=DENY),0),('phone',dict(w=844,h=390,touch=True,init=DENY),1),('phone without full screen',dict(w=844,h=390,touch=True,init=NOAPI),0)]:
        g,ev=page(**k);g.click('[data-a=start]');g.wait_for_timeout(150);check(f'Play asks for full screen: {n} {bool(want)}',(g.evaluate('window.__asked||0')>0)==bool(want) and ev('state')=='play');g.context.close()
    for w,h in SIZES:
        g,ev=page(w,h,True,ua=IG);check(f'in-app message on the new title {w}x{h}',vis(g,'.inapp') and vis(g,'#ov .story') and not vis(g,'#ov .pick'))
        hit=g.evaluate("(()=>[...ov.querySelectorAll('.btn,.lnk')].every(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return h===e||e.contains(h)}))()");check(f'in-app message covers no button {w}x{h}',hit);g.context.close()
    # new -> old
    g,ev=page();g.click('[data-a=start]');g.wait_for_timeout(100);ev('togglePause()');g.click('[data-a=quit]')
    check('run in progress: the usual title with Continue',is_old(g,True) and vis(g,'[data-a=continue]'))
    g.reload();g.wait_for_timeout(300);check('... after a reload too',is_old(g,True) and vis(g,'[data-a=continue]'))
    g.click('[data-a=continue]');g.wait_for_timeout(100);check('Continue in the first room: torches still out',ev('firstDark()'))
    ev('over()');g.click('[data-a=title-ad]');check('after the first defeat: the usual title',is_old(g) and not ev('isNew()'))
    g.reload();g.wait_for_timeout(300);check('... after a reload too',is_old(g));s=json.loads(g.evaluate(f"localStorage.getItem('{KEY}')"))
    check('save: same key, no new field',set(s)<={'bestFloor','wins','bestTime','charIndex','settings','ach','tips','flame','tutorial'} and g.evaluate("Object.keys(localStorage).every(k=>['candlecrypt.save.v1','candlecrypt.run.v1'].includes(k))"),str(sorted(s)))
    g.click('[data-a=start]');check('second run: the first room is lit',ev('cur.sconces.length>0&&cur.sconces.every(q=>q.lit)'));g.context.close()
    g,ev=page();g.click('[data-a=start]');ev('win()');ev('showTitle()');check('after a first victory: the usual title',is_old(g));g.context.close()
    # old saves
    for n,sv in [('build 34 save without achievements',{'bestFloor':3,'wins':0,'bestTime':0,'charIndex':0,'settings':{'muted':True}}),('a winner',{'bestFloor':10,'wins':2,'bestTime':800,'charIndex':0,'settings':{'muted':False}}),
                 ('lost on floor 1',{'bestFloor':1,'wins':0,'bestTime':0,'charIndex':0,'settings':{'muted':False},'ach':{'got':{'burnt_out':5},'stats':{'floorMax':1,'torches':4},'sets':{},'seen':[]},'flame':'orange'})]:
        g,ev=page(save=sv);raw=json.loads(g.evaluate(f"localStorage.getItem('{KEY}')"));check(f'{n}: loads unchanged, usual title',is_old(g) and all(raw.get(k)==v for k,v in sv.items() if k!='ach') and (raw.get('ach')==sv.get('ach') or 'ach' not in sv))
        g.click('[data-a=start]');check(f'{n}: first room lit',ev('cur.sconces.every(q=>q.lit)'));g.context.close()
    g,ev=page(url=GAME+'&unlock=all');check('?unlock=all (localhost) keeps the hero card',is_old(g));g.context.close()
    # --- 2. the dark first room
    g,ev=page();g.click('[data-a=start]');g.wait_for_timeout(100)
    check('first room: torches out, not lit',ev('cur.sconces.length>=1&&cur.sconces.every(q=>!q.lit)&&!roomLit()&&cur.en.length===0'))
    TXT="""(()=>{const T=[],P0=CanvasRenderingContext2D.prototype,f=P0.fillText;let dark=false;const di=P0.drawImage;P0.drawImage=function(c,...a){if(c===lc)dark=true;return di.call(this,c,...a)};
      P0.fillText=function(t,...a){if(/torches|^(Move|Throw sparks|Throw a flare)$/.test(t))T.push({t,dark,al:this.globalAlpha,c:this.fillStyle});return f.call(this,t,...a)};banner=null;fade=0;draw();P0.fillText=f;P0.drawImage=di;return T})()"""
    t=ev(TXT);check('first room: four texts, drawn over the darkness at full strength',len(t)==4 and all(x['dark'] and x['al']==1 and x['c']==('#ffc45a' if 'torches' in x['t'] else '#ffe3b3') for x in t),str([x['t'] for x in t]))
    lum=ev("""(()=>{banner=null;fade=0;draw();const g=cv.getContext('2d'),s=dpr*S,R=(x,y,w,h)=>{const d=g.getImageData(Math.round(OX*dpr+x*s),Math.round(OY*dpr+y*s),Math.round(w*s),Math.round(h*s)).data;let m=0,t=0;for(let i=0;i<d.length;i+=4){const v=(d[i]*.3+d[i+1]*.59+d[i+2]*.11);t+=v;m=Math.max(m,v)}return [m,t/(d.length/4)]};
      return {text:R(CX+140,CY+24,116,18),corner:R(T+4,H-T-34,60,30),torch:cur.sconces.map(q=>R(q.x-8,q.y-20,16,20)[0])}})()""")
    check('first room: corners are dark, texts are bright, the wicks can be found',lum['text'][0]>180 and lum['corner'][1]<14 and min(lum['torch'])>25,str(lum))
    check('first room: the doors are open',ev("Object.keys(cur.doors).some(d=>!cur.hid[d]&&!cur.lk[d])&&cur.en.length===0"))
    moved=ev("""(()=>{const a=cur,d=Object.keys(cur.doors).find(k=>!cur.hid[k]&&!cur.lk[k]),D={n:[CX,T+6,'KeyW'],s:[CX,H-T-6,'KeyS'],w:[T+6,CY,'KeyA'],e:[W-T-6,CY,'KeyD']}[d];P.x=D[0];P.y=D[1];window.__key=D[2];window.__a=a;return d})()""")
    g.keyboard.down(g.evaluate('__key'));g.wait_for_timeout(700);g.keyboard.up(g.evaluate('__key'));check('first room: you can leave without lighting anything',ev('cur!==__a'),moved)
    ev("__k.setCur(__a);cur.en=[];P.x=CX;P.y=CY");ev("for(const q of cur.sconces)lightSc(q)");t=ev(TXT);check('torches lit: the room is lit and the torch text goes',ev('roomLit()') and len({x['t'] for x in t})==3 and not any('torches' in x['t'] for x in t))
    ev('togglePause()');g.context.close()
    # --- 3. relics
    g,ev=page(save={'bestFloor':2,'wins':0,'bestTime':0,'charIndex':0,'settings':{'muted':True}});g.click('[data-a=start]');ev("state='pause'")
    R=ev("""(()=>{const over=[],src={ped:0,choice:0,hidden:0,shop:0,altar:0,chest:0,boss:0,curse:0};let floors=0,max=0;
      const look=w=>{const n={};for(const t of taken)n[t]=(n[t]||0)+1;for(const r of rooms.values()){for(const o of r.items)n[o.it.n]=(n[o.it.n]||0)+1;for(const s of r.shop)if(s.it)n[s.it.n]=(n[s.it.n]||0)+1}
        for(const k in n){const it=ALLITEMS.find(i=>i.n===k);if(n[k]>(it.max||1))over.push(w+' '+k+' '+n[k])}max=Math.max(max,taken.length)};
      while(floors<300){P=newPlayer(CHARS[floors/10%5|0]);taken=[];
        for(let f=1;f<=10;f++){floorN=f;genFloor();floors++;look('gen');
          for(const r of rooms.values()){cur=r;for(const o of r.items){src[o.hidden?'hidden':o.g?'choice':'ped']++;if(o.it.curse)src.curse++}for(const s of r.shop)if(s.it)src[s.wax?'altar':'shop']++;
            const n0=r.items.length;for(const c of [...r.chests]){loot(c);if(r.items.length>n0)src.chest++}look('chest')
            if(r.type==='boss'){placeItem(r,CX,CY-92,true);src.boss++;look('boss')}if(r.type==='normal'&&Math.random()<.3){placeMystery(r,CX,CY-96);look('?')}}
          // take most of it, leave some behind; of a "choose one" take one
          for(const r of rooms.values()){const g={};r.items=r.items.filter(o=>{if(Math.random()<.25||(o.g&&g[o.g]))return !o.g;if(o.g)g[o.g]=1;o.it.f(P);taken.push(o.it.n);return false});r.shop=r.shop.filter(s=>{if(!s.it||Math.random()<.4)return true;s.it.f(P);taken.push(s.it.n);return false});look('take')}}}
      return {over:over.slice(0,5),src,floors,max}})()""")
    check('300 floors: no relic or curse beyond its max',R['floors']>=300 and not R['over'],str(R))
    check('300 floors: every source was seen',all(v>0 for v in R['src'].values()))
    # Continue: what lies on the floor still counts; an old run that already holds one too many is put right
    r=ev("""(()=>{state='play';P=newPlayer(CHARS[0]);taken=[];floorN=1;genFloor();const one=ITEMS.filter(i=>!i.max||i.max===1),rs=[...rooms.values()].filter(r=>r.type==='normal');for(const r of rooms.values()){r.items=[];r.shop=[]}
      const left=one[0];rs[0].items.push(...ITEMS.filter(i=>i!==one[1]).flatMap(i=>Array(i.max||1).fill(0).map(()=>({x:CX,y:CY,it:i}))));saveRun();loadRun();const got=new Set();for(let i=0;i<200;i++){const n=nextItem(true);got.add(n&&n.n)}
      for(const r of rooms.values())r.items=[];const q=[...rooms.values()].filter(r=>r.type==='normal');taken=[one[2].n];q[0].items.push({x:CX,y:CY,it:one[2]},{x:CX+50,y:CY,it:one[3]});q[1].items.push({x:CX,y:CY,it:one[3]});q[1].items.push({x:CX+50,y:CY,it:CURSES[0],hidden:true});q[0].items.push({x:CX-50,y:CY,it:CURSES[0],hidden:true});saveRun();loadRun();
      const all=[...rooms.values()].flatMap(r=>r.items.map(o=>o.it.n)).concat(taken),bad=[...new Set(all)].filter(n=>all.filter(x=>x===n).length>(ALLITEMS.find(i=>i.n===n).max||1));
      state='pause';return {got:[...got],want:one[1].n,bad,n:all.length}})()""")
    check('after Continue: relics on the floor still count',set(r['got'])<={r['want'],None} and r['want'] in r['got'],str(r['got']))
    check('a run saved with a duplicate is put right on Continue',not r['bad'] and r['n']==6,str(r));g.context.close()
    # --- 4 and 5. menus on phones
    HID="['#pz2','#bombF','#padL','#padR','#bomb','#pz'].filter(s=>{const e=document.querySelector(s),c=getComputedStyle(e),r=e.getBoundingClientRect();return c.visibility!=='hidden'&&r.width>0&&c.display!=='none'})"
    STK="""(()=>{let n=0;const a=CanvasRenderingContext2D.prototype,f=a.arc;a.arc=function(x,y,r,...z){if(r===Input.FR&&this.getTransform().a===dpr)n++;return f.call(this,x,y,r,...z)};draw();a.arc=f;return n})()"""
    for w,h in SIZES:
        port=h>w;g,ev=page(w,h,True,init=DENY);nm=f'{w}x{h}'
        check(f'title {nm}: no touch controls',g.evaluate(HID)==[] and ev(STK)==0)
        g.tap('[data-a=start]');ev("document.body.classList.remove('fs');gvSync()");g.wait_for_timeout(250)
        want=['#padL','#padR','#bomb','#pz'] if port else ['#pz2','#bombF']
        check(f'play {nm}: the controls are there',sorted(g.evaluate(HID))==sorted(want) and ev(STK)==(0 if port else 2),str(g.evaluate(HID)))
        POS="JSON.stringify([...document.querySelectorAll('#pz2,#bombF,#padL,#padR,#bomb')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}))";p0=g.evaluate(POS)
        if not port:
            m=ev("(()=>{const r=document.getElementById('bombF').getBoundingClientRect();return [r.x+r.width/2,r.bottom,VW-95,VH-95]})()");check(f'play {nm}: places of build 37',abs(m[0]-m[2])<=20 and m[1]<m[3]-58)
        # as full as these menus get: many relics, unlocks, achievements
        ev("taken=ITEMS.slice(0,20).map(i=>i.n);RS.ach.got=['Burnt Out','Pyromaniac','Collector'];for(let i=0;i<3;i++)Ach.add('wardenWins');Ach.add('torches',60)")
        for menu,go in [('pause',"state='play';togglePause()"),('defeat',"state='play';over()"),('victory',"state='play';RS.ach.floorHurt=true;win()")]:
            ev(go);g.wait_for_timeout(120);check(f'{menu} {nm}: no touch controls',g.evaluate(HID)==[] and ev(STK)==0,str(g.evaluate(HID)))
            q=g.evaluate("""(()=>{const out=[],hit=e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.x>=0&&r.right<=innerWidth&&r.top>=-.5&&r.bottom<=innerHeight+.5&&!!h&&(h===e||e.contains(h))};
              ov.scrollTop=0;const h2=ov.querySelector('h2').getBoundingClientRect(),o=ov.getBoundingClientRect();if(h2.top<o.top)out.push('the top is cut off');
              for(const b of ov.querySelectorAll('button')){if(hit(b))continue;const r=b.getBoundingClientRect();ov.scrollTop+=r.bottom-o.bottom+8;if(!hit(b))out.push(b.textContent);}ov.scrollTop=0;return {out,n:ov.querySelectorAll('button').length,over:ov.scrollHeight-ov.clientHeight}})()""")
            check(f'{menu} {nm}: every button in view or a swipe away',not q['out'] and q['n']>=2,str(q))
            if q['over']>4:
                cd=g.context.new_cdp_session(g);T=lambda t,y=None:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':w//2,'y':y}] if y is not None else []})
                T('touchStart',h-60)
                for k in range(1,16):T('touchMove',h-60-k*14);g.wait_for_timeout(16)
                T('touchEnd');g.wait_for_timeout(400)
                s=g.evaluate("[ov.scrollTop,ov.scrollHeight-ov.clientHeight]");check(f'{menu} {nm}: a real swipe scrolls to the end',s[0]>=s[1]-2,str(s))
        ev("state='play';taken=[];togglePause()");g.tap('[data-a=resume]');g.wait_for_timeout(150);check(f'resume {nm}: controls back in the same places',sorted(g.evaluate(HID))==sorted(want) and g.evaluate(POS)==p0 and ev('state')=='play');g.context.close()
    g,ev=page(save={'bestFloor':2,'wins':0});check('version 1.1, build 44 or later',g.text_content('#version')>='v1.1' and int(g.get_attribute('#version','data-build'))>=44 and g.inner_text('#ver')==g.text_content('#version'))
    g.click('[data-a=start]');ev('togglePause()');check('desktop: the header Pause stays',vis(g,'#pz'));g.context.close()
    check('no page errors',not errs,str(errs[:3]));b.close()
print(f'{len(ok)} passed, {len(bad)} failed');sys.exit(1 if bad else 0)
