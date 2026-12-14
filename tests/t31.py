import sys, time, urllib.request, json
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
def check(name,cond,info=''):
    (ok if cond else bad).append(name);print(('PASS ' if cond else 'FAIL ')+name,info,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("try{localStorage.clear()}catch(e){}")
    pg.route('**/js/game.js',patch)
    pg.goto(BASE+'?ads=off');pg.wait_for_timeout(700)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    # title: copyright + credits
    check('title copyright',pg.locator('.ov .copy').inner_text().strip(' ·').startswith('© 2026 Zengrove Games'))
    pg.click('.ov [data-a=credits]');pg.wait_for_timeout(150)
    t=pg.locator('#ov').inner_text();check('credits from title','Credits' in t and 'Zengrove Games' in t and 'Open Font License' in t)
    pg.click('#ov [data-a=title]');pg.wait_for_timeout(150);check('back to title',pg.locator('#ov [data-a=start]').count()==1)
    check('keys line',('right click' in pg.locator('.ov .keys').inner_text()))
    pg.click('#ov [data-a=start]');pg.wait_for_timeout(500)
    check('playing',ev("state")=='play')
    box=pg.locator('#cv').bounding_box()
    toScr=lambda gx,gy:(box['x']+ev('OX')+gx*ev('S'),box['y']+ev('OY')+gy*ev('S'))
    # mouse aim switches on after a real move
    P=ev('[P.x,P.y]');tx,ty=toScr(P[0]+150,P[1]-80)
    pg.mouse.move(tx-40,ty,steps=2);pg.mouse.move(tx,ty,steps=6);pg.wait_for_timeout(150)
    check('mouse on after move',ev('Input.mouse.on'))
    a=ev('[P.ax,P.ay,P.x,P.y]');import math
    dx,dy=P[0]+150-a[2],P[1]-80-(a[3]-6);d=math.hypot(dx,dy)
    check('faces cursor',abs(a[0]-dx/d)<0.05 and abs(a[1]-dy/d)<0.05,str(a[:2]))
    check('cursor hidden',ev("document.body.classList.contains('mouseaim')"))
    # hold left: throws sparks toward the cursor
    pg.mouse.down();pg.wait_for_timeout(500);n=ev('tears.length');v=ev('tears.length?[tears[tears.length-1].vx,tears[tears.length-1].vy]:null')
    check('left hold throws',n>0 and v and v[0]>0 and v[1]<0,f'n={n} v={v}')
    pg.mouse.up();pg.wait_for_timeout(1100);check('release stops',ev('tears.length')==0)
    # right click: flare
    ev('P.flareCd=0');pg.mouse.click(tx,ty,button='right');pg.wait_for_timeout(100)
    check('right click flare',ev('P.flareCd>0'),str(ev('P.flareCd')))
    # chorded: hold left, press right
    pg.wait_for_timeout(1500);ev('P.flareCd=0');pg.mouse.down();pg.wait_for_timeout(100);pg.mouse.down(button='right');pg.wait_for_timeout(100)
    check('flare while shooting',ev('P.flareCd>0'));pg.mouse.up(button='right');pg.mouse.up()
    # context menu blocked
    check('context menu blocked',pg.evaluate("(()=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});document.getElementById('cv').dispatchEvent(e);return e.defaultPrevented})()"))
    # arrows switch back to keyboard aiming
    pg.keyboard.down('ArrowLeft');pg.wait_for_timeout(400)
    check('arrows turn mouse off',not ev('Input.mouse.on'));check('arrows aim left',ev('P.ax')<-0.9)
    pg.keyboard.up('ArrowLeft');pg.wait_for_timeout(100)
    check('cursor shown again',not ev("document.body.classList.contains('mouseaim')"))
    # tiny bump does not switch back; a real move does
    pg.mouse.move(tx+5,ty+3,steps=2);pg.wait_for_timeout(100);check('bump ignored',not ev('Input.mouse.on'))
    pg.mouse.move(tx+80,ty+40,steps=6);pg.wait_for_timeout(100);check('real move switches on',ev('Input.mouse.on'))
    # touch then fake mouse: ignored
    pg.evaluate("window.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}))")
    check('touch turns mouse off',not ev('Input.mouse.on'))
    pg.evaluate("document.getElementById('cv').dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true,cancelable:true,clientX:600,clientY:400}))")
    check('compat mouse after touch ignored',not ev('Input.mouse.down') and not ev('Input.mouse.on'))
    pg.evaluate("window.dispatchEvent(new MouseEvent('mouseup',{button:0}))")
    # pause menu: credits + back
    pg.wait_for_timeout(1100)
    pg.keyboard.press('KeyP');pg.wait_for_timeout(150);check('paused',ev('state')=='pause')
    pg.click('#ov [data-a=credits]');pg.wait_for_timeout(150);check('credits from pause','Credits' in pg.locator('#ov').inner_text())
    pg.click('#ov [data-a=pauseback]');pg.wait_for_timeout(150);check('back to pause','Paused' in pg.locator('#ov').inner_text())
    pg.click('#ov [data-a=howto]');pg.wait_for_timeout(150);check('howto mentions mouse','right click' in pg.locator('#ov').inner_text())
    pg.click('#ov [data-a=pauseback]');pg.wait_for_timeout(150);pg.click('#ov [data-a=resume]');pg.wait_for_timeout(200)
    check('resumed',ev('state')=='play')
    # clicking Resume must not leave the mouse "held"
    check('no stuck shooting',not ev('Input.mouse.down'))
    # reticle screenshot
    pg.mouse.move(tx-30,ty+20,steps=8);pg.wait_for_timeout(200);pg.screenshot(path='/tmp/t31_play.png',clip={'x':box['x'],'y':box['y'],'width':box['width'],'height':box['height']})
    # a short random run with the mouse: no errors
    import random;random.seed(3)
    for i in range(60):
        gx,gy=random.uniform(60,660),random.uniform(60,380);sx,sy=toScr(gx,gy);pg.mouse.move(sx,sy,steps=3)
        if i%3==0:pg.mouse.down()
        if i%3==2:pg.mouse.up()
        if i%10==5:pg.mouse.click(sx,sy,button='right')
        k=random.choice(['KeyW','KeyA','KeyS','KeyD']);pg.keyboard.down(k);pg.wait_for_timeout(120);pg.keyboard.up(k)
    pg.mouse.up()
    check('no page errors',not errs,str(errs[:3]))
    b.close()
print('PASSED',len(ok),'FAILED',len(bad),bad)
