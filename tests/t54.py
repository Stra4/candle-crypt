# Build 54: only numbers. Fewer Cold Wisps and Ember Gulpers, a calmer Reflection from floor 6; everyone else as in build 53, and its saves go on.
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


def numbers(open_):
    g,ev=open_();ev("begin(false)")
    L=ev("[ROSTER,ONLY]")
    check('the lists: only the three that were asked for have changed (and the Watcher of build 55)',L==[[[['bat',3],['slime',3],['spider',2],['skull',2],['rat',2],['ghost',2,2]],
      [['draft',2.4],['rat',1.4],['charger',2],['spider',2],['ghost',1],['slime',1],['gloom',1],['eye',1,4]],
      [['wisp',1.4],['glass',2],['eye',1.2],['mirror',1,6],['ghost',1],['bat',1],['skull',1]],
      [['squib',2],['toad',2],['charger',1.4],['spider',1.4],['gloom',1],['eye',1],['rat',1]],
      [['gulper',1.4],['taper',1.2],['toad',1],['wisp',1.2],['ghost',1.2],['squib',1],['draft',1],['charger',1]]],{'mirror':1,'taper':1,'wisp':1,'draft':2,'gulper':1,'glass':3,'eye':2,'gloom':2}],L)
    r=ev("""(()=>{const O={};for(let f=1;f<=10;f++){const m={},first={},N=[];for(let i=0;i<400;i++){floorN=f;CB=biome();P.x=CX;P.y=CY;const q={x:0,y:0,type:'normal',rocks:[],lava:[],spikes:[],sconces:[],en:[]};fill(q);N.push(q.en.length);const h={};for(const e of q.en)h[e.type]=(h[e.type]||0)+1;for(const k in h)m[k]=Math.max(m[k]||0,h[k])}for(let i=0;i<8000;i++){const k=pickFoe([]);first[k]=(first[k]||0)+1/8000}O[f]=[m,first,Math.min(...N),Math.max(...N)]}return O})()""")
    check('as many enemies in a room as before',all(r[str(f)][2:]==[3+min(f-1,5),4+min(f-1,5)] for f in range(1,11)),{f:r[f][2:] for f in r})
    check('one Cold Wisp, one Ember Gulper, one Reflection in a room at the most',all(r[f][0].get(k,0)<=1 for f in r for k in('wisp','gulper','mirror')) and all(r[f][0].get('wisp')==1 for f in('5','6','9','10')) and all(r[f][0].get('gulper')==1 for f in('9','10')),{f:r[f][0] for f in r})
    check('Reflection from floor 6, not on 5','mirror' not in r['5'][1] and 'mirror' not in r['5'][0] and r['6'][0].get('mirror')==1)
    want={('5','wisp'):1.4/7.6,('6','wisp'):1.4/8.6,('6','mirror'):1/8.6,('9','gulper'):1.4/9,('9','wisp'):1.2/9,('5','glass'):2/7.6};check('how often: as the weights say',all(abs(r[f][1][k]-w)<.02 for (f,k),w in want.items()),{f'{f} {k}':[round(r[f][1][k],3),round(w,3)] for (f,k),w in want.items()})
    # ---- the Reflection throws less often, for every hero
    r=ev("""CHARS.map(h=>{const e=__room(6,'mirror');P=newPlayer(h);P.x=CX+150;P.y=CY+90;P.hp=P.maxHp=1e6;__run(1.5);const o=shoot,T=[];shoot=()=>T.push(now);try{for(let i=0;i<60*12;i++){P.ax=1;P.ay=0;shotT=.12;now+=1/60;update(1/60)}}finally{shoot=o}const G=T.slice(1).map((t,i)=>t-T[i]);return [h.id,P.rate,T.length,Math.min(...G)]})""")
    check('Reflection: at least 0.9 seconds between two sparks, 2.2 times your own pace if that is longer',all(n>2 and max(.9,q*2.2)-.001<=m<max(.9,q*2.2)+.04 for _,q,n,m in r),r)
    r=ev("""(()=>{__room(6,'mirror');P.rate=.05;P.x=CX+150;P.y=CY+90;P.hp=P.maxHp=1e6;const o=shoot,T=[];shoot=()=>T.push(now);try{for(let i=0;i<600;i++){P.ax=1;P.ay=0;shotT=.12;now+=1/60;update(1/60)}}finally{shoot=o}return Math.min(...T.slice(1).map((t,i)=>t-T[i]))})()""");check('however fast you throw, never under 0.9',.899<=r<.94,r)
    # ---- the Gulper
    r=ev("""(()=>{const O={},e=__room(9,'gulper');e.spd=0;e.hp=e.mhp=500;P.hp=P.maxHp=1e6;P.x=CX+200;for(let i=0;i<6;i++){__spark(e);__run(1/60)}const o=shoot,A=[];shoot=(x,y,a)=>A.push(a);let t=0;try{while(!(e.dz>0)&&t<3){__run(1/60);t+=1/60}let z=0;O.a=A.slice();while(e.dz>0&&z<5){__run(1/60);z+=1/60}O.z=z}finally{shoot=o}return O})()""")
    check('Gulper: 8 sparks, evenly around',len(r['a'])==8 and all(abs(b-a-0.7853982)<1e-6 for a,b in zip(r['a'],r['a'][1:])),r);check('Gulper: dizzy for 2.4 seconds',2.35<r['z']<2.45,r['z'])
    r=ev("""(()=>{floorN=5;const q=k=>{const e=mk(k,0,0);return [e.r,Math.round(e.hp/2.4*10)/10,e.spd||0]};return [q('wisp'),q('mirror'),q('gulper')]})()""");check('health, size and pace of the three have not moved',r==[[11,5,0],[12,8,0],[15,12,51]],r)
    t=g.content();check('the page: Reflection from floor 6','<b>Reflection</b> from floor 6' in t);check('build 54 or later, players see v1.4 test',int(g.get_attribute('#version','data-build'))>=54 and g.inner_text('#version')=='v1.4 test');g.context.close()

def saves(open_):
    F=json.load(open(ROOT+'/tests/t54_run53.json'));g,ev=open_(run=F['run'],daily=F['daily'])
    COUNT="['wisp','gulper','mirror'].every(k=>cur.en.filter(e=>e.type===k).length<=1)"
    g.click('[data-a=continue]');r=ev("[state,floorN,P.hp,P.coins,Math.round(runT),cur.en.length>=7,%s,cur.en.some(e=>e.type==='mirror')]"%COUNT);check('Continue opens a run of build 53, and its fight follows the new numbers',r==['play',5,3,9,222,True,True,False],r);ev("P.hp=P.maxHp=1e6;__run(2);draw();P.hp=P.maxHp=6;saveRun()")
    s=json.loads(g.evaluate(f"localStorage.getItem('{RK}')"));check('the run is saved in the shape of build 53',sorted(s)==sorted(F['run']) and sorted(s['P'])==sorted(F['run']['P']))
    ev("showTitle()");g.click('[data-a=daily]');g.click('[data-a=daily-cont]');r=ev("[state,!!daily&&daily.day,floorN,P.coins,cur.en.length>=7,%s]"%COUNT);check('a Daily Flame of build 53 goes on',r==['play','2026-12-28',9,9,True,True],r);ev("P.hp=P.maxHp=1e6;__run(2);draw();floorN++;genFloor();draw()")
    sv=json.loads(g.evaluate(f"localStorage.getItem('{SK}')"));check('the save keeps its name and its fields',set(sv)<=set(SAVE)|{'daily','flame','tutorial'},sorted(sv));g.context.close()
    DAY="(()=>{startDaily();const O=[];for(let f=1;f<=10;f++){const L=[...rooms.values()];if(REV)L.reverse();const o={};for(const q of L){if(q.type!=='normal')continue;cur=q;P.x=CX;P.y=CY;q.spawned=true;spawnRoom(q);o[roomKey(q)]=q.en.map(e=>[e.type,!!e.champ])}O.push(o);floorN++;genFloor()}daily=null;return O})()"
    g,ev=open_();a=ev(DAY.replace('REV','false'));g.context.close();g,ev=open_();b=ev(DAY.replace('REV','true'));g.context.close()
    check('Daily Flame: the same for two players',a==b and len(a)==10);n=[[sum(e[0]==k for e in R) for R in f.values()] for f in a for k in('wisp','gulper','mirror')];check('and the new limits hold there too',all(x<=1 for l in n for x in l) and sum(map(sum,n))>3,n)

if __name__=='__main__':
    with ThreadPoolExecutor(2) as ex:list(ex.map(group,[numbers,saves]))
    print(*bad,sep='',end='');print(len(ok),'passed,',len(bad),'failed');sys.exit(1 if bad else 0)
