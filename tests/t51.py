# Build 51: the new look of six bosses (js/bosses.js), no thin line after a hit, the way back to full screen, and the question before a run is lost.
import os,sys,json,re,urllib.request
from concurrent.futures import ThreadPoolExecutor
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off'
SK='candlecrypt.save.v1';SAVE={'bestFloor':4,'wins':0,'bestTime':0,'charIndex':0,'settings':{'muted':True},'ach':{'got':{},'stats':{'floorMax':4},'sets':{},'seen':[]}}
KINDS=(('brood',3),('wraith',4),('molten',5),('eclipse',8),('moth',9),('devourer',10))
ok=[];bad=[]
def check(n,c,i=''):
    l=('PASS ' if c else 'FAIL ')+n+' '+('' if c and len(str(i))>200 else str(i)[:700])+'\n';(ok if c else bad).append(l);sys.stdout.write(l);sys.stdout.flush()
def patch(r):
    s=urllib.request.urlopen(r.request.url).read().decode();i=s.rstrip().rfind('}');r.fulfill(body=s[:i]+C.HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')
# an iPhone has no full screen for pages (as in t43.py)
NOAPI="for(const k of ['requestFullscreen','webkitRequestFullscreen','webkitRequestFullScreen'])delete Element.prototype[k];for(const k of ['fullscreenEnabled','webkitFullscreenEnabled','fullscreenElement','webkitFullscreenElement','exitFullscreen','webkitExitFullscreen'])delete Document.prototype[k];"
PAD="window.__gp={connected:true,mapping:'standard',index:0,id:'pad',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[__gp];"
def group(k):
    with sync_playwright() as p:
        b=p.chromium.launch();errs=[]
        def open_(w=1024,h=576,touch=False,init='',portal=''):
            c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);c.route('**/js/game.js',patch)
            # only the mark of the portal, none of its files: nothing here talks to a portal (the real packages are tested in t45.py and t47.py)
            if portal:c.route('**/index.html*',lambda r:r.fulfill(body=urllib.request.urlopen(BASE+'index.html').read().decode().replace('<html lang="en">',f'<html lang="en" data-portal="{portal}">'),content_type='text/html'))
            c.add_init_script(f"if(!localStorage.getItem('{SK}'))localStorage.setItem('{SK}',{json.dumps(json.dumps(SAVE))});"+init)
            g=c.new_page();g.set_default_timeout(20000);g.on('pageerror',lambda e:errs.append(str(e)));g.goto(GAME);g.wait_for_timeout(300)
            return g,(lambda s:g.evaluate('s=>__ev(s)',s))
        k(open_,errs);check(f'{k.__name__}: no page errors',not errs,errs[:3]);b.close()

# a boss alone in its room, far from the candle; mood 1: about to strike
ROOM="""window.__room=(f,kind,mood)=>{__k.setFloor(f);const r=[...rooms.values()].find(q=>q.type==='boss');r.spawned=true;r.boss=kind;r.duo=null;__k.setCur(r);const e=mkBoss(kind,520,200);Object.assign(e,{wake:0,app:0,t:1.3,ph:2,phase:1,flash:0});if(mood)__mad(e);
 cur.en=[e];for(const q of cur.sconces)q.lit=false;P.x=90;P.y=300;P.inv=0;P.hp=1;banner=null;fade=0;parts=[];tears=[];eb=[];glows.length=0;state='pause';ov.hidden=true;frameK=0;return e};
window.__mad=e=>{if(e.kind==='moth'||e.kind==='brood')e.wind=.3;if(e.kind==='wraith')e.rg=1;if(e.kind==='molten')e.ph=.3;if(e.kind==='eclipse'){e.open=true;e.eo=1}if(e.kind==='devourer')e.phase=3};
// the boss alone on an empty canvas, R units to each side
window.__alone=(e,R)=>{const c=document.createElement('canvas');c.width=c.height=2*R;const g=c.getContext('2d'),old=ctx;g.translate(R-e.x,R-e.y);ctx=g;noShadow=true;try{paintEnemy(e)}finally{ctx=old;noShadow=false}return g.getImageData(0,0,2*R,2*R).data};1"""
def looks(open_,errs):
    g,ev=open_();ev("requestAnimationFrame=()=>0;begin(false)");ev(ROOM)
    B={k:ev(f"(()=>{{const e=mkBoss('{k}',300,200),d=mkBoss('{k}',300,200,.6);return [BOSS['{k}'].hp,e.r,d.r,BOSS['{k}'].n]}})()") for k,_ in KINDS}
    check('size, life and names of the six are those of build 47',B=={'brood':[70,34,27,'Brood Mother'],'wraith':[65,32,26,'The Wraith'],'molten':[90,34,27,'Molten Heart'],'eclipse':[110,44,35,'The Eclipse'],'moth':[100,40,32,'The Moth Queen'],'devourer':[420,44,35,'The Hollow Wick']},B)
    src=re.sub(r'/\*.*?\*/|(?<!:)//[^\n]*','',open(ROOT+'/js/bosses.js',encoding='utf-8').read(),flags=re.S);check('js/bosses.js takes no numbers by chance',not re.search(r'Math\.random|\brand\b|\brnd\(|\bri\(',src))
    for k,f in KINDS:
        r=ev(f"""(()=>{{const e=__room({f},'{k}',0),s=JSON.stringify(e);let n=0;const m=Math.random;Math.random=()=>{{n++;return m()}};drawEnemy(e);if(e.kind==='devourer')drawBoss(e);const same=s===JSON.stringify({{...e,eo:JSON.parse(s).eo}});Math.random=m;
 const R=160,A=__alone(e,R);__mad(e);const Z=__alone(e,R);let d=0;for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-Z[i])+Math.abs(A[i+1]-Z[i+1])+Math.abs(A[i+2]-Z[i+2])>90)d++;
 const cut=[];for(const mul of[1,.6])for(const mood of[0,1])for(let t=0;t<6.3;t+=.13){{const e=mkBoss('{k}',300,200,mul);Object.assign(e,{{wake:0,app:0,t,ph:2,phase:1}});if(mood)__mad(e);const q=Math.floor(Math.min(reach(e,30),reach(e,34))),D=__alone(e,q);for(let i=0;i<2*q;i++)for(const [x,y] of[[i,0],[i,2*q-1],[0,i],[2*q-1,i]])if(D[(y*2*q+x)*4+3]>8){{cut.push([mul,mood,+t.toFixed(2),x-q,y-q]);i=1e9;break}}}}
 return {{n,same,d,cut}}}})()""")
        check(f'{k}: painting takes no chance number and changes nothing',r['n']==0 and r['same'],[r['n'],r['same']]);check(f'{k}: its mood shows',r['d']>60,r['d']);check(f'{k}: nothing of it is cut in the white blink and on the defeat screen, alone or in a pair',not r['cut'],r['cut'][:4])
        r=ev(f"""(()=>{{const S=(a,q)=>{{let x0=1e9,x1=-1;for(let i=3;i<a.length;i+=4)if(a[i]>200){{const x=(i>>2)%(2*q);x0=Math.min(x0,x);x1=Math.max(x1,x)}}return x1-x0}},w=[1,.6].map(m=>{{const e=mkBoss('{k}',300,200,m);Object.assign(e,{{wake:0,app:0,t:1.3,ph:2,phase:1}});return S(__alone(e,160),160)/e.r}});return w[0]/w[1]}})()""");check(f'{k}: in a pair it is as much smaller as its size says',abs(r-1)<.06,round(r,3))
        # prepared ahead: when it is first seen, no new picture has to be made
        r=ev(f"""(()=>{{const e=__room({f},'{k}',0);Look.scale(Look.k*1.07);const q=roomThings(cur);let n=0;while(Look.ready(q)&&n++<200);const s=Look.sprite;let made=[];Look.sprite=(key,w,h,paint)=>s(key,w,h,g=>{{made.push(key);paint(g)}});try{{for(const m of[0,1]){{if(m)__mad(e);for(let t=0;t<3;t+=.1){{e.t=t;drawBoss(e)}}}}}}finally{{Look.sprite=s}}return [n,made]}})()""")
        check(f'{k}: its pictures are ready before you meet it',r[0]>3 and not r[1],r)
    # the glints of the dark lie on its own eyes
    for k,f in KINDS[:5]:
        for m in(0,1):
            r=ev(f"""(()=>{{const e=__room({f},'{k}',{m}),a=ctx.arc,L=[];draw();ctx.arc=function(x,y,r){{if(this.fillStyle==='#ff4d6d')L.push([x,y,r]);return a.apply(this,arguments)}};try{{drawDark()}}finally{{delete ctx.arc}}const k=e.r/Bosses.R[e.kind],E=Bosses.eyes(e.kind,e.t,e.eo||0).map(([x,y])=>[e.x+x*k,e.y+y*k]);return [E.length,E.every(([x,y])=>L.some(q=>Math.hypot(q[0]-x,q[1]-y)<.6)),L.length]}})()""")
            check(f'{k} {"angry" if m else "calm"}: in the dark its eyes shine where they are',r[0]>0 and r[1] and r[2]==r[0],r)
    # what told you its state still does
    r=ev("""(()=>{const O=[],o=Bosses.draw;let last;Bosses.draw=(c,k,t,q)=>{last={...q,a:c.globalAlpha};O.push(last)};try{
 const S=(f,k,q)=>{const e=__room(f,k,0);Object.assign(e,q);ctx.globalAlpha=1;drawBoss(e);ctx.globalAlpha=1;return last};
 return {w:[S(4,'wraith',{mode:0}).mad,S(4,'wraith',{mode:1,app:.4}).mad,S(4,'wraith',{rg:1}).mad],a:[S(4,'wraith',{app:.79}).a,S(4,'wraith',{app:0}).a],m:[S(5,'molten',{ph:2}).mad,S(5,'molten',{ph:.5}).mad,S(5,'molten',{rg:1}).mad],
 b:[S(3,'brood',{}).mad,S(3,'brood',{wind:.2}).mad,S(3,'brood',{ch:.2}).mad],q:[S(9,'moth',{}).mad,S(9,'moth',{wind:.2}).mad,S(9,'moth',{ch:.2}).mad],h:[1,2,3].map(p=>S(10,'devourer',{phase:p}).ph),
 e:(()=>{frameK=1;const e=__room(8,'eclipse',0);frameK=1;e.open=true;const L=[];for(let i=0;i<60;i++){drawBoss(e);L.push(last.open)}e.open=false;for(let i=0;i<60;i++){drawBoss(e);L.push(last.open)}return [L[0]<.3,L[59]>.98,L[60]>.7,L[119]<.02,L.every((v,i)=>!i||Math.abs(v-L[i-1])<.2)]})()}}finally{Bosses.draw=o}})()""")
    check('Wraith: angry while it vanishes and from half life down',r['w']==[False,True,True],r['w']);check('Wraith: it still fades',r['a'][0]<.2 and r['a'][1]>.9,r['a']);check('Molten Heart: angry just before the aimed shot and from half life down',r['m']==[False,True,True],r['m'])
    check('Brood Mother and Moth Queen: angry while they aim and dash',r['b']==[False,True,True]==r['q'],[r['b'],r['q']]);check('Hollow Wick: three lives',r['h']==[1,2,3]);check('Eclipse: the wax draws back when it can be hurt and covers it again, smoothly',all(r['e']),r['e'])
    r=ev("""(()=>{const e=__room(8,'eclipse',0);const a=__alone(e,60),at=(d,x,y)=>[...d.slice(((60+y)*120+60+x)*4,((60+y)*120+60+x)*4+3)];e.open=true;e.eo=1;const b=__alone(e,60);return [at(a,18,8),at(b,18,8)]})()""");check('Eclipse: shut it is black, open it is red',max(r[0])<110 and r[1][0]>150 and r[1][0]>r[1][1]+60,r)
    r=ev("""(()=>{let n=0;const e=__room(10,'devourer',0),o=Bosses.draw,O=[];Bosses.draw=(...a)=>{O.push('boss');o(...a)};const d=ctx.drawImage;ctx.drawImage=function(i){if(i===lc)O.push('dark');return d.apply(this,arguments)};try{draw()}finally{Bosses.draw=o;delete ctx.drawImage}return O})()""");check('Hollow Wick: painted once, above the darkness',r==['dark','boss'],r)
    r=ev("""(()=>{const e=__room(10,'devourer',0),o=drawPlayer,b=Bosses.draw,O=[];drawPlayer=()=>{O.push('candle');o()};Bosses.draw=(...a)=>{O.push('boss');b(...a)};try{const L=[];for(const [x,y] of[[0,-60],[60,0],[-60,20],[300,0]]){P.x=e.x+x;P.y=e.y+y;O.length=0;draw();L.push(O.join())}return L}finally{drawPlayer=o;Bosses.draw=b}})()""");check('Hollow Wick: its cloak never hides the candle',r==['candle,boss,candle']*3+['candle,boss'],r)
    # 1. the thin line
    r=ev("""(()=>{__room(9,'moth',0);const H=e=>{e.wake=0;e.app=0;e.flash=.1;e.t=1;drawEnemy(e)};H(mkBoss('moth',300,200));const w=fc.width,e=mk('bat',300,200);H(e);const n=Math.ceil(2*reach(e,34)*Look.k),D=fc.getContext('2d').getImageData(0,0,fc.width,fc.height).data;let k=0;for(let y=0;y<fc.height;y++)for(let x=0;x<fc.width;x++)if((x>=n||y>=n)&&D[(y*fc.width+x)*4+3])k++;return [w,n,k]})()""");check('a small enemy hit after a big one: nothing of the big one is left',r[0]>r[1] and r[2]==0,r)
    g.context.close()

VIS="(id=>{const e=document.getElementById(id),c=getComputedStyle(e),r=e.getBoundingClientRect();return c.display!=='none'&&c.visibility==='visible'&&r.width>0?[r.x,r.y,r.width,r.height].map(Math.round):null})"
def full(open_,errs):
    FS="[document.body.classList.contains('fs'),!!document.fullscreenElement]"
    for w,h in((844,390),(667,331)):
        nm=f'{w}x{h}';g,ev=open_(w,h,True);g.tap('[data-a=start]');g.wait_for_timeout(250);a=ev(VIS+"('fsin')");pz=ev(VIS+"('pz2')");check(nm+': not in full screen, a small button right under Pause',bool(a and pz) and a[0]==pz[0] and pz[1]+pz[3]<=a[1]<=pz[1]+pz[3]+12 and not ev(VIS+"('fsx')"),[a,pz])
        r=ev("""(()=>{const c=cv.getBoundingClientRect(),q=document.getElementById('fsin').getBoundingClientRect(),w=(x,y)=>[c.left+OX+x*S,c.top+OY+y*S],fl=document.getElementById('bombF').getBoundingClientRect(),wax=w(14+P.maxHp*13+26,30),L=[c.left+95,c.top+VH-95],d=Math.hypot(Math.max(q.left-L[0],0,L[0]-q.right),Math.max(q.top-L[1],0,L[1]-q.bottom));return [q.top>=wax[1]-1,d>Input.FR*1.3,q.right<fl.left]})()""");check(nm+': it covers no wax bar, stick or flare',all(r),r)
        g.tap('#fsin');g.wait_for_function("document.fullscreenElement");g.wait_for_timeout(100);x=ev(VIS+"('fsx')");check(nm+': one touch and it is full screen, the X takes the same place',ev(FS)==[True,True] and x==a and not ev(VIS+"('fsin')") and ev("state")=='play',[x,a])
        # lost from outside: Resume brings it back
        g.evaluate("document.exitFullscreen()");g.wait_for_function("!document.body.classList.contains('fs')");g.tap('#pz2');check(nm+': no small button behind the pause',not ev(VIS+"('fsin')") and g.locator('#ov [data-a=fs]').is_visible());g.tap('[data-a=resume]');g.wait_for_timeout(300);check(nm+': full screen lost, Resume brings it back',ev(FS)==[True,True] and ev("state")=='play',ev(FS))
        # closed with the X: Resume leaves it
        g.tap('#fsx');g.wait_for_timeout(250);check(nm+': the X closes it and pauses',ev(FS)==[False,False] and ev("state")=='pause');g.tap('[data-a=resume]');g.wait_for_timeout(250);check(nm+': closed by the player, Resume leaves it closed',ev(FS)==[False,False] and ev("state")=='play' and bool(ev(VIS+"('fsin')")))
        g.tap('#pz2');g.tap('#ov [data-a=fs]');g.wait_for_timeout(250);check(nm+': Full screen in the pause; the pause stays',ev(FS)==[True,True] and ev("state")=='pause' and not g.locator('#ov [data-a=fs]').is_visible());g.evaluate("document.exitFullscreen()");g.wait_for_timeout(200);g.tap('[data-a=resume]');g.wait_for_timeout(250);check(nm+': asked for again, Resume counts it again',ev(FS)==[True,True])
        # the title with a saved run
        g.evaluate("document.exitFullscreen()");g.wait_for_timeout(200);ev("togglePause();showTitle()");check(nm+': with Continue there is no Play full screen',g.locator('[data-a=fsplay]').count()==0 and g.locator('[data-a=continue]').is_visible() and g.locator('[data-a=start]').inner_text().lower()=='new run')
        g.tap('[data-a=start]');g.wait_for_timeout(300);check(nm+': New run opens in full screen',ev(FS)==[True,True] and ev("state")=='play',ev(FS));g.context.close()
    g,ev=open_(390,664,True);g.tap('[data-a=start]');g.wait_for_timeout(200);ev("togglePause()");g.tap('[data-a=resume]');g.wait_for_timeout(250);check('upright without full screen: Resume does not force it, nor "Turn your phone"',ev(FS)==[False,False] and ev("state")=='play');g.context.close()
    g,ev=open_(844,390,True);check('without Continue, Play full screen is there',g.locator('[data-a=fsplay]').is_visible());g.context.close()
    g,ev=open_(844,390,True,init=NOAPI);g.tap('[data-a=start]');g.wait_for_timeout(250);a=[ev(VIS+"('fsin')"),ev(VIS+"('fsx')")];g.tap('#pz2');check('iPhone: no such button in the game or in the pause',a==[None,None] and g.locator('#ov [data-a=fs]').count()==0,a);g.tap('[data-a=resume]');g.wait_for_timeout(150);check('iPhone: Resume as before',ev("state")=='play' and ev("document.body.classList.contains('fs')"));g.context.close()
    for portal,want in(('',1),('y8',1),('crazygames',0)):
        for touch in(False,True):
            nm=(portal or 'itch')+(' phone' if touch else ' computer');g,ev=open_(844 if touch else 1024,390 if touch else 576,touch,portal=portal);ev("begin(false);banner=null");small=bool(ev(VIS+"('fsin')"));ev("togglePause()");n=g.locator('#ov [data-a=fs]').count();check(nm+': the button in the pause '+('is there' if want else 'is not'),n==want and small==bool(want and touch),[n,small])
            if want and not touch:
                g.click('#ov [data-a=fs]');g.wait_for_timeout(250);check(nm+': it works and the pause stays',ev(FS)==[True,True] and ev("state")=='pause' and ev("document.activeElement.dataset.a")=='resume')
                g.evaluate("document.exitFullscreen()");g.wait_for_timeout(200);g.click('[data-a=resume]');g.wait_for_timeout(200);check(nm+': Resume does not force it on a computer',ev(FS)==[False,False]);
            if not want:ev("showTitle()");check(nm+': nothing asks for full screen',not [x for x in g.locator('button:visible').all_inner_texts() if 'full' in x.lower()])
            g.context.close()

def ask(open_,errs):
    KEY="JSON.stringify(Save.getRun())";RUN="begin(false);floorN={0};genFloor();runT=77;togglePause();showTitle()"
    for w,h,t in((1024,576,False),(844,390,True),(667,331,True),(390,760,True)):
        g,ev=open_(w,h,t);press=g.tap if t else g.click;ev(RUN.format(3));k=ev(KEY);press('[data-a=start]');g.wait_for_timeout(150);nm=f'{w}x{h}'
        r=ev("""(()=>{const o=ov.getBoundingClientRect(),B=[...ov.querySelectorAll('button')];return {t:ov.textContent,b:B.map(b=>b.textContent),f:document.activeElement.textContent,fit:B.every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.top>=0}),h:Math.min(...B.map(b=>b.getBoundingClientRect().height)),s:ov.scrollHeight-ov.clientHeight}})()""")
        check(nm+': New run on floor 3 asks first',r['t'].startswith('Start over?Your run on floor 3 will be lost.') and r['b']==['Keep my run','Start over'] and r['f']=='Keep my run' and r['fit'] and r['s']<=0 and (not t or r['h']>=36) and ev(KEY)==k,r)
        press('text=Keep my run');g.wait_for_timeout(100);check(nm+': kept, byte for byte',ev(KEY)==k and ev("state")=='title' and g.locator('[data-a=continue]').is_visible());press('[data-a=start]');press('[data-a=startover]');g.wait_for_timeout(200);check(nm+': Start over begins at floor 1',ev("[state,floorN,runT<5]")==['play',1,True]);g.context.close()
    g,ev=open_()
    for f,q in((1,False),(2,True),(10,True)):ev("state='title';"+RUN.format(f));g.click('[data-a=start]');g.wait_for_timeout(100);check(f'floor {f}: '+('it asks' if q else 'no question'),(ev("!!ov.querySelector('[data-ask]')&&!ov.hidden"),ev("state")=='play')==(q,not q))
    # keys
    def fresh():ev("state='title';"+RUN.format(4));g.focus('[data-a=start]');g.keyboard.press('Enter');g.wait_for_timeout(100)
    fresh();check('Enter on New run asks, and does not continue the run',ev("asking()") and ev("state")=='title');k=ev(KEY);g.keyboard.press('Enter');g.wait_for_timeout(100);check('Enter again keeps the run',ev(KEY)==k and not ev("asking()") and ev("state")=='title')
    for key in('ArrowRight','ArrowLeft','d'):fresh();g.keyboard.press(key);f=ev("document.activeElement.dataset.a");g.keyboard.press('Enter');g.wait_for_timeout(150);check(f'{key} then Enter starts over',f=='startover' and ev("[state,floorN]")==['play',1],f)
    ev("startDaily();togglePause();showTitle()");ev("state='title';"+RUN.format(5));k=ev(KEY);g.click('[data-a=daily]');g.click('[data-a=daily-go]');g.wait_for_timeout(200);check('the Daily Flame does not ask and leaves the run alone',ev("state")=='play' and ev("!!daily") and ev(KEY)==k);g.context.close()
    # gamepad: A presses, right moves, B keeps
    g,ev=open_(init=PAD);g.mouse.click(5,5);g.evaluate("dispatchEvent(new Event('gamepadconnected'))");ev(RUN.format(4));k=ev(KEY);g.focus('[data-a=start]')
    def btn(i):g.evaluate(f"__gp.buttons[{i}]={{pressed:true,value:1}}");g.wait_for_timeout(120);g.evaluate(f"__gp.buttons[{i}]={{pressed:false,value:0}}");g.wait_for_timeout(120)
    btn(0);check('gamepad: A on New run asks',ev("asking()"));btn(1);check('gamepad: B keeps the run',not ev("asking()") and ev("state")=='title' and ev(KEY)==k);g.focus('[data-a=start]');btn(0);btn(0);check('gamepad: A at once keeps it too',not ev("asking()") and ev("state")=='title' and ev(KEY)==k)
    g.focus('[data-a=start]');btn(0);btn(15);f=ev("document.activeElement.dataset.a");btn(0);check('gamepad: right, then A, starts over',f=='startover' and ev("[state,floorN]")==['play',1],f);g.context.close()

with ThreadPoolExecutor(3) as ex:list(ex.map(group,[looks,full,ask]))
print(*bad,sep='',end='');print(len(ok),'passed,',len(bad),'failed');sys.exit(1 if bad else 0)
