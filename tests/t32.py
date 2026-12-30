import sys, json, math, urllib.request
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
EXTRA="window.__ev=s=>eval(s);"
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
PAD="""window.__pad={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),connected:true,id:'Fake pad',index:0,mapping:'standard',
 vibrationActuator:{playEffect:()=>{window.__rumbles=(window.__rumbles||0)+1;return Promise.resolve('complete')}}};
navigator.getGamepads=()=>[window.__pad];try{__fresh()}catch(e){}"""
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(PAD);pg.route('**/js/game.js',patch)
    pg.goto(BASE+'?ads=off');pg.wait_for_timeout(700)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    def btn(j,v=True):pg.evaluate(f"__pad.buttons[{j}]={{pressed:{str(v).lower()},value:{1 if v else 0}}}")
    def tap(j,ms=80):btn(j,True);pg.wait_for_timeout(ms);btn(j,False);pg.wait_for_timeout(ms)
    def axes(a):pg.evaluate(f"__pad.axes={json.dumps(a)}")
    check('pad line on title',pg.locator('.ov .padk').is_visible())
    tap(0);pg.wait_for_timeout(300);check('A starts the game',ev('state')=='play')
    check('pad on',ev('Input.padOn'))
    x0=ev('P.x');axes([1,0,0,0]);pg.wait_for_timeout(500);axes([0,0,0,0]);pg.wait_for_timeout(100)
    check('left stick moves',ev('P.x')>x0+40,f"{x0}->{ev('P.x')}")
    axes([0,0,-1,0]);pg.wait_for_timeout(350);v=ev('tears.length?tears[tears.length-1].vx:0');axes([0,0,0,0])
    check('right stick throws left',v<-100,str(v))
    pg.screenshot(path='/tmp/t32_pad.png',clip=pg.locator('#cv').bounding_box())
    pg.wait_for_timeout(900);ev('P.flareCd=0');tap(7);pg.wait_for_timeout(60);check('RT throws a flare',ev('P.flareCd>0'))
    pg.wait_for_timeout(1300);check('flash leaves a burning flare',ev('glows.length')==1,str(ev('glows.length')))
    g=ev('[glows[0].x,glows[0].y]');check('burning flare lights its spot',ev(f'lightAt({g[0]+40},{g[1]})'))
    pg.screenshot(path='/tmp/t32_glow.png',clip=pg.locator('#cv').bounding_box())
    # a Shade next to the burning flare can be hurt
    ev(f"(()=>{{const e=mk('ghost',{g[0]+30},{g[1]});e.wake=0;e.app=0;cur.en.push(e);window.__gh=e}})()")
    h0=ev('__gh.hp');ev('damage(__gh,2)');check('Shade hurt in flare light',ev('__gh.hp')<h0,f"{h0}->{ev('__gh.hp')}")
    pg.wait_for_timeout(2300);check('flare burns out',ev('glows.length')==0)
    ev('window.__rumbles=0');ev('__k.hit()');pg.wait_for_timeout(50);check('hit rumbles the pad',ev('window.__rumbles')>0)
    # pause menu with the pad
    pg.wait_for_timeout(1100);tap(9);pg.wait_for_timeout(150);check('Start pauses',ev('state')=='pause')
    check('Resume marked on open',pg.evaluate("document.querySelector('#ov .padfocus')?.dataset.a")=='resume')
    for i in range(7 if pg.locator('#ov [data-a=fs]').is_visible() else 6):tap(13,60)   # build 51: a Full screen button among them
    f=pg.evaluate("document.querySelector('#ov .padfocus')?.dataset.a");check('D-pad reaches Credits',f=='credits',str(f))
    tap(0);pg.wait_for_timeout(150);check('A opens Credits',pg.locator('#ov h2').inner_text().lower()=='credits')
    tap(1);pg.wait_for_timeout(150);check('B back to pause','Paused' in pg.locator('#ov').inner_text())
    tap(1);pg.wait_for_timeout(150);check('B resumes',ev('state')=='play')
    # mouse takes over, right stick gives it back
    box=pg.locator('#cv').bounding_box();pg.mouse.move(box['x']+300,box['y']+200);pg.mouse.move(box['x']+400,box['y']+260,steps=6);pg.wait_for_timeout(100)
    check('mouse takes over',ev('Input.mouse.on') and not ev('Input.padOn'))
    axes([0,0,0.9,0]);pg.wait_for_timeout(200);axes([0,0,0,0]);check('right stick turns mouse off',not ev('Input.mouse.on') and ev('Input.padOn'))
    # controller drops out: pause
    pg.evaluate("window.dispatchEvent(new Event('gamepaddisconnected'))");pg.wait_for_timeout(150);check('disconnect pauses',ev('state')=='pause')
    check('no page errors',not errs,str(errs[:3]))
    b.close()
print('PASSED',len(ok),'FAILED',len(bad),bad)
