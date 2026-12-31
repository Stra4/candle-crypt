# Build 53: nine new small enemies, the flicker on F. Old saves and runs open, no room stays shut, the daily crypt is the same for everyone.
import os,sys,json,re
from concurrent.futures import ThreadPoolExecutor
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C,urllib.request
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off&day=2026-12-28'
SK='candlecrypt.save.v1';RK='candlecrypt.run.v1';DK='candlecrypt.dailyrun.v1'
SAVE={'bestFloor':10,'wins':1,'bestTime':0,'charIndex':0,'tips':['flicker'],'settings':{'muted':True},'ach':{'got':{'last_light':5},'stats':{'floorMax':10,'wins':1},'sets':{},'seen':[]}}
NEW=['rat','mimic','draft','glass','mirror','squib','toad','taper','gulper'];OLD=['bat','slime','spider','skull','ghost','charger','gloom','snuffer','eye','wisp']
ok=[];bad=[]
def check(n,c,i=''):
    l=('PASS ' if c else 'FAIL ')+n+' '+('' if c and len(str(i))>200 else str(i)[:900])+'\n';(ok if c else bad).append(l);sys.stdout.write(l);sys.stdout.flush()
HOOK='\n'+C.HOOK.split('\n',2)[2]  # without its first line, which turns damage and tips off
def patch(r):
    s=urllib.request.urlopen(r.request.url).read().decode();i=s.rstrip().rfind('}');r.fulfill(body=s[:i]+HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')
# __room(floor, kinds): these enemies, awake, in an empty lit room; the candle low in the middle. __run: the test moves time itself
SETUP="""window.requestAnimationFrame=()=>0;
window.__room=(f,...k)=>{floorN=f;genFloor();const r=[...rooms.values()].find(q=>q.type==='normal');Object.assign(r,{spawned:true,cleared:false,rocks:[],lava:[],spikes:[],pick:[],items:[],chests:[],reward:[]});cur=r;P=newPlayer(CHARS[0]);r.en=k.map((q,i)=>Object.assign(mk(q,CX-150+i*100,120),{wake:0}));for(const q of r.sconces)q.lit=true;P.x=CX;P.y=330;entry={x:CX,y:330};banner=null;fade=0;parts=[];tears=[];eb=[];booms=[];glows=[];fires=[];holes=[];hitStop=0;flickReset();state='play';ov.hidden=true;return r.en[0]};
window.__run=(s,dt=1/60)=>{for(let i=0;i<Math.round(s/dt)&&state==='play';i++){now+=dt;update(dt)}};
window.__spark=(e,o={})=>{const b={x:e.x,y:e.y+e.r+4,vx:0,vy:-60,life:1,r:6,dmg:3.5,hits:null,...o};tears.push(b);return b};"""
def group(k):
    with sync_playwright() as p:
        b=p.chromium.launch();errs=[]
        def open_(w=1024,h=576,run=None,daily=None,save=SAVE,touch=False):
            c=b.new_context(viewport={'width':w,'height':h},**(dict(is_mobile=True,has_touch=True) if touch else {}));c.route('**/js/game.js',patch);S={SK:save,**({RK:run} if run else {}),**({DK:daily} if daily else {})}
            c.add_init_script("if(!localStorage.getItem('%s')){"%SK+''.join(f"localStorage.setItem('{a}',{json.dumps(json.dumps(v))});" for a,v in S.items())+"}")
            g=c.new_page();g.on('pageerror',lambda e:errs.append(k.__name__+' '+str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);g.goto(GAME);ev=lambda s:g.evaluate('s=>__ev(s)',s);ev(SETUP);g.wait_for_timeout(60);return g,ev
        try:k(open_)
        except Exception as e:check(k.__name__+' runs to the end',False,repr(e)[:900])
        check(k.__name__+': no page errors',not errs,errs[:4]);b.close()

def one(open_):
    g,ev=open_();ev("begin(false)")
    # ---- numbers
    r=ev("(()=>{floorN=5;const O={};for(const k of %s){const e=mk(k,0,0);O[k]=[e.r,Math.round(e.hp/2.4*10)/10,!!Foes.R[k]&&Foes.R[k]===e.r,Foes.eyes(k,1,0).length>0,!!FOES[k]]}return O})()"%json.dumps(NEW))
    want={'rat':[10,3.2],'mimic':[14,11],'draft':[13,5],'glass':[14,7],'mirror':[12,8],'squib':[12,3],'toad':[15,9],'taper':[12,7],'gulper':[15,12]};check('all nine: size, health, picture, eyes, name',all(r[k][:2]==want[k] and all(r[k][2:]) for k in NEW),r)
    # ---- Tallow Rat
    r=ev("""(()=>{const O={};let e=__room(1,'rat');P.coins=5;RS.embers=5;e.x=CX;e.y=300;const hp=P.hp;__run(.5);O.stole=[P.coins,e.got,!!e.hole,P.hp===hp];const d0=dist(e,P);__run(.8);O.runs=dist(e,P)>d0+40;let t=0;while(!e.dead&&t<12&&state==='play'){__run(.1);t+=.1}O.left=[e.dead,t<8,P.coins,cur.en.length,cur.cleared,RS.kills,cur.pick.filter(h=>h.back).length];
      e=__room(1,'rat');P.coins=5;RS.embers=5;RS.kills=0;e.x=CX;e.y=300;__run(.5);damage(e,99);O.back=[cur.pick.filter(h=>h.back).length,RS.kills];for(const h of cur.pick)if(h.back){h.x=P.x;h.y=P.y}__run(.1);O.again=[P.coins>=5,RS.embers-5<=P.coins-5];
      e=__room(1,'rat');P.coins=1;e.x=CX;e.y=300;__run(.5);O.one=[P.coins,e.got];
      e=__room(1,'rat');P.coins=0;P.hp=P.maxHp=99;e.x=CX;e.y=300;__run(.4);const d1=dist(e,P);__run(.7);O.none=[!e.got,!e.hole,!e.dead,dist(e,P)>d1];__run(2);O.none.push(!e.dead);
      e=__room(1,'rat');P.coins=5;e.x=CX;e.y=300;P.inv=9;__run(.5);O.flicker=P.coins;return O})()""")
    check('Rat: steals 2, does no harm by it, runs away',r['stole']==[3,2,True,True] and r['runs'],r);check('Rat: gone through its hole, the embers lost, no kill, and the room is clear',r['left'][0]==1 and r['left'][1:6]==[True,3,0,True,0] and r['left'][6]==0,r['left'])
    check('Rat: killed in time, both embers come back and count once',r['back']==[2,1] and r['again']==[True,True],r);check('Rat: steals 1 of 1; with none it only backs off for a while; nothing during a flicker',r['one']==[0,1] and all(r['none']) and r['flicker']==5,r)
    r=ev("""(()=>{let bad=[],n=0,wall=0;for(const f of[1,3,7])for(let i=0;i<14;i++){floorN=f;genFloor();for(const q of rooms.values()){if(q.type!=='normal')continue;cur=q;q.spawned=true;q.en=[];const R=[...reachable(q)],t=R[n%R.length].split(',').map(Number),u=R[(n*7+3)%R.length].split(',').map(Number);P=newPlayer(CHARS[0]);P.x=T+t[0]*T+T/2;P.y=T+t[1]*T+T/2;P.hp=P.maxHp=1e6;state='play';const e=mk('rat',T+u[0]*T+T/2,T+u[1]*T+T/2);e.wake=0;e.got=2;q.en=[e];eb=[];fires=[];ratHole(e);if(e.hole.a!==null)wall++;let s=0;while(!e.dead&&s<11){for(let j=0;j<6;j++)if(!e.dead){now+=1/60;update(1/60)}s+=.1}n++;if(!e.dead||(e.ht>9))bad.push([f,s,e.ht,q.shape]);if(q.en.some(o=>!o.home)||!q.cleared)bad.push('shut')}}return {n,wall,bad}})()""")
    check('Rat: finds its hole around the rocks in every kind of room, and every room opens',r['n']>200 and not r['bad'] and r['wall']>r['n']*.9,[r['n'],r['wall'],r['bad'][:5]])
    # ---- Draft
    r=ev("""(()=>{const O={};let e=__room(3,'draft');e.x=CX;e.y=160;P.x=CX;P.y=300;e.st=.7;const hp=P.hp;__run(.3);O.warn=[!!e.aim,!(e.blow>0),Math.abs(P.y-300)<.01];let w=[];const o=Foes.wind;Foes.wind=(c,a,on,t)=>{w.push(on);o(c,a,on,t)};draw();O.seen=w.slice();__run(.6);const y=P.y;O.push=y>303;const b=__spark({x:e.x-10,y:230,r:0},{vx:200,vy:0});const v0=b.vy;__run(.1);O.bend=b.vy>v0+10;O.unhurt=P.hp===hp;w=[];draw();O.on=w.includes(true);Foes.wind=o;
      cur.sconces=[{x:CX,y:T-8,lit:true}];e.x=CX;e.y=170;e.ba=-Math.PI/2;e.blow=1.15;e.sn=0;__run(.7);O.torch=cur.sconces[0].lit;cur.sconces=[{x:CX,y:T-8,lit:true}];P.capped=true;e.blow=1.15;e.ba=-Math.PI/2;e.x=CX;e.y=170;e.sn=0;__run(.7);O.capped=cur.sconces[0].lit;
      __room(3,'draft');e=cur.en[0];cur.rocks=[{x:CX-24,y:CY,v:0}];P.x=CX;P.y=CY-P.r-1;e.x=CX;e.y=70;e.ba=Math.PI/2;e.blow=1.1;e.aim=1;__run(.6);O.rock=P.y<=CY+4-P.r+.5;
      __room(3,'draft');e=cur.en[0];e.x=CX;e.y=250;P.y=H-T-P.r-4;e.ba=Math.PI/2;e.blow=1.1;__run(.6);O.wall=P.y<=H-T-P.r;
      __room(3,'draft');e=cur.en[0];const h2=P.hp;e.x=P.x;e.y=P.y-8;__run(.05);O.touch=P.hp<h2;return O})()""")
    check('Draft: shows where it will blow first, then blows',r['warn']==[True]*3 and r['seen'] and not any(r['seen']) and r['on'],r);check('Draft: pushes you, bends sparks, the wind does no harm, its touch does',r['push'] and r['bend'] and r['unhurt'] and r['touch'],r)
    check('Draft: puts out a torch, not with the Iron Snuffer Cap',r['torch'] is False and r['capped'] is True,r);check('Draft: never through a rock or a wall',r['rock'] and r['wall'],r)
    # ---- Glassback
    r=ev("""(()=>{const O={};let e=__room(5,'glass','bat');const bt=cur.en[1];bt.wake=99;e.shut=1;e.ct=9;const hp=e.hp;let b=__spark(e,{vy:-300});__run(1/60);O.back=[e.hp===hp,b.dead,eb.length,eb[0]&&eb[0].vy>0,eb[0]&&eb[0].by===e];
      __room(5,'glass','bat');e=cur.en[0];const z=cur.en[1];z.wake=0;z.spd=0;z.x=e.x;z.y=e.y+70;z.hp=z.mhp=50;e.shut=1;e.ct=9;__spark(e,{vy:-300,dmg:5});__run(.3);O.other=[z.hp,e.hp===e.mhp];
      __room(5,'glass');e=cur.en[0];e.shut=1;e.ct=9;P.x=e.x;P.y=e.y+90;const h=P.hp;__spark(e,{vy:-300});__run(.4);O.you=P.hp<h;P.hp=1;P.inv=0;eb=[];__spark(e,{vy:-300});e.rf=0;__run(.5);O.name=state==='over'&&foeName(endBy);
      __room(5,'glass');e=cur.en[0];e.shut=0;e.ct=9;const h3=e.hp;__spark(e);__run(1/60);O.open=e.hp<h3&&eb.length===0;e.shut=1;const h4=e.hp;damage(e,4);O.quarter=Math.round((h4-e.hp)*100)/100;let shut=0,n=0;e.ct=0;P.hp=P.maxHp=1e6;for(let i=0;i<600;i++){update(1/60);n++;if(e.shut)shut++}O.time=shut/n;return O})()""")
    check('Glassback: shut, a spark does nothing and comes back as from a mirror',r['back']==[True,1,1,True,True],r);check('Glassback: what comes back hits other enemies, and you',r['other']==[45,True] and r['you'] and r['name']=='A Glassback',r);check('Glassback: open it is hurt; a flare on the shut shell counts a quarter; it opens again and again',r['open'] and r['quarter']==1 and .25<r['time']<.55,r)
    r=ev("""(()=>{let bad=0,n=0;for(let i=0;i<40;i++){floorN=5;genFloor();for(const q of rooms.values()){if(q.type!=='normal'||!q.rocks.length)continue;cur=q;P.x=CX;P.y=CY;spawnRoom(q);for(const e of q.en){n++;if(!reachAt(q,e.x,e.y)||!openAt(q,e.x,e.y,13))bad++}}}return [n,bad]})()""");check('nobody starts behind rocks',r[0]>500 and r[1]==0,r)
    # ---- Reflection
    r=ev("""(()=>{const O={};const e=__room(5,'mirror');P.x=CX+100;P.y=CY+60;__run(1.6);O.at=[Math.round(e.x-CX),Math.round(e.y-CY)];const x0=e.x,y0=e.y;P.x+=40;P.y-=30;__run(.8);O.opp=[Math.round(e.x-x0),Math.round(e.y-y0)];eb=[];__run(1);O.quiet=eb.length;P.ax=1;P.ay=0;shotT=.12;__run(1/60);O.shot=[eb.length,eb[0]&&Math.round(Math.atan2(eb[0].vy,eb[0].vx)*100)/100];return O})()""")
    check('Reflection: across the middle from you, moving the other way',r['at']==[-100,-60] and r['opp']==[-40,30],r);check('Reflection: silent until you throw, then it throws the other way',r['quiet']==0 and r['shot'][0]==1 and abs(abs(r['shot'][1])-3.14)<.02,r)
    # ---- Squib
    r=ev("""(()=>{const O={};let e=__room(7,'squib','bat');const o=cur.en[1];o.wake=99;o.hp=o.mhp=99;e.x=150;e.y=120;o.x=210;o.y=120;P.x=600;P.y=370;__run(.3);O.calm=!(e.lit>0);const hp=e.hp;__spark(e);__run(1/60);O.lit=[e.lit>1.3,e.hp===hp];const d=dist(e,P);__run(.5);O.chase=dist(e,P)<d-40;const k=RS.kills;__run(.9);o.x=e.x+40;o.y=e.y;__run(.4);O.bang=[e.dead,o.hp<99,P.hp===P.maxHp,RS.kills-k,cur.en.length];
      e=__room(7,'squib');e.x=CX;e.y=P.y-90;__run(1/60);O.near=e.lit>0;const h=P.hp;__run(1.6);O.hurts=[P.hp<h,e.dead,cur.cleared];
      __room(7,'squib','squib');const [a,b]=cur.en;a.x=150;a.y=120;b.x=200;b.y=120;P.x=600;P.y=370;damage(a,99);O.chain=[a.dead,b.lit>0&&b.lit<=.18];__run(.25);O.chain.push(b.dead,cur.cleared);
      e=__room(7,'squib');e.x=150;e.y=120;P.x=600;P.y=370;explode({x:150,y:120});O.flare=e.dead;e=__room(7,'squib');e.x=P.x;e.y=P.y-6;e.lit=0;P.hp=1;__run(.05);O.name=[state,foeName(endBy)];return O})()""")
    check('Squib: calm until you hit it or come near, then it chases you',r['calm'] and r['lit']==[True,True] and r['chase'] and r['near'],r);check('Squib: bursts, on the others and on you, and the room opens',r['bang']==[1,True,True,1,1] and r['hurts']==[True,1,True],r);check('Squib: one sets off the next; a flare does too; it has a name at the end',r['chain']==[1,True,1,True] and r['flare']==1 and r['name']==['over','A Squib'],r)
    # ---- Cinder Toad
    r=ev("""(()=>{const O={};let e=__room(7,'toad');e.x=200;e.y=120;P.x=500;P.y=330;e.jt=.01;__run(.05);O.up=e.air>0;const x=e.x;P.x=e.x+30;P.y=e.y+10;const h=P.hp;P.inv=0;__run(.1);O.under=P.hp===h;P.x=600;P.y=370;__run(.6);O.land=[fires.length,eb.length>=5,e.x>x+60];P.x=fires[0].x;P.y=fires[0].y;eb=[];P.inv=0;e.x=600;e.y=80;e.jt=9;__run(1/60);O.fire=P.hp<h;P.fly=true;P.inv=0;const h2=P.hp;__run(.05);O.fly=P.hp===h2;P.fly=false;P.hp=1;P.inv=0;eb=[];__run(.05);O.name=[state,foeName(endBy)];
      __room(7,'toad');fires=[{x:100,y:100,r:30,t:3.4}];cur.en[0].jt=99;__run(3.5);O.out=fires.length;
      let bad=0,n=0;for(let i=0;i<12;i++){floorN=7;genFloor();for(const q of rooms.values()){if(q.type!=='normal'||q.rocks.length<2)continue;cur=q;q.spawned=true;P=newPlayer(CHARS[0]);P.x=CX;P.y=CY;P.hp=P.maxHp=1e6;state='play';const t=[...reachable(q)].map(s=>s.split(',').map(Number)).find(([c,w])=>openAt(q,T+c*T+24,T+w*T+24,15)&&Math.abs(c-6)>2);if(!t)continue;const m=mk('toad',T+t[0]*T+24,T+t[1]*T+24);m.wake=0;q.en=[m];let was=0;for(let j=0;j<600;j++){update(1/60);eb=[];if(was&&!(m.air>0)){n++;if(!reachAt(q,m.x,m.y))bad++}was=m.air>0}}}O.jumps=[n,bad];return O})()""")
    check('Toad: harmless overhead, lands with fire and sparks',r['up'] and r['under'] and r['land']==[1,True,True],r);check('Toad: its fire hurts, not who floats, has a name, and burns out',r['fire'] and r['fly'] and r['name']==['over','A Cinder Toad'] and r['out']==0,r);check('Toad: jumps over rocks, never into a closed corner',r['jumps'][0]>100 and r['jumps'][1]==0,r['jumps'])
    # ---- Black Taper
    r=ev("""(()=>{const O={};let e=__room(9,'taper','ghost','charger');const [t,a,b]=cur.en;a.type='gloom';a.r=15;t.x=300;t.y=150;a.x=380;a.y=150;b.x=650;b.y=370;P.x=100;P.y=370;__run(.05);O.near=[a.shield>0,!(b.shield>0),!(t.shield>0)];let n=0;const o=Foes.thread;Foes.thread=(...q)=>{n++;o(...q)};draw();Foes.thread=o;O.thread=n;a.hp=a.mhp=100;damage(a,10);O.third=100-a.hp;b.hp=b.mhp=100;damage(b,10);O.full=100-b.hp;kill(t);__run(.3);const h=a.hp;damage(a,10);O.after=h-a.hp;
      e=__room(9,'taper');damage(e,9999);__run(.05);O.alone=[e.dead,cur.cleared];return O})()""")
    check('Taper: guards those near it, not itself, with a thread',r['near']==[True]*3 and r['thread']>=1 and abs(r['third']-3.5)<.01 and r['full']==10,r);check('Taper: gone, the guard is gone; alone it can be killed and the room opens',r['after']==10 and r['alone']==[1,True],r)
    # ---- Ember Gulper
    r=ev("""(()=>{const O={};let e=__room(9,'gulper');e.spd=0;e.hp=e.mhp=200;const b=__spark(e,{dmg:10});__run(1/60);O.eat=[b.dead,Math.round((200-e.hp)*10)/10,e.fed];for(let i=0;i<5;i++){__spark(e);__run(1/60)}O.full=e.full>0;const h=e.hp;__spark(e);__run(1/60);O.none=e.hp===h;eb=[];__run(.75);O.spit=[eb.length,e.dz>1.5];let s=0;const o=Foes.stars;Foes.stars=(...q)=>{s++;o(...q)};draw();Foes.stars=o;O.stars=s;const h2=e.hp;__spark(e,{dmg:10});__run(1/60);O.hit=h2-e.hp;eb=[];__run(2);O.again=!(e.dz>0)&&e.fed===0;return O})()""")
    check('Gulper: swallows sparks, little harm; full, it takes nothing',r['eat']==[1,3.5,1] and r['full'] and r['none'],r);check('Gulper: spits 12 around, then sees stars and takes all of it, then starts over',r['spit']==[12,True] and r['stars']==1 and r['hit']==10 and r['again'],r)
    g.context.close()

def mimic(open_):
    g,ev=open_();ev("begin(false)")
    ADD="const M=(x=CX-150,y=200)=>{const c={x,y,kind:'brown',open:false,mim:'mimclear'};cur.chests.push(c);return c};"
    r=ev("(()=>{"+ADD+"""const O={};__room(2);cur.cleared=true;cur.spawned=true;const c=M();P.x=CX+100;P.y=330;__run(1);O.sleeps=[cur.en.length,cur.chests.includes(c)];const L=[];const o=drawChest;let seen=0;drawChest=q=>{if(q===c)seen++;o(q)};try{draw()}finally{drawChest=o}O.chest=seen;const d=Object.keys(cur.doors)[0];O.doors=cur.en.length===0;
      P.x=c.x+80;P.y=c.y;__run(.05);O.still=cur.en.length;P.x=c.x+70;__run(.05);const e=cur.en[0];O.wakes=[!!e&&e.type,cur.chests.length,e.opn>1.4,banner&&banner.d,e.r];const x=e.x,y=e.y,h=P.hp;P.x=e.x+10;__run(1.3);O.waits=[e.x===x&&e.y===y,P.hp===h,eb.length];P.x=e.x+150;__run(.6);O.goes=e.x!==x;RS.kills=0;const n=RS.ach.cleared;cur.pick=[];damage(e,9999);__run(.05);O.dead=[cur.en.length,RS.kills,cur.cleared,RS.ach.cleared-n];return O})()""")
    check('Mimic: painted as a chest, keeps still, keeps no door shut',r['sleeps']==[0,True] and r['chest']==1 and r['doors'] and r['still']==0,r);check('Mimic: wakes when you come close, moves after 1.5 seconds, harmless until then',r['wakes']==['mimic',0,True,'That was no chest',14] and r['waits']==[True,True,0] and r['goes'],r);check('Mimic: killed, the room is open and not cleared twice',r['dead']==[0,1,True,0],r)
    r=ev("(()=>{"+ADD+"""const O={};const far=()=>{__room(2);cur.cleared=true;const c=M();P.x=600;P.y=370;return c};let c=far();__spark({x:c.x,y:c.y,r:10});__run(.05);O.spark=cur.en.length===1&&cur.en[0].hp<cur.en[0].mhp;c=far();explode({x:c.x+30,y:c.y});O.flare=cur.en.length;c=far();const s=mk('squib',c.x+30,c.y);cur.en=[s];kill(s);O.squib=cur.en.filter(e=>e.type==='mimic').length;c=far();P.melee=true;P.x=c.x+70;P.y=c.y+4;swing(Math.PI);O.swing=cur.en.length;
      let q=0,n=0,p=0;for(let i=0;i<300;i++){__room(4);cur.cleared=true;coinLeft=50;const c=M();const e=wakeMimic(c);cur.pick=[];cur.items=[];kill(e);p+=cur.pick.length;q+=cur.items.filter(o=>o.hidden).length;n++}O.loot=[p/n,q/n];return O})()""")
    check('Mimic: a spark, a flare, a Squib or a swing wakes it too',r['spark'] and r['flare']==1 and r['squib']==1 and r['swing']==1,r);check('Mimic: two pieces of loot, and a "?" about one time in three',1.8<r['loot'][0]<2.6 and .26<r['loot'][1]<.44,r['loot'])
    r=ev("""(()=>{const f=n=>{let m=0,a=0;floorN=n;for(let i=0;i<4000;i++){a++;if(isMimic(cur,'clear'))m++}return m/a};return [f(1),f(2),f(9)]})()""");check('Mimic: none on floor 1, 16% of the brown chests from floor 2',r[0]==0 and all(.135<x<.185 for x in r[1:]),r)
    # saved while awake: the chest again, and the others do not come back
    r=ev("(()=>{"+ADD+"""const O={};__room(2);cur.cleared=true;M();P.x=CX-100;P.y=200;__run(.3);O.awake=cur.en.length;togglePause();O.ok=loadRun();O.after=[cur.en.length,cur.chests.length,cur.chests[0]&&cur.chests[0].mim,cur.cleared,cur.spawned,P.x===CX&&P.y===330];state='play';__room(3,'bat','rat');cur.en[1].got=2;P.coins=1;M();P.x=CX-100;P.y=200;__run(.1);const n=cur.en.some(e=>e.home);togglePause();O.ok2=loadRun();O.mid=[n,cur.chests.filter(c=>c.mim).length,cur.en.length>1,cur.cleared,P.coins>=3-2&&P.coins];return O})()""")
    check('a run saved while a Mimic is awake: it is a chest again, the room stays cleared',r['awake']==1 and r['ok'] and r['after']==[0,1,'mimclear',True,True,True],r);check('saved in a fight: the enemies start over, and so do the embers a Rat holds',r['ok2'] and r['mid'][0:4]==[True,1,True,False] and r['mid'][4]==3,r);g.context.close()

def crypt(open_):
    g,ev=open_();ev("begin(false)")
    r=ev("""(()=>{const O={};for(let f=1;f<=10;f++){const c={},m={},N=[];for(let i=0;i<120;i++){floorN=f;CB=biome();P.x=CX;P.y=CY;const q={x:0,y:0,type:'normal',rocks:[],lava:[],spikes:[],sconces:[{x:1,y:1}],en:[]};fill(q);N.push(q.en.length);const h={};for(const e of q.en){c[e.type]=(c[e.type]||0)+1;h[e.type]=(h[e.type]||0)+1}for(const k in h)m[k]=Math.max(m[k]||0,h[k])}O[f]=[c,m,Math.min(...N),Math.max(...N)]}return O})()""")
    check('as many enemies in a room as before',all([r[str(f)][2],r[str(f)][3]]==[3+min(f-1,5),4+min(f-1,5)] for f in range(1,11)),{f:r[f][2:] for f in r})
    check('floors 1 and 2: of the new ones only the Rat',all(set(r[str(f)][0])&set(NEW)=={'rat'} for f in(1,2)) and 'ghost' not in r['1'][0],[r['1'][0],r['2'][0]])
    where={3:{'draft','rat'},5:{'glass','mirror'},7:{'squib','toad','rat'},9:{'gulper','taper','toad','squib','draft'}};check('each lives in its own area',all(set(r[str(f+d)][0])&set(NEW)==w for f,w in where.items() for d in(0,1)),{f:sorted(set(r[f][0])&set(NEW)) for f in r})
    M={'mirror':1,'taper':1,'wisp':2,'draft':2,'gulper':2,'glass':3,'eye':2,'gloom':2};check('no more of a kind than allowed in one room',all(v<=M.get(k,9) for f in r for k,v in r[f][1].items()),{f:r[f][1] for f in r})
    c=r['1'][0];t=sum(c.values());check('how often: floor 1 as in the list',abs(c['rat']/t-2/12)<.06 and abs(c['bat']/t-3/12)<.07,c)
    # they live with what is there: champions, fire, every hero, the dark
    r=ev("""(()=>{const bad=[];for(const h of CHARS)for(const k of %s){__room(9,k);const e=cur.en[0];P=newPlayer(h);P.hp=P.maxHp=1e6;P.x=CX;P.y=330;e.champ=true;e.hp=e.mhp=30;e.r+=3;e.x=CX;e.y=300;P.burn=true;P.pierce=true;P.split=true;P.bounce=true;P.moths=2;for(const q of cur.sconces)q.lit=false;const go=Input.aim;Input.aim=()=>({x:0,y:-1,m:1});let t=0;try{while(cur.en.length&&t<60){P.x=lim(e.x,80,640);P.y=lim(e.y+40,80,370);__run(.1);t+=.1;if((t*10|0)%%7===0)draw()}}catch(x){bad.push([h.id,k,String(x)])}finally{Input.aim=go}if(cur.en.length||t>=60)bad.push([h.id,k,t,e.hp])}return bad})()"""%json.dumps(NEW));check('every hero beats every one of them, strong, burning, in the dark, with relics that change the sparks',not r,r)
    r=ev("""(()=>{const O={};let e=__room(7,'squib');P=newPlayer(CHARS[1]);P.x=CX;P.y=200;e.x=CX;e.y=160;swing(-Math.PI/2);O.squib=[e.lit>0,e.hp===e.mhp];e=__room(9,'gulper');P=newPlayer(CHARS[1]);P.x=CX;P.y=200;e.x=CX;e.y=160;swing(-Math.PI/2);O.gulper=[e.fed,Math.round((e.mhp-e.hp)*10)/10];e=__room(5,'glass');P=newPlayer(CHARS[1]);P.x=CX;P.y=200;e.x=CX;e.y=160;e.shut=1;swing(-Math.PI/2);O.glass=[Math.round((e.mhp-e.hp)*10)/10,eb.length];return O})()""");check("Tallow's swing: lights a Squib, feeds a Gulper, a quarter on a shut Glassback",r=={'squib':[True,True],'gulper':[1,2.8],'glass':[2,0]},r)
    r=ev("""(()=>{const L=[];for(const k of %s){const e=__room(9,k);for(const q of cur.sconces)q.lit=false;P.hp=1;P.x=80;P.y=370;e.x=560;e.y=100;let n=0;const o=circ;circ=(x,y,r,c)=>{if(c===GLINT[k]||(!GLINT[k]&&c==='#ff4d6d'))n++;o(x,y,r,c)};try{drawDark()}finally{circ=o}L.push(n)}return L})()"""%json.dumps(NEW));check('their eyes show in the dark',all(n>=1 for n in r),r)
    r=[]
    for k in NEW:
        ev(f"__room(9,'{k}');endBy={{...cur.en[0],shut:1,air:.3,opn:1.4,full:.4,shield:.1}};window.__n=[];window.__o=Foes.draw;Foes.draw=(c,q,t,m)=>{{__n.push([q,m.flat,m.shut]);__o(c,q,t,m)}};P.hp=0;over()");g.wait_for_timeout(40);ev("sceneFit()");r.append([*ev("(()=>{Foes.draw=__o;return __n[0]})()"),g.inner_text('#ov .sub')])
    N=['A Tallow Rat','A Wax Mimic','A Draft','A Glassback','Your Reflection','A Squib','A Cinder Toad','A Black Taper','An Ember Gulper'];check('defeat: name and shape of each',all(x[:3]==[k,True,False] and x[3].startswith(n+' snuffed you out') for x,k,n in zip(r,NEW,N)),r)
    # ---- the daily crypt: two players, different doors, fights in between
    WALK="""(rev,fight)=>{startDaily();const O=[];for(let f=1;f<=10;f++){const L=[...rooms.values()];if(rev)L.reverse();const o={};for(const q of L){if(q.type!=='normal')continue;cur=q;P.x=rev?CX-200:CX+200;P.y=CY;q.spawned=true;spawnRoom(q);const en=q.en.map(e=>[e.type,!!e.champ,e.luck]);
      if(fight){P.hp=P.maxHp=1e6;ov.hidden=true;state='play';for(let i=0;i<20;i++)update(1/60)}for(const k of [...q.rocks].filter(k=>k.m))explode({x:k.x+T/2,y:k.y+T/2});q.en=[];tears=[];eb=[];state='play';ov.hidden=true;q.cleared=false;update(1/60);const ch=q.chests.map(c=>[c.kind,c.mim||'']);
      const it=()=>q.items.map(i=>[i.it.n,!!i.hidden]);q.items=q.items.filter(i=>0);const mims=q.chests.filter(c=>c.mim),got=[];for(const c of mims){q.items=[];q.pick=[];const e=wakeMimic(c);e.dead=0;kill(e);got.push([c.mim,it(),q.pick.length>0])}got.sort();ch.sort();q.en=[];q.items=[];o[roomKey(q)]=[en,ch,got]}O.push(o);floorN++;genFloor()}daily=null;return O}"""
    a=ev(f"({WALK})(false,true)");b=ev(f"({WALK})(true,false)");h,ew=open_();c=ew(f"({WALK})(false,false)");h.context.close()
    def same(x,y):return [(f+1,k,x[f][k],y[f].get(k)) for f in range(10) for k in x[f] if json.dumps(x[f][k],sort_keys=True)!=json.dumps(y[f].get(k),sort_keys=True)]
    n=sum(1 for f in a for k in f for q in f[k][1] if q[1]);m=sum(1 for f in a for k in f for q in f[k][0] if q[0] in NEW)
    check('Daily Flame: same enemies, chests, Mimics and what they give, whatever the order and the fights',not same(a,b),same(a,b)[:2]);check('Daily Flame: the same again in another browser, and there are new enemies in it',not same(a,c) and m>40,[m,n,same(a,c)[:2]])
    r=ev("""(()=>{let mim=0,rel=0,bad=[];for(let i=0;i<40;i++){for(const rev of[0,1]){const day='2027-02-'+String(i%28+1).padStart(2,'0');daily={day};floorN=2+i%8;P=newPlayer(CHARS[0]);taken=[];RS=newRS();genFloor();const L=[...rooms.values()];const s=[];for(const q of L){for(const k in q.plan)if(k.startsWith('mim')){s.push(roomKey(q)+k+q.plan[k].map(o=>o.it.n));if(!rev){mim++}}}(window.__p||(window.__p={}))[i+'_'+rev]=s.join()}if(__p[i+'_0']!==__p[i+'_1'])bad.push(i)}daily=null;return [mim,bad]})()""");check('Daily Flame: the relic of a Mimic is chosen with the floor',r[0]>0 and not r[1],r);g.context.close()

def words(open_):
    F=json.load(open(ROOT+'/tests/t53_run52.json'))
    g,ev=open_(run=F['run'],daily=F['daily']);g.click('[data-a=continue]');r=ev("[state,floorN,P.hp,P.coins,Math.round(runT),cur.en.length>2,[...rooms.values()].reduce((a,q)=>a+q.chests.filter(c=>c.kind==='brown'&&!c.open&&!c.mim).length,0)]");o=F['run'];check('Continue opens a run of build 52: floor, wax, embers, time, and its chest is a chest',r==['play',4,3,9,222,True,1],r);ev("__run(2);draw()")
    ev("saveRun()");s=json.loads(g.evaluate(f"localStorage.getItem('{RK}')"));check('the run is saved in the shape of build 52',sorted(s)==sorted(o) and sorted(s['P'])==sorted(o['P']),sorted(set(s)^set(o))+sorted(set(s['P'])^set(o['P'])))
    ev("showTitle()");g.click('[data-a=daily]');g.click('[data-a=daily-cont]');r=ev("[state,!!daily&&daily.day,floorN,P.coins,cur.en.length>2]");check('a Daily Flame of build 52 goes on',r==['play','2026-12-28',4,9,True],r)
    r=ev("""(()=>{let n=0;for(let f=4;f<=6;f++){for(const q of rooms.values()){cur=q;P.x=CX;P.y=CY;P.hp=P.maxHp=1e6;if(q.type==='normal'){if(!q.spawned){q.spawned=true;spawnRoom(q)}for(let i=0;i<10;i++)update(1/60);q.en=[];cur=q;state='play';update(1/60);for(const c of q.chests.filter(c=>c.mim)){const e=wakeMimic(c);kill(e)}n++}draw()}floorN++;genFloor()}return n})()""");check('and plays on without a fault',r>10,r);sv=json.loads(g.evaluate(f"localStorage.getItem('{SK}')"));check('the save keeps its name and its fields',set(sv)<=set(SAVE)|{'daily','flame','tutorial'},sorted(sv));g.context.close()
    # ---- F, both Shifts, not Q
    g,ev=open_();ev("begin(false)")
    for key in('KeyF','ShiftLeft','ShiftRight','KeyQ'):
        ev("__room(5,'bat');cur.en[0].wake=99");g.keyboard.down('KeyD');g.keyboard.press(key);r=ev("[flk.cd,flk.dx,state]");g.keyboard.up('KeyD');w=[0,0,'play'] if key=='KeyQ' else [3.5,1,'play'];check(key+(': nothing' if key=='KeyQ' else ': a flicker the way you walk'),r==w,r)
    ev("Save.set('tips',[])");t=ev("(flickTip(),banner.d)");h=ev('HOWTO()');ev("showTitle()");p=g.content();check('the words say F or Shift, everywhere',t=='Press F or Shift to dash through danger' and 'F or Shift' in h and 'F or Shift: flicker' in p and '(F or Shift, A on a gamepad' in p and not re.search(r'Shift or Q|KeyQ',p+h+open(ROOT+'/js/input.js').read()+open(ROOT+'/js/game.js',encoding='utf-8').read()+open(ROOT+'/README.md',encoding='utf-8').read()),t)
    N=['Tallow Rat','Wax Mimic','Draft','Glassback','Reflection','Squib','Cinder Toad','Black Taper','Ember Gulper'];check('How to play: a short sentence for each; the page names them too',all(f'<b>{n}</b>' in h and f'<b>{n}</b>' in p for n in N) and ev("Object.values(FOETIP).every(s=>s.length<70)"))
    check('build 53, players see v1.4 test',g.get_attribute('#version','data-build')=='53' and g.inner_text('#version')=='v1.4 test')
    s=open(ROOT+'/js/foes.js',encoding='utf-8').read();check('js/foes.js: no chance, no saves, no way out',not re.search(r'Math\.random|\brand\(|localStorage|fetch\(|https?:',s))
    r=ev("""(()=>{let n=0;begin(false);const o=Math.random;for(const k of %s){const e=__room(9,k);Object.assign(e,{lit:k==='squib'?1:0,dz:k==='gulper'?1:0,blow:k==='draft'?1:0,ba:0});e.shield=1;fires=[{x:300,y:300,r:30,t:2}];holes=[{x:T+13,y:150,a:-Math.PI/2,t:2}];cur.sconces=[];Math.random=()=>{n++;return .5};try{draw()}finally{Math.random=o}}return n})()"""%json.dumps(NEW));check('painting them, their fires and holes takes no chance numbers',r==0,r);g.context.close()
    for w,h,t in((844,390,True),(667,331,True),(390,760,True),(800,450,False),(1024,576,False)):
        g,ev=open_(w,h,touch=t);ev("begin(false);togglePause()");g.click('[data-a=howto]');g.wait_for_timeout(80);r=ev("""(()=>{const L=[...ov.querySelectorAll('.foes li')],W=ov.getBoundingClientRect();return [L.length,Math.min(...L.map(l=>parseFloat(getComputedStyle(l).fontSize))),L.every(l=>{const r=l.getBoundingClientRect();return r.left>=W.left-12&&r.right<=W.right+1}),ov.scrollWidth<=ov.clientWidth+1]})()""");g.locator('[data-a=pauseback]').scroll_into_view_if_needed();b=g.locator('[data-a=pauseback]').bounding_box();check(f'How to play {w}x{h}: all nine readable, Back in reach',r[0]==9 and r[1]>=11 and r[2] and r[3] and b['y']+b['height']<=h+1,[r,b]);g.context.close()

if __name__=='__main__':
    with ThreadPoolExecutor(3) as ex:list(ex.map(group,[one,crypt,mimic,words]))
    print(*bad,sep='',end='');print(len(ok),'passed,',len(bad),'failed');sys.exit(1 if bad else 0)
