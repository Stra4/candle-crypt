# Build 42: in-app browsers (Instagram, Messenger, Facebook, TikTok, WebView) and automatic quality
# - detection by user agent; nothing changes in a normal browser
# - the "open in your browser" box: title only, Android link / iPhone instruction, 1.5 s fallback, copy, dismiss, fits with Play in view
# - slow frames lower the canvas resolution 2 > 1.5 > 1 > 0.75, one step per 2 s, never up; fast frames change nothing
import sys, json, os, urllib.request, http.server, threading, functools, tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off'
SHOTS=os.environ.get('SHOTS')
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+"window.__ev=s=>eval(s);"+body[i:],content_type='application/javascript')
AND='Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36'
IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
CHROME='Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
UAS={ # name: (user agent, in-app, android)
 'Instagram Android':(AND+' Instagram 360.0.0.30.108 Android (34/14; 480dpi; 1080x2340; samsung; SM-S911B; en_US)',1,1),
 'Instagram iPhone':(IOS+' Mobile/22B83 Instagram 360.0.0.30.108 (iPhone15,2; iOS 18_1; en_US; scale=3.00; 1179x2556)',1,0),
 'Messenger Android':(AND+' [FB_IAB/Orca-Android;FBAV/485.0.0.66.109;]',1,1),
 'Messenger iPhone':(IOS+' Mobile/22B83 [FBAN/MessengerForiOS;FBAV/485.0.0.40.110;FBDV/iPhone15,2]',1,0),
 'Facebook Android':(AND+' [FB_IAB/FB4A;FBAV/492.0.0.66.77;]',1,1),
 'Facebook iPhone':(IOS+' Mobile/22B83 [FBAN/FBIOS;FBAV/492.0.0.50.103;FBDV/iPhone15,2]',1,0),
 'TikTok Android':(CHROME+' trill_360105 BytedanceWebview/d8a21c6 musical_ly_360105',1,1),
 'plain Android WebView':(AND,1,1),
 'Chrome Android':(CHROME,0,1),
 'Safari iPhone':(IOS+' Version/18.1 Mobile/15E148 Safari/604.1',0,0),
 'Chrome iPhone':(IOS+' CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',0,0),
 'Chrome desktop':('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',0,0)}
MSG='For smooth play, open this game in your browser.';HOW='Tap ••• and choose Open in browser'
INTENT='intent://zengrovegames.itch.io/candle-crypt#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'
RUN="""(()=>{const s=document.querySelector('#ov [data-a=start]');s.click()})()"""
# everything the player needs on the title is inside the window, nothing covers Play, nothing is cut off
FIT="""(()=>{const vis=e=>e&&e.offsetParent!==null||e&&getComputedStyle(e).position==='fixed',ov=document.getElementById('ov'),box=document.querySelector('.inapp');
 const top=e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return r.x>=-.5&&r.y>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&!!h&&(e===h||e.contains(h))};
 // build 49: upright the title fills the screen under the header and the box stands inside it, over the hall: it covers no hero, no word and no button
 const port=innerHeight>innerWidth,g=document.querySelector('.screen').getBoundingClientRect(),cont=!!ov.querySelector('.cont');
 const L=['[data-a=start]','[data-a=fsplay]','[data-a=continue]','[data-a=achs]'];
 const out=[];if(port){const q=box.getBoundingClientRect();if(q.y<g.y||q.bottom>g.bottom)out.push('box outside the title')}
 for(const s of [...L,'[data-a=ia-open]','[data-a=ia-copy]','[data-a=ia-off]']){const e=ov.querySelector(s);if(e&&!top(e))out.push(s)}
 const b=box.getBoundingClientRect();if(b.x<0||b.y<0||b.right>innerWidth||b.bottom>innerHeight)out.push('box');
 // Pause, the flare button or anything else must not lie over the box
 for(let i=1;i<20;i++)for(let j=1;j<6;j++){const h=document.elementFromPoint(b.x+b.width*i/20,b.y+b.height*j/6);if(!h||!box.contains(h)){out.push('something lies over the box');i=20;break}}
 for(const e of ov.querySelectorAll('h2,.hb,.arr,.card,.slot,.newh,.row .btn,.cont,.links')){if(e.offsetParent===null)continue;const r=e.getBoundingClientRect();if(!(r.right<=b.x||r.x>=b.right||r.bottom<=b.y+.5||r.y>=b.bottom-.5))out.push('overlap '+(e.className||e.tagName))}
 if(ov.scrollHeight>ov.clientHeight+1)out.push('scroll '+(ov.scrollHeight-ov.clientHeight));
 return out})()"""
# a parent page on another origin, like itch.io
par=tempfile.mkdtemp()
open(par+'/index.html','w').write('<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden}iframe{border:0;width:100%;height:100%;display:block}</style><iframe id="f" src="'+GAME+'" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8794),functools.partial(http.server.SimpleHTTPRequestHandler,directory=par))
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
threading.Thread(target=srv.serve_forever,daemon=True).start();PARENT='http://127.0.0.1:8794/'
# frames under the test's control: __frame(ms) runs one animation frame, ms after the previous one
CLOCK="""(()=>{let cb=[],T=1000;const R=[];window.requestAnimationFrame=f=>{cb.push(f);return cb.length};performance.now=()=>T;
 window.__frame=ms=>{T+=ms;const c=cb;cb=[];for(const f of c)f(T)};window.__frames=(ms,total)=>{for(let s=0;s<total;s+=ms)__frame(ms)}})()"""
SEED="(()=>{let a=1234;Math.random=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}})()"
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def page(ua=None,w=844,h=390,touch=True,dpr=1,init=(),url=GAME,hook=True):
        cx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=dpr,**({'user_agent':ua} if ua else {}))
        for s in init:cx.add_init_script(s)
        pg=cx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        if hook:cx.route('**/js/game.js',patch)
        pg.goto(url);pg.wait_for_timeout(250);return pg
    EV=lambda pg:(lambda s:pg.evaluate(f"__ev({json.dumps(s)})"))
    # --- detection, text and starting resolution, on a phone with 3 pixels per CSS pixel
    for n,(ua,inapp,android) in UAS.items():
        pg=page(ua,dpr=3);ev=EV(pg);has=pg.locator('.inapp').count()
        check(f'{n}: '+('message shown' if inapp else 'no message'),has==inapp)
        check(f'{n}: canvas starts at x{1 if inapp else 2}',ev('dpr')==(1 if inapp else 2) and ev('cv.width')==round(844*(1 if inapp else 2)))
        if inapp:
            check(f'{n}: text and buttons',MSG in pg.inner_text('.inapp') and pg.locator('[data-a=ia-copy]').inner_text()=='Copy link' and pg.locator('[data-a=ia-off]').inner_text()=='Play here anyway')
            a=pg.locator('[data-a=ia-open]')
            if android:check(f'{n}: real link to the browser',a.count()==1 and a.get_attribute('href')==INTENT and a.get_attribute('target')=='_top' and a.evaluate('e=>e.tagName')=='A' and not pg.is_visible('.iahow'))
            else:check(f'{n}: instruction, no dead button',a.count()==0 and pg.inner_text('.iahow')==HOW)
        pg.context.close()
    # --- it fits: portrait and landscape, page and iframe, with and without a run to continue
    for fr in (False,True):
        for w,h in [(390,844),(360,640),(412,915),(844,390),(740,360),(667,375),(640,360)]:
            for n in ('Instagram Android','Instagram iPhone'):
                pg=page(UAS[n][0],w,h,url=PARENT if fr else GAME,dpr=2 if SHOTS else 1);f=pg.frames[1] if fr else pg
                f.wait_for_selector('.inapp');r1=f.evaluate(FIT)
                f.evaluate("__ev(\"inappHint=true;document.querySelector('.iahow').hidden=false\")");r2=f.evaluate(FIT)
                if SHOTS and not fr:pg.screenshot(path=f"{SHOTS}/b42-{n.split()[1]}-{w}.png")
                f.evaluate(RUN);pg.wait_for_timeout(120);f.evaluate("__ev(\"togglePause();showTitle()\")");r3=f.evaluate(FIT) if f.query_selector('[data-a=continue]') else ['no Continue']
                check(f"fits {w}x{h} {'iframe' if fr else 'page'} {n}",not r1 and not r2 and not r3,str([r1,r2,r3]) if r1 or r2 or r3 else '');pg.context.close()
    # --- behaviour
    pg=page(UAS['Instagram Android'][0]);ev=EV(pg)
    check('Pause does not peek out from behind the box',not pg.is_visible('#pz2'))
    nav=[];pg.on('framenavigated',lambda f:nav.append(f.url))
    pg.wait_for_timeout(1800);check('no redirect on its own, no hint before a tap',not nav and not pg.is_visible('.iahow'))
    pg.evaluate("document.querySelector('[data-a=ia-open]').addEventListener('click',e=>e.preventDefault())")   # Chromium here has no app to open
    pg.tap('[data-a=ia-open]');pg.wait_for_timeout(900);h1=pg.is_visible('.iahow');pg.wait_for_timeout(900)
    check('still in view 1.5 s after the tap: the instruction appears',not h1 and pg.inner_text('.iahow')==HOW and pg.is_visible('[data-a=ia-open]'))
    pg.evaluate("document.execCommand=c=>{window.__cp=[c,document.activeElement.value];return true};Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('no'))},configurable:true})")
    pg.tap('[data-a=ia-copy]');pg.wait_for_timeout(100)
    check('Copy link works even when the clipboard is refused',pg.evaluate("__cp")==['copy','https://zengrovegames.itch.io/candle-crypt'] and pg.inner_text('[data-a=ia-copy]')=='Copied ✓')
    pg.tap('[data-a=start]');pg.wait_for_timeout(200);check('never during a run, and Pause is there',pg.locator('.inapp:visible').count()==0 and ev('state')=='play' and pg.is_visible('#pz2'))
    ev('togglePause()');check('not on the pause screen',pg.locator('.inapp').count()==0)
    ev('showTitle()');check('back on the title after a run',pg.is_visible('.inapp'))
    ev("show(ACHS('title'))");check('not on Achievements',pg.locator('.inapp').count()==0)
    ev('showTitle()');pg.tap('[data-a=ia-off]');check('Play here anyway closes it, the title stays',pg.locator('.inapp').count()==0 and pg.is_visible('[data-a=start]') and ev('state')=='title')
    ev('showTitle()');check('and it stays closed',pg.locator('.inapp').count()==0);pg.context.close()
    pg=page(UAS['Facebook Android'][0]);pg.evaluate("document.querySelector('[data-a=ia-open]').addEventListener('click',e=>e.preventDefault())")
    pg.tap('[data-a=ia-open]');pg.evaluate("Object.defineProperty(document,'hidden',{get:()=>window.__hid,configurable:true});__hid=true;document.dispatchEvent(new Event('visibilitychange'));__hid=false;document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_timeout(1800);check('the browser did open: no hint on return',not pg.is_visible('.iahow'));pg.context.close()
    # --- automatic quality, with exact frame times
    def play(init=(CLOCK,),**k):
        pg=page(CHROME,dpr=k.pop('dpr',2),init=init,**k);pg.evaluate("__frame(16)");pg.evaluate(RUN)
        EV(pg)("cur.en=[];P.inv=1e9");return pg,EV(pg)
    pg,ev=play();fr=lambda ms,t:pg.evaluate(f"__frames({ms},{t})")
    seq=[]
    fr(40,1900);seq.append(ev('dpr'));fr(40,1900);seq.append(ev('dpr'))
    check('slow frames: nothing in the first 2 s and until 2 more are measured',seq==[2,2],str(seq))
    seq=[]
    for _ in range(5):fr(40,2040);seq.append(ev('dpr'))
    check('slow frames: 1.5, 1, 0.75 and no lower, one step per 2 s',seq==[1.5,1,.75,.75,.75],str(seq))
    ev('draw()');SZ='[cv.width,cv.height,lc.width,lc.height,pic.width,pic.height]'   # build 48: the darkness at half size, the room at the size it is shown
    check('canvas, dark layer and background follow',ev(SZ)==[633,293,317,147,488,293] and abs(ev('Look.k')-.75*390/432)<.01,str(ev(SZ)))
    fr(16,12000);check('fast again: it never goes back up',ev('dpr')==.75)
    ev("window.__pic=pic;genFloor();cur.en=[]");fr(16,200);check('the next floor is drawn at the lower resolution too',ev('pic!==__pic&&pic.width')==488)
    ev('showTitle()');fr(16,50);check('the big picture of the title too (build 49)',ev("[...ov.querySelectorAll('.sc canvas')].map(c=>c.width)")==[633,633],str(ev("[...ov.querySelectorAll('.sc canvas')].map(c=>c.width)")));pg.context.close()
    pg,ev=play();fr=lambda ms,t:pg.evaluate(f"__frames({ms},{t})")
    fr(16,60000);check('60 fps for a minute: resolution unchanged',ev('dpr')==2 and ev('cv.width')==1688)
    fr(20,20000);check('50 fps: unchanged',ev('dpr')==2)
    fr(16,2500);fr(300,300);fr(16,4000);check('a single 300 ms hitch: unchanged',ev('dpr')==2)
    ev('togglePause()');fr(100,20000);check('slow frames while paused do not count',ev('dpr')==2)
    ev('togglePause()');fr(40,1900);fr(16,4000);check('the first 2 s after a pause do not count',ev('dpr')==2)
    for _ in range(4):fr(16,3000);pg.evaluate('__frame(30000)')
    fr(16,4000);check('gaps of a hidden tab do not count',ev('dpr')==2)
    pg.context.close()
    pg,ev=play(url=GAME+'&quality=full');pg.evaluate('__frames(50,15000)');check('?quality=full keeps full resolution (localhost, video capture)',ev('dpr')==2);pg.context.close()
    # --- the game itself is the same at any resolution: same seed, same frames, one page forced down
    SIM="""(()=>{const o=[];for(let i=0;i<240;i++){Input.sticks.R.x=1;Input.sticks.L.y=i<120?.6:-.6;%s;__frame(16)}
      Input.reset();return JSON.stringify([P.x,P.y,P.hp,tears.length,cur.en.map(e=>[e.type,e.x,e.y,e.hp]),lightAt(300,200),S,OX,OY])})()"""
    res=[]
    for step in ('0','if(i===60)setQuality(1);if(i===120)setQuality(.75)'):
        pg=page(CHROME,dpr=2,init=(CLOCK,SEED));ev=EV(pg);pg.evaluate("__frame(16)");pg.evaluate(RUN)
        ev("cur.en=[mk('bat',500,150),mk('slime',520,300)];P.inv=1e9");res.append(ev(SIM%step));d=ev('dpr');pg.context.close()
    check('lower resolution: same movement, enemies, light and touch geometry',res[0]==res[1] and d==.75,res[0][:90])
    # --- touch and mouse still land where they should at 0.75
    pg=page(CHROME,dpr=2);ev=EV(pg);pg.evaluate(RUN);ev("cur.en=[];setQuality(.75)");cd=pg.context.new_cdp_session(pg)
    pg.wait_for_timeout(900);x0=ev('P.x')
    cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':150,'y':280}]});cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':205,'y':280}]})
    pg.wait_for_timeout(400);x1=ev('P.x');fl=ev('Input.floating.L&&[Input.floating.L.ox,Input.floating.L.oy]');cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    check('touch stick works at the lower resolution',x1>x0+10 and fl==[150,280],f'{x0:.0f} {x1:.0f} {fl}');pg.context.close()
    # --- fast device, normal browser: pixels identical to a page with automatic quality off
    im=[]
    for u in (GAME,GAME+'&quality=full'):
        pg=page(CHROME,dpr=2,init=(CLOCK,SEED),url=u);pg.evaluate("__frame(16)");pg.evaluate(RUN);pg.evaluate("__frames(16,6000)");im.append(pg.evaluate("document.getElementById('cv').toDataURL()"));pg.context.close()
    check('fast device: the picture is identical, pixel for pixel',im[0]==im[1] and len(im[0])>20000)
    pg=page(hook=False);bn=pg.get_attribute('#version','data-build');check('build number 42 or later, players see only the version',int(bn)>=42 and pg.inner_text('#version').strip().startswith('v1.') or not pg.is_visible('#version') and int(bn)>=42 and pg.text_content('#version').startswith('v1.'),bn);pg.context.close()
    check('no page errors',not errs,str(errs[:3]))
    b.close()
srv.shutdown()
print(f'{len(ok)} passed, {len(bad)} failed')
sys.exit(1 if bad else 0)
