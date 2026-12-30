# Build 38: fixes before launch
# Shades (and every random teleport/spawn) only land on open floor, no loot ever stuck in terrain,
# a quiet empty room behind the title after a win, a death or Save & quit, Continue still works.
import sys, json, os, urllib.request
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
EXTRA="window.__ev=s=>eval(s);hud=(o=>function(){window.__hud=(window.__hud||0)+1;return o()})(hud);"
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
GAME=BASE+'index.html?ads=off'
# independent of the game's own helpers: is (x,y) inside a rock, a cave wall, lava or outside the floor?
BLOCKED="""window.__blocked=(x,y,m)=>{const c=__k.s.cur;if(x<48||x>672||y<48||y>384)return 'out';
 for(const k of c.rocks)if(x>k.x-m&&x<k.x+48+m&&y>k.y-m&&y<k.y+48+m)return k.wall?'wall':'rock';
 for(const l of c.lava)if(x>l.x-m&&x<l.x+48+m&&y>l.y-m&&y<l.y+48+m)return 'lava';return ''};"""
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    c=b.new_context(viewport={'width':1100,'height':760});c.route('**/js/game.js',patch)
    pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(GAME);pg.wait_for_timeout(600)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    ev(BLOCKED)

    # --- first load: a quiet first room, no HUD
    ev("window.__hud=0;__k.step(1/60)")
    s=ev("({st:state,f:floorN,t:cur.type,en:cur.en.length,hud:window.__hud})")
    check('first load: quiet first room',s['st']=='title' and s['f']==1 and s['t']=='start' and s['en']==0,str(s))
    check('first load: no HUD behind the title',s['hud']==0,str(s))

    pg.click('#ov [data-a=start]');pg.wait_for_timeout(200)
    ev("window.__hud=0;__k.step(1/60)")
    check('HUD drawn while playing',ev("window.__hud")>0)

    # --- 1. Shades never teleport into terrain
    SHADE="""(()=>{const out={rooms:0,tele:0,bad:[],moved:0,stay:0};
     for(let f=2;f<=10;f++){__k.setFloor(f);
      for(const r of rooms.values()){if(r.type!=='normal'||!(r.rocks.length||r.lava.length))continue;out.rooms++;
       r.spawned=true;__k.setCur(r);r.en=[];
       for(let n=0;n<30;n++){
        let px,py;do{px=rnd(70,650);py=rnd(70,362)}while(__blocked(px,py,14));P.x=px;P.y=py;
        const e=mk('ghost',CX,CY);e.wake=0;r.en=[e];e.tt=0;e.app=0;const ox=e.x,oy=e.y;
        update(1/60);if(e.app>0){out.tele++;if(e.x!==ox||e.y!==oy)out.moved++;else out.stay++;
         const w=__blocked(e.x,e.y,0);if(w)out.bad.push([f,r.x,r.y,Math.round(e.x),Math.round(e.y),w])}}}}
     cur.en=[];return out})()"""
    s=ev(SHADE)
    check('Shade test covered many rooms with terrain',s['rooms']>=40 and s['tele']>=1000,str({k:s[k] for k in ('rooms','tele','moved','stay')}))
    check('Shade never lands in a rock, wall, lava or outside the floor',not s['bad'],str(s['bad'][:5]))
    check('Shade still teleports (it moves almost every time)',s['moved']>=s['tele']*0.95,str([s['moved'],s['stay']]))

    # the old rule (clamp to the room only) would have failed on these rooms: the test is not trivially green
    s=ev("""(()=>{let bad=0;for(let f=2;f<=6;f++){__k.setFloor(f);for(const r of rooms.values()){if(r.type!=='normal'||!r.rocks.length)continue;__k.setCur(r);r.en=[];
      for(let n=0;n<40;n++){const a=rnd(0,6.28);const x=lim(CX+Math.cos(a)*170,61,659),y=lim(CY+Math.sin(a)*170,61,371);if(__blocked(x,y,0))bad++}}}return bad})()""")
    check('old teleport rule would have landed in terrain (sanity)',s>0,str(s))

    # --- random spawns land on open floor too
    s=ev("""(()=>{const bad=[];let n=0;for(let f=1;f<=10;f++){__k.setFloor(f);for(const r of rooms.values()){if(r.type!=='normal')continue;
      for(let t=0;t<6;t++){cur=r;P.x=CX;P.y=CY;r.en=[];spawnRoom(r);for(const e of r.en){n++;const w=__blocked(e.x,e.y,0);if(w)bad.push([f,Math.round(e.x),Math.round(e.y),w])}}r.en=[]}}return {n,bad}})()""")
    check('random enemy spawns never in terrain',s['n']>=1000 and not s['bad'],str([s['n'],s['bad'][:5]]))

    # --- 2. loot safety net
    # a room with a cave wall, a breakable rock and lava; plus an enclosed pocket we build ourselves
    ROOM="""(()=>{__k.setFloor(4);let r=null;for(const q of rooms.values())if(q.type==='normal'&&q.rocks.some(k=>k.wall)&&q.rocks.some(k=>!k.wall)){r=q;break}
     if(!r)for(const q of rooms.values())if(q.type==='normal'){r=q;break}
     r.spawned=true;r.cleared=true;r.en=[];r.pick=[];r.items=[];r.chests=[];r.reward=[];__k.setCur(r);
     if(!r.rocks.some(k=>k.wall))r.rocks.push({x:48,y:48,v:0,wall:true});
     if(!r.rocks.some(k=>!k.wall))r.rocks.push({x:48+9*48,y:48+5*48,v:0});
     if(!r.lava.length)r.lava.push({x:48+11*48,y:48+1*48});
     P.x=CX;P.y=CY;return true})()"""
    ev(ROOM)
    s=ev("""(()=>{const wall=cur.rocks.find(k=>k.wall),rock=cur.rocks.find(k=>!k.wall),lv=cur.lava[0];
     cur.pick.push({x:wall.x+24,y:wall.y+24,k:'coin',tag:'wall'},{x:rock.x+24,y:rock.y+24,k:'coin',tag:'rock'},{x:lv.x+24,y:lv.y+24,k:'half',tag:'lava'},{x:20,y:200,k:'coin',tag:'out'});
     const it=ALLITEMS.find(i=>!i.curse);cur.items.push({x:rock.x+24,y:rock.y+24,it,tag:'item'});cur.chests.push({x:wall.x+24,y:wall.y+24,kind:'brown',open:false,tag:'chest'});
     cur.pick.push({x:CX+60,y:CY,k:'coin',tag:'free'});
     __k.step(1/60);
     const all=[...cur.pick,...cur.items,...cur.chests];return all.map(o=>({tag:o.tag,x:o.x,y:o.y,b:__blocked(o.x,o.y,0)}))})()""")
    for o in s:
        if o['tag']=='free':check('loot on open floor does not move',(o['x'],o['y'])==(420,216),str(o))
        else:check(f"drop in {o['tag']} moved to open floor",not o['b'],str(o))
    # every moved drop can actually be picked up / opened by walking there
    s=ev("""(()=>{P.hp=1;const c0=P.coins,res={};
     for(const h of [...cur.pick]){if(h.tag==='free')continue;P.x=h.x;P.y=h.y;for(let i=0;i<3;i++)__k.step(1/60);res[h.tag]=!cur.pick.includes(h)}
     const ch=cur.chests.find(o=>o.tag==='chest');P.x=ch.x;P.y=ch.y;__k.step(1/60);res.chest=ch.open;
     res.coins=P.coins-c0;return res})()""")
    check('moved drops are collected',s.get('wall') and s.get('rock') and s.get('lava') and s.get('out') and s['coins']>=3,str(s))
    check('moved chest opens',s.get('chest'),str(s))
    s=ev("""(()=>{const o=cur.items.find(o=>o.tag==='item');return {b:__blocked(o.x,o.y,0),d:Math.hypot(o.x-P.x,o.y-P.y)>=0}})()""")
    check('moved item stands on open floor',not s['b'],str(s))

    # an enclosed pocket the player cannot walk into: loot there moves out to a tile the player can reach
    s=ev("""(()=>{cur.pick=[];cur.items=[];cur.chests=[];const c=2,w=1,X=48+c*48,Y=48+w*48;
     cur.rocks=cur.rocks.filter(k=>!(k.x===X&&k.y===Y));cur.lava=cur.lava.filter(k=>!(k.x===X&&k.y===Y));
     for(const [dc,dw] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=X+dc*48,y=Y+dw*48;if(!cur.rocks.some(k=>k.x===x&&k.y===y))cur.rocks.push({x,y,v:0,wall:true})}
     P.x=CX;P.y=CY;const h={x:X+24,y:Y+24,k:'coin'};cur.pick.push(h);__k.step(1/60);
     const moved=!(h.x===X+24&&h.y===Y+24),b=__blocked(h.x,h.y,0);P.x=h.x;P.y=h.y;const n=P.coins;for(let i=0;i<3;i++)__k.step(1/60);
     return {moved,b,got:P.coins>n}})()""")
    check('loot in a walled-off pocket moves where the player can reach it',s['moved'] and not s['b'] and s['got'],str(s))

    # a Shade killed while hovering over a rock: its ember is not lost
    ev(ROOM)
    s=ev("""(()=>{const rock=cur.rocks.find(k=>!k.wall);coinLeft=50;const e=mk('ghost',rock.x+24,rock.y+24);e.champ=true;cur.en=[e];kill(e);cur.en=[];
     __k.step(1/60);const h=cur.pick[cur.pick.length-1];if(!h)return {none:true};const b=__blocked(h.x,h.y,0);P.x=h.x;P.y=h.y;const n=P.coins;for(let i=0;i<3;i++)__k.step(1/60);return {b,got:P.coins>n}})()""")
    check('ember from a Shade over a rock is collectable',not s.get('none') and not s['b'] and s['got'],str(s))

    # --- 3. quiet title background after death, win and Save & quit
    QUIET="""(()=>{window.__hud=0;__k.step(1/60);return {st:state,f:floorN,t:cur.type,en:cur.en.length,ban:banner,hud:window.__hud,won:cur.won||0,
      eb:eb.length,tears:tears.length,booms:booms.length,cont:!!document.querySelector('#ov [data-a=continue]')}})()"""
    def to_boss(f=10):
        ev(f"__k.setFloor({f});for(const r of rooms.values())if(r.type==='boss'){{__k.setCur(r);break}}")
        for i in range(30):ev("__k.step(1/30)")
    def quiet(nm,s,cont=False):
        check(f'{nm}: title shows the quiet first room',s['st']=='title' and s['f']==1 and s['t']=='start' and s['en']==0 and not s['won'],str(s))
        check(f'{nm}: no HUD, banner or leftovers behind the title',s['hud']==0 and s['ban'] is None and s['eb']+s['tears']+s['booms']==0,str(s))
        check(f'{nm}: Continue shown only with a saved run',s['cont']==cont,str(s))
    # death
    to_boss();check('boss room before death has enemies',ev("cur.en.length")>0)
    ev("over()");pg.wait_for_timeout(150);pg.click('#ov [data-a=title-ad]');pg.wait_for_timeout(200)
    quiet('after death',ev(QUIET))
    # win
    pg.click('#ov [data-a=start]');pg.wait_for_timeout(200);to_boss()
    ev("win()");pg.wait_for_timeout(150);pg.click('#ov [data-a=title]');pg.wait_for_timeout(200)
    quiet('after a win',ev(QUIET))
    # Save & quit mid-fight on floor 3, then Continue
    pg.click('#ov [data-a=start]');pg.wait_for_timeout(200)
    ev("__k.setFloor(3);for(const r of rooms.values())if(r.type==='normal'){__k.setCur(r);break}");
    for i in range(10):ev("__k.step(1/30)")
    saved=ev("(cur.chests=[],cur.shop=[],{x:cur.x,y:cur.y,f:floorN,c:P.coins=7,ci})")   # no sealed chest under the player to spend the embers on
    ev("togglePause()");pg.wait_for_timeout(150);pg.click('#ov [data-a=quit]');pg.wait_for_timeout(200)
    quiet('after Save & quit',ev(QUIET),cont=True)
    pg.click('#ov [data-a=continue]');pg.wait_for_timeout(300)
    s=ev("({st:state,x:cur.x,y:cur.y,f:floorN,c:P.coins,en:cur.en.length,ci})")
    check('Continue resumes the saved run',s['st']=='play' and (s['x'],s['y'],s['f'],s['c'])==(saved['x'],saved['y'],saved['f'],7),str([s,saved]))
    check('Continue: the room\'s enemies are back',s['en']>0,str(s))
    ev("window.__hud=0;__k.step(1/60)");check('Continue: HUD drawn again',ev("window.__hud")>0)
    # quit again, then the title is quiet again, and a new run starts on floor 1
    ev("togglePause()");pg.wait_for_timeout(150);pg.click('#ov [data-a=quit]');pg.wait_for_timeout(200)
    quiet('after a second Save & quit',ev(QUIET),cont=True)
    pg.click('#ov [data-a=start]');pg.wait_for_timeout(200)
    if pg.locator('#ov [data-a=startover]').count():pg.click('#ov [data-a=startover]');pg.wait_for_timeout(200)   # build 51: from floor 2 on it asks first
    s=ev("({st:state,f:floorN,t:cur.type})")
    check('New run still starts normally from the title',s['st']=='play' and s['f']==1 and s['t']=='start',str(s))
    check('save key unchanged',ev("Object.keys(localStorage).includes('candlecrypt.save.v1')"))
    bn=pg.get_attribute('#version','data-build');check('build number (38 or later)',int(bn)>=38,bn)
    check('no page errors',not errs,str(errs[:3]))
    b.close()
print(f'{len(ok)} passed, {len(bad)} failed')
sys.exit(1 if bad else 0)
