# Build 35: save codes (export / import of candlecrypt.save.v1)
import sys, json, os, base64, urllib.request
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
KEY='candlecrypt.save.v1';RUN='candlecrypt.run.v1'
EXTRA="window.__ev=s=>eval(s);"
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
# the code format, written again here on its own, so the test checks the format and not just itself
def fnv(s):
    h=0x811c9dc5
    for ch in s:h^=ord(ch);h=(h*0x01000193)&0xffffffff
    return '%06x'%(h&0xffffff)
def mkcode(js):
    b=base64.urlsafe_b64encode(js.encode('utf-8')).decode().rstrip('=');return 'CC1-'+b+'-'+fnv(b)
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
SAVE={"bestFloor":6,"wins":2,"bestTime":812.5,"charIndex":1,"settings":{"muted":True},"flame":"white","tips":["move","κερί ✓"],
      "ach":{"got":{"first_flicker":1,"deeper_still":2,"last_light":3},"stats":{"wardenWins":3,"torches":12,"floorMax":6,"wins":2},"sets":{"relics":["Wick"]},"seen":["tallow"]}}
with sync_playwright() as p:
    b=p.chromium.launch()
    errs=[]
    def page(ctx,clear=True):
        pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        if clear:pg.add_init_script("if(!sessionStorage.getItem('cl')){try{localStorage.clear()}catch(e){};sessionStorage.setItem('cl','1')}")
        pg.route('**/js/game.js',patch);return pg
    ctx=b.new_context(viewport={'width':1280,'height':900},permissions=['clipboard-read','clipboard-write'])
    pg=page(ctx);pg.goto(BASE+'?ads=off');pg.wait_for_timeout(500)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    T=lambda sel:pg.locator(sel).inner_text()
    LS=lambda k=KEY:pg.evaluate(f"localStorage.getItem({json.dumps(k)})")
    # a tester with real progress (and a non-Latin string, to check UTF-8)
    pg.evaluate(f"localStorage.setItem('{KEY}',{json.dumps(json.dumps(SAVE,ensure_ascii=False,separators=(',',':')))})");pg.reload();pg.wait_for_timeout(500)
    orig=LS()
    check('title link',pg.locator('#ov .links').inner_text().startswith('Achievements · Save code · Feedback · ©'),pg.locator('#ov .links').inner_text())
    check('no itch line on other hosts',pg.locator('[data-a=sc-itch]').count()==0)
    pg.click('#ov [data-a=savecode]');pg.wait_for_timeout(100);t=T('#ov')
    check('save code screen',t.startswith('Save code') and 'Your progress lives in this browser. To take it to another device or to the new home of the game, copy your save code here and paste it there.' in t)
    check('save code buttons',[x.inner_text() for x in pg.locator('#ov button').all()]==['Copy my save code','Paste a save code','Back'])
    pg.click('#ov [data-a=sc-export]');pg.wait_for_timeout(100);t=T('#ov')
    code=pg.locator('#scc').input_value()
    check('export screen',t.startswith('Your save code') and 'Heroes, flames, achievements and records are included. A run in progress is not, so finish it first.' in t)
    # heroes: Candle + Tallow (wardenWins 3) + Tealight (floorMax 6) + Match (wins 2); Lantern needs 50 torches
    check('summary numbers',all(x in t for x in ['6\nBest floor','2\nWins','4/5\nHeroes','3/26\nAchievements']),t[:160])
    check('code readonly',pg.locator('#scc').get_attribute('readonly') is not None)
    check('code format',code.startswith('CC1-') and code==mkcode(orig),code[:40])
    pg.click('#ov [data-a=sc-copy]');pg.wait_for_timeout(150)
    check('copied',pg.locator('[data-a=sc-copy]').inner_text()=='Copied ✓')
    check('clipboard holds the code',pg.evaluate("navigator.clipboard.readText()")==code)
    check('export changes nothing',LS()==orig)
    pg.click('#ov [data-a=sc-home]');pg.wait_for_timeout(80);check('back to save code',T('#ov h2')=='Save code')
    pg.click('#ov [data-a=title]');pg.wait_for_timeout(80);check('back to title',pg.locator('#ov [data-a=start]').count()==1)
    # --- copy fallback: no clipboard API and execCommand refuses
    ctx2=b.new_context(viewport={'width':1280,'height':900});pg2=page(ctx2)
    pg2.add_init_script("Object.defineProperty(navigator,'clipboard',{get:()=>({writeText:()=>Promise.reject(new Error('no'))})});document.execCommand=()=>false;")
    pg2.goto(BASE+'?ads=off');pg2.wait_for_timeout(400)
    pg2.click('#ov [data-a=savecode]');pg2.click('#ov [data-a=sc-export]');pg2.click('#ov [data-a=sc-copy]');pg2.wait_for_timeout(150)
    sel=pg2.evaluate("(()=>{const t=document.getElementById('scc');return [t.selectionStart,t.selectionEnd,t.value.length,document.activeElement===t]})()")
    check('fallback message',pg2.locator('#scm').is_visible() and pg2.locator('#scm').inner_text()=='Select the code and copy it.')
    check('fallback selects the code',sel[0]==0 and sel[1]==sel[2] and sel[3],str(sel))
    check('button not marked copied',pg2.locator('[data-a=sc-copy]').inner_text()=='Copy')
    ctx2.close()
    # --- import on a "new device": other progress and a run in progress
    other=json.dumps({"bestFloor":1,"wins":0,"bestTime":0,"charIndex":0,"settings":{"muted":False}})
    pg.evaluate(f"localStorage.setItem('{KEY}',{json.dumps(other)});localStorage.setItem('{RUN}','{{\"v\":1,\"floorN\":3}}')");pg.reload();pg.wait_for_timeout(500)
    def paste(text):
        pg.click('#ov [data-a=savecode]');pg.click('#ov [data-a=sc-paste]');pg.wait_for_timeout(60)
        check('paste screen' ,T('#ov h2')=='Paste a save code' and pg.locator('#scp').get_attribute('placeholder')=='CC1-...' and 'You will see what the code contains before anything changes.' in T('#ov'))
        pg.fill('#scp',text);pg.click('#ov [data-a=sc-load]');pg.wait_for_timeout(100)
    ERR='That code does not look right. Check that you copied all of it.'
    def rejected(name,text):
        paste(text);ok_=T('#ov h2')=='Paste a save code' and ERR in T('#ov') and LS()==other and LS(RUN) is not None
        check(name,ok_,T('#ov')[:120]);check(name+': code kept in the field',pg.locator('#scp').input_value()==text)
        pg.click('#ov [data-a=sc-pback]');pg.click('#ov [data-a=title]');pg.wait_for_timeout(60)
    rejected('cut code rejected',code[:len(code)//2])
    rejected('cut end rejected',code[:-3])
    rejected('wrong checksum rejected',code[:-6]+('000000' if code[-6:]!='000000' else '111111'))
    rejected('wrong prefix rejected','CC2-'+code[4:])
    rejected('empty rejected','')
    rejected('not an object rejected',mkcode('[1,2,3]'))
    rejected('bad JSON rejected',mkcode('{"bestFloor":6,'))
    rejected('wrong types rejected',mkcode('{"bestFloor":"six","wins":2}'))
    rejected('wrong ach type rejected',mkcode('{"bestFloor":6,"wins":2,"ach":[1]}'))
    # spaces and line breaks, as messengers send them
    broken='  '+'\n'.join(code[i:i+37] for i in range(0,len(code),37)).replace('\n','\n ',3)+'\n '
    paste(broken);t=T('#ov')
    check('broken lines accepted',T('#ov h2')=='Load this progress?',t[:80])
    check('confirm summary',all(x in t for x in ['6\nBest floor','2\nWins','4/5\nHeroes','3/26\nAchievements']) and 'This replaces the progress on this device. It cannot be undone.' in t)
    check('confirm buttons',[x.inner_text() for x in pg.locator('#ov button').all()]==['Yes, load it','Cancel'])
    check('warning is red',pg.locator('#ov .scerr').evaluate("e=>getComputedStyle(e).color")=='rgb(255, 107, 94)')
    check('Cancel is focused first',pg.evaluate("document.activeElement.dataset.a")=='sc-no')
    pg.click('#ov [data-a=sc-no]');pg.wait_for_timeout(80)
    check('cancel changes nothing',LS()==other and LS(RUN) is not None and T('#ov h2')=='Paste a save code')
    pg.click('#ov [data-a=sc-load]');pg.wait_for_timeout(100)
    with pg.expect_navigation():pg.click('#ov [data-a=sc-yes]')
    pg.wait_for_timeout(500)
    check('import gives the same save',LS()==orig,'' if LS()==orig else LS()+' VS '+orig)
    check('import clears the run',LS(RUN) is None and pg.locator('[data-a=continue]').count()==0)
    keys=pg.evaluate("Object.keys(localStorage)")
    check('key stays candlecrypt.save.v1',[k for k in keys if k.startswith('candlecrypt.save')]==[KEY],str(keys))
    check('game reads the imported save',ev("best")==6 and ev("Save.get('wins')")==2 and ev("Ach.count()")==3 and ev("flameId")=='white' and ev("Save.get('tips')[1]")=='κερί ✓')
    check('export again gives the same code',ev("Save.exportCode()")==code)
    # --- an old save, from before achievements existed
    old='{"bestFloor":3,"wins":0,"bestTime":0,"charIndex":0,"settings":{"muted":false}}'
    paste(mkcode(old));t=T('#ov')
    check('old save summary',all(x in t for x in ['3\nBest floor','0\nWins','1/5\nHeroes','0/26\nAchievements']),t[:120])
    with pg.expect_navigation():pg.click('#ov [data-a=sc-yes]')
    pg.wait_for_timeout(500)
    check('old save loads',LS()==old and ev("best")==3 and ev("Ach.count()")==0 and T('#cn')=='Candle')
    pg.click('#ov [data-a=start]');pg.wait_for_timeout(200);check('old save plays',ev("state")=='play')
    ev("for(let i=0;i<60;i++)__k.step(1/60)");ev("togglePause()");pg.click('#ov [data-a=quit]');pg.wait_for_timeout(100)
    # --- keys typed into the code box stay in the box
    ev("Save.clearRun()");ev("showTitle()");ci0=ev("ci")
    pg.click('#ov [data-a=savecode]');pg.click('#ov [data-a=sc-paste]');pg.click('#scp')
    pg.keyboard.type('ad pe');pg.keyboard.press('ArrowLeft');pg.keyboard.press('ArrowRight');pg.keyboard.press('Escape')
    check('typing does not change hero or start',ev("ci")==ci0 and ev("state")=='title' and pg.locator('#scp').input_value()=='ad pe',pg.locator('#scp').input_value())
    pg.keyboard.press('Enter');pg.wait_for_timeout(80)
    check('Enter in the box = Load',ERR in T('#ov') and ev("state")=='title')
    # keyboard on the screen's buttons: Enter presses the button, never starts a run
    pg.focus('#ov [data-a=sc-pback]');pg.keyboard.press('Enter');pg.wait_for_timeout(80)
    check('Enter on Back goes back, no run',T('#ov h2')=='Save code' and ev("state")=='title')
    ev("document.activeElement.blur()");pg.keyboard.press('a');pg.keyboard.press('d');pg.keyboard.press('Enter');pg.wait_for_timeout(80)
    check('A/D/Enter ignored on save screens',ev("ci")==ci0 and ev("state")=='title' and T('#ov h2')=='Save code')
    # gamepad: D-pad moves between the buttons, B goes back
    ev("Input.padOn=true");ev("padFocus(1)");f1=pg.evaluate("document.activeElement.dataset.a");ev("padFocus(1)");f2=pg.evaluate("document.activeElement.dataset.a")
    check('pad moves focus',f1!=f2 and pg.locator('#ov .padfocus').count()==1,f'{f1} {f2}')
    pg.click('#ov [data-a=sc-paste]');ev("ov.querySelector('[data-a=pauseback],[data-a=title],[data-a=resume],[data-a=sc-home],[data-a=sc-pback],[data-a=sc-no]').click()")
    check('pad B target on paste screen is Back',T('#ov h2')=='Save code')
    ev("Input.padOn=false");pg.click('#ov [data-a=title]')
    pg.screenshot(path='/tmp/t35_title.png',clip=pg.locator('.screen').bounding_box())
    ctx.close()
    # --- itch.io: same files served from an itch hostname
    def itch(route,host):
        path=route.request.url[len(host):].split('?')[0] if route.request.url.startswith(host) else ''
        path=path or 'index.html'
        if path.endswith('js/game.js'):
            body=urllib.request.urlopen(BASE+path).read().decode();i=body.rstrip().rfind('}')
            route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript');return
        r=urllib.request.urlopen(BASE+path);route.fulfill(body=r.read(),content_type=r.headers.get('Content-Type'))
    for host in ['https://html.itch.zone/html/123/','https://zengrove.itch.io/candle-crypt/']:
        c3=b.new_context(viewport={'width':1280,'height':900});p3=c3.new_page();p3.on('pageerror',lambda e:errs.append(str(e)))
        p3.route(host+'**',(lambda h:lambda r:itch(r,h))(host))
        p3.goto(host);p3.wait_for_timeout(500)
        l=p3.locator('#ov [data-a=sc-itch]')
        check('itch line on '+host.split('/')[2],l.count()==1 and l.is_visible() and l.inner_text()=='Played the test version? Paste your save code')
        rb=p3.locator('#ov [data-a=start]').bounding_box();lb=l.bounding_box()
        check('itch line under Play',lb['y']>rb['y']+rb['height']-1)
        l.click();p3.wait_for_timeout(80);check('itch line opens paste',p3.locator('#ov h2').inner_text()=='Paste a save code')
        p3.click('#ov [data-a=sc-pback]');p3.wait_for_timeout(80);check('Back returns to title',p3.locator('#ov [data-a=start]').count()==1 and p3.locator('#ov [data-a=sc-itch]').count()==1)
        p3.evaluate("__ev('state=\"over\";showTitle()')");check('itch line after showTitle',p3.locator('#ov [data-a=sc-itch]').count()==1)
        c3.close()
    # --- phone, full screen landscape: every screen fits
    c4=b.new_context(viewport={'width':740,'height':360},is_mobile=True,has_touch=True,device_scale_factor=1);p4=page(c4)
    p4.goto(BASE+'?ads=off');p4.wait_for_timeout(400);ev4=lambda s:p4.evaluate(f"__ev({json.dumps(s)})")
    p4.evaluate(f"localStorage.setItem('{KEY}',{json.dumps(json.dumps(SAVE))})");p4.reload();p4.wait_for_timeout(400)
    ev4("document.body.classList.add('fs')");p4.wait_for_timeout(100)
    def fits(name):
        r=p4.evaluate("""(()=>{const o=document.getElementById('ov').getBoundingClientRect();
          return [...document.querySelectorAll('#ov h2,#ov button,#ov textarea,#ov .sum,#ov p')].filter(e=>e.offsetParent!==null).map(e=>{const b=e.getBoundingClientRect();return [e.tagName+'.'+(e.dataset.a||e.className),b.top>=o.top-0.5&&b.bottom<=o.bottom+0.5&&b.left>=o.left-0.5&&b.right<=o.right+0.5]})})()""")
        badb=[x[0] for x in r if not x[1]];check('fits in landscape: '+name,not badb,str(badb))
        p4.screenshot(path=f'/tmp/t35_fs_{name}.png')
    fits('title')
    p4.click('#ov [data-a=savecode]');fits('home')
    p4.click('#ov [data-a=sc-export]');fits('export')
    p4.click('#ov [data-a=sc-home]');p4.click('#ov [data-a=sc-paste]');fits('paste')
    p4.fill('#scp','CC1-nope-000000');p4.click('#ov [data-a=sc-load]');fits('paste-error')
    p4.fill('#scp',ev4("Save.exportCode()"));p4.click('#ov [data-a=sc-load]');fits('confirm')
    c4.close()
    # --- phones in landscape, full screen: the title fits with and without a run in progress;
    #     with a run (Continue button) the controls line is hidden, without it stays
    for w,h in [(740,360),(667,375),(640,360),(844,390)]:
        for run in [False,True]:
            c5=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1);p5=page(c5)
            p5.goto(BASE+'?ads=off');p5.wait_for_timeout(300)
            p5.evaluate(f"localStorage.setItem('{KEY}',{json.dumps(json.dumps(SAVE))})")
            if run:p5.evaluate(f"localStorage.setItem('{RUN}',JSON.stringify({{v:1,ci:1,floorN:3}}))")
            p5.reload();p5.wait_for_timeout(300);p5.evaluate("__ev(\"document.body.classList.add('fs')\")");p5.wait_for_timeout(80)
            r=p5.evaluate("(()=>{const o=document.getElementById('ov'),tk=o.querySelector('.tk');return [o.scrollHeight,o.clientHeight,!!o.querySelector('.cont'),!!tk&&tk.offsetParent!==null]})()")
            nm=f'{w}x{h} '+('with run' if run else 'no run')
            check('title fits '+nm,r[0]<=r[1] and r[2]==run,str(r))
            check('controls line '+('hidden' if run else 'shown')+' '+nm,r[3]==(not run))
            c5.close()
    check('no page errors',not errs,str(errs))
    b.close()
print(f'PASSED {len(ok)} FAILED {len(bad)} {bad}');sys.exit(1 if bad else 0)
