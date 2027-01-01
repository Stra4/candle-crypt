# Build 55: one number. The Watcher comes less often on floors 5 and 6, and as before everywhere else.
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


def watcher(open_):
    g,ev=open_();ev("begin(false)")
    r=ev("ROSTER.map(L=>L.filter(q=>q[0]==='eye'))");check('Watcher: 1.2 on floors 5 and 6, the rest as before',r==[[],[['eye',1,4]],[['eye',1.2]],[['eye',1]],[]],r)
    r=ev("""(()=>{const O={};for(let f=1;f<=10;f++){floorN=f;CB=biome();P.x=CX;P.y=CY;let n=0,m=0;const N=[];for(let i=0;i<10000;i++)if(pickFoe([])==='eye')n++;for(let i=0;i<200;i++){const q={x:0,y:0,type:'normal',rocks:[],lava:[],spikes:[],sconces:[],en:[]};fill(q);N.push(q.en.length);m=Math.max(m,q.en.filter(e=>e.type==='eye').length)}O[f]=[n/10000,m,Math.min(...N),Math.max(...N)]}return O})()""")
    want={4:1/10.8,5:1.2/7.6,6:1.2/8.6,7:1/9.8,8:1/9.8};check('how often: as the weights say',all(abs(r[str(f)][0]-want.get(f,0))<.02 for f in range(1,11)),{f:r[f][0] for f in r})
    check('two in a room at the most, and as many enemies as before',all(r[str(f)][1]<=2 and r[str(f)][2:]==[3+min(f-1,5),4+min(f-1,5)] for f in range(1,11)),r)
    check('build 55 or later, players see v1.4 test',int(g.get_attribute('#version','data-build'))>=55 and g.inner_text('#version')=='v1.4 test');g.context.close()

if __name__=='__main__':
    group(watcher);print(len(ok),'passed,',len(bad),'failed');sys.exit(1 if bad else 0)
