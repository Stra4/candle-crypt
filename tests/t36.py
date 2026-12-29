# Build 36: ready for itch.io (test flags only on localhost, embed mode, flare button, Feedback, build number, zip)
import sys, json, os, re, zipfile, tempfile, subprocess, threading, functools, http.server, urllib.request, importlib.util
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXTRA="window.__ev=s=>eval(s);"
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
def serve(directory,host,port):
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=directory)
    s=http.server.ThreadingHTTPServer((host,port),h);threading.Thread(target=s.serve_forever,daemon=True).start();return s
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
_IDX=open(os.path.join(ROOT,'index.html'),encoding='utf-8').read();BUILD=re.search(r'data-build="(\d+)"',_IDX).group(1);VERSION=re.search(r'<p id="version"[^>]*>([^<]+)</p>',_IDX).group(1)

# ---------- the itch zip ----------
tmp=tempfile.mkdtemp(prefix='cc36-');zpath=os.path.join(tmp,'game.zip')
r=subprocess.run([sys.executable,os.path.join(ROOT,'tools','make_itch_zip.py'),'--out',zpath],capture_output=True,text=True)
check('zip tool runs',r.returncode==0 and os.path.exists(zpath),r.stdout+r.stderr)
spec=importlib.util.spec_from_file_location('mz',os.path.join(ROOT,'tools','make_itch_zip.py'));mz=importlib.util.module_from_spec(spec);spec.loader.exec_module(mz)
check('zip name uses the build number',mz.build_number()==BUILD,mz.build_number())
names=zipfile.ZipFile(zpath).namelist()
want=['index.html']+sorted(os.path.relpath(os.path.join(b,n),ROOT).replace(os.sep,'/') for d in ['css','js','fonts'] for b,_,ns in os.walk(os.path.join(ROOT,d)) for n in ns if not n.startswith('.') and n!='y8.js')
check('zip has index.html at its root',names[0]=='index.html' and 'index.html' in names)
check('zip has every file the game needs',sorted(names)==sorted(want),str(sorted(set(want)^set(names))))
check('zip has nothing extra',not [n for n in names if re.match(r'(tests|tools|dist|\.git)/|CLAUDE\.md|README|__pycache__',n)])
check('zip paths are relative',all(not n.startswith('/') and '..' not in n.split('/') and '\\' not in n for n in names))
html=zipfile.ZipFile(zpath).read('index.html').decode()
refs=re.findall(r'(?:src|href)="([^"]+)"',html);local=[x for x in refs if not x.startswith('https://')]
check('page refers only to files in the zip',all(x in names for x in local) and all(not x.startswith('/') for x in local),str(local))
unz=os.path.join(tmp,'unz');zipfile.ZipFile(zpath).extractall(unz)
par=os.path.join(tmp,'parent');os.makedirs(par)
GAME='http://127.0.0.1:8781/index.html'
def parent(name,w,h,allow=True):
    open(os.path.join(par,name),'w').write(f'<!DOCTYPE html><body style="margin:0;background:#333;height:3000px"><p style="padding:20px;color:#ccc">itch-like page</p><iframe id="f" src="{GAME}" width="{w}" height="{h}" style="border:0"{" allowfullscreen" if allow else ""}></iframe></body>')
    return f'http://localhost:8782/{name}'
s1=serve(unz,'127.0.0.1',8781);s2=serve(par,'127.0.0.1',8782)

with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def onerr(pg):pg.on('pageerror',lambda e:errs.append(str(e)))
    # ---------- 1. test flags: only on localhost ----------
    def online(host):
        def h(route):
            path=route.request.url[len(host):].split('?')[0] or 'index.html'
            r=urllib.request.urlopen(BASE+path);route.fulfill(body=r.read(),content_type=r.headers.get('Content-Type'))
        return h
    for host in ['https://stra4.github.io/candle-crypt/','https://html.itch.zone/html/1/']:
        c=b.new_context();pg=c.new_page();onerr(pg);pg.route(host+'**',online(host))
        pg.goto(host+'?unlock=all&ads=test');pg.wait_for_timeout(400)
        hn=host.split('/')[2]
        check('unlock=all ignored on '+hn,pg.evaluate("Ach.all")==False and pg.evaluate("Ach.heroOpen('tealight')")==False)
        check('ads=test ignored on '+hn,pg.evaluate("Ads.rewardedAvailable()")==False)
        pg.goto(host+'?ads=crazygames');pg.wait_for_timeout(300)
        check('ads=crazygames ignored on '+hn,pg.evaluate("Ads.hasAds()")==False)
        c.close()
    c=b.new_context();pg=c.new_page();onerr(pg);pg.goto(BASE+'?unlock=all&ads=test');pg.wait_for_timeout(400)
    check('flags still work on localhost',pg.evaluate("Ach.all")==True and pg.evaluate("Ads.rewardedAvailable()")==True)
    c.close()
    c=b.new_context();pg=c.new_page();onerr(pg);pg.goto(BASE.replace('localhost','127.0.0.1')+'?unlock=all&ads=test');pg.wait_for_timeout(400)
    check('flags still work on 127.0.0.1',pg.evaluate("Ach.all")==True and pg.evaluate("Ads.rewardedAvailable()")==True)
    pg.goto(BASE.replace('localhost','127.0.0.1')+'?ads=crazygames');pg.wait_for_timeout(300)
    check('ads=crazygames still works on 127.0.0.1',pg.evaluate("Ads.hasAds()")==True)
    c.close()

    # ---------- 2. embed mode, from the unzipped package, in an iframe on another origin ----------
    REC="(()=>{const A=window.AudioContext;if(!A)return;window.__acs=[];window.AudioContext=function(){const a=new A();window.__acs.push(a);return a};window.AudioContext.prototype=A.prototype})();"
    for w,h in [(960,600),(800,500),(640,400)]:
        c=b.new_context(viewport={'width':w+60,'height':h+200});c.add_init_script(REC)
        pg=c.new_page();onerr(pg);pg.goto(parent(f'p{w}.html',w,h));pg.wait_for_timeout(700)
        f=pg.frame_locator('#f');fr=[x for x in pg.frames if x.url==GAME][0];E=fr.evaluate
        nm=f'{w}x{h}'
        check('embed mode on '+nm,'embed' in E("document.body.className"))
        check('no page scroll '+nm,E("document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth"))
        check('no guide or footer '+nm,E("['.guide','.foot','.top h1'].every(s=>{const e=document.querySelector(s);return !e||e.offsetParent===null})"))
        check('header buttons kept '+nm,E("['#fsb','#pz','#snd'].every(s=>document.querySelector(s).offsetParent!==null)"))
        sc=E("(()=>{const r=document.querySelector('.screen').getBoundingClientRect();return [r.left,r.top,r.width,r.height,innerWidth,innerHeight]})()")
        check('game fills the frame '+nm,sc[0]==0 and abs(sc[2]-w)<1 and sc[1]+sc[3]<=h+0.5 and sc[3]>=h-46,str(sc))
        fit=E("(()=>{const o=document.getElementById('ov');return [o.scrollHeight,o.clientHeight]})()")
        check('title fits '+nm,fit[0]<=fit[1],str(fit))
        check('version shown '+nm,f.locator('#ver').is_visible() and f.locator('#ver').inner_text()==VERSION)
        if w==960:
            check('no sound before any interaction',E("window.__acs.length")==0)
            f.locator('#ov .story').click();pg.wait_for_timeout(200)
            check('first click focuses the game',E("document.hasFocus()"))
            check('sound starts with the first interaction',E("window.__acs.length>0&&window.__acs[window.__acs.length-1].state")=='running',str(E("window.__acs.map(a=>a.state)")))
            f.locator('#ov [data-a=start]').click();pg.wait_for_timeout(400)
            y0=pg.evaluate("scrollY")
            for k in ['ArrowDown','Space','ArrowUp','ArrowDown','Space']:pg.keyboard.press(k);pg.wait_for_timeout(40)
            pg.keyboard.down('ArrowRight');pg.wait_for_timeout(60);held=E("Input.keys.ArrowRight");pg.keyboard.up('ArrowRight')
            check('arrows and Space reach the game',held==True)
            check('arrows and Space do not scroll the itch page',pg.evaluate("scrollY")==y0==0 and E("scrollY")==0,str(pg.evaluate("scrollY")))
            # full screen inside the frame
            f.locator('#pz').click();pg.wait_for_timeout(100)
            f.locator('#fsb').click();pg.wait_for_timeout(400)
            check('full screen works in the frame',E("!!document.fullscreenElement")==True and 'fs' in E("document.body.className"))
            f.locator('#fsx').click();pg.wait_for_timeout(300)
            check('full screen exits',E("!document.fullscreenElement")==True and 'fs' not in E("document.body.className"))
            # the browser refuses: nothing breaks, a short note on desktop
            E("(()=>{Element.prototype.requestFullscreen=function(){return Promise.reject(new Error('denied'))}})()")
            f.locator('#fsb').click();pg.wait_for_timeout(300)
            check('refused full screen: note shown',f.locator('#toast').inner_text().find('Not available here')>=0,f.locator('#toast').inner_text())
            check('refused full screen: game fills the frame',E("!document.fullscreenElement")==True and 'fs' in E("document.body.className"))
            f.locator('#fsx').click();pg.wait_for_timeout(200)
        c.close()
    # a frame that does not allow full screen: the header button is hidden, Play full screen still plays
    c=b.new_context(viewport={'width':1020,'height':800});pg=c.new_page();onerr(pg);pg.goto(parent('noallow.html',960,600,allow=False));pg.wait_for_timeout(700)
    f=pg.frame_locator('#f');fr=[x for x in pg.frames if x.url==GAME][0]
    check('no full screen allowed: header button hidden',fr.evaluate("document.fullscreenEnabled")==False and f.locator('#fsb').is_hidden())
    f.locator('#ov [data-a=fsplay]').click();pg.wait_for_timeout(500)
    check('no full screen allowed: Play full screen still plays',fr.evaluate("document.getElementById('ov').hidden") and 'fs' in fr.evaluate("document.body.className"))
    c.close()

    # ---------- 3. flare button on phones: away from the right stick and the map ----------
    for w,h in [(844,390),(740,360),(640,360)]:
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1);pg=c.new_page();onerr(pg);pg.route('**/js/game.js',patch)
        pg.goto(BASE+'?ads=off');pg.wait_for_timeout(400)
        pg.click('#ov [data-a=fsplay]');pg.wait_for_timeout(400);ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
        g=ev("(()=>{const c=cv.getBoundingClientRect(),f=document.getElementById('bombF').getBoundingClientRect(),FR=Input.FR;return {c:[c.left,c.top],f:[f.left,f.top,f.right,f.bottom],VW,VH,FR,S,OX,OY,W,H}})()")
        cx=g['c'][0]+g['VW']-95;cy=g['c'][1]+g['VH']-95;R=g['FR']*1.3+g['FR']*0.42+12  # stick reach + knob + a thumb
        fx=min(max(cx,g['f'][0]),g['f'][2]);fy=min(max(cy,g['f'][1]),g['f'][3]);d=((fx-cx)**2+(fy-cy)**2)**0.5
        check(f'flare clear of the right stick {w}x{h}',d>R,f'gap {d-R:.0f}px')
        mm=[g['c'][0]+g['OX']+(g['W']-96)*g['S'],g['c'][1]+g['OY']+4*g['S'],g['c'][0]+g['OX']+g['W']*g['S'],g['c'][1]+g['OY']+46*g['S']]
        fr_=g['f'];over=not(fr_[2]<=mm[0] or fr_[0]>=mm[2] or fr_[3]<=mm[1] or fr_[1]>=mm[3])
        check(f'flare clear of the map {w}x{h}',not over,str([round(x) for x in fr_+mm]))
        check(f'flare on screen {w}x{h}',fr_[1]>=0 and fr_[3]<=h and fr_[2]<=w)
        pg.screenshot(path=f'/tmp/t36_flare_{w}.png')
        # build 37: without full screen a touch screen in landscape keeps the very same layout
        ev("exitFs()");pg.wait_for_timeout(200)
        q=pg.evaluate("(()=>{const f=document.getElementById('bombF').getBoundingClientRect();return [document.body.classList.contains('gv'),f.left,f.top,f.right,f.bottom,document.getElementById('padR').offsetParent===null]})()")
        check(f'same layout without full screen {w}x{h}',q[0] and q[5] and [round(x) for x in q[1:5]]==[round(x) for x in g['f']],str(q))
        c.close()

    # ---------- 3b. phone without full screen (plain page and embedded): a Pause button (build 37: the game-view one, #pz2) ----------
    open(os.path.join(par,'full.html'),'w').write(f'<!DOCTYPE html><body style="margin:0"><iframe id="f" src="{GAME}" style="position:fixed;inset:0;width:100%;height:100%;border:0" allowfullscreen></iframe></body>')
    for w,h in [(844,390),(740,360),(640,360)]:
        for emb in [False,True]:
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1);pg=c.new_page();onerr(pg)
            if emb:pg.goto('http://localhost:8782/full.html');pg.wait_for_timeout(700);F=[x for x in pg.frames if x.url==GAME][0]
            else:pg.goto(BASE+'?ads=off');pg.wait_for_timeout(400);F=pg.main_frame
            nm=f"{w}x{h}"+(' embedded' if emb else '')
            F.click('#ov [data-a=start]');pg.wait_for_timeout(300)
            g=F.evaluate("(()=>{const R=s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]};return {p:R('#pz2'),o:['#bombF'].map(R),vw:innerWidth,vh:innerHeight,vis:document.getElementById('pz2').offsetParent!==null}})()")
            P=g['p'];hit=[i for i,q in enumerate(g['o']) if not(P[2]<=q[0] or P[0]>=q[2] or P[3]<=q[1] or P[1]>=q[3])]
            check('pause button shown '+nm,g['vis'] and P[0]>=0 and P[1]>=0 and P[2]<=g['vw'] and P[3]<=g['vh'],str([round(x) for x in P]))
            check('pause button covers nothing '+nm,not hit,str(hit))
            F.click('#pz2');pg.wait_for_timeout(150)
            check('pause button pauses '+nm,F.evaluate("document.getElementById('ov').hidden")==False and F.locator('#ov h2').inner_text()=='Paused')
            F.click('#ov [data-a=resume]');pg.wait_for_timeout(150)   # since build 44 the Pause button hides behind the menu
            check('Resume resumes '+nm,F.evaluate("document.getElementById('ov').hidden")==True)
            if emb:check('embed mode on the phone '+nm,'embed' in F.evaluate("document.body.className"))
            else:
                pg.evaluate("document.body.classList.add('fs')");pg.wait_for_timeout(80)
                check('pause still there in full screen, Exit only there '+nm,pg.evaluate("document.getElementById('pz2').offsetParent!==null&&document.getElementById('fsx').offsetParent!==null"))
                pg.evaluate("document.body.classList.remove('fs')");pg.wait_for_timeout(80)
                check('no Exit button without full screen '+nm,pg.evaluate("document.getElementById('fsx').offsetParent===null"))
            c.close()

    # ---------- 4. Feedback link and build number ----------
    c=b.new_context(viewport={'width':1280,'height':900});pg=c.new_page();onerr(pg);pg.route('**/js/game.js',patch)
    c.route('https://zengrovegames.itch.io/**',lambda r:r.fulfill(body='<title>itch</title>',content_type='text/html'))
    pg.goto(BASE+'?ads=off');pg.wait_for_timeout(400)
    lt=pg.locator('#ov .links').inner_text()
    check('links line',lt.startswith('Achievements · Save code · Feedback · ©'),lt)
    a=pg.locator('#ov .links a')
    check('Feedback link',a.inner_text()=='Feedback' and a.get_attribute('href')=='https://zengrovegames.itch.io/candle-crypt#comments' and a.get_attribute('target')=='_blank' and 'noopener' in a.get_attribute('rel'))
    with c.expect_page() as np:a.click()
    check('Feedback opens in a new tab',np.value.url=='https://zengrovegames.itch.io/candle-crypt#comments' and pg.evaluate("__ev('state')")=='title')
    np.value.close()
    check('version on the title, no build number for players',pg.locator('#ver').inner_text()==VERSION and pg.locator('.top p').inner_text()==VERSION and BUILD not in VERSION)
    pg.evaluate("__ev('Input.padOn=true')");seen=[]
    for i in range(12):pg.evaluate("__ev('padFocus(1)')");seen.append(pg.evaluate("document.activeElement.textContent"))
    check('gamepad can reach Feedback',"Feedback" in seen,str(seen))
    pg.evaluate("__ev('showTitle()')");check('version after showTitle',pg.locator('#ver').inner_text()==VERSION)
    c.close()
    check('no page errors',not errs,str(errs))
    b.close()
s1.shutdown();s2.shutdown()
print(f'PASSED {len(ok)} FAILED {len(bad)} {bad}');sys.exit(1 if bad else 0)
