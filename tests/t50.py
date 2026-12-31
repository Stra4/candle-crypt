# Build 50: every note plays once and covers nothing, the next rooms are painted before you walk in, the time of the run in the pause.
import os,sys,json,urllib.request
from concurrent.futures import ThreadPoolExecutor
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off'
SK='candlecrypt.save.v1'
def sv(got=(),**k):return {'bestFloor':4,'wins':0,'bestTime':0,'charIndex':0,'settings':{'muted':True},'ach':{'got':{g:1 for g in got},'stats':{'floorMax':4,'wardenWins':3},'sets':{},'seen':[]},**k}
ok=[];bad=[]
def check(n,c,i=''):
    l=('PASS ' if c else 'FAIL ')+n+' '+('' if c and len(str(i))>200 else str(i)[:700])+'\n';(ok if c else bad).append(l);sys.stdout.write(l);sys.stdout.flush()
def patch(r):
    s=urllib.request.urlopen(r.request.url).read().decode();i=s.rstrip().rfind('}');r.fulfill(body=s[:i]+C.HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')
# counts how often a note starts, and remembers what it said
COUNT="window.__n=[];document.addEventListener('animationstart',e=>{if(e.target.id==='toast')__n.push(e.target.querySelector('b').textContent)},true);"
def group(k):
    with sync_playwright() as p:
        b=p.chromium.launch();errs=[]
        def open_(w=1024,h=576,touch=False,save=None,frame=False):
            c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);c.route('**/js/game.js',patch)
            if frame:c.route('**/__frame',lambda r:r.fulfill(content_type='text/html',body=f'<meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0"><iframe style="border:0;display:block;width:{w}px;height:{h}px" src="{GAME}"></iframe>'))
            c.add_init_script(f"if(!localStorage.getItem('{SK}'))localStorage.setItem('{SK}',{json.dumps(json.dumps(save or sv()))});"+COUNT)
            g=c.new_page();g.set_default_timeout(20000);g.on('pageerror',lambda e:errs.append(f'{w}x{h} {e}'));g.goto(BASE+'__frame' if frame else GAME);g.wait_for_timeout(300);F=g.frames[1] if frame else g
            return g,F,(lambda s:F.evaluate('s=>__ev(s)',s))
        k(open_,errs);check(f'{k.__name__}: no page errors',not errs,errs[:3]);b.close()

# ---------- 1. once ----------
def once(open_,errs):
    g,F,ev=open_();ev("begin(false);banner=null;toast('Achievement','One')");g.wait_for_timeout(700);a=ev("toastEl.getAnimations()[0].currentTime");seen=[]
    for i in range(3):
        ev("togglePause()");g.wait_for_timeout(60);seen.append(ev("[+getComputedStyle(toastEl).opacity,toastEl.getAnimations()[0].currentTime]"))
        ev("togglePause()");g.wait_for_timeout(60);seen.append(ev("[+getComputedStyle(toastEl).opacity,toastEl.getAnimations()[0].currentTime]"))
    t=[a]+[x[1] for x in seen];check('a menu that opens or closes does not start the note again',all(y>x for x,y in zip(t,t[1:])) and ev("__n")==['One'],t)
    check('and does not hide it',seen[0][0]>.9 and all(x[0]>.9 or x[1]>2600 for x in seen),seen) # from 2624 ms on it fades out by itself
    F.wait_for_function("!document.querySelector('#toast.show')");check('when it ends, .show is gone',not ev("toastOn"))
    for js in("togglePause()","togglePause()","togglePause()","show(HOWTO())","togglePause()","nextFloor()","banner=null;togglePause()","togglePause()","endBy=null;over()","showTitle()","begin(false)","togglePause()"):ev(js);g.wait_for_timeout(50)
    n=ev("__n");check('after many pauses, a new floor, a defeat and the title it has still played once',n.count('One')==1 and len(n)==len(set(n)),n)
    ev("toastQ.length=0");F.wait_for_function("!document.querySelector('#toast.show')")
    ev("__n.length=0;state='play';ov.hidden=true;banner=null;for(const x of['A','B','C'])toast('Achievement',x)");check('three notes: the first is up, two wait',ev("[__n.length<2,toastQ.length]")==[True,2])
    for i in range(12):ev("togglePause()");ev("banner=null");g.wait_for_timeout(120)
    ev("state='play';ov.hidden=true;banner=null");F.wait_for_function("__n.length===3&&!document.querySelector('#toast.show')",timeout=25000);check('they come one by one, each once',ev("__n")==['A','B','C'],ev("__n"))
    # no room: it waits and is not lost
    ev("__n.length=0;toast('Achievement','Wait')");g.wait_for_timeout(500);ev("state='pause';show('<p style=\"position:absolute;inset:0;font-size:11px;line-height:12px;margin:0;max-width:none;text-align:justify\">'+'words and more words '.repeat(2500)+'</p>')");g.wait_for_timeout(100)
    x=ev("[getComputedStyle(toastEl).visibility,toastEl.getAnimations()[0].currentTime]");g.wait_for_timeout(300);y=ev("[getComputedStyle(toastEl).visibility,toastEl.getAnimations()[0].currentTime]");check('no free place: it waits, hidden and stopped',x[0]=='hidden' and x==y,[x,y])
    ev("state='play';ov.hidden=true;banner=null");F.wait_for_function("t=>__ev('toastEl.getAnimations()[0].currentTime')>t",arg=y[1]);z=ev("[getComputedStyle(toastEl).visibility,toastEl.getAnimations()[0].currentTime]");check('then it goes on from there',z[0]=='visible' and z[1]>y[1] and ev("__n")==['Wait'],z);g.context.close()

# ---------- 3. it covers nothing ----------
HIT="""(()=>{const r=toastEl.getBoundingClientRect(),v=getComputedStyle(toastEl),hit=[],X=(q,n)=>{if(q.width&&q.height&&q.left<r.right&&r.left<q.right&&q.top<r.bottom&&r.top<q.bottom)hit.push(n)},V=e=>{const c=getComputedStyle(e);return c.visibility!=='hidden'&&e.getClientRects().length};
 for(const e of ov.querySelectorAll('*'))if(V(e)){if(e.matches('button,a,textarea,input,img,.card'))X(e.getBoundingClientRect(),e.textContent.trim().slice(0,20)||e.className||e.tagName);for(const n of e.childNodes)if(n.nodeType===3&&n.data.trim()){const g=document.createRange();g.selectNodeContents(n);for(const q of g.getClientRects())X(q,n.data.trim().slice(0,20))}}
 for(const e of document.querySelectorAll('.top .btn,.fsbar .btn'))if(V(e)&&!(getComputedStyle(ov).position==='fixed'))X(e.getBoundingClientRect(),e.id);
 return {hit,seen:v.visibility==='visible'&&+v.opacity>.9,inside:r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5}})()"""
def cover(open_,errs,sizes):
    for w,h,t in sizes:
        for frame in(True,False):
            g,F,ev=open_(w,h,t,frame=frame);nm=f'{w}x{h} {"iframe" if frame else "page"}'
            for note in('Burnt Out','A flame for every hero · Purple flame'):
                res={}
                for k,js in(('title',"state='title';showTitle()"),('pause',"begin(false);taken=ALLITEMS.slice(0,5).map(i=>i.n);togglePause()"),('how to play','show(HOWTO())'),('achievements',"show(ACHS('pauseback'))"),
                    ('defeat',"Ach.newHeroes();begin(false);taken=ALLITEMS.slice(0,6).map(i=>i.n);RS.ach.got=['Burnt Out'];P.revived=false;endBy=null;over();ov.querySelector('.st').insertAdjacentHTML('afterend',ov.querySelector('.newh')?'':'<p class=newh>New hero unlocked: Tallow, Match</p>')"),
                    ('victory',"begin(false);taken=ALLITEMS.slice(0,6).map(i=>i.n);win()"),('Daily',"startDaily();RS.d={f:3,b:3,k:88,w:0};endBy=null;over()")):
                    ev(js);ev(f"toastQ.length=0;toastOn=false;toast('Secret achievement','{note}');(()=>{{const a=toastEl.getAnimations()[0];a.pause();a.currentTime=1600}})()")
                    g.wait_for_timeout(40);r=ev(HIT)
                    if (k=='title' or k=='how to play' and h>w) and ev("toastEl.classList.contains('wait')"):continue # a title full of news, or the long How to play on an upright phone: the note waits, hidden, for the next screen
                    if r['hit'] or not r['seen'] or not r['inside']:res[k]=r
                check(f'{nm}: "{note[:12]}" can be read and covers no word and no button',not res,res)
            # in the room: never on the banner
            ev("leaveDaily();begin(false);toastQ.length=0;toastOn=false;toast('Achievement','First Flicker')");g.wait_for_timeout(60)
            r=ev("[toastEl.classList.contains('wait'),toastEl.offsetTop+toastEl.offsetHeight<=OY+(T+8)*S+1]");ev("banner=null");g.wait_for_timeout(80);check(f'{nm}: never on the "Floor" banner, and there once it has gone',r[0]!=r[1] and not ev("toastEl.classList.contains('wait')"),r);g.context.close()
def cover0(o,e):cover(o,e,[(390,760,True),(360,640,True)])
def cover1(o,e):cover(o,e,[(844,390,True),(1024,576,False),(800,450,False)])

# ---------- 2. the next rooms ----------
PIX="(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data)"
SAME="((a,b)=>{let n=0,m=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i]){n++;m=Math.max(m,Math.abs(a[i]-b[i]))}return [a.length===b.length,n/a.length,m]})"
same=lambda r:r[0] and r[1]<.0005 and r[2]<=24 # painted in parts, a few pixels at the edge of a stone may be a little lighter or darker
def rooms(open_,errs):
    g,F,ev=open_(800,450);ev("begin(false)");check('a new floor: its first room is ready before it is first shown',ev("Look.held.find(h=>h[0]===roomSpec(cur).id)[1]"))
    READY="(()=>{const N=Object.keys(cur.doors).filter(d=>!cur.hid[d]).map(d=>roomSpec(cur.doors[d]).id),H=new Map(Look.held);return N.length>0&&N.every(i=>H.get(i)===true)})()"
    F.wait_for_function("s=>__ev(s)",arg=READY);check('playing in a room gets the rooms behind its doors ready',True)
    r=ev("""(()=>{loop=function(){};const out={late:0,most:0,rooms:0,made:0,what:[]};for(const f of[1,2,3,4,5,7,8,9]){floorN=f;genFloor();const seen=new Set([cur]),q=[cur];while(q.length){const r=q.shift();for(const d in r.doors){const n=r.doors[d];if(seen.has(n))continue;seen.add(n);q.push(n);cur=r;delete r.hid[d];delete n.hid[OPP[d]];let i=0;while(prepStep()&&i++<3000);
      out.most=Math.max(out.most,Look.held.length+Look.spare);const H=new Map(Look.held);if(H.get(roomSpec(n).id)!==true)out.late++;out.rooms++;
      const mk=document.createElement;let c=0;document.createElement=function(t){if(t==='canvas'){c++;out.what.push(n.type+' '+(new Error().stack.split('\\n').slice(2,6).map(x=>x.trim().split(' ')[1]).join('<')))}return mk.apply(document,arguments)};try{cur=n;fade=0;P.x=CX;P.y=CY;draw()}finally{delete document.createElement}out.made+=c}}}return out})()""")
    check('every room of eight floors: it was ready before the player walked in',r['late']==0 and r['rooms']>60,r);check('and the first picture has nothing left to make',r['made']==0,r);check('never more than 5 room pictures are kept',r['most']<=5,r['most'])
    r=ev(f"""(()=>{{const P0={PIX},S0={SAME},res=[];for(const k of[1.04,1.875])for(const a of BIOMES.map(b=>b.n))for(const t of['start','normal','item','shop','altar','boss','secret']){{Look.scale(k);Look.keep([]);const o={{area:a,seed:k*1000+a.length*7,type:t,walls:[{{x:T,y:T}},{{x:T*2,y:T}},{{x:T*5,y:T*4}}],torches:[180]}};
      const A=P0(Look.room({{...o,id:'a'}}));while(Look.prepare({{...o,id:'b'}}));const B=P0(Look.room({{...o,id:'b'}}));for(let i=0;i<17;i++)Look.prepare({{...o,id:'c'}});const C=P0(Look.room({{...o,id:'c'}}));Look.keep([]);const D=P0(Look.room({{...o,id:'d'}}));res.push([a+t,S0(A,B),S0(A,C),S0(A,D)])}}resize();return res}})()""")
    check('painted in steps, a room looks as it does painted at once',all(same(x[1]) for x in r) and len(r)==70,[x for x in r if not same(x[1])][:3]);check('walking in too early: the rest is painted at once, never half a room',all(same(x[2]) for x in r),[x for x in r if not same(x[2])][:3])
    check('an old canvas used again leaves nothing behind',all(x[3][1]==0 for x in r),[x for x in r if x[3][1]][:3])
    r=ev("""(()=>{let n=0;const M=Math.random;for(let f=1;f<9;f++){floorN=f;genFloor();const s=[...rooms.values()].find(r=>Object.keys(r.hid).length&&r.type!=='secret');if(!s)continue;cur=s;let i=0;Math.random=()=>{n++;return M()};while(prepStep()&&i++<3000);Math.random=M;const id=roomSpec(Object.keys(s.hid).map(d=>s.doors[d])[0]).id,before=Look.held.some(h=>h[0]===id);const d=Object.keys(s.hid)[0],nb=s.doors[d];delete s.hid[d];delete nb.hid[OPP[d]];while(prepStep()&&i++<3000);return [before,Look.held.some(h=>h[0]===id&&h[1]),n]}})()""")
    check('a room behind a cracked wall is not prepared until the wall opens',r[:2]==[False,True],r);check('the preparation takes no number by chance',r[2]==0,r)
    r=ev("(()=>{const a=Look.held.length;Look.scale(Look.k*1.1);const b=Look.held.length+Look.spare;let i=0;while(prepStep()&&i++<3000);const c=Look.held.length;floorN=2;genFloor();const L=Look.held;return [a,b,c,L.length,L[0][0]===roomSpec(cur).id]})()");check('another size or another floor throws the old pictures away',r[0]>1 and r[1]==0 and r[2]>1 and r[3:]==[1,True],r)
    g.context.close()
    g,F,ev=open_(800,450);ev("window.__s=0;window.__f=0;(()=>{const o=Look.prepare,d=draw,r=Look.ready;Look.prepare=x=>{const v=o(x);if(v)__s++;return v};draw=function(){__f++;__m=Math.max(window.__m||0,__s-(window.__l||0));__l=__s;d()}})();begin(false)");g.wait_for_timeout(900);r=ev("[__s,__f,__m]");check('at most one step for each frame',r[0]>3 and r[2]<=1,r)
    ev("togglePause();window.__s=0");g.wait_for_timeout(200);check('none of it behind a menu',ev("__s")==0);g.context.close()

# ---------- 4. the time in the pause ----------
def pause(open_,errs):
    TXT="ov.textContent";LINE='Speed Burn: finish in under 15:00'
    for w,h,t in((1024,576,False),(844,390,True),(667,331,True),(390,760,True),(360,640,True),(800,450,False)):
        g,F,ev=open_(w,h,t,frame=True);ev("begin(false);runT=462.4;taken=ALLITEMS.slice(0,10).map(i=>i.n);togglePause()")
        r=ev("(()=>{const o=ov.getBoundingClientRect(),q=ov.querySelector('.rt'),p=ov.querySelector('.sb'),a=q.getBoundingClientRect(),b=p.getBoundingClientRect();return {s:ov.scrollHeight-ov.clientHeight,in:a.left>=o.left&&a.right<=o.right&&b.top>=a.bottom-3&&b.bottom<=o.bottom,f:[a,b].length,px:[parseFloat(getComputedStyle(q).fontSize),parseFloat(getComputedStyle(p).fontSize)],t:q.textContent}})()")
        check(f'{w}x{h}: the time and the line under it fit, no scrolling',r['s']<=0 and r['in'] and r['px'][0]>r['px'][1]>=11 and r['t']=='Time 7:42',r);g.context.close()
    g,F,ev=open_();ev("begin(false);runT=462.4;togglePause()");s=ev(TXT);check('Floor and time stand together','Floor 1 · Time 7:42 · progress saved' in s and LINE in s,s[:120])
    g.wait_for_timeout(1300);check('the time stands still in the pause',ev("runT")==462.4);ev("togglePause()");F.wait_for_function("__ev('runT')>462.5");v=ev("runT");check('and goes on after it',462.5<v<466,v)
    check('no clock while you play',ev("ov.hidden") and not ev("(()=>{const f=ctx.fillText,L=[];ctx.fillText=function(t){L.push(String(t));return f.apply(ctx,arguments)};draw();delete ctx.fillText;return L.some(t=>/\\d:\\d\\d/.test(t))})()"))
    ev("runT=700.2;togglePause();showTitle();runT=0;continueRun()");v=ev("runT");ev("togglePause()");check('Save & quit, Continue: the time goes on from there',700<=v<702 and 'Time 11:4' in ev(TXT),[v,ev(TXT)[:60]])
    for v,want in((0,True),(899.9,True),(900,False),(1500,False)):ev(f"togglePause();runT={v};togglePause()");s=ev(TXT);check(f'the line at {v} s: {"there" if want else "gone"}, the time stays',(LINE in s)==want and 'Time ' in s,s[:90])
    ev("togglePause();startDaily();runT=125;togglePause()");s=ev(TXT);check('the same in the Daily Flame','Daily Flame · floor 1 · Time 2:05' in s and LINE in s,s[:140]);ev("togglePause();runT=901;togglePause()");check('and past 15:00 only the time is left',LINE not in ev(TXT) and 'Time 15:01' in ev(TXT))
    ev("leaveDaily();begin(false);floorN=10;runT=900;win()");a=ev("Ach.has('speed_burn')");ev("begin(false);floorN=10;runT=899.9;win()");check('the achievement: not at 900 seconds, yes just under',[a,ev("Ach.has('speed_burn')")]==[False,True])
    ev("begin(false);runT=60;togglePause()");check('who has it sees only the time',LINE not in ev(TXT) and 'Time 1:00' in ev(TXT));g.context.close()
    src=[open(os.path.join(ROOT,'js',f),encoding='utf-8').read() for f in('game.js','achievements.js')];check('the 900 seconds are written once','SPEED_BURN = 900' in src[1] and src[1].count('900')==1 and '<900' not in src[0] and '15:00' not in src[0] and '15 minutes' not in src[1])

with ThreadPoolExecutor(3) as ex:list(ex.map(group,[rooms,once,cover0,cover1,pause]))
print(*bad,sep='',end='');print(len(ok),'passed,',len(bad),'failed');sys.exit(1 if bad else 0)
