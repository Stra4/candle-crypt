# Build 37: one layout for touch controls in landscape, everywhere
# (full screen, no full screen, full screen refused, inside an iframe on another origin, iframe 960x600)
import sys, json, os, threading, functools, http.server, urllib.request, tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
EXTRA="window.__ev=s=>eval(s);"
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
par=tempfile.mkdtemp(prefix='cc37-')
GAME=BASE+'index.html?ads=off'
VP='<meta name="viewport" content="width=device-width,initial-scale=1">'
open(os.path.join(par,'fill.html'),'w').write(f'<!DOCTYPE html>{VP}<body style="margin:0"><iframe id="f" src="{GAME}" style="position:fixed;inset:0;width:100%;height:100%;border:0" allowfullscreen></iframe></body>')
open(os.path.join(par,'fixed.html'),'w').write(f'<!DOCTYPE html>{VP}<body style="margin:0;background:#333"><iframe id="f" src="{GAME}" width="960" height="600" style="border:0" allowfullscreen></iframe></body>')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8793),functools.partial(http.server.SimpleHTTPRequestHandler,directory=par))
threading.Thread(target=srv.serve_forever,daemon=True).start()
PARENT='http://127.0.0.1:8793/'   # another origin than the game (localhost:8765), like itch.io
DENY="Element.prototype.requestFullscreen=function(){return Promise.reject(new Error('denied'))};"
# everything measured in the game's own window (the iframe's, when embedded)
MEASURE="""(()=>{const R=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]},c=cv.getBoundingClientRect(),FR=Input.FR;
 const w=(x0,y0,x1,y1)=>[c.left+OX+x0*S,c.top+OY+y0*S,c.left+OX+x1*S,c.top+OY+y1*S];
 const vis=id=>{const e=document.getElementById(id);return e.offsetParent!==null||getComputedStyle(e).position==='fixed'&&getComputedStyle(e).display!=='none'};
 return {gv:document.body.classList.contains('gv'),fs:document.body.classList.contains('fs'),vw:innerWidth,vh:innerHeight,FR,
  L:[c.left+95,c.top+VH-95],R:[c.left+VW-95,c.top+VH-95],
  flare:R(document.getElementById('bombF')),flareOn:vis('bombF'),pause:R(document.getElementById('pz2')),pauseOn:vis('pz2'),
  exit:R(document.getElementById('fsx')),exitOn:vis('fsx'),pads:[...document.querySelectorAll('.pad,.bw')].some(e=>e.offsetParent!==null),
  wax:w(10,8,14+P.maxHp*13+26,30),map:w(W-96,4,W,46),floor:w(W-200,12,W-100,36),bottom:w(10,H-40,150,H-8)}})()"""
def rect_hit(a,b):return not(a[2]<=b[0] or a[0]>=b[2] or a[3]<=b[1] or a[1]>=b[3])
def circ_hit(r,cx,cy,rad):
    fx=min(max(cx,r[0]),r[2]);fy=min(max(cy,r[1]),r[3]);return ((fx-cx)**2+(fy-cy)**2)**0.5<rad
CASES=[('page, Play','page','start',False),('page, Play full screen','page','fsplay',False),('page, full screen refused','page','fsplay',True),
       ('iframe, Play','fill','start',False),('iframe, full screen refused','fill','fsplay',True),
       ('iframe 960x600, Play','fixed','start',False),('iframe 960x600, full screen refused','fixed','fsplay',True)]
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for w,h in [(844,390),(740,360),(640,360)]:
        flares={}
        for name,where,btn,deny in CASES:
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1)
            c.route('**/js/game.js',patch)
            if deny:c.add_init_script(DENY)
            pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
            if where=='page':pg.goto(GAME);pg.wait_for_timeout(500);F=pg.main_frame
            else:pg.goto(PARENT+where+'.html');pg.wait_for_timeout(800);F=[x for x in pg.frames if x.url==GAME][0]
            ev=lambda s:F.evaluate(f"__ev({json.dumps(s)})")
            F.locator(f'#ov [data-a={btn}]').tap();pg.wait_for_timeout(500)
            ev("banner=null");m=ev(MEASURE);nm=f'{w}x{h} {name}'
            check('game view '+nm,m['gv'] and not m['pads'] and ev("state")=='play',str([m['gv'],m['pads']]))
            check('sticks at the same height '+nm,abs(m['L'][1]-m['R'][1])<=4 and m['L'][0]<m['vw']/2<m['R'][0],str([m['L'],m['R']]))
            check('sticks at the bottom corners '+nm,m['L'][1]>m['vh']*0.55 and m['L'][0]<m['vw']*0.25 and m['R'][0]>m['vw']*0.75)
            F_=m['flare'];reach=m['FR']*1.3+m['FR']*0.42+12   # stick travel + knob + a thumb
            check('flare above Sparks '+nm,m['flareOn'] and F_[3]<m['R'][1] and abs((F_[0]+F_[2])/2-m['R'][0])<=20,str([round(x) for x in F_]))
            check('flare clear of the Sparks thumb '+nm,not circ_hit(F_,m['R'][0],m['R'][1],reach))
            check('flare clear of the map '+nm,not rect_hit(F_,m['map']) and not rect_hit(F_,m['floor']))
            check('flare on screen '+nm,F_[1]>=0 and F_[3]<=m['vh'] and F_[2]<=m['vw'])
            Pz=m['pause']
            check('pause visible '+nm,m['pauseOn'] and Pz[0]>=0 and Pz[1]>=0 and Pz[3]<=m['vh'])
            hits=[k for k in ['wax','map','floor','bottom','flare'] if rect_hit(Pz,m[k])]+[k for k in ['L','R'] if circ_hit(Pz,m[k][0],m[k][1],reach)]
            if m['exitOn']:hits+=['exit:'+k for k in ['wax','map','bottom','flare'] if rect_hit(m['exit'],m[k])]+['exit:'+k for k in ['L','R'] if circ_hit(m['exit'],m[k][0],m[k][1],reach)]
            check('pause covers nothing '+nm,not hits,str(hits))
            check('Exit only with full screen '+nm,m['exitOn']==m['fs'])
            # a real thumb: down near each default stick place, then up as far as it goes -> the stick moves, the flare is never under it
            def drag(x,y,dy):
                ev(f"(()=>{{const o={{pointerId:7,pointerType:'touch',bubbles:true,isPrimary:true}};cv.dispatchEvent(new PointerEvent('pointerdown',{{...o,clientX:{x},clientY:{y}}}));cv.dispatchEvent(new PointerEvent('pointermove',{{...o,clientX:{x},clientY:{y+dy}}}))}})()")
                v=ev("[Input.sticks.L.y,Input.sticks.R.y]")
                ev(f"cv.dispatchEvent(new PointerEvent('pointerup',{{pointerId:7,pointerType:'touch',bubbles:true,clientX:{x},clientY:{y+dy}}}))");return v
            vl=drag(m['L'][0],m['L'][1],-60);vr=drag(m['R'][0],m['R'][1],-60)
            check('touch moves the sticks '+nm,vl[0]<-0.5 and vr[1]<-0.5,str([vl,vr]))
            top=m['R'][1]-m['FR']*1.3-12
            under=F.evaluate(f"document.elementFromPoint({m['R'][0]},{top}).id")
            check('aiming up from Sparks lands on the game, not the flare '+nm,under=='cv',under)
            flares[name]=[round(x) for x in F_]
            pg.screenshot(path=f'/tmp/t37_{w}_{where}_{btn}{"_denied" if deny else ""}.png');c.close()
        same=[k for k in flares if 'iframe 960' not in k]
        check(f'flare in the same place in every mode {w}x{h}',len({tuple(flares[k]) for k in same})==1,str(flares))
    # portrait is untouched: the page with the sticks under the game
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(GAME);pg.wait_for_timeout(400)
    pg.tap('#ov [data-a=start]');pg.wait_for_timeout(300)   # since build 44 the controls show only during play
    check('portrait keeps the page layout',not pg.evaluate("document.body.classList.contains('gv')") and pg.locator('#padR').is_visible() and pg.locator('#pz').is_visible())
    c.close()
    # desktop is untouched too
    c=b.new_context(viewport={'width':1280,'height':900});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(GAME);pg.wait_for_timeout(300)
    check('desktop keeps the page layout',not pg.evaluate("document.body.classList.contains('gv')") and pg.locator('.guide').is_visible())
    c.close()
    check('no page errors',not errs,str(errs[:3]))
    b.close()
srv.shutdown()
print(f'PASSED {len(ok)} FAILED {len(bad)} {bad}');sys.exit(1 if bad else 0)
