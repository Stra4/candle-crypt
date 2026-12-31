# Build 47: silence when the player leaves, ads that can never hang the game, and the Y8 package (js/y8.js) against a pretend SDK
import os,sys,json,re,subprocess,threading,http.server,functools,tempfile,zipfile,hashlib
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE);PORT=8801
SK='candlecrypt.save.v1';RUN='candlecrypt.run.v1'
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,'' if c and len(str(i))>160 else i,flush=True)
tmp=tempfile.TemporaryDirectory();D=tmp.name;Z={}
for v,t in(('itch','itch'),('cg','crazygames'),('y8','y8')):
    subprocess.run([sys.executable,f'{ROOT}/tools/make_{t}_zip.py','--out',f'{D}/{v}.zip'],check=True,stdout=subprocess.DEVNULL)
    z=zipfile.ZipFile(f'{D}/{v}.zip');z.extractall(f'{D}/{v}');Z[v]={n:z.read(n) for n in z.namelist()}

# ---------- the three packages ----------
T=lambda v:{n:b.decode('utf-8') for n,b in Z[v].items() if n.endswith(('.html','.js','.css'))}
for v in('itch','cg'):check(f'{v}: nothing of Y8',not any('y8' in n.lower() or re.search(r'y8',s,re.I) for n,s in T(v).items()))
check('itch and CrazyGames differ only by the mark',set(Z['itch'])==set(Z['cg']) and all(Z['itch'][n]==Z['cg'][n].replace(b' data-portal="crazygames"',b'') for n in Z['itch']))
check('Y8: the same files plus js/y8.js',set(Z['y8'])-set(Z['itch'])=={'js/y8.js'} and set(Z['itch'])<=set(Z['y8']))
diff=[n for n in Z['itch'] if Z['itch'][n]!=Z['y8'][n]];check('Y8: only index.html and js/game.js are changed on the way in',sorted(diff)==['index.html','js/game.js'],diff)
urls=[(n,u) for n,s in T('y8').items() for u in re.findall(r'(?:[a-z]+:)?//[\w-]+(?:\.[\w-]+)+',s)]
check('Y8: the only address is cdn.y8.com',urls==[('js/y8.js','https://cdn.y8.com')],urls)
check('Y8: no other site by name',not any(re.search(r'itch\.|crazygames\.com|\bintent:',s) for s in T('y8').values()))
check('Y8: marked, y8.js right after ads.js','data-portal="y8"' in T('y8')['index.html'] and '<script src="js/ads.js"></script>\n<script src="js/y8.js"></script>' in T('y8')['index.html'])
ids=re.search(r"var IDS = \{ app: '([^']*)', game: '([^']*)' \};",T('y8')['js/y8.js']);r=subprocess.run([sys.executable,'-c',f"import sys;sys.path.insert(0,'{ROOT}/tools');sys.dont_write_bytecode=True;import make_y8_zip as m;print(m.test_only())"],capture_output=True,text=True).stdout.strip()
check('"-test" in the name exactly while an ID is missing',ids and r==str(not(ids[1] and ids[2])),r)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        if s.path.startswith('/frame?'): # a page that scrolls, with the game in a frame
            v,w,h=s.path[7:].split(',');b=f'<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;height:3000px"><iframe allow="fullscreen;autoplay" src="http://localhost:{PORT}/{v}/index.html" style="border:0;display:block;width:{w}px;height:{h}px"></iframe><p id="out">outside</p>'.encode()
            s.send_response(200);s.send_header('Content-Type','text/html');s.end_headers();s.wfile.write(b)
        else:super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(H,directory=D));threading.Thread(target=srv.serve_forever,daemon=True).start()
wall=[]
class Wall(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):wall.append(s.path);s.send_error(502)
    do_CONNECT=do_POST=do_GET
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',PORT+1),Wall).serve_forever,daemon=True).start()
def patch(r):
    v=re.search(r'/(itch|cg|y8)/js',r.request.url)[1];s=T(v)['js/game.js'];i=s.rstrip().rfind('}')
    r.fulfill(body=s[:i]+C.HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')
# The pretend SDK. Same names and order of calls as the real one. __m.next / __m.reward say what the next break does.
# No clock in it: an ad stays on screen until the test calls __end(), a late one opens at __open(), late start-up is __ready().
# So nothing here depends on how fast the computer is.
SDK=r"""(()=>{const L=window.__log=[],m=window.__m=Object.assign({next:'viewed',reward:'viewed'},window.__m0||{});
const put=()=>{const e=document.createElement('div');e.id='fakead';e.style.cssText='position:fixed;inset:0;z-index:99999;background:#234';document.body.append(e);return e};
const panel=()=>{const e=document.createElement('div');e.setAttribute('role','dialog');e.setAttribute('aria-label','No ad available');e.id='panel';document.body.append(e)};
const none=['noAdPreloaded','frequencyCapped','error'];
const sdk={init(a,b){L.push(['init',a,b]);const up=()=>{window.__up=1;b.onReady()};if(m.initLate)window.__ready=up;else setTimeout(up,20);return Promise.resolve()},
 trackCustomEvent(...a){L.push(['ev',...a])},login(){L.push(['login'])},
 showAd(o){L.push(['ad',o.type,o.name]);const how=o.type==='reward'?m.reward:m.next;
  const open=()=>{o.beforeAd();const e=put();window.__end=()=>{window.__end=null;e.remove();if(o.type==='reward')(how==='dismissed'?o.adDismissed:o.adViewed)();o.afterAd();o.adBreakDone({breakStatus:how==='dismissed'?'dismissed':'viewed'})}};
  if(how==='never')return new Promise(()=>{});if(how==='reject')return Promise.reject('Ads not initialized');
  if(none.includes(how)){setTimeout(()=>{o.adBreakDone({breakStatus:how});if(m.panel)panel()},5);return Promise.resolve()}
  if(o.type==='reward')setTimeout(()=>o.beforeReward(()=>{L.push(['show']);if(m.showNever)return;if(m.showLate)window.__open=open;else open()}),5);
  else if(how==='slow')window.__open=open;else setTimeout(open,5);return Promise.resolve()}};
window.y8={sdk:()=>sdk};setTimeout(()=>dispatchEvent(new Event('y8sdk.ready')),0)})()"""
AUD="""(()=>{const A=window.AudioContext;window.AudioContext=window.webkitAudioContext=class extends A{constructor(){super();window.__ac=this}}})()"""
OLD={'bestFloor':4,'wins':0,'bestTime':0,'charIndex':0,'settings':{'muted':False},'tips':['x'],'tutorial':1,'ach':{'got':{'burnt_out':1},'stats':{'floorMax':4},'sets':{},'seen':[]}}
with sync_playwright() as p:
    # js/y8.js holds the real IDs. Y8 forbids visits and ad views made by scripts, so this browser cannot reach the internet at all:
    # whatever is not for this computer ends at the wall below, which passes nothing on. The routes answer in Y8's place.
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'],proxy={'server':f'http://127.0.0.1:{PORT+1}','bypass':'localhost,127.0.0.1'});errs=[];tag=[''];out=[]
    def open_(v,w=900,h=600,touch=False,save=OLD,mode=None,sdk='ok',frame=False,q='',ids=True):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);c.route('**/js/game.js',patch);c.add_init_script(AUD)
        c.route('**/js/y8.js',lambda r:r.fulfill(body=T('y8')['js/y8.js'] if ids else re.sub(r"var IDS = .*","var IDS = { app: '', game: '' };",T('y8')['js/y8.js']),content_type='application/javascript'))
        def cdn(r):
            out.append(r.request.url)
            if sdk=='ok':r.fulfill(body=SDK,content_type='application/javascript')
            elif sdk=='blocked':r.abort()
            # 'hang': never answered
        c.route(re.compile(r'^https?://(?!localhost|127\.0\.0\.1)'),cdn)
        c.add_init_script(f"window.__m0={json.dumps(mode or {})}")
        if save is not None:c.add_init_script(f"if(!localStorage.getItem('{SK}'))localStorage.setItem('{SK}',{json.dumps(json.dumps(save))})")
        g=c.new_page();g.on('pageerror',lambda e:errs.append(tag[0]+' '+str(e)));g.goto(f'http://127.0.0.1:{PORT}/frame?{v},{w},{h}' if frame else f'http://localhost:{PORT}/{v}/index.html{q}',wait_until='commit' if sdk=='hang' else 'load')
        g.wait_for_timeout(300);F=g.frames[-1];F.wait_for_function("()=>window.__ev",timeout=30000)
        if v=='y8' and ids and sdk=='ok' and not (mode or {}).get('initLate'):F.wait_for_function("()=>window.__up",timeout=30000)
        return g,F,lambda s:F.evaluate("s=>__ev(s)",s)
    # wait until something is true in the game; if it never is, the check after it fails with what was there instead
    def till(F,c,t=15000):
        try:F.wait_for_function("s=>__ev(s)",arg=c,timeout=t)
        except Exception:pass
        F.page.wait_for_timeout(40)
    ON="window.__ac&&__ac.state==='running'";OFF="window.__ac&&__ac.state==='suspended'"
    PLAY="state==='play'&&!Ads.busy";AD="adActive&&!!document.getElementById('fakead')";OFFER="Ads.rewardedAvailable()"
    end=lambda F:F.evaluate("window.__end()")
    # press "Try again" and measure, inside the page: busy right after the press, and the milliseconds until the run is on
    TRY="""(async()=>{const t=performance.now();ov.querySelector('[data-a=retry]').click();const busy=Ads.busy&&state==='over';while(!(state==='play'&&!Ads.busy)&&performance.now()-t<15000)await new Promise(r=>setTimeout(r,5));return [busy,performance.now()-t]})()"""
    press=lambda F,a:F.locator(f'#ov [data-a={a}]').click()
    heard=lambda ev:ev("window.__ac?__ac.state:'none'")
    AWAY="window.dispatchEvent(new Event('blur'))";BACK="window.dispatchEvent(new Event('focus'))"
    HIDE=lambda x:f"Object.defineProperty(document,'hidden',{{configurable:true,get:()=>{x}}});document.dispatchEvent(new Event('visibilitychange'))"
    S=lambda ev:ev("[state,adActive,Ads.busy,ov.hidden]")
    LOG=lambda F,k:[x[1:] for x in F.evaluate("window.__log||[]") if x[0]==k]
    evs=lambda F:[tuple(x) for x in LOG(F,'ev')]
    lose=lambda ev:ev("P.inv=0;over()")

    # ---------- 1, 2: silence when the player leaves, in every version ----------
    for v in('itch','cg','y8'):
        tag[0]=v+' leave';g,F,ev=open_(v);g.mouse.click(5,5);till(F,ON)
        check(f'{v}: sound runs after the first press',heard(ev)=='running',heard(ev))
        for n,a,z in(('another window',AWAY,BACK),('hidden tab or locked phone',HIDE('true'),HIDE('false'))):
            for scr,go_ in(('title','showTitle()'),('play','begin(false)'),('pause','begin(false);togglePause()'),('defeat','begin(false);over()'),('daily screen','showDaily()')):
                ev(go_);g.wait_for_timeout(30);ev(a);till(F,OFF);q=[heard(ev),ev('state')]
                ev(z);till(F,ON);q2=[heard(ev),ev('state')]
                want='pause' if scr in('play','pause') else 'over' if scr=='defeat' else 'title'
                check(f'{v}, {n}, {scr}: silent, and back with sound',q==['suspended',want] and q2==['running',want],[q,q2])
        ev("begin(false)");ev(AWAY);press(F,'resume');till(F,ON);check(f'{v}: no focus event, the first click brings the sound',heard(ev)=='running' and ev('state')=='play')
        ev(AWAY);till(F,OFF);g.keyboard.press('q');till(F,ON);check(f'{v}: or the first key; the game still waits for Resume',heard(ev)=='running' and ev('state')=='pause')
        ev("Sound.setMuted(true)");ev(AWAY);ev(BACK);g.wait_for_timeout(60);check(f'{v}: sound stays off if it was off',ev('Sound.muted')==True)
        ev("Sound.setMuted(false);togglePause()");ev(AWAY+";"+BACK);g.wait_for_timeout(120);till(F,ON);check(f'{v}: a quick leave and return keeps the sound',heard(ev)=='running',heard(ev));g.context.close()
    tag[0]='pad';g,F,ev=open_('itch');g.mouse.click(5,5);F.evaluate("window.__gp={connected:true,mapping:'standard',index:0,id:'pad',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.__gp].filter(Boolean)")
    ev("begin(false)");F.evaluate("dispatchEvent(new Event('gamepadconnected'));__gp.axes[0]=1");till(F,"Input.padOn");on=ev('Input.padOn');F.evaluate("window.__gp=null;navigator.getGamepads=()=>[];dispatchEvent(new Event('gamepaddisconnected'))");till(F,"state==='pause'");g.wait_for_timeout(150)
    check('controller drops out: pause, sound goes on',on and ev('state')=='pause' and heard(ev)=='running' and not ev('Sound.away'),[on,S(ev),heard(ev)]);g.context.close()
    tag[0]='frame';g,F,ev=open_('itch',800,450,frame=True);F.locator('[data-a=start]').click();till(F,PLAY+"&&"+ON);a=[ev('state'),heard(ev)];g.locator('#out').click();till(F,"state==='pause'&&"+OFF)
    check('a real click outside the frame: pause and silence',a==['play','running'] and ev('state')=='pause' and heard(ev)=='suspended',[a,ev('state'),heard(ev)])
    press(F,'resume');till(F,PLAY+'&&'+ON);check('a click on Resume brings both back',ev('state')=='play' and heard(ev)=='running');g.context.close()

    # ---------- 3, 4: ads never hang the game (js/ads.js, with a provider of our own) ----------
    tag[0]='ads';g,F,ev=open_('itch');g.mouse.click(5,5)
    F.evaluate("window.__cb=null;Ads.use('x',{init(){return Promise.resolve()},available(){return true},request(t,cb){window.__cb=cb}})")
    ev("begin(false);over()");q=ev(TRY);check('an SDK that never answers: the next run starts after 2 seconds',q[0]==True and q[1]>=1950 and S(ev)==['play',False,False,True],[q,S(ev)])
    F.evaluate("__cb.adStarted()");till(F,OFF);q=S(ev)+[heard(ev)];check('an ad that opens late: paused, frozen, silent',q==['pause',True,True,False,'suspended'],q)
    ev(AWAY+";"+BACK);g.mouse.click(5,5);g.wait_for_timeout(100);check('focus and clicks do not bring sound during an ad',heard(ev)=='suspended')
    F.evaluate("__cb.adFinished()");till(F,ON);q=S(ev)+[heard(ev)];check('then it stays in the pause menu, with sound',q==['pause',False,False,False,'running'],q)
    press(F,'resume');check('and Resume works',ev('state')=='play')
    ev("over();ov.querySelector('[data-a=retry]').click();__cb.adStarted()");ev(AWAY);F.evaluate("document.hasFocus=()=>false;__cb.adFinished()");till(F,"state==='pause'&&"+OFF);q=S(ev)+[heard(ev)]
    check('the player left during the ad: the new run waits in pause, silent',q==['pause',False,False,False,'suspended'],q);F.evaluate("delete document.hasFocus");ev(BACK)
    ev("begin(false);over();ov.querySelector('[data-a=retry]').click();__cb.adStarted()");F.evaluate("document.querySelector('.stage').dispatchEvent(new Event('pointerdown',{bubbles:true}))");q=S(ev);ev("(()=>{const n=performance.now.bind(performance);performance.now=()=>n()+9000})()");F.evaluate("document.querySelector('.stage').dispatchEvent(new Event('pointerdown',{bubbles:true}))");till(F,PLAY)
    check('an ad that never says it closed: a press on the game itself goes on',q[2]==True and S(ev)[:3]==['play',False,False],[q,S(ev)]);g.context.close()

    # ---------- 6, 7: the look of the package, in a frame on a page that scrolls ----------
    FIT="(()=>{const o=ov.getBoundingClientRect(),B=[...ov.querySelectorAll('h2,.btn,.lnk')].filter(e=>e.offsetParent);return {scroll:ov.scrollHeight-ov.clientHeight,ok:B.every(e=>{const r=e.getBoundingClientRect();return r.left>=o.left-1&&r.right<=o.right+1&&(ov.scrollHeight>ov.clientHeight+1||r.top>=o.top-1&&r.bottom<=o.bottom+1)}),small:[...ov.querySelectorAll('*')].filter(e=>e.offsetParent&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<11).length}})()"
    for w,h,t in((800,450,0),(907,510,0),(1280,720,0),(844,390,1),(390,664,1)):
        for new in(0,1):
            tag[0]=f'y8 {w}x{h} new={new}';n=tag[0];g,F,ev=open_('y8',w,h,bool(t),None if new else OLD,frame=True)
            tx=F.inner_text('body');q=ev(FIT)
            check(f'{n}: title fits, no text under 11px',q['ok'] and q['scroll']<=1 and q['small']==0,q)
            check(f'{n}: only the game, no links out',not re.search('itch|Feedback|Save code|Open in browser|Characters\n|All rights',tx) and F.locator('a[href]').count()==0 and F.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect();return Math.round(r.width)===innerWidth&&Math.round(r.height)===innerHeight})()"),tx[:300])
            if not new:check(f'{n}: Play full screen is there',F.locator('[data-a=fsplay]').is_visible())
            F.evaluate("void(Element.prototype.requestFullscreen=()=>Promise.reject(1))")
            F.locator('[data-a=start]').click();till(F,"state==='play'");till(F,OFFER)
            if h>w:
                ev("goFs()");F.locator('.rot').wait_for(state='visible',timeout=15000);check(f'{n}: turn your phone sideways',F.locator('.rot').is_visible());ev("document.body.classList.remove('fs');gvSync()")
            ev("state==='pause'&&togglePause()")
            if not t:
                for k in('ArrowDown','ArrowUp','Space','ArrowRight','PageDown')[:4]:g.keyboard.press(k)
                ev("togglePause()")
                for k in('ArrowDown','ArrowUp','ArrowDown'):g.keyboard.press(k)
                g.wait_for_timeout(100);check(f'{n}: arrows and Space do not scroll the page',g.evaluate("scrollY")==0);
                if ev('state')=='play':ev("togglePause()")
            else:ev("togglePause()")
            q=ev(FIT);check(f'{n}: pause fits or scrolls',q['ok'] and q['small']==0,q)
            press(F,'resume');lose(ev);g.wait_for_timeout(100);q=ev(FIT)
            check(f'{n}: defeat with the ad button',q['ok'] and q['small']==0 and F.inner_text('[data-a=revive]')=='Watch an ad to rekindle' and 'Continue this run once, with half your wax.' in F.inner_text('#ov'),[q,F.inner_text('#ov')])
            g.context.close()
    tag[0]='inapp';c=b.new_context(user_agent='Mozilla/5.0 (Linux; Android 13; wv) Instagram 300.0',viewport={'width':844,'height':390},has_touch=True,is_mobile=True);g=c.new_page();g.goto(f'http://localhost:{PORT}/y8/index.html');check('no "Open in browser" on Y8',g.locator('.inapp').count()==0);c.close()
    tag[0]='share';g,F,ev=open_('y8');ev("startDaily();RS.d.k=3;over()");check('Share score without a link',not re.search(r'http|itch|\.io',ev('shareText()')) and 'Daily Flame' in ev('shareText()'));check('no Rekindle in the Daily',F.locator('[data-a=revive]').count()==0);g.context.close()

    # ---------- 9, 10: the SDK ----------
    check('the IDs look like Y8 IDs',re.fullmatch(r'[0-9a-f]{24}',ids[1]) and re.fullmatch(r'\d+',ids[2]))
    tag[0]='offline';c=b.new_context();g=c.new_page();g.goto(f'http://localhost:{PORT}/itch/index.html');g.evaluate("Promise.all(['https://a.invalid/','http://b.invalid/'].map(u=>fetch(u,{mode:'no-cors'}).catch(()=>0)))");check('no request leaves this computer: all end at the wall',{'a.invalid:443','http://b.invalid/'}<=set(wall),wall);c.close()
    tag[0]='ids';n0=len(out);g,F,ev=open_('y8',ids=False);check('without IDs the SDK is not loaded',len(out)==n0);g.context.close()
    tag[0]='init';g,F,ev=open_('y8');i=LOG(F,'init');check('init once, as a guest, with our IDs',len(i)==1 and i[0][0]=={'appId':ids[1],'autoLogin':False} and i[0][1]['gameId']==ids[2] and not LOG(F,'login'),i);check('only cdn.y8.com is called',set(out)=={'https://cdn.y8.com/minimal-sdk/2-0/y8.min.js'},set(out));g.context.close()
    for how in('blocked','hang'):
        tag[0]='sdk '+how;g,F,ev=open_('y8',sdk=how);F.locator('[data-a=start]').click();a=ev('state')
        for i in range(3):
            lose(ev);q=F.locator('[data-a=revive]').count();press(F,'retry');till(F,PLAY);a+=ev('state')+str(q)
        check(f'SDK {how}: everything plays, no wait, no ad button',a=='play'+'play0'*3,a);g.context.close()

    # ---------- 11: the break on "Try again" ----------
    nx=lambda F:[x for x in LOG(F,'ad') if x[0]=='next']
    tag[0]='break';g,F,ev=open_('y8');g.mouse.click(5,5);ev("begin(false)");lose(ev);press(F,'retry');till(F,PLAY)
    check('first Try again of a visit: no ad',nx(F)==[] and S(ev)[:3]==['play',False,False])
    ev("nextFloor();togglePause()");press(F,'resume');lose(ev);press(F,'title-ad');till(F,"state==='title'");check('no ad on a new floor, pause or Change character',nx(F)==[] and ev('state')=='title')
    ev("begin(false)");lose(ev);press(F,'retry');till(F,AD+'&&'+OFF);q=S(ev)+[heard(ev)];check('second Try again: an ad, silent and frozen',nx(F)==[['next','try_again']] and q[1]==True and q[4]=='suspended' and F.locator('#fakead').count()==1,q)
    end(F);till(F,PLAY+'&&'+ON);q=S(ev)+[heard(ev)];check('then the new run, with sound',q==['play',False,False,True,'running'],q)
    for how in('noAdPreloaded','frequencyCapped','error','reject'):
        F.evaluate(f"__m.next='{how}'");lose(ev);q=ev(TRY);check(f'break skipped ({how}): straight into the run, nothing stopped the sound',q[1]<1950 and S(ev)==['play',False,False,True] and heard(ev)=='running',S(ev))
    F.evaluate("__m.next='never'");lose(ev);q=ev(TRY);check('break that never answers: the run starts after 2 seconds',q[0] and q[1]>=1950 and S(ev)==['play',False,False,True],S(ev))
    F.evaluate("__m.next='slow'");ev("P.maxHp=P.hp=99");lose(ev);press(F,'retry');till(F,PLAY);q=S(ev);F.evaluate('__open()');till(F,AD+'&&'+OFF);q2=S(ev)+[heard(ev)];end(F);till(F,'!Ads.busy&&'+ON);q3=S(ev)+[heard(ev)]
    check('break that opens late: run, then pause and silence, then the pause menu',q[0]=='play' and q2==['pause',True,True,False,'suspended'] and q3==['pause',False,False,False,'running'],[q,q2,q3])
    F.evaluate("__m.next='noAdPreloaded';__m.panel=1");press(F,'resume');lose(ev);press(F,'retry');till(F,"state==='pause'");check("Y8's own test panel over the game: the game pauses under it",ev('state')=='pause')
    F.evaluate("document.getElementById('panel').remove();__m.next='viewed';__m.panel=0");ev('togglePause()');lose(ev);press(F,'retry');till(F,AD);F.evaluate("(()=>{const e=document.createElement('div');e.setAttribute('role','dialog');e.setAttribute('aria-label','No ad available');document.body.append(e)})()");end(F);till(F,"state==='pause'");check('the same when the panel is there as a break ad ends',ev('state')=='pause' and not ev('Ads.busy'));g.context.close()

    # ---------- 12, 13: Rekindle ----------
    rw=lambda F:len([x for x in LOG(F,'ad') if x[0]=='reward'])
    tag[0]='rekindle';g,F,ev=open_('y8');g.mouse.click(5,5);check('nothing asked on the title',rw(F)==0);F.locator('[data-a=start]').click();till(F,OFFER+'&&'+ON);check('asked for inside the run, not shown',rw(F)==1 and not LOG(F,'show') and ev('state')=='play' and heard(ev)=='running')
    lose(ev);check('the button is there at once',F.locator('[data-a=revive]').is_visible());press(F,'revive');till(F,AD+'&&'+OFF);q=S(ev)+[heard(ev)];check('watching: silent',q[1] and q[4]=='suspended',q);end(F);till(F,PLAY+'&&'+ON)
    check('watched to the end: rekindled with half the wax',S(ev)==['play',False,False,True] and ev('P.revived&&P.hp===Math.max(2,Math.ceil(P.maxHp/2))') and heard(ev)=='running')
    ev('nextFloor()');lose(ev);check('once per run',F.locator('[data-a=revive]').count()==0 and rw(F)==1)
    e=evs(F);check('one rekindle, two defeats, minutes sent once',[x[0] for x in e].count('rekindle')==1 and [x[0] for x in e].count('run_lost')==2 and [x[0] for x in e].count('run_minutes')==1,e);g.context.close()
    for n,m,wait in(('closed early',{'reward':'dismissed'},1),('never opens',{'showNever':1},0)):
        tag[0]=n;g,F,ev=open_('y8',mode=m);ev('begin(false)');till(F,OFFER);lose(ev);press(F,'revive')
        if wait:till(F,AD);end(F)
        till(F,"!Ads.busy&&!ov.querySelector('[data-a=revive]')")
        check(f'{n}: back on the defeat screen, no reward, no button',S(ev)==['over',False,False,False] and not ev('P.revived') and F.locator('[data-a=revive]').count()==0 and F.locator('[data-a=retry]').is_visible(),F.inner_text('#ov'))
        check(f'{n}: one defeat counted',len([x for x in evs(F) if x[0]=='run_lost'])==1);press(F,'retry');till(F,PLAY);check(f'{n}: Try again works',ev('state')=='play');g.context.close()
    tag[0]='late';g,F,ev=open_('y8',mode={'showLate':1});ev('begin(false)');till(F,OFFER);lose(ev);press(F,'revive');till(F,'!Ads.busy');F.evaluate('__open()');till(F,AD);end(F);till(F,PLAY);check('opens late but is watched, still on the defeat screen: rekindled',ev("state==='play'&&P.revived"),S(ev))
    ev('begin(false)');till(F,OFFER);lose(ev);press(F,'revive');till(F,'!Ads.busy');press(F,'retry');till(F,PLAY);F.evaluate('__open()');till(F,AD);end(F);till(F,'!Ads.busy');check('opens late in another run: that run only waits in pause',ev("state==='pause'&&!P.revived"),S(ev));g.context.close()
    for m in('noAdPreloaded','never','reject'):
        tag[0]='offer '+m;g,F,ev=open_('y8',mode={'reward':m});ev('begin(false)');g.wait_for_timeout(80);lose(ev);q=F.locator('[data-a=revive]').count();h=F.inner_html('#ov');g.wait_for_timeout(300);check(f'no ad ready ({m}): no button, none later, Try again free',q==0 and F.inner_html('#ov')==h and not ev('Ads.busy'));g.context.close()
    tag[0]='used by a break';g,F,ev=open_('y8');ev('begin(false)');till(F,OFFER);lose(ev);press(F,'retry');till(F,PLAY);a=rw(F);lose(ev);press(F,'retry');till(F,AD);end(F);till(F,PLAY+'&&'+OFFER);check('an unused offer is kept, and asked for again after a break ad',a==1 and rw(F)==2);lose(ev);check('and the button is there',F.locator('[data-a=revive]').count()==1);g.context.close()
    tag[0]='altar';check('the Wax Altar has no ad',len(re.findall(r'Ads\.showRewardedAd',T('y8')['js/game.js']))==1)

    # ---------- 16: statistics ----------
    tag[0]='stats';g,F,ev=open_('y8',save=None);F.locator('[data-a=start]').click();till(F,PLAY)
    ev("go(Object.keys(cur.doors)[0])");ev("go(Object.keys(cur.doors)[0])");ev("nextFloor();runT=150;togglePause()");press(F,'quit');press(F,'continue');till(F,PLAY)
    check('new player: run_start, first_room_done, floor_reached; nothing again after Continue',evs(F)==[('run_start',),('first_room_done',),('floor_reached',2)],evs(F))
    lose(ev);q=evs(F)[3:];press(F,'title-ad');check('defeat, then the minutes when the player leaves',q==[('run_lost',2)] and evs(F)[4:]==[('run_minutes',2.5)],evs(F)[3:])
    k=len(evs(F));ev("begin(false);runT=600;win()");check('victory',evs(F)[k:]==[('run_start',),('run_won',),('run_minutes',10)],evs(F)[k:])
    k=len(evs(F));ev("startDaily();nextFloor();RS.d.k=4;saveRun();showDaily();continueDaily();over()");s=ev('dEnd.n');check('Daily: only daily_start and daily_score',evs(F)[k:]==[('daily_start',),('daily_score',s)],evs(F)[k:])
    check('only names and numbers',all(len(x)<=2 and all(isinstance(y,(int,float)) for y in x[1:]) for x in evs(F)));g.context.close()
    tag[0]='early';g,F,ev=open_('y8',mode={'initLate':1});ev('begin(false)');check('sent even if the run starts before the ads are ready',('run_start',) in evs(F));F.evaluate('__ready()');till(F,OFFER);lose(ev);check('ads ready in the middle of a run: the offer comes then',F.locator('[data-a=revive]').count()==1);g.context.close()
    for v in('itch','cg'):
        tag[0]=v+' free';n0=len(out);g,F,ev=open_(v);ev("begin(false)");lose(ev);check(f'{v}: Rekindle stays free',F.inner_text('[data-a=revive]')=='Rekindle (once per run)' and 'You can continue once per run.' in F.inner_text('#ov'));press(F,'revive');check(f'{v}: at once, nothing sent anywhere',ev('state')=='play' and len(out)==n0);g.context.close()

    # ---------- 17: the crypts are those of build 46 (hash taken from build 46; update it only for a change that is meant) ----------
    SIM=re.search(r'SIM=r"""(.*?)"""',open(HERE+'/t46.py',encoding='utf-8').read(),re.S)[1];REF='f33f0bdfff1a677a'
    for v in('itch','cg','y8'):
        tag[0]='days';H_=hashlib.sha256()
        for day in('2026-12-30','2027-01-05','2027-02-14'):
            g,F,ev=open_(v,q='?day='+day);x=ev(f"eval({json.dumps(SIM)});__walk('first',10,0)");H_.update(json.dumps([x['hero'],x['first'],x['out'],x['s']],sort_keys=True).encode());g.context.close()
        check(f'{v}: three Daily crypts are those of build 53',H_.hexdigest()[:16]==REF,H_.hexdigest()[:16])
    check('no page errors',not errs,errs[:5]);b.close()
print(f'\nPASSED {len(ok)}  FAILED {len(bad)}')
sys.exit(1 if bad else 0)
