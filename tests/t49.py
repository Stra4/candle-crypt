# Build 49: the big picture behind the title, the defeat, the victory and the Daily results (js/scene.js), the shop, the altar and the Warden.
# Only pictures and screens: rules, saves and the daily crypt stay as they were (t46 and t48 compare the crypts with build 47)
import os,sys,json,re
from concurrent.futures import ThreadPoolExecutor
import urllib.request
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off'
SK='candlecrypt.save.v1'
def sv(warden=0,wins=0,best=4,**k):return {'bestFloor':best,'wins':wins,'bestTime':700 if wins else 0,'charIndex':0,'settings':{'muted':True},'ach':{'got':{},'stats':{'floorMax':best,'wins':wins,'wardenWins':warden},'sets':{},'seen':[]},**k}
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,'' if c and len(str(i))>200 else str(i)[:700],flush=True)
def patch(r):
    s=urllib.request.urlopen(r.request.url).read().decode();i=s.rstrip().rfind('}');r.fulfill(body=s[:i]+C.HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')
SIZES=[(1920,1080,False),(1024,576,False),(960,600,False),(800,450,False),(844,390,True),(667,331,True),(390,760,True),(360,640,True)]
PHONE='Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36 Instagram 300'
# what is wrong with the open screen: out of it, cut words, small words, small buttons, words over words
LOOK="""(()=>{const o=ov.getBoundingClientRect(),bad=[],V=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.display!=='none'};
 if(ov.scrollHeight-ov.clientHeight>1)bad.push('scroll '+(ov.scrollHeight-ov.clientHeight));if(ov.scrollWidth-ov.clientWidth>1)bad.push('wide '+ov.scrollWidth);
 const B=[];for(const e of ov.querySelectorAll('h2,p,.btn,.card,.newh,.st,.rl,.way,.wicks,.inapp,.arr')){if(!V(e)||e.closest('.inapp')&&!e.matches('.inapp')||e.closest('.card')&&!e.matches('.card'))continue;const r=e.getBoundingClientRect(),n=e.textContent.trim().slice(0,18)||e.className;
  if(r.left<o.left-1||r.right>o.right+1||r.top<o.top-1||r.bottom>o.bottom+1)bad.push('outside '+n);if(e.scrollWidth>e.clientWidth+1&&!e.matches('p,.dly'))bad.push('cut '+n);if(!e.matches('.ver'))B.push([n,r])}
 for(let i=0;i<B.length;i++)for(let j=0;j<i;j++){const [a,p]=B[i],[b,q]=B[j];if(Math.min(p.right,q.right)-Math.max(p.left,q.left)>2&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>2)bad.push(a+' over '+b)}
 for(const e of ov.querySelectorAll('*'))if(V(e)&&[...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<11)bad.push('small '+e.textContent.slice(0,12));
 for(const e of ov.querySelectorAll('.btn,.arr'))if(V(e)&&e.getBoundingClientRect().height<43.9)bad.push('low '+e.textContent.slice(0,12));return bad})()"""
SEE="(s=>[...ov.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()))"
RUN="begin(false);taken=%s;floorN=%d;genFloor();cur=[...rooms.values()].find(r=>r.type===%s);runT=222;RS.kills=31;RS.rooms=9;RS.bosses=1;RS.embers=24;endBy=null;P.revived=false;"
FOUR="['Hot Wax','Twin Wick','Smoldering Core','Owl Eye']"
def group(k):
    with sync_playwright() as p:
        b=p.chromium.launch();errs=[]
        def open_(w=1024,h=576,touch=False,save=sv(3),frame=False,q='',ua=None,**o):
            c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1,**({'user_agent':ua} if ua else {}),**o)
            c.route('**/js/game.js',patch)
            if frame:c.route('**/__frame',lambda r:r.fulfill(content_type='text/html',body=f'<meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0"><iframe allow="fullscreen" style="border:0;display:block;width:{w}px;height:{h}px" src="{GAME}"></iframe>'))
            if save:c.add_init_script(f"if(!localStorage.getItem('{SK}'))localStorage.setItem('{SK}',{json.dumps(json.dumps(save))});")
            g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:errs.append(f'{w}x{h} {e}'));g.goto(BASE+'__frame' if frame else GAME+q);g.wait_for_timeout(300);F=g.frames[1] if frame else g
            return g,F,(lambda s:F.evaluate('s=>__ev(s)',s))
        k(open_,errs);check(f'{k.__name__}: no page errors',not errs,errs[:3]);b.close()

def sizes(open_,errs,part):
    for w,h,t in SIZES[part::3]:
        n=f'{w}x{h}'
        def look(what,c=True,i=''):r=ev(LOOK);check(f'{n} {what}: all of it fits and can be read',not r and c,r or i)
        g,F,ev=open_(w,h,t,sv(3,1),True)
        look('title');s=ev(SEE+"('.btn,.lnk')");check(f'{n} title: every button is there',all(any(x in y for y in s) for x in('Play','Play full screen','Daily Flame','Achievements','Save code','Feedback')),s)
        check(f'{n} title: the picture stands above the words when upright, beside them when wide',ev("(()=>{const r=ov.querySelector('.hrow').getBoundingClientRect(),h=ov.querySelector('h2').getBoundingClientRect();return ov.classList.contains('pt')?r.bottom<=h.top+2:r.left>h.right-2})()") and ev("ov.classList.contains('pt')")==(w<h))
        for i in(3,2):ev(f"pickChar({i})");look(f'title, {["","","match","lantern"][i]}')
        ev("start();saveRun();state='title';showTitle()");look('title with a run to continue',ev(SEE+"('.cont')")!=[]);
        ev(RUN%(FOUR,2,"'boss'")+"endBy=mkBoss('warden',360,200);over()");look('defeat')
        ev(RUN%('ALLITEMS.slice(0,20).map(i=>i.n)',7,"'normal'")+"endBy=null;RS.ach.got=['Burnt Out'];over()");look('defeat, 20 relics',ev("ov.querySelectorAll('.rl [data-n]').length")==20)
        r=ev("(()=>{const o=ov.getBoundingClientRect(),L=[...ov.querySelectorAll('.rl [data-n]')],t=ov.querySelector('.tip'),bad=[];for(const e of L){nameRelic(e);const r=t.getBoundingClientRect();if(t.hidden||t.firstChild.textContent!==e.dataset.n||r.left<o.left||r.right>o.right||r.top<o.top||r.bottom>e.getBoundingClientRect().top+1)bad.push(e.dataset.n)}nameRelic(null);return bad})()");check(f'{n}: the name of each of 20 relics can be read',r==[],r)
        ev(RUN%(FOUR,10,"'boss'")+"win()");look('victory')
        ev("startDaily();RS.d={f:3,b:3,k:88,w:0};endBy=null;over()");look('Daily, defeat');s=ev(SEE+"('.btn')");check(f'{n} Daily: its own buttons',s==['Try again','Share score','Back'],s)
        ev("startDaily();RS.d={f:10,b:10,k:288,w:1};win()");look('Daily, victory');g.context.close()
        g,F,ev=open_(w,h,t,None,True);look('first title');s=ev(SEE+"('.btn,.lnk,.arr,.card')");check(f'{n} first title: one Play and three small links',s==['Play','Achievements','Save code','Feedback'],s)
        check(f'{n} first title: one candle, burning',ev("scn.mode")=='new' and ev("scn.live.length")==1);F.click('[data-a=start]');g.wait_for_timeout(120);check(f'{n}: Play takes the title away',ev("state")=='play' and F.evaluate("getComputedStyle(ov).display")=='none');g.context.close()
        if t:
            for s,m in((sv(),'title'),(None,'first title')):g,F,ev=open_(w,h,t,s,True,ua=PHONE);look(f'{m} in an in-app browser',ev(SEE+"('.inapp')")!=[]);g.context.close()
def sizes0(o,e):sizes(o,e,0)
def sizes1(o,e):sizes(o,e,1)
def sizes2(o,e):sizes(o,e,2)

def title(open_,errs):
    g,F,ev=open_()
    PX="(i=>{const b=ov.querySelectorAll('.hb')[i].getBoundingClientRect(),o=ov.getBoundingClientRect(),q=scn.q,s=Math.min(b.width/42,b.height/72),c=ov.querySelector('.sc canvas'),d=c.getContext('2d').getImageData((b.x-o.x+b.width/2-1)*q,(b.bottom-o.y-33*lim(s/2,.7,1.4)-9*s)*q,3,3*s).data;let m=0;for(let j=0;j<d.length;j+=4)m=Math.max(m,d[j],d[j+1],d[j+2]);return m})"
    a=[ev(f"{PX}({i})") for i in range(5)];check('locked heroes are black, open ones have their colours',min(a[0],a[1])>90 and max(a[2:])<25,a)
    check('only the open ones burn',ev("scn.live.length")==2)
    g.click('.hb >> nth=1');check('a click on a hero picks it',ev("ci")==1 and g.inner_text('#cn')=='Tallow');g.click('.hb >> nth=3');check('a locked one: the card says how to open it, and Play waits',ev("ci")==3 and g.inner_text('#cd').startswith('Locked') and g.is_disabled('[data-a=start]'),g.inner_text('#cd'))
    g.click('[data-a=next]');x=[ev("ci")];g.keyboard.press('a');x.append(ev("ci"));ev("selChar(1)");x.append(ev("ci"));check('arrows and A/D still pick',x==[4,3,4],x)
    ev("pickChar(1);sceneTick()");a=ev("scn.live[0][2]");ev("pickChar(0);sceneTick()");s=ev("scn.live[0][2]");check('the picked one is bigger',s>a*1.2,[a,s])
    check('the heroes themselves are not extra stops for a gamepad',ev("ovButtons().every(e=>!e.matches('.hb'))"))
    # the still picture is painted when something changes, the fire at most every second frame, and nothing at all during play
    ev("window.__n=[0,0,0];(()=>{const B=Scene.back,f=Scene.flames,d=draw;Scene.back=(...a)=>{__n[0]++;return B(...a)};Scene.flames=(...a)=>{__n[1]++;return f(...a)};draw=()=>{__n[2]++;return d()}})()");m0=ev("Scene.made")
    ev("window.requestAnimationFrame=()=>0;0");g.wait_for_timeout(60);ev("__n=[0,0,0];for(let i=0;i<60;i++)loop(performance.now())");r=ev("__n");check('60 frames of the title: no new still picture, 30 of fire, no room behind it',r==[0,30,0],r)
    ev("pickChar(1);loop(performance.now())");check('another hero: the hall is not painted again',ev("Scene.made")==m0,[m0,ev("Scene.made")])
    ev("start();__n=[0,0,0];for(let i=0;i<30;i++)loop(performance.now())");r=ev("__n");check('during play: no picture and no fire of it',r==[0,0,30],r);g.context.close()
    g,F,ev=open_(reduced_motion='reduce');S="ov.querySelectorAll('.sc canvas')[1].toDataURL()";a=ev(S);g.wait_for_timeout(400);check('reduced motion: it stands still, with its flames',a==ev(S) and len(a)>3000)
    ev(RUN%(FOUR,2,"'boss'")+"over()");g.wait_for_timeout(100);a=ev(S);g.wait_for_timeout(300);check('reduced motion: the smoke too',a==ev(S));g.context.close()
    g,F,ev=open_(390,760,True,frame=True);b=ev("(()=>{const r=ov.querySelectorAll('.hb')[1].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]})()");g.touchscreen.tap(b[0],b[1]);g.wait_for_timeout(80);check('a finger picks a hero, with room for it',ev("ci")==1 and b[2]>=44 and b[3]>=44,b);g.context.close()

def ends(open_,errs):
    g,F,ev=open_()
    SUB="ov.querySelector('.sub').textContent"
    # who gave the last hit: a real hit each time
    def die(js):ev(RUN%(FOUR,3,"'normal'")+"window.__force=1;cur.en=[];eb.length=0;P.inv=0;P.hp=.5;P.shield=0;state='play';"+js);return ev("state+'|'+((ov.querySelector('.sub')||{}).textContent||'')")
    x=die("const e=mk('bat',P.x,P.y);e.app=0;e.wake=0;cur.en=[e];fade=0;for(let i=0;i<90&&state==='play';i++){e.x=P.x;e.y=P.y;update(1/60)}");check('touched by an Ash Moth: its name',x.startswith('over|An Ash Moth snuffed you out in '),x)
    x=die("foe=mk('skull',100,100);shoot(P.x,P.y,0,0);foe=null;fade=0;for(let i=0;i<90&&state==='play';i++)update(1/60)");check('a shot remembers who fired it',x.startswith('over|A Smoke Puffer snuffed'),x)
    x=die("hurt(1)");check('lava or spikes: no name',x.startswith('over|Candle fell in ') and ev("endBy")==None,x)
    x=die("shotBy=mk('eye',90,90);P.inv=1;hurt(1);P.inv=0;hurt(1)");check('a hit that did nothing is forgotten',x.startswith('over|Candle fell in '),x)
    ev(RUN%(FOUR,5,"'boss'")+"cur.boss='twin';endBy=mkBoss('warden',200,200);over()");check('Twin Wardens: one of them',ev(SUB).startswith('One of the Twin Wardens'),ev(SUB))
    r=ev("""(()=>{const out=[];const R=Math.random;let k=0;for(const t of [...Object.keys(FOES),...Object.keys(BOSS)]){"""+RUN%(FOUR,4,"'normal'")+"""endBy=FOES[t]?mk(t,200,200):mkBoss(t,300,200);const b=JSON.stringify([P.x,P.y,parts.length]);k=0;state='over';over('x',true);Math.random=()=>{k++;return R()};scn.key='';sceneTick();sceneTick();Math.random=R;out.push([t,!!foeName(endBy),k,b===JSON.stringify([P.x,P.y,parts.length])])}return out})()""")
    check('every enemy and boss has a name and a shape, painted without chance and without touching the run',len(r)==17 and all(x[1] and x[2]==0 and x[3] for x in r),r)
    ev(RUN%(FOUR,2,"'boss'")+"best=4;over()");w=ev("[...ov.querySelectorAll('.way i')].map(i=>i.className)");check('ten floors: two burned, the best marked',len(w)==10 and [i for i,c in enumerate(w) if 'on' in c]==[0,1] and [i for i,c in enumerate(w) if 'b' in c.split()]==[3],w)
    s=ev("ov.textContent");check('the numbers of the run',all(x in s for x in('3:42','31Enemies','9Rooms','1Boss','24Embers')),s[:200])
    s=ev(SEE+"('.btn')");check('defeat: every button is there',s[0]=='Rekindle (once per run)' and s[1]=='Try again' and s[-1]=='Change character' and any(x.startswith("Today") for x in s),s)
    b=g.locator('.rl [data-n]').nth(2).bounding_box();g.mouse.move(b['x']+5,b['y']+5);check('mouse over a relic: name and what it does',g.inner_text('.tip b')=='Smoldering Core' and len(g.inner_text('.tip span'))>5)
    g.mouse.move(5,5);check('and away again',not g.is_visible('.tip'));ev("stepRelic(1);stepRelic(1)");check('left and right step through the relics',g.inner_text('.tip b')=='Twin Wick')
    ev("nameRelic(null)");g.click('[data-a=revive]');check('Rekindle goes on with the run',ev("state")=='play' and ev("ov.hidden"))
    # victory: locked heroes stay black
    ev(RUN%(FOUR,10,"'boss'")+"win()");r=ev("[scn.o.mood,scn.live.length,CHARS.filter(c=>Ach.heroOpen(c.id)).length]");check('victory: the hall is full of light, only the open heroes burn',r[0]=='born' and r[1]==r[2]<5,r)
    ev("startDaily();RS.d={f:3,b:3,k:88,w:0};over()");a=ev("scn.o.mood");ev("startDaily();RS.d={f:10,b:10,k:88,w:1};win()");check('the Daily has the same two pictures',[a,ev("scn.o.mood")]==['dead','born']);g.context.close()
    g,F,ev=open_(844,390,True);ev(RUN%(FOUR,2,"'boss'")+"over()");g.wait_for_timeout(80);b=ev("(()=>{const r=ov.querySelectorAll('.rl [data-n]')[1].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");g.touchscreen.tap(*b);check('a finger on a relic: its name',ev("ov.querySelector('.tip b')&&ov.querySelector('.tip b').textContent")=='Twin Wick');g.context.close()

def crypt(open_,errs):
    code=re.sub(r'/\*.*?\*/|(?<!:)//[^\n]*','',open(ROOT+'/js/scene.js',encoding='utf-8').read(),flags=re.S);check('Scene: no Math.random() and no rand() of the game',not re.search(r'Math\s*\.\s*random|\b(rand|rnd|ri|pick|sift|roll)\s*\(',code))
    s=open(ROOT+'/index.html',encoding='utf-8').read();check('build 49 or later, the players see a version',int(re.search(r'data-build="(\d+)"',s)[1])>=49)
    g,F,ev=open_(q='&unlock=all');ev("start()");ev("window.requestAnimationFrame=()=>0;0")
    FIND="(t=>{for(let i=0;i<80;i++){floorN=4;genFloor();const r=[...rooms.values()].find(r=>r.type===t);if(r){cur=r;cur.visited=true;for(const s of r.sconces)s.lit=true;return true}}return false})"
    N="(f=>{let k=0;const R=Math.random;Math.random=()=>{k++;return R()};try{f()}finally{Math.random=R}return k})"
    check('a shop and an altar',ev(FIND+"('altar')"));r=ev("(()=>{const w=cur.shop[0];return [w.x===CX,w.y===CY+4,w.price,w.wax]})()");check('altar: same relic, place and price',r==[True,True,3,True],r);check('altar: no chance in the picture',ev(N+"(drawAltar)")==0);ev(FIND+"('shop')")
    r=ev("(()=>{const a=JSON.stringify(cur.shop),x=[];const p=Look.put;Look.put=(c,s,X,Y,k)=>{x.push([X-CX,s.w]);return p(c,s,X,Y,k)};const k="+N+"(drawShop);Look.put=p;return [a===JSON.stringify(cur.shop),k,x]})()");L=[x for x in r[2] if x[1]>=70];check('shop: the stall is on the left, away from the middle door, and changes nothing',r[0] and r[1]==0 and L and all(x[0]+x[1]/2<-40 for x in L),r)
    WALK="(()=>{const o=[];for(const [x,y] of [[CX-156,T+90],[CX-230,T+60],[CX+156,T+90]]){P.x=x;P.y=y;for(let i=0;i<120;i++){P.y=Math.max(T+P.r,P.y-2);for(const k of cur.rocks)pushOut(P,k)}o.push(Math.round(P.y))}return o})()"
    r=ev(WALK);check('nothing solid at the stall: the candle walks as far up as on the other side',len(set(r))==1,r)
    # the Warden: same body, three faces that can be told apart
    r=ev("""(()=>{const e=mkBoss('warden',360,200),o=[e.r,e.hp>0],F=(w,s,ch)=>{const c=document.createElement('canvas');c.width=c.height=200;const g=c.getContext('2d'),old=ctx;ctx=g;g.translate(-260,-100);Object.assign(e,{x:360,y:200,wind:w,stun:s,ch,t:1,wake:0,app:0});const n=now;now=1;try{drawWarden(e,w>0||ch>0)}finally{ctx=old;now=n}return g.getImageData(0,0,200,200).data},A=F(0,0,0),B=F(.5,0,0),C=F(0,1,0),D=(p,q)=>{let k=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2])+Math.abs(p[i+3]-q[i+3])>90)k++;return k},red=p=>{let k=0;for(let i=0;i<p.length;i+=4)if(p[i]>200&&p[i+1]<90&&p[i+2]<80)k++;return k};return [...o,D(A,B),D(A,C),D(B,C),red(A),red(B),red(C)]})()""")
    check('Warden: same size; calm, about to charge and dazed look different; red eyes only before a charge',r[0]==38 and r[1] and min(r[2:5])>1500 and r[6]>60 and r[5]<10 and r[7]<10,r)
    r=ev("""(()=>{const A=[],g=ctx,d=g.drawImage;for(const e of [mkBoss('warden',300,200),mk('slime',300,200)]){e.flash=.1;e.app=0;e.wake=0;let m=[];ctx.drawImage=function(i,...a){if(i===fc)m.push(+this.globalAlpha.toFixed(2));return d.call(this,i,...a)};try{drawEnemy(e)}finally{delete ctx.drawImage}A.push(m)}return A})()""");check('white flash: soft on bosses, as before on the small ones',r==[[.36],[.78]],r)
    r=ev("(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).reduce((a,b)=>a+b)/3)(SPK.core.p[0])");check('Core: the plates of the spikes are lighter than their holes',r>55,r);g.context.close()

if __name__=='__main__':
    G=[sizes0,sizes1,sizes2,title,ends,crypt]
    with ThreadPoolExecutor(3) as x:
        for f in [x.submit(group,k) for k in G]:f.result()
    print(f'{len(ok)} passed, {len(bad)} failed');sys.exit(1 if bad else 0)
