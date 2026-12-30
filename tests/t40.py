# Build 40: the flare's recharge look
# touch button: a thin #ffb12e ring on the rim fills clockwise from 12 o'clock (round ends, faint track),
# the icon stays whole and dimmed, ready = full ring + soft glow; the red flash on an early press is unchanged.
# HUD meter: no seconds; since build 48 no word either: the ring fills, and the key that throws the flare is beside it.
import sys, json, os, urllib.request
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
# every text the canvas draws in a frame (to read the HUD meter)
EXTRA="window.__ev=s=>eval(s);"
SPY="(()=>{if(window.__txt)return;window.__txt=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){window.__txt.push(String(t));return f.call(this,t,...a)}})()"
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
GAME=BASE+'index.html?ads=off'
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    # ---------------- touch button, phone landscape
    for w,h in [(844,390),(740,360),(640,360)]:
        nm=f'{w}x{h}'
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1);c.route('**/js/game.js',patch)
        pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(GAME);pg.wait_for_timeout(500)
        ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
        pg.locator('#ov [data-a=start]').tap();pg.wait_for_timeout(400);ev("banner=null")
        box0=pg.locator('#bombF').bounding_box()
        def look(cd):
            ev(f"P.flareCd={cd}");pg.wait_for_timeout(150)
            return pg.evaluate("""(()=>{const b=document.getElementById('bombF'),s=getComputedStyle(b),a=b.querySelector('.ring .arc'),t=b.querySelector('.ring .trk'),
              sa=getComputedStyle(a),st=getComputedStyle(t),sv=getComputedStyle(b.querySelector('.ring')),i=b.querySelector('.fli'),si=getComputedStyle(i),fl=i.querySelector('polygon').getBoundingClientRect();
              const ib=i.getBoundingClientRect(),bb=b.getBoundingClientRect(),cx=(bb.left+bb.right)/2,cy=(bb.top+bb.bottom)/2,R=bb.width/2;
              const far=Math.max(...[[ib.left,ib.top],[ib.right,ib.top],[ib.left,ib.bottom],[ib.right,ib.bottom]].map(([x,y])=>Math.hypot(x-cx,y-cy)));
              return {cool:b.classList.contains('cool'),dash:a.style.strokeDasharray,arcOp:sa.opacity,stroke:sa.stroke,cap:sa.strokeLinecap,width:parseFloat(sa.strokeWidth),
               trk:st.stroke,rot:sv.transform,bg:s.backgroundImage,shadow:s.boxShadow,filter:si.filter,iconVis:si.visibility!=='hidden'&&si.display!=='none'&&parseFloat(si.opacity)>0.5,
               flame:fl.width>10&&fl.height>10,iconInside:far<R-4,ringPx:parseFloat(sa.strokeWidth)*bb.width/100}})()""")
        a=look("P.flareMax*0.7");z=look("P.flareMax*0.3");r=look(0)
        d=lambda L:float(L['dash'].replace(',',' ').split()[0]) if L['dash'] else -1
        check('30% recharged: ring 30% full '+nm,a['cool'] and abs(d(a)-30)<=2,str(a['dash']))
        check('70% recharged: ring 70% full '+nm,z['cool'] and abs(d(z)-70)<=2,str(z['dash']))
        check('ready: ring full '+nm,not r['cool'] and abs(d(r)-100)<=0.01 and r['arcOp']=='1',str(r['dash']))
        check('ring colour #ffb12e, round ends '+nm,a['stroke']=='rgb(255, 177, 46)' and a['cap']=='round',str([a['stroke'],a['cap']]))
        check('unfilled part is faint white '+nm,a['trk'].replace(' ','') in ('rgba(255,255,255,0.1)',),a['trk'])
        check('ring starts at 12 o\'clock and fills clockwise '+nm,a['rot'].startswith('matrix(0, -1, 1, 0') or 'rotate(-90' in a['rot'],a['rot'])
        check('ring is thin (about the border, 2-4px) '+nm,2<=a['ringPx']<=4,str(round(a['ringPx'],2)))
        check('nothing painted over the icon while recharging '+nm,a['bg']=='none' and z['bg']=='none',str([a['bg'],z['bg']]))
        check('icon whole and inside the ring '+nm,a['iconVis'] and a['iconInside'] and a['flame'] and z['flame'],str([a['iconVis'],a['iconInside'],a['flame']]))
        check('icon dimmed while recharging, normal when ready '+nm,a['filter']!='none' and r['filter']=='none',str([a['filter'],r['filter']]))
        check('soft warm glow only when ready '+nm,'255, 177, 46' in r['shadow'] and a['shadow']=='none',str([r['shadow'],a['shadow']]))
        box1=pg.locator('#bombF').bounding_box()
        check('button place and size unchanged '+nm,box0==box1 and abs(box1['width']-66)<0.5,str(box1))
        # early press: the red flash as before (shake + red border + red flash)
        ev("P.flareCd=5;flareNo=-9");pg.locator('#bombF').tap();pg.wait_for_timeout(60)
        dn=pg.evaluate("(()=>{const b=document.getElementById('bombF'),s=getComputedStyle(b);return {deny:b.classList.contains('deny'),anim:s.animationName,border:s.borderTopColor}})()")
        check('early press: red flash unchanged '+nm,dn['deny'] and 'deny' in dn['anim'] and 'fdeny' in dn['anim'] and dn['border']=='rgb(255, 90, 74)',str(dn))
        ev("P.flareCd=0");pg.wait_for_timeout(100)
        if w==740:
            for nmx,cd in [('30','P.flareMax*0.7'),('70','P.flareMax*0.3'),('ready','0')]:
                ev(f"P.flareCd={cd}");pg.wait_for_timeout(700);ev(f"P.flareCd={cd}");pg.wait_for_timeout(60);bb=pg.locator('#bombF').bounding_box()   # past the ready pulse
                pg.screenshot(path=f'/tmp/t40_flare_{nmx}.png',clip={'x':bb['x']-40,'y':bb['y']-30,'width':bb['width']+80,'height':bb['height']+60})
        c.close()
    # ---------------- HUD meter on desktop: no seconds, the ring, the key
    c=b.new_context(viewport={'width':1100,'height':760});c.route('**/js/game.js',patch)
    pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(GAME);pg.wait_for_timeout(500);pg.click('#ov [data-a=start]');pg.wait_for_timeout(300)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    pg.evaluate(SPY)
    def texts(cd):
        ev(f"banner=null;P.flareCd={cd};window.__txt=[];draw()");return ev("window.__txt")
    # the ring around the small icon: colour, start and end; and how strong the icon is painted
    def ring(cd):return ev("(()=>{banner=null;P.flareCd="+cd+";const p=CanvasRenderingContext2D.prototype,A=p.arc,S=p.stroke,I=Look.flareIcon,arc=[],icon=[];let q=null;p.arc=function(x,y,r,a,b){q=r===12?[a,b]:null;return A.apply(this,arguments)};p.stroke=function(){if(q&&!String(this.strokeStyle).startsWith('rgba'))arc.push([this.strokeStyle,...q]);q=null;return S.apply(this,arguments)};Look.flareIcon=(c,...z)=>{icon.push(+c.globalAlpha.toFixed(2));return I(c,...z)};try{hud()}finally{p.arc=A;p.stroke=S;Look.flareIcon=I}return {arc,icon}})()")
    import re
    for cd,lab in [("P.flareMax*0.95",'just thrown'),("P.flareMax*0.5",'half'),("0.4",'almost')]:
        t=texts(cd);secs=[x for x in t if re.fullmatch(r'\d+s',x)]
        check(f'HUD while recharging ({lab}): no seconds and no "Flare"',not secs and 'Flare' not in t,str(secs))
        r=ring(cd);k=float(ev(f"1-({cd})/P.flareMax"));check(f'HUD while recharging ({lab}): the ring is as full as the flare, from 12 o\'clock, darker, the icon dimmed',len(r['arc'])==1 and r['arc'][0][0]=='#b06a34' and abs(r['arc'][0][1]+1.5708)<.001 and abs((r['arc'][0][2]-r['arc'][0][1])/6.28319-k)<.01 and r['icon']==[.42],r)
    r=ring("0");check('HUD when ready: full ring #ffb12e, the icon bright',len(r['arc'])==1 and r['arc'][0][0]=='#ffb12e' and abs(r['arc'][0][2]-r['arc'][0][1]-6.28319)<.001 and r['icon']==[1],r)
    t=texts("0");check('HUD when ready: the key beside it','E' in t,str(t))
    # the HUD ring still fills (drawn as an arc around the small icon)
    ev("P.flareCd=P.flareMax*0.5;draw()");pg.wait_for_timeout(50)
    bb=pg.locator('#cv').bounding_box()
    pg.screenshot(path='/tmp/t40_hud_cool.png',clip={'x':bb['x'],'y':bb['y']+bb['height']-70,'width':260,'height':70})
    ev("P.flareCd=0;draw()");pg.screenshot(path='/tmp/t40_hud_ready.png',clip={'x':bb['x'],'y':bb['y']+bb['height']-70,'width':260,'height':70})
    # the same meter is used with a gamepad (it is the one HUD meter); it shows no seconds there either
    ev("Object.defineProperty(Input,'padOn',{configurable:true,get:()=>true})");t=texts("P.flareMax*0.5");check('gamepad: no seconds either, and its own button',not [x for x in t if re.fullmatch(r'\d+s',x)] and 'RT' in t and 'E' not in t,str(t))
    bn=pg.get_attribute('#version','data-build');check('build number 40 or later, players see only the version',int(bn)>=40 and pg.inner_text('#version').startswith('v1.'),bn)
    c.close()
    check('no page errors',not errs,str(errs[:3]))
    b.close()
print(f'{len(ok)} passed, {len(bad)} failed')
sys.exit(1 if bad else 0)
