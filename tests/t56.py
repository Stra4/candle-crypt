# Build 56 (v1.4 on itch): players come from build 47. Everything build 47 saved opens and goes on. t56_save47.json was made by build 47 itself.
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


F47=json.load(open(ROOT+'/tests/t56_save47.json'))
# what a run holds, as far as the player can tell. A fight is saved as a closed room, so the enemies are not in it
SAME=['ci','floorN','runT','taken','coinLeft','cur']
def same_run(a,b):
    # the page may have drawn a frame or two before the test stops the clock
    near=lambda x,y:x==y or (isinstance(x,(int,float)) and isinstance(y,(int,float)) and abs(x-y)<.2)
    d=[k for k in SAME if not(near if k=='runT' else lambda x,y:x==y)(a.get(k),b.get(k))]+['P.'+k for k in a['P'] if k not in('x','y','inv') and not(near if k in('cd','boom','flare') else lambda x,y:x==y)(a['P'][k],b['P'].get(k))]
    ra={(r['x'],r['y']):r for r in a['rooms']};rb={(r['x'],r['y']):r for r in b['rooms']}
    if set(ra)!=set(rb):return d+['rooms']
    return d+[f'{k} {f}' for k in ra for f in('type','doors','lk','hid','visited','rocks','lava','spikes','pick','items','shop') if ra[k].get(f)!=rb[k].get(f) and not(f'{k[0]},{k[1]}'==a['cur'] and f=='pick')]
def players47(open_):
    old=F47[SK];g,ev=open_(save=old,run=F47[RK],daily=F47[DK])
    check('players see v1.4, build 56 or later',g.inner_text('#version')=='v1.4' and int(g.get_attribute('#version','data-build'))>=56,g.inner_text('#version'))
    rec=lambda:json.loads(g.evaluate(f"localStorage.getItem('{SK}')"))
    check('opening the game changes nothing in the record',rec()==old,rec())
    r=ev("[best,+Save.get('wins'),+Save.get('bestTime'),CHARS[ci].id,Save.getSetting('muted'),flameId,Ach.count(),CHARS.map(c=>Ach.heroOpen(c.id))]")
    check('records, hero, flame, sound, achievements and heroes are there',r==[10,2,1104,'lantern',True,'blue',11,[True]*5],r)
    check('the sound button still says off','off' in g.inner_text('#snd').lower(),g.inner_text('#snd'));check('Continue is offered',g.locator('[data-a=continue]').is_visible())
    g.click('[data-a=achs]');check('the achievements screen shows 11 of 26',bool(re.search(r'11\s*(/|of)\s*26',g.inner_text('#ov'))),g.inner_text('#ov')[:120]);ev("showTitle()")
    g.click('[data-a=continue]');ev("saveRun()");n=json.loads(g.evaluate(f"localStorage.getItem('{RK}')"));d=same_run(F47[RK],n)
    check('Continue: the run of build 47, whole',ev("state")=='play' and not d,d)
    r=ev("(()=>{P.maxHp=P.hp=1e3;__run(4);draw();togglePause();togglePause();while(floorN<10){nextFloor();__run(.5);draw()}win();return [state,Save.get('wins')]})()");check('and it can be won',r[1]==3,r)
    a=rec();check('nothing was lost after the win',a['bestFloor']==10 and a['bestTime']<=1104 and a['settings']==old['settings'] and a['flame']=='blue' and a['daily']==old['daily'] and set(old['ach']['got'])<=set(a['ach']['got']) and all(a['ach']['stats'].get(k,0)>=v for k,v in old['ach']['stats'].items()),a)
    ev("showTitle()");g.click('[data-a=daily]');check('the Daily Flame still waits',g.locator('[data-a=daily-cont]').is_visible());g.click('[data-a=daily-cont]');ev("saveRun()")
    n=json.loads(g.evaluate(f"localStorage.getItem('{DK}')"));d=same_run(F47[DK],n);check('Daily Flame: the run of build 47, whole',ev("state")=='play' and n['day']=='2026-12-28' and not d,d)
    ev("P.maxHp=P.hp=1e3;__run(4);draw();nextFloor();__run(1);draw()");check('and it goes down a floor',ev("[state,floorN,!!daily]")==['play',4,True]);g.context.close()
    # the save code of build 47, pasted into an empty game
    body=__import__('base64').urlsafe_b64encode(json.dumps(old,separators=(',',':')).encode()).decode().rstrip('=');h=0x811c9dc5
    for ch in body:h=((h^ord(ch))*0x01000193)&0xffffffff
    g,ev=open_();r=ev("Save.parseCode(%s)"%json.dumps('CC1-'+body+'-%06x'%(h&0xffffff)));check('a save code of build 47 is read whole',r==old);g.context.close()

if __name__=='__main__':
    group(players47);print(len(ok),'passed,',len(bad),'failed');sys.exit(1 if bad else 0)
