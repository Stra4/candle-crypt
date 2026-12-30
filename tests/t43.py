# Build 43: touch devices that cannot put a page in full screen (iPhone)
# - no full screen buttons; Play fills the visible part of the browser, follows its bars, stays out of the notch
# - "Turn your phone sideways": rotation hint, "Back", no mention of full screen; the game waits behind it
# - page and iframe, landscape and portrait; Android, iPad and desktop are as before
import sys, json, os, threading, functools, http.server, urllib.request, tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off';SHOTS=os.environ.get('SHOTS')
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+"window.__ev=s=>eval(s);"+body[i:],content_type='application/javascript')
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
par=tempfile.mkdtemp(prefix='cc43-');VP='<meta name="viewport" content="width=device-width,initial-scale=1">'
open(par+'/fill.html','w').write(f'<!DOCTYPE html>{VP}<body style="margin:0"><iframe id="f" src="{GAME}" style="position:fixed;inset:0;width:100%;height:100%;border:0" allow="fullscreen" allowfullscreen></iframe></body>')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8795),functools.partial(http.server.SimpleHTTPRequestHandler,directory=par))
threading.Thread(target=srv.serve_forever,daemon=True).start();PARENT='http://127.0.0.1:8795/fill.html'
IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
IPAD='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
ANDROID='Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
NOAPI="for(const k of ['requestFullscreen','webkitRequestFullscreen','webkitRequestFullScreen'])delete Element.prototype[k];for(const k of ['fullscreenEnabled','webkitFullscreenEnabled','fullscreenElement','webkitFullscreenElement','exitFullscreen','webkitExitFullscreen'])delete Document.prototype[k];"
WEBKIT="{const r=Element.prototype.requestFullscreen;"+NOAPI+"Element.prototype.webkitRequestFullscreen=function(){window.__wk=1};Object.defineProperty(Document.prototype,'webkitFullscreenEnabled',{get:()=>true,configurable:true})}"
M="""(()=>{const R=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)},$=s=>document.querySelector(s),c=cv.getBoundingClientRect();
 return {cls:document.body.className,w:innerWidth,h:innerHeight,cv:R(cv),L:[c.left+95,c.top+VH-95],R:[c.left+VW-95,c.top+VH-95],flare:R($('#bombF')),pause:R($('#pz2')),
  hud:[c.left+OX,c.top+OY,c.left+OX+W*S,c.top+OY+H*S].map(Math.round),state,px:[cv.width/dpr,cv.height/dpr].map(Math.round)}})()"""
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def open_(ua,w,h,frame=False,init=None,touch=True):
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch,device_scale_factor=2 if SHOTS else 1,**({'user_agent':ua} if ua else {}))
        c.route('**/js/game.js',patch)
        if init:c.add_init_script(init)
        pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(PARENT if frame else GAME);pg.wait_for_timeout(500)
        F=[x for x in pg.frames if x.url==GAME][0];F.wait_for_selector('#ov [data-a=start]');return pg,F,(lambda s:F.evaluate(f"__ev({json.dumps(s)})"))
    shot=lambda pg,n:pg.screenshot(path=f'{SHOTS}/b43-{n}.png') if SHOTS else None
    save0="JSON.stringify(Object.keys(localStorage).sort())"
    for fr in (False,True):
        wh='iframe' if fr else 'page'
        # --- landscape
        for w,h in [(844,390),(740,360),(640,360)]:
            n=f'{w}x{h} {wh}';pa,Fa,ea=open_(ANDROID,w,h,fr);Fa.locator('[data-a=start]').tap();pa.wait_for_timeout(250);A=ea(M);pa.context.close()
            pg,F,ev=open_(IPHONE,w,h,fr,NOAPI)
            check(f'{n}: only Play, no full screen buttons',F.locator('[data-a=start]').is_visible() and F.locator('[data-a=fsplay]').is_hidden() and F.locator('#fsb').is_hidden())
            if not fr and w==844:shot(pg,'title')
            F.locator('[data-a=start]').tap();pg.wait_for_timeout(300);m=ev(M)
            check(f'{n}: Play fills the window',m['state']=='play' and m['cv']==[0,0,w,h] and ' fs' in ' '+m['cls'],str(m['cv']))
            check(f'{n}: controls exactly where Android has them',all(m[k]==A[k] for k in('L','R','flare','pause','hud')),str([m['flare'],A['flare']]))
            check(f'{n}: no Exit full screen button, Pause is there',F.locator('#fsx').is_hidden() and F.locator('#pz2').is_visible())
            if not fr and w==844:shot(pg,'play')
            # the browser's bars come and go
            for hh in (h-50,h):
                pg.set_viewport_size({'width':w,'height':hh});pg.wait_for_timeout(200);m=ev(M)
                check(f'{n}: follows the bars, height {hh}',m['cv']==[0,0,w,hh] and m['px']==[w,hh] and m['L'][1]==m['R'][1]==hh-95 and m['flare'][3]<m['R'][1] and m['flare'][1]>=0,str([m['cv'],m['flare']]))
            pg.context.close()
        # --- portrait
        pg,F,ev=open_(IPHONE,390,760,fr,NOAPI);n=f'portrait {wh}'
        check(f'{n}: only Play on the title',F.locator('[data-a=start]').is_visible() and F.locator('[data-a=fsplay]').is_hidden() and F.locator('#fsb').is_hidden())
        F.locator('[data-a=start]').tap();pg.wait_for_timeout(300);t=F.locator('.rot').inner_text()
        check(f'{n}: turn your phone, with the rotation hint',F.locator('.rot').is_visible() and 'Turn your phone sideways' in t and 'Not turning? Unlock rotation in Control Center.' in t and F.locator('#fsx2').inner_text()=='Back',repr(t))
        check(f'{n}: no mention of full screen',not 'full screen' in t.lower())
        if not fr:shot(pg,'turn')
        ev("P.inv=0;window.__r=runT");pg.wait_for_timeout(400);check(f'{n}: the game waits behind it',ev("runT===__r&&state==='play'"))
        pg.set_viewport_size({'width':760,'height':340});pg.wait_for_timeout(400);m=ev(M)
        check(f'{n}: turned: straight into the game',m['cv']==[0,0,760,340] and F.locator('.rot').is_hidden() and ev("runT>__r&&state==='play'"),str(m['cv']))
        pg.set_viewport_size({'width':390,'height':760});pg.wait_for_timeout(200);ev("window.__r=runT");pg.wait_for_timeout(300)
        check(f'{n}: turned upright in a run: it waits again',ev("runT===__r") and F.locator('.rot').is_visible())
        F.locator('#fsx2').tap();pg.wait_for_timeout(200)
        check(f'{n}: Back leads to the paused game, playable upright',F.locator('.rot').is_hidden() and ev("state")=='pause' and F.locator('[data-a=resume]').is_visible())
        F.locator('[data-a=resume]').tap();ev("window.__r=runT");pg.wait_for_timeout(300);check(f'{n}: and it plays upright',ev("runT>__r&&state==='play'") and F.locator('#padR').is_visible())
        ev("togglePause()");F.locator('[data-a=quit]').tap();pg.wait_for_timeout(200)
        check(f'{n}: Save & quit shows the title, still without full screen buttons',F.locator('[data-a=start]').is_visible() and F.locator('[data-a=fsplay]').is_hidden() and F.locator('.rot').is_hidden())
        F.locator('[data-a=continue]').tap();pg.wait_for_timeout(200);check(f'{n}: Continue fills the window the same way',F.locator('.rot').is_visible() and ev('state')=='play')
        ks=json.loads(F.evaluate(save0));check(f'{n}: same save keys',set(ks)<= {'candlecrypt.save.v1','candlecrypt.run.v1'} and 'candlecrypt.save.v1' in ks,str(ks));pg.context.close()
    # --- notch and home bar
    for l,r in ((59,59),(59,0),(0,59)):
        pg,F,ev=open_(IPHONE,852,393,False,NOAPI);cd=pg.context.new_cdp_session(pg)
        cd.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':0,'left':l,'right':r,'bottom':21}});F.locator('[data-a=start]').tap();pg.wait_for_timeout(350);m=ev(M);z=[l,0,852-r,372]
        inside=lambda q:q[0]>=z[0] and q[1]>=z[1] and q[2]<=z[2] and q[3]<=z[3]
        check(f'notch {l}/{r}: game, HUD, Pause and flare inside the safe area',m['cv']==z and inside(m['hud']) and inside(m['pause']) and inside(m['flare']),str([m['cv'],m['pause'],m['flare']]))
        check(f'notch {l}/{r}: flare still centred above Sparks',abs((m['flare'][0]+m['flare'][2])/2-m['R'][0])<=1 and m['flare'][3]<m['R'][1]);pg.context.close()
    # --- everything else is as before
    for name,ua,w,h,init,touch in [('Android landscape',ANDROID,844,390,None,True),('Android portrait',ANDROID,390,760,None,True),('iPad (webkit full screen)',IPAD,1180,820,WEBKIT,True),('desktop',None,1280,900,None,False),('desktop without full screen',None,1280,900,NOAPI,False)]:
        pg,F,ev=open_(ua,w,h,False,init,touch)
        check(f'{name}: both buttons, old texts',F.locator('[data-a=fsplay]').is_visible() and F.evaluate("document.getElementById('fsb').hidden")==False and 'nofs' not in F.evaluate("document.body.className") and F.locator('#fsx2').text_content()=='Exit full screen' and F.locator('.rot p').text_content()=='Full screen plays in landscape for a bigger view.')
        F.locator('[data-a=start]').click();pg.wait_for_timeout(200);check(f'{name}: Play does not ask for full screen',ev("document.body.classList.contains('fs')")==False and ev('state')=='play' and ev("document.documentElement.style.getPropertyValue('--vvh')")=='')
        ev("togglePause();showTitle()");check(f'{name}: with Continue there, no Play full screen',F.locator('[data-a=continue]').is_visible() and F.locator('[data-a=fsplay]').count()==0)
        ev("Save.clearRun();showTitle()");F.locator('[data-a=fsplay]').click();pg.wait_for_timeout(400)
        want="window.__wk===1" if init==WEBKIT else "!!document.fullscreenElement" if not init else "true"
        check(f'{name}: Play full screen works as before',ev(want) and ev("document.body.classList.contains('fs')"))
        if name=='Android portrait':
            ev("window.__r=runT");check('Android portrait: the same turn screen',F.locator('.rot').is_visible() and F.locator('#fsx2').inner_text()=='Exit full screen')
        pg.context.close()
    # iframe that forbids full screen on Android: useless buttons go, no iPhone-only advice
    pg,F,ev=open_(ANDROID,390,760,False,"Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>false});Object.defineProperty(Document.prototype,'webkitFullscreenEnabled',{get:()=>false});")
    F.locator('[data-a=start]').tap();pg.wait_for_timeout(200);t=F.locator('.rot').inner_text();check('Android without full screen: no Control Center advice','Control Center' not in t and 'full screen' not in t.lower() and F.locator('.rot').is_visible(),repr(t));pg.context.close()
    pg,F,ev=open_(None,900,700,touch=False);check('build number 43 or later, players see only the version',int(F.get_attribute('#version','data-build'))>=43 and F.text_content('#version').startswith('v1.'));pg.context.close()
    check('no page errors',not errs,str(errs[:3]));b.close()
srv.shutdown();print(f'{len(ok)} passed, {len(bad)} failed');sys.exit(1 if bad else 0)
