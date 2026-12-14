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
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':1280,'height':900});pg=ctx.new_page()
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("if(!sessionStorage.getItem('cl')){try{localStorage.clear()}catch(e){};sessionStorage.setItem('cl','1')}")
    pg.route('**/js/game.js',patch)
    pg.goto(BASE+'?ads=off');pg.wait_for_timeout(600)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    T=lambda sel:pg.locator(sel).inner_text()
    # --- hero select
    check('starts on Candle',T('#cn')=='Candle' and not pg.locator('#ov [data-a=start]').is_disabled())
    pg.click('#ov [data-a=next]');pg.wait_for_timeout(100)
    check('Tallow locked',T('#cn')=='Tallow' and 'Defeat the Warden 0/3' in T('#cd') and pg.locator('#ov [data-a=start]').is_disabled(),T('#cd'))
    pg.screenshot(path='/tmp/t33_locked.png',clip=pg.locator('.screen').bounding_box())
    pg.keyboard.press('Enter');pg.wait_for_timeout(150);check('locked hero cannot start',ev('state')=='title')
    ev("ci=1;renderPick()");pg.click('#ov [data-a=next]');pg.wait_for_timeout(80);check('Match locked text',T('#cn')=='Match' and T('#cd').endswith('Defeat the Hollow Wick'),T('#cd'))
    pg.click('#ov [data-a=next]');pg.wait_for_timeout(80);check('Lantern progress',('Light torches 0/50' in T('#cd')),T('#cd'))
    pg.click('#ov [data-a=next]');pg.wait_for_timeout(80);pg.click('#ov [data-a=next]');pg.wait_for_timeout(80)
    check('back to Candle',T('#cn')=='Candle')
    check('flame button hidden with one flame',pg.locator('#fl').is_hidden())
    # --- achievements screen from title
    pg.click('#ov [data-a=achs]');pg.wait_for_timeout(120);t=T('#ov')
    check('achievements screen',t.startswith('Achievements') and '0 of 26' in t and '???' in t and 'Seal Breaker' in t and '0/20' in t)
    pg.click('#ov [data-a=title]');pg.wait_for_timeout(120);check('back to title',pg.locator('#ov [data-a=start]').count()==1)
    # --- a run
    pg.click('#ov [data-a=start]');pg.wait_for_timeout(300);check('playing',ev('state')=='play')
    ev("(()=>{const q=cur.sconces.length?cur.sconces[0]:null;if(q){q.lit=false;lightSc(q)}})()")
    # a normal room with torches: light them all
    ev("(()=>{const r=[...rooms.values()].find(r=>r.type==='normal'&&r.sconces.length);r.sconces.forEach(q=>q.lit=false);cur=r;r.allLit=false;r.sconces.forEach(q=>lightSc(q))})()")
    st=ev("Save.get('ach').stats");check('torches counted',st.get('torches',0)>=2,str(st));check('room lit counted',st.get('roomsLit')==1)
    # finish floor 1 untouched
    ev("P.hp=P.maxHp;RS.ach.floorHurt=false");ev("nextFloor()");pg.wait_for_timeout(100)
    check('first flicker + untouched',ev("Ach.has('first_flicker')&&Ach.has('untouched')"))
    check('toast shows',pg.locator('#toast.show').count()==1 and 'achievement' in T('#toast').lower(),T('#toast'))
    # floor 2: one wax all the way, every room cleared -> Barely Burning
    check('barely armed only on 1 wax',ev('RS.ach.barely')==False)
    ev("P.hp=1;floorStart()");check('barely armed',ev('RS.ach.barely')==True)
    ev("[...rooms.values()].forEach(r=>{if(r.type==='normal'||r.type==='boss')r.cleared=true})");ev("RS.ach.floorHurt=true;nextFloor()")
    check('barely burning',ev("Ach.has('barely_burning')"))
    check('deeper still on floor 3',ev("Ach.has('deeper_still')"))
    # negative: wax picked up on the floor
    ev("Save.set('ach',Object.assign(Save.get('ach'),{}));P.hp=1;floorStart();P.hp=2");ev("update(1/60)");check('wax pickup breaks it',ev('RS.ach.barely')==False)
    # hurt sets the floor flag, a moth dive is remembered
    ev("P.inv=0;RS.ach.floorHurt=false;P.hp=5");ev("(()=>{const m=mkBoss('moth',P.x,P.y);m.ch=0.4;hitSrc=m;window.__force=1;hurt(1);window.__force=0})()")
    check('hurt marks floor',ev('RS.ach.floorHurt')==True);check('moth dive remembered',ev('RS.ach.mothDive')==True)
    # eclipse hit while closed
    ev("RS.ach.eclipseBad=false");ev("(()=>{const e=mkBoss('eclipse',300,200);e.wake=0;e.open=false;e.inv=0;cur.en.push(e);damage(e,1)})()");check('eclipse closed hit',ev('RS.ach.eclipseBad')==True)
    # flare: 5 kills + a Shade
    ev("cur.en.length=0;for(let i=0;i<5;i++){const e=mk('slime',360+i*4,216);e.wake=0;e.hp=1;cur.en.push(e)}const g=mk('ghost',350,216);g.wake=0;g.app=0;g.hp=1;cur.en.push(g);explode({x:360,y:216})")
    check('pyromaniac',ev("Ach.has('pyromaniac')"));check('shadow boxer',ev("Ach.has('shadow_boxer')"))
    # secret room
    ev("(()=>{const s=[...rooms.values()].find(r=>r.type==='secret');const d=Object.keys(s.doors)[0];cur=s.doors[d];go(OPP[d])})()")
    check('crack in the wall',ev("Ach.has('crack_in_wall')"))
    # Warden x3 -> Tallow
    for i in range(3):ev("cur={...cur,boss:'warden',type:'boss'};RS.ach.bossHurt=true;RS.ach.bossLit=true;bossBeaten()")
    print('ww',ev("Ach.stat('wardenWins')"),ev("Save.get('ach').stats"));check('warden wins 3',ev("Ach.stat('wardenWins')")>=3);check('tallow open',ev("Ach.heroOpen('tallow')"))
    # death early -> Burnt Out, new hero on the game-over screen
    ev("cur=[...rooms.values()][0];RS.ach.cleared=1;P.inv=0;P.hp=1;state='play';window.__force=1;hurt(5);window.__force=0")
    pg.wait_for_timeout(150);t=T('#ov')
    check('burnt out',ev("Ach.has('burnt_out')"));check('game over shows new hero','New hero unlocked: Tallow' in t,t[:400])
    check('game over lists achievements','Achievements this run:' in t)
    # a win as Candle -> Match unlocked, Last Light, Speed Burn, white flame
    ev("state='play';RS.ach.got=[];runT=600;win()");pg.wait_for_timeout(150);t=T('#ov')
    check('win achievements',ev("Ach.has('last_light')&&Ach.has('speed_burn')"));check('win shows Match unlocked',pg.locator('#ov .newh').count()==1 and 'Match' in T('#ov .newh'),t[:300])
    check('Match open',ev("Ach.heroOpen('match')"))
    # title: flame button now there, cycle to White
    pg.click('#ov [data-a=title]');pg.wait_for_timeout(150)
    check('flame button shows',pg.locator('#fl').is_visible() and 'Orange' in T('#fl'))
    pg.click('#fl');pg.wait_for_timeout(80);check('flame cycles',('White' in T('#fl')) and ev("Save.get('flame')")=='white')
    check('flame used in drawing',ev("flameCol().o")=='#e8eeff')
    # pause -> achievements -> back to pause
    pg.click('#ov [data-a=start]');pg.wait_for_timeout(200);pg.keyboard.press('KeyP');pg.wait_for_timeout(120)
    pg.click('#ov [data-a=achs]');pg.wait_for_timeout(120);check('achievements from pause',T('#ov').startswith('Achievements'))
    pg.click('#ov [data-a=pauseback]');pg.wait_for_timeout(120);check('back to pause','Paused' in T('#ov'))
    pg.screenshot(path='/tmp/t33_pause.png',clip=pg.locator('.screen').bounding_box())
    pg.click('#ov [data-a=achs]');pg.wait_for_timeout(120);pg.screenshot(path='/tmp/t33_achs.png',clip=pg.locator('.screen').bounding_box());pg.click('#ov [data-a=pauseback]');pg.wait_for_timeout(80)
    # an old saved run without the new field still loads
    pg.click('#ov [data-a=quit]');pg.wait_for_timeout(150)
    ev("(()=>{const r=Save.getRun();delete r.RS.ach;Save.setRun(r)})()");pg.reload();pg.wait_for_timeout(600)
    pg.click('#ov [data-a=continue]');pg.wait_for_timeout(250);check('old save continues',ev('state')=='play' and ev('RS.ach.floorHurt')==True)
    check('no page errors',not errs,str(errs[:3]))
    # --- ?unlock=all opens everything for the visit only
    pg2=ctx.new_page();pg2.goto(BASE+'?ads=off&unlock=all');pg2.wait_for_timeout(500)
    for i in range(4):pg2.click('#ov [data-a=next]');pg2.wait_for_timeout(60)
    check('unlock=all opens Tealight',pg2.locator('#cn').inner_text()=='Tealight' and not pg2.locator('#ov [data-a=start]').is_disabled())
    check('unlock=all not saved',pg2.evaluate("Save.get('ach').stats.floorMax||0")<5)
    b.close()
print('PASSED',len(ok),'FAILED',len(bad),bad)
