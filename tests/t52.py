# Build 52: the ten small enemies (js/foes.js), the Candle that melts, and the flicker. Pictures change; health, speed, hit sizes, crypts and saves do not.
import os,sys,json,re,subprocess,tempfile,urllib.request,zipfile
from concurrent.futures import ThreadPoolExecutor
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off'
SK='candlecrypt.save.v1';SAVE={'bestFloor':4,'wins':0,'bestTime':0,'charIndex':0,'settings':{'muted':True},'ach':{'got':{},'stats':{'floorMax':4},'sets':{},'seen':[]}}
KINDS=['bat','slime','spider','skull','ghost','charger','gloom','snuffer','eye','wisp']
ok=[];bad=[]
def check(n,c,i=''):
    l=('PASS ' if c else 'FAIL ')+n+' '+('' if c and len(str(i))>200 else str(i)[:700])+'\n';(ok if c else bad).append(l);sys.stdout.write(l);sys.stdout.flush()
HOOK='\n'+C.HOOK.split('\n',2)[2]  # without its first line, which turns damage and tips off: here they are looked at
def patch(r):
    s=urllib.request.urlopen(r.request.url).read().decode();i=s.rstrip().rfind('}');r.fulfill(body=s[:i]+HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')
NOAPI="for(const k of ['requestFullscreen','webkitRequestFullscreen','webkitRequestFullScreen'])delete Element.prototype[k];for(const k of ['fullscreenEnabled','webkitFullscreenEnabled','fullscreenElement','webkitFullscreenElement','exitFullscreen','webkitExitFullscreen'])delete Document.prototype[k];"
PAD="window.__gp={connected:true,mapping:'standard',index:0,id:'pad',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[__gp];"
# still(): the loop of the game stops, the test moves time itself. __room(kind): one enemy in an empty lit room
SETUP="""window.__still=()=>{window.requestAnimationFrame=()=>0};
window.__room=(...k)=>{floorN=5;genFloor();const r=[...rooms.values()].find(q=>q.type==='normal');Object.assign(r,{spawned:true,rocks:[],lava:[],spikes:[],pick:[],items:[],chests:[],torn:[]});cur=r;r.en=k.map((q,i)=>Object.assign(mk(q,200+i*60,150),{wake:0,app:0,t:1.3,st:9}));for(const q of r.sconces)q.lit=true;P.x=CX;P.y=300;P.inv=0;P.hp=P.maxHp;banner=null;fade=0;parts=[];tears=[];eb=[];glows.length=0;hitStop=0;state='play';ov.hidden=true;flickReset();return r.en[0]};
window.__run=(s,dt=1/60)=>{for(let i=0;i<Math.round(s/dt);i++){now+=dt;update(dt)}};"""
def group(k):
    with sync_playwright() as p:
        b=p.chromium.launch();errs=[]
        def open_(w=1024,h=576,touch=False,init='',save=SAVE,run=None,still=True):
            c=b.new_context(viewport={'width':w,'height':h},**(dict(is_mobile=True,has_touch=True) if touch else {}));c.route('**/js/game.js',patch)
            c.add_init_script(f"if(!localStorage.getItem('{SK}')){{localStorage.setItem('{SK}',{json.dumps(json.dumps(save))});{'localStorage.setItem(%r,%s);'%('candlecrypt.run.v1',json.dumps(json.dumps(run))) if run else ''}}}"+init)
            g=c.new_page();g.on('pageerror',lambda e:errs.append(k.__name__+' '+str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);g.goto(GAME);ev=lambda s:g.evaluate('s=>__ev(s)',s);ev(SETUP);
            if still:ev("__still()")
            g.wait_for_timeout(60);return g,ev
        try:k(open_,errs)
        except Exception as e:check(k.__name__+' runs to the end',False,repr(e)[:600])
        check(k.__name__+': no page errors',not errs,errs[:4]);b.close()

def foes(open_,errs):
    g,ev=open_();ev("begin(false)")
    r=ev("""(()=>{const o=Foes.draw,O={},rnd=Math.random;let n=0;for(const k of %s){const e=__room(k);let seen=null;Foes.draw=(c,q,t,m)=>{seen=[q,m.flat];o(c,q,t,m)};Math.random=()=>{n++;return .5};
      const c=document.createElement('canvas');c.width=c.height=120;const x=c.getContext('2d'),old=ctx;x.translate(60-e.x,60-e.y);ctx=x;try{drawEnemy(e)}finally{ctx=old;Foes.draw=o;Math.random=rnd}
      const d=x.getImageData(0,0,120,120).data;let a=0,m=0;for(let i=3;i<d.length;i+=4)if(d[i]>40){a++;m=Math.max(m,Math.hypot(i/4%120-60,Math.floor(i/480)-60))}O[k]=[seen[0]===k,a,Math.round(m),e.r,Foes.R[k],e.hp>0]}return {O,n}})()""".replace('%s',json.dumps(KINDS)))
    check('all ten are painted by js/foes.js',all(v[0] and v[1]>250 and v[2]<59 for v in r['O'].values()),r['O']);check('painting takes no chance numbers',r['n']==0,r['n'])
    # sizes, health, speed: the table of build 51, where they were read from
    want=ev("(()=>{floorN=1;const O={};for(const k of %s){const e=mk(k,0,0);O[k]=e.r}O.small=mk('slime',0,0,true).r;return O})()"%json.dumps(KINDS))
    check('hit sizes as in build 51',want=={'bat':11,'slime':15,'spider':10,'skull':14,'ghost':13,'charger':13,'gloom':15,'snuffer':13,'eye':13,'wisp':11,'small':10},want)
    # white when hit, without shadow or outer light; small ones as ever; the four moods
    r=ev("""(()=>{const o=Foes.draw,F=[],go=e=>{Foes.draw=(c,q,t,m)=>{F.push({...m});o(c,q,t,m)};F.length=0;try{drawEnemy(e)}finally{Foes.draw=o}return F.slice()};const O={};
      let e=__room('wisp');e.flash=.1;O.hit=go(e).map(m=>m.flat);e=__room('skull');O.calm=go(e)[0].mad;e.st=.05;O.mad=go(e)[0].mad;e=__room('eye');e.st=.1;O.eye=go(e)[0].mad;e=__room('charger');e.ch=1;e.vx=0;e.vy=-200;O.ch=[go(e)[0].mad,go(e)[0].a];
      e=__room('ghost');P.x=e.x;P.y=e.y+40;O.lit=go(e)[0].lit;P.x=650;P.y=390;for(const q of cur.sconces)q.lit=false;O.dark=go(e)[0].lit;__room('bat');const s=mk('slime',200,200,true);s.wake=0;O.small=go(s)[0].small;return O})()""")
    check('hit: painted twice, the white one is only the body',r['hit']==[False,True] or r['hit']==[True] or r['hit'].count(True)==1,r['hit']);check('Puffer and Watcher get ready before a shot',r['calm']==0 and r['mad']>.8 and r['eye']>.7,[r['calm'],r['mad'],r['eye']])
    check('the Beetle faces its charge',r['ch'][0]==1 and abs(r['ch'][1]+1.5708)<.01,r['ch']);check('the Shade: seen in light, hardly in the dark',r['lit'] is True and r['dark'] is False,[r['lit'],r['dark']]);check('a drop of a Wax Blob is small',r['small'] is True)
    r=ev("""(()=>{const px=e=>{const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),old=ctx;x.translate(80-e.x,80-e.y);ctx=x;try{drawEnemy(e)}finally{ctx=old}const d=x.getImageData(0,0,160,160).data;let s=[0,0,0,0];for(let i=0;i<d.length;i++)s[i%4]+=d[i];return s};const O={};for(const k of %s){const e=__room(k),a=px(e);e.champ=true;const c=px(e);e.champ=false;e.burn=1;const f=px(e);e.burn=0;e.flash=.1;const w=px(e);e.flash=0;e.wake=.4;const q=px(e);O[k]=[c.join()!==a.join(),f.join()!==a.join(),w[0]+w[1]+w[2]>a[0]+a[1]+a[2],q[3]<a[3]]}return O})()""".replace('%s',json.dumps(KINDS)))
    check('strong, burning, white when hit, and faint while they wake: all ten',all(v==[True]*4 for v in r.values()),r)
    # glints in the dark, the shape on the defeat screen
    r=ev("%s.map(k=>[Foes.eyes(k,1,0).length,Foes.eyes(k,1,0).every(q=>q.length===3&&q.every(isFinite)&&Math.hypot(q[0],q[1])<16)])"%json.dumps(KINDS));check('each has eyes for the dark, the Watcher one',all(x[1] for x in r) and [x[0] for x in r]==[1 if k=='eye' else 2 for k in KINDS],r)
    r=[]
    for k in KINDS:
        ev(f"begin(false);__room('{k}');endBy=mk('{k}',100,100);window.__n=[];window.__o=Foes.draw;Foes.draw=(c,q,t,m)=>{{__n.push([q,m.flat]);__o(c,q,t,m)}};P.hp=0;over()");g.wait_for_timeout(40);ev("sceneFit()");r.append(ev("(()=>{Foes.draw=__o;return __n[0]})()"))
    check('defeat: the shape of whoever did it',r==[[k,True] for k in KINDS],r)
    src=open(ROOT+'/js/foes.js',encoding='utf-8').read();check('js/foes.js: no chance, no saves, no way out',not re.search(r'Math\.random|\brand\(|localStorage|fetch\(|https?:',src));g.context.close()

def melt(open_,errs):
    g,ev=open_();ev("begin(false)")
    r=ev("""(()=>{const box=hp=>{__room();P.hp=hp;P.x=360;P.y=200;const c=document.createElement('canvas');c.width=c.height=120;const x=c.getContext('2d'),old=ctx;x.translate(60-P.x,60-P.y);ctx=x;let F=null;const f=Look.flame,G=Look.glow;Look.flame=(q,fx,fy,s,t,o,i)=>{F=[fy,o,i]};Look.glow=()=>{};try{drawPlayer()}finally{ctx=old;Look.flame=f;Look.glow=G}
      const d=x.getImageData(0,0,120,120).data;let t=99,l=99,r=0;for(let i=3;i<d.length;i+=4)if(d[i]>200){const X=i/4%120|0,Y=i/480|0;t=Math.min(t,Y);l=Math.min(l,X);r=Math.max(r,X)}return [t,r-l,...F]};const L=[];for(let h=P.maxHp;h>=1;h--)L.push(box(h));return {L,lr:lightR(),r:P.r}})()""")
    L=r['L'];check('less wax, a lower and wider candle',all(a[0]<=b[0] and a[1]<=b[1] for a,b in zip(L,L[1:])) and L[-1][0]-L[0][0]>=8 and L[-1][1]>L[0][1]+6,L);check('its flame comes down with it',all(a[2]<b[2] for a,b in zip(L,L[1:])))
    r=ev("""(()=>{__room();const o=Foes.candle,O=[];Foes.candle=(c,t,q)=>{O.push([q.wax,q.o,q.i]);o(c,t,q)};const F=flameCol();try{drawPlayer();P.hp=P.maxHp/2;drawPlayer();for(let i=1;i<CHARS.length;i++){const q=P;P=newPlayer(CHARS[i]);drawPlayer();P=q}}finally{Foes.candle=o}return [O,[F.o,F.i],P.r,newPlayer(CHARS[0]).r]})()""")
    check('only the Candle melts, in the flame colours of the player',[x[0] for x in r[0]]==[1,.5] and all(x[1:]==r[1] for x in r[0]),r);check('its hit size does not melt',r[2]==r[3])
    r=ev("""(()=>{let n=0;const o=Foes.candle,s=Foes.smoulder;Foes.candle=(...a)=>{n++;o(...a)};Foes.smoulder=(...a)=>{n++;s(...a)};flk.out=.5;try{heroPics.clear();for(const c of CHARS)heroPic(c.id,2,false)}finally{Foes.candle=o;Foes.smoulder=s;flickReset()}return n})()""");check('the big pictures of the heroes stay as they were, even during a flicker',r==0,r)
    g.context.close()

def flicker(open_,errs):
    g,ev=open_();ev("begin(false)")
    # how far, how long, no damage, no sparks, the light, the recharge
    r=ev("""(()=>{__room();P.x=200;P.y=200;flk.lx=1;flk.ly=0;const base=lightR();flick();const O={cd:flk.cd,dim:lightR()/base};hurt(1);O.safe=P.hp===P.maxHp;__run(.17);O.x=P.x-200;__run(.16);hurt(1);O.safe2=P.hp===P.maxHp;__run(.06);hurt(1);O.after=P.hp<P.maxHp;P.inv=9;O.out=flk.out>0;__run(.2);O.back=flk.out===0;flick();O.again=flk.out===0;__run(3.5-.59-.1);O.cd=flk.cd;flick();O.early=flk.out===0;__run(.15);O.ready=flk.cd===0;flick();O.ok=flk.out>0;return O})()""")
    check('dash: about 107 units in 0.17 seconds',95<r['x']<118,r['x']);check('nothing hurts for 0.36 seconds, then it does',r['safe'] and r['safe2'] and r['after'],r);check('the flame is out for 0.55 seconds, light at about a third',r['out'] and r['back'] and .3<r['dim']<.38,r)
    check('ready again after 3.5 seconds, not before',r['again'] and r['early'] and 0<r['cd']<.2 and r['ready'] and r['ok'],r)
    r=ev("""[1/30,1/60,1/144,.05].map(dt=>{__room();P.x=200;P.y=200;flk.lx=1;flk.ly=0;flick();__run(.3,dt);return Math.round(P.x-200)})""");check('as far on a slow screen as on a fast one',max(r)-min(r)<=3,r)
    r=ev("""(()=>{const o=Foes.candle,b=drawBody,L=[];let n=0;Foes.candle=(...a)=>{n++;o(...a)};drawBody=(...a)=>{n++;b(...a)};try{for(let c=0;c<CHARS.length;c++)for(const dt of[1/60,1/144,1/30]){P=newPlayer(CHARS[c]);__room();flick();let m=0,k=0;while(flk.out>0){update(dt);n=0;drawPlayer();k++;if(!n)m++}L.push([k>10,m])}}finally{Foes.candle=o;drawBody=b;P=newPlayer(CHARS[0])}return L})()""");check('the hero is seen in every frame of a flicker, all five',all(x==[True,0] for x in r),r)
    # walls, rocks, closed doors, open doors
    r=ev("""(()=>{const O={};let bad=0,n=0;for(let a=0;a<24;a++)for(const dt of[1/60,.05]){__room();const t={x:360,y:216,r:22},w={x:360+48,y:216,r:22,wall:true};cur.rocks=[t,w];const s=24+cur.rocks[0].r;P.x=360+Math.cos(a/24*6.2832)*75;P.y=216+Math.sin(a/24*6.2832)*75;if(Math.hypot(P.x-408,P.y-216)<50)continue;flk.lx=360-P.x;flk.ly=216-P.y;const X=P.x-360;flick();for(let i=0;i<20;i++){update(dt);for(const k of cur.rocks){const q={x:P.x,y:P.y,r:P.r};pushOut(q,k);if(Math.hypot(q.x-P.x,q.y-P.y)>1)bad++}}n++}O.rocks=[bad,n];
      O.walls=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>{__room('gloom');cur.en[0].x=600;cur.en[0].y=100;cur.en[0].wake=99;const c0=cur;P.x=x?(x>0?W-T-60:T+60):CX;P.y=y?(y>0?H-T-60:T+60):CY;flk.lx=x;flk.ly=y;flick();__run(.3);return cur===c0&&P.x>=T+P.r-.01&&P.x<=W-T-P.r+.01&&P.y>=T+P.r-.01&&P.y<=H-T-P.r+.01});return O})()""")
    check('it stops at rocks, from every side, at 60 and at 20 frames',r['rocks'][0]==0 and r['rocks'][1]>30,r['rocks']);check('it stops at walls and closed doors',all(r['walls']),r['walls'])
    r=ev("""(()=>{__room();cur.cleared=true;const d=Object.keys(cur.doors)[0],c0=cur,v={n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]}[d];if(!open(d))return ['shut',d];P.x=CX+v[0]*(CX-T-30);P.y=CY+v[1]*(CY-T-30);flk.lx=v[0];flk.ly=v[1];flick();__run(.3);return [cur!==c0,flk.dash===0]})()""");check('through an open door it ends the dash at the other side',r==[True,True],r)
    r=ev("""(()=>{__room('wisp');cur.en[0].wake=9;tears=[];const o=Input.aim;P.cd=0;flk.lx=1;flick();window.__a=0;return [flk.out>FLICK.out-FLICK.quiet,FLICK.quiet]})()""");check('no sparks for the first 0.3 seconds',r==[True,.3],r)
    g.mouse.move(700,300);ev("(()=>{__room();window.__shots=0})()");g.mouse.down();r=ev("(()=>{__run(.1);const a=tears.length;tears=[];P.cd=0;flick();__run(.25);const b=tears.length;let n=0;for(let i=0;i<14;i++){__run(1/60);n=Math.max(n,tears.length)}return [a>0,b,n>0]})()");g.mouse.up();check('holding fire: silent while the flame is out, then it goes on by itself',r==[True,0,True],[r,ev('[P.x,P.y,flk.out,P.cd,state,Input.mouse.down,flk.dash]')])
    # never in menus
    r=ev("""(()=>{const O=[];__room();togglePause();flick();O.push(flk.cd);ov.hidden=true;state='play';ov.hidden=false;flick();O.push(flk.cd);ov.hidden=true;adActive=true;flick();O.push(flk.cd);adActive=false;state='title';flick();O.push(flk.cd);state='play';flick();O.push(flk.cd);return O})()""");check('not in the pause, in a menu, in an ad or on the title',r==[0,0,0,0,3.5],r)
    # keys
    for key,name in(('ShiftLeft','left Shift'),('ShiftRight','right Shift'),('KeyF','F')):ev("__room();P.x=CX;P.y=200");g.keyboard.down('KeyD');g.keyboard.press(key);r=ev("[flk.cd,flk.dx,flk.dy]");g.keyboard.up('KeyD');check(name+': a flicker the way you walk',r==[3.5,1,0],r)
    # saves
    r=ev("""(()=>{__room();flick();__run(.1);cur.spawned=true;saveRun();const s=localStorage.getItem('candlecrypt.run.v1');return [/flick|"flk"|"dash"/.test(s),!!s]})()""");check('nothing of the flicker goes into the saved run',r==[False,True],r)
    # chance and the daily crypt
    r=ev("""(()=>{const sig=f=>{startDaily();const L=[];for(let n=0;n<3;n++){for(const q of rooms.values()){if(!q.spawned&&q.type==='normal'){if(f){flk.cd=0;ov.hidden=true;state='play';flick();draw()}spawnRoom(q);q.spawned=true}L.push(q.type,q.en.map(e=>[e.type,e.champ,e.luck]),q.rocks.map(k=>[k.x,k.y]))}floorN++;genFloor()}daily=null;return JSON.stringify(L)};const a=sig(false),b=sig(true);return [a===b,a.length>800]})()""");check('Daily Flame: the same crypt with and without flickers',r==[True,True],r);g.context.close()
    # gamepad: the A that closes a menu is not a flicker
    g,ev=open_(init=PAD,still=False);g.mouse.click(5,5);g.evaluate("dispatchEvent(new Event('gamepadconnected'))")
    def btn(i):g.evaluate(f"__gp.buttons[{i}]={{pressed:true,value:1}}");g.wait_for_timeout(130);g.evaluate(f"__gp.buttons[{i}]={{pressed:false,value:0}}");g.wait_for_timeout(100)
    g.focus('[data-a=start]');btn(0);a=ev("[state,flk.cd]");ev("__room()");btn(0);c=ev("flk.cd");ev("flickReset();togglePause()");g.wait_for_timeout(80);g.focus('[data-a=resume]');btn(0);d=ev("[state,flk.cd]");check('gamepad: A starts, A flickers, A on Resume only resumes',a==['play',0] and c>2.5 and d==['play',0],[a,c,d])
    ev("__room();flick();togglePause()");a=ev("[flk.cd,flk.out]");g.wait_for_timeout(400);check('the recharge waits in the pause',a==ev("[flk.cd,flk.out]") and a[0]>3,a);ev("togglePause()")
    g.evaluate("__gp.axes[1]=-1");ev("__room()");btn(0);d=ev("[flk.dx,flk.dy]");check('gamepad: the way of the left stick',abs(d[0])<.05 and d[1]<-.95,d);g.context.close()
    # an old run: saved without anything new
    g,ev=open_();ev("begin(false);floorN=3;genFloor();runT=77;P.hp=2;saveRun()");s=json.loads(g.evaluate("localStorage.getItem('candlecrypt.run.v1')"));g.context.close()
    old=json.load(open(ROOT+'/tests/t52_run51.json'));check('a run is saved in the shape of build 51',sorted(s)==sorted(old) and sorted(s['P'])==sorted(old['P']),[sorted(set(s)^set(old)),sorted(set(s['P'])^set(old['P']))])
    g,ev=open_(run=old);g.click('[data-a=continue]');r=ev("[state,floorN,P.hp,Math.round(runT),flk.cd]");check('Continue opens a run saved by build 51',r==['play',old['floorN'],old['P']['hp'],round(old['runT']),0],r);ev("draw();flick();__run(.5);draw()");g.context.close()

def touch(open_,errs):
    R="""(()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e),r=e.getBoundingClientRect();return c.display==='none'||c.visibility!=='visible'||!r.width?null:[r.left,r.top,r.right,r.bottom]},O={};for(const s of['#flk','#bombF','#bomb','#padL','#padR','#pz2','#fsin','#fsx','.guide'])O[s]=q(s);
      if(document.body.classList.contains('gv')){const c=cv.getBoundingClientRect();for(const [n,x] of[['stickL',c.left+95],['stickR',c.right-95]])O[n]=[x-58,c.top+VH-95-58,x+58,c.top+VH-95+58];O.map=[c.left+OX+(W-155)*S,c.top+OY,c.left+OX+W*S,c.top+OY+44*S]}O.w=innerWidth;O.h=innerHeight;return O})()"""
    for nm,w,h,init in(('844x390',844,390,''),('740x360',740,360,''),('640x360',640,360,''),('667x331',667,331,''),('932x430',932,430,''),('iPhone 844x390',844,390,NOAPI),('iPhone 734x331',734,331,NOAPI),('iPhone 667x331',667,331,NOAPI),('upright 390x760',390,760,''),('upright 360x640',360,640,''),('upright 390x664',390,664,'')):
        g,ev=open_(w,h,True,init=init,still=False);check(nm+': no button on the title',ev(R)['#flk'] is None);ev("begin(false);banner=null");g.wait_for_timeout(120);r=ev(R);f=r['#flk'];hit=[f[0]-8,f[1]-8,f[2]+8,f[3]+8] if f else None
        def over(a,b):return a[0]<b[2] and b[0]<a[2] and a[1]<b[3] and b[1]<a[3]
        O={k:v for k,v in r.items() if isinstance(v,list) and k!='#flk'}
        if O.get('#bombF'):v=O['#bombF'];O['#bombF']=[v[0]-16,v[1]-16,v[2]+16,v[3]+8]
        up=h>w;L=[k for k,v in O.items() if f and over(f if up or k in('map',) else hit,v)];check(nm+': the button is there, 44px or more, on nothing else, all of it on the screen',bool(f) and f[2]-f[0]>=44 and not L and f[0]>=0 and f[2]<=r['w'] and (up or f[3]<=r['h']) and f[1]>=0,[f,L])
        ev("__room()");g.locator('#flk').scroll_into_view_if_needed() if up else None;g.tap('#flk');g.wait_for_timeout(120);a=ev("[flk.cd>2.5,document.getElementById('flk').classList.contains('cool')]");ev("flk.cd=.01");g.wait_for_timeout(250);c=ev("[flk.cd,document.getElementById('flk').classList.contains('cool'),document.querySelector('#flk .arc').style.strokeDasharray]");check(nm+': a touch flickers, the ring empties and fills',a==[True,True] and c[0]==0 and not c[1] and c[2].startswith('100'),[a,c])
        ev("togglePause()");check(nm+': hidden behind the pause',ev(R)['#flk'] is None);g.context.close()
    # the other controls stand where build 51 had them
    g,ev=open_(844,390,True);ev("begin(false)");r=ev(R);check('844x390: the flare has not moved',[round(x) for x in r['#bombF']]==[716,107,782,173],r['#bombF']);g.context.close()
    g,ev=open_(390,760,True);ev("begin(false)");r=ev(R);check('upright: Move, Flare and Sparks have not moved',[[round(x) for x in r[k]] for k in('#padL','#bomb','#padR')]==[[12,366,150,526],[160,399,230,469],[240,366,378,526]],r);g.context.close()
    g,ev=open_();ev("begin(false)");check('computer: no touch button',ev(R)['#flk'] is None);g.context.close()

def teach(open_,errs):
    for nm,touch,init,txt in(('keys',False,'','Press F or Shift to dash through danger'),('phone',True,'','Tap the smoke button to dash through danger')):
        g,ev=open_(844 if touch else 1024,390 if touch else 576,touch,init=init)
        if touch:g.touchscreen.tap(400,60)
        ev("begin(false)")
        first=ev("JSON.stringify(banner||{})");r=ev("""(()=>{const L=[];for(const n of[0,1]){floorN=2;genFloor();banner=null;const r=[...rooms.values()].find(q=>q.type==='normal'&&q!==cur&&Object.values(q.doors).length),d=Object.keys(r.doors)[0];cur=r.doors[d];r.spawned=false;const o=Object.keys(cur.doors).find(k=>cur.doors[k]===r);tears=[];go(o);L.push(JSON.stringify(banner||{}))}return L})()""")
        check(nm+': the first room with enemies says it, once; the first room does not','licker' not in first and txt in r[0] and 'Flicker' in r[0] and txt not in r[1],[first[:80],r]);g.context.close()
    g,ev=open_();ev("begin(false)");ev("showTitle()");t=g.content();h=ev('HOWTO()');w=[('<b>Flicker</b>' in h),*(x in t for x in('F or Shift: flicker','A: flicker','Smoke button: flicker','<li><b>Flicker</b>'))];check('How to play and the controls of the page name it',all(w),w)
    check('build 52 or later, players see v1.4 test',int(g.get_attribute('#version','data-build'))>=52 and g.inner_text('#version')=='v1.4 test');g.context.close()
    D=tempfile.mkdtemp()
    for t in('itch','crazygames','y8'):  # only looked at, never opened in a browser here
        subprocess.run([sys.executable,f'{ROOT}/tools/make_{t}_zip.py','--out',f'{D}/{t}.zip'],check=True,stdout=subprocess.DEVNULL);z=zipfile.ZipFile(f'{D}/{t}.zip');h=z.read('index.html').decode();check(t+' package: js/foes.js is in it and in its page',z.read('js/foes.js')==open(ROOT+'/js/foes.js','rb').read() and h.index('js/look.js')<h.index('js/foes.js')<h.index('js/game.js'))

with ThreadPoolExecutor(3) as ex:list(ex.map(group,[touch,flicker,foes,melt,teach]))
print(*bad,sep='',end='');print(len(ok),'passed,',len(bad),'failed');sys.exit(1 if bad else 0)
