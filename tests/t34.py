# Build 34: the Snuffer's stolen light bursts out (warm boom, sparks, hit-stop).
import sys, json, urllib.request
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
EXTRA="window.__ev=s=>eval(s);"
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':800})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("window.requestAnimationFrame=()=>0;try{localStorage.clear()}catch(e){}")
    pg.route('**/js/game.js',patch)
    pg.goto(BASE+'?ads=off');pg.wait_for_timeout(500)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    import re as _re;check('build number in the page',bool(_re.search(r'data-build="\d+"',pg.content())))
    ev("__k.start()");ev("__k.setFloor(3)")
    ev("(()=>{const r=[...__k.s.rooms.values()].find(r=>r.type==='normal');r.en.length=0;r.spawned=true;__k.setCur(r);__k.setP({x:300,y:220})})()")
    ev("(()=>{const e=mk('snuffer',420,200);e.wake=0;cur.en.push(e);window.__s=e;const b=mk('bat',200,300);b.wake=0;cur.en.push(b);window.__b=b})()")
    s0=ev("Ach.stat('snuffers')");p0=ev("parts.length")
    ev("kill(__s)")
    check('snuffer dead',ev("__s.dead")==1)
    check('warm burst',ev("booms.length===1&&booms[0].warm===1&&booms[0].R===80"),ev("JSON.stringify(booms)"))
    check('sparks and embers',ev("parts.length")-p0>=40,ev("parts.length")-p0)
    check('hit-stop set',abs(ev("hitStop")-0.1)<1e-9,ev("hitStop"))
    check('counts for Snuff Said',ev("Ach.stat('snuffers')")==s0+1)
    check('coin dropped',ev("cur.pick.some(k=>k.k==='coin'&&Math.abs(k.x-__s.x)<1)"))
    r0=ev("runT");bx=ev("[__b.x,__b.y,__b.t||0]");l0=ev("booms[0].l")
    ev("update(1/30)")
    check('world holds during hit-stop',ev("runT")==r0 and ev("[__b.x,__b.y,__b.t||0]")==bx and ev("booms[0].l")==l0,(ev("runT"),r0))
    ev("draw()");pg.screenshot(path='/tmp/t34_burst.png')
    ev("update(1/30)");ev("update(1/30)");check('3 frames frozen (0.1 s)',ev('runT')==r0);ev("update(1/30)")
    check("world moves again",ev("runT")>r0 and ev("hitStop")==0,(ev("runT"),ev("hitStop")))
    check('boom fades as usual',ev("booms.length===0||booms[0].l<0.35"))
    # an ordinary kill does not freeze, and the flare's flash stays white
    ev("booms.length=0;hitStop=0");ev("kill(__b)")
    check('ordinary kill: no hit-stop',ev("hitStop")==0 and ev("booms.length")==0)
    ev("(()=>{const b={x:360,y:216};explode(b)})()")
    check('flare flash stays white',ev("booms.length===1&&!booms[0].warm"))
    ev("draw()")
    # a new run clears a pending hit-stop
    ev("hitStop=3;start()");check('new run clears hit-stop',ev("hitStop")==0)
    check('no page errors',not errs,errs[:2])
    print('PASSED',len(ok),'FAILED',len(bad),bad);b.close()
