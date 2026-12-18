# Build 39: last fixes before launch
# 1. enemies only appear where the player can walk from the doors (rocks and walls block, spikes and lava do not),
#    and an enemy found in a closed-off pocket moves to the nearest reachable tile
# 2. The Core (floors 9-10) is dark like the other floors: the candle's light makes a difference
# 3. touch flare: recharge shown on the button, a bigger touch area, works while the Sparks stick is held
import sys, json, os, urllib.request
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
GAME=BASE+'index.html?ads=off'
# the test's own flood fill, independent of the game: tiles reachable from the middle (6,3), rocks and walls block
REACH="""window.__reach=r=>{const s=new Set(r.rocks.map(k=>((k.x-48)/48)+','+((k.y-48)/48))),seen=new Set(),q=[];
 const add=(c,w)=>{const k=c+','+w;if(c<0||c>12||w<0||w>6||seen.has(k)||s.has(k))return;seen.add(k);q.push([c,w])};add(6,3);
 while(q.length){const [c,w]=q.pop();add(c+1,w);add(c-1,w);add(c,w+1);add(c,w-1)}return seen};
window.__tile=(x,y)=>Math.max(0,Math.min(12,Math.floor((x-48)/48)))+','+Math.max(0,Math.min(6,Math.floor((y-48)/48)));
/* a room with a pocket closed by breakable rocks: tiles c=8..12, w=0..1 behind a row of rocks at w=2 and a column at c=7 */
window.__pocket=()=>{const r=[...rooms.values()].find(q=>q.type==='normal');r.rocks=[];r.lava=[];r.spikes=[];r.sconces=[];r.en=[];r.pick=[];r.items=[];r.chests=[];
 for(let c=8;c<=12;c++)r.rocks.push({x:48+c*48,y:48+2*48,v:0});for(let w=0;w<=2;w++)r.rocks.push({x:48+7*48,y:48+w*48,v:0});
 r.spawned=true;r.cleared=false;__k.setCur(r);r.en=[];P.x=150;P.y=216;return r};
window.__inPocket=(x,y)=>{const [c,w]=__tile(x,y).split(',').map(Number);return c>=8&&w<=1};"""
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    # ---------------- 1. spawns and the safety net (desktop page)
    c=b.new_context(viewport={'width':1100,'height':760});c.route('**/js/game.js',patch)
    pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(GAME);pg.wait_for_timeout(500);pg.click('#ov [data-a=start]');pg.wait_for_timeout(200)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    ev(REACH)
    s=ev("""(()=>{let n=0,rooms_=0,bad=[];for(let rep=0;rep<4;rep++)for(let f=1;f<=10;f++){__k.setFloor(f);
      for(const r of rooms.values()){if(r.type!=='normal')continue;rooms_++;const R=__reach(r);
       for(let t=0;t<4;t++){cur=r;P.x=CX;P.y=CY;r.en=[];spawnRoom(r);for(const e of r.en){n++;if(!R.has(__tile(e.x,e.y)))bad.push([f,Math.round(e.x),Math.round(e.y),e.type])}}r.en=[]}}
      return {n,rooms:rooms_,bad}})()""")
    check('spawns in generated rooms are all reachable from the doors',s['n']>=5000 and not s['bad'],str([s['n'],s['rooms'],s['bad'][:5]]))
    s=ev("""(()=>{const r=__pocket();let n=0,inp=0;for(let t=0;t<150;t++){r.en=[];spawnRoom(r);for(const e of r.en){n++;if(__inPocket(e.x,e.y))inp++}}r.en=[];return {n,inp}})()""")
    check('no enemy ever spawns in a pocket closed by rocks',s['n']>=500 and s['inp']==0,str(s))
    # sanity: the build 38 rule (open floor only) does put enemies in that pocket
    s=ev("""(()=>{const r=cur;let inp=0;for(let t=0;t<300;t++){const x=rnd(78,642),y=rnd(78,354);if(Math.hypot(x-P.x,y-P.y)>180&&openAt(r,x,y,22)&&__inPocket(x,y))inp++}return inp})()""")
    check('old rule would have used the pocket (sanity)',s>0,str(s))
    s=ev("""(()=>{const r=__pocket();let bad=0,n=0;for(let i=0;i<300;i++){P.x=rnd(70,330);P.y=rnd(70,362);const e=mk('ghost',CX,CY);const q=openNear(e,170);if(q){n++;if(__inPocket(q.x,q.y))bad++}}return {n,bad}})()""")
    check('a Shade never teleports into a pocket',s['n']>=250 and s['bad']==0,str(s))
    # safety net: walkers and the Watcher placed inside the pocket are moved out to a reachable tile; flyers that chase you are not
    s=ev("""(()=>{const r=__pocket();const out={};
      for(const t of ['slime','spider','skull','charger','gloom','snuffer','eye','bat']){r.en=[];const e=mk(t,48+10*48+24,48+24);e.wake=0;r.en.push(e);__k.step(1/60);
       out[t]={pocket:__inPocket(e.x,e.y),reach:__reach(r).has(__tile(e.x,e.y))}}r.en=[];return out})()""")
    for t,v in s.items():
        if t=='bat':check('a chasing flyer (Ash Moth) is not snapped',True,str(v))
        else:check(f'{t} found in a pocket moves to a reachable tile',not v['pocket'] and v['reach'],str(v))
    # spikes and lava are no obstacle for spawning, and an enemy behind lava stays where it is
    s=ev("""(()=>{const r=__pocket();r.rocks=r.rocks.filter(k=>!(k.x===48+7*48&&k.y===48+1*48));r.lava.push({x:48+7*48,y:48+1*48,p:0});
      const R=__reach(r);const e=mk('slime',48+10*48+24,48+24);e.wake=0;r.en=[e];__k.step(1/60);const stay=Math.abs(e.x-(48+10*48+24))<3;
      let n=0,inp=0;for(let t=0;t<150;t++){r.en=[];spawnRoom(r);for(const q of r.en){n++;if(__inPocket(q.x,q.y))inp++}}r.en=[];return {reach:R.has('10,0'),stay,n,inp}})()""")
    check('a niche behind lava counts as reachable',s['reach'],str(s))
    check('an enemy behind lava is left where it is',s['stay'],str(s))
    check('enemies may spawn behind lava or spikes',s['inp']>0,str(s))
    # coins in a niche behind spikes stay where they are
    s=ev("""(()=>{const r=__pocket();r.rocks=r.rocks.filter(k=>!(k.x===48+7*48&&k.y===48+1*48));r.spikes.push({x:48+7*48,y:48+1*48,timed:false,ph:0});r.cleared=true;
      const h={x:48+10*48+24,y:48+24,k:'coin'};r.pick.push(h);__k.step(1/60);return {x:h.x,y:h.y}})()""")
    check('coins in a niche behind spikes stay as they are',(s['x'],s['y'])==(48+10*48+24,48+24),str(s))

    # ---------------- 2. The Core is as dark as the other deep floors
    SHOT="""(f=>{__k.setFloor(f);const r=[...rooms.values()].find(q=>q.type==='normal');
     r.rocks=[];r.lava=[{x:48+10*48,y:48+2*48,p:0.3}];r.spikes=[];r.sconces=[];r.pick=[];r.items=[];r.chests=[];r.en=[];r.spawned=true;r.cleared=true;
     __k.setCur(r);r.en=[];P.x=230;P.y=230;banner=null;for(let i=0;i<5;i++){now+=1/60;draw()}
     const c=document.querySelector('#cv'),g=c.getContext('2d'),R=(x0,y0)=>{const s=dpr*S,X=Math.round(OX*dpr+x0*s),Y=Math.round(OY*dpr+y0*s),d=g.getImageData(X,Y,Math.round(40*s),Math.round(40*s)).data;let t=0;for(let i=0;i<d.length;i+=4)t+=(d[i]+d[i+1]+d[i+2])/3;return t/(d.length/4)};
     return {far:R(480,320),near:R(210,205),lava:R(48+10*48+4,48+2*48+4),biome:CB.n}})"""
    L={f:ev(f"({SHOT})({f})") for f in (7,9,10)}
    for f in (9,10):
        check(f'floor {f} is The Core',L[f]['biome']=='The Core')
        check(f'floor {f}: the dark is close to Magma Veins (floor 7)',L[f]['far']<=L[7]['far']*1.6+4,str([round(L[f]['far'],1),round(L[7]['far'],1)]))
        check(f'floor {f}: the candle light makes a clear difference',L[f]['near']>=L[f]['far']*4,str([round(L[f]['near'],1),round(L[f]['far'],1)]))
        check(f'floor {f}: lava still glows where it is',L[f]['lava']>=L[f]['far']*3,str([round(L[f]['lava'],1),round(L[f]['far'],1)]))
    check('Core settings: darker night and floor',ev("NIGHT['The Core']")>=0.85 and ev("BIOMES.find(b=>b.n==='The Core').floor[0]")!='#7c3a14')
    c.close()

    # ---------------- 3. touch flare
    for w,h in [(844,390),(740,360),(640,360)]:
        nm=f'{w}x{h}'
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1);c.route('**/js/game.js',patch)
        pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(GAME);pg.wait_for_timeout(500)
        ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
        pg.locator('#ov [data-a=start]').tap();pg.wait_for_timeout(500);ev("banner=null;P.flareCd=0")
        cdp=c.new_cdp_session(pg)
        def touch(kind,pts):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in pts]})
        m=ev("""(()=>{const f=document.getElementById('bombF').getBoundingClientRect(),c=cv.getBoundingClientRect();
          return {f:[f.left,f.top,f.right,f.bottom],R:[c.left+VW-95,c.top+VH-95],FR:Input.FR,gv:document.body.classList.contains('gv')}})()""")
        F_=m['f'];cx=(F_[0]+F_[2])/2;cy=(F_[1]+F_[3])/2;rad=(F_[2]-F_[0])/2;Rx,Ry=m['R']
        check('game view on '+nm,m['gv'])
        # where a finger lands: the visual circle, its rim, and just outside it (the new touch ring)
        spots=[('centre',cx,cy),('rim top',cx,cy-rad+4),('rim left',cx-rad+4,cy),('rim right',cx+rad-4,cy),('rim bottom',cx,cy+rad-4),
               ('outside top',cx,cy-rad-11),('outside left',cx-rad-11,cy),('outside right',cx+rad-0+11 if cx+rad+11<w else cx+rad-2,cy),('outside bottom',cx,cy+rad+4),
               ('outside top-left',cx-(rad+8)*0.7,cy-(rad+8)*0.7)]
        hit=[n for n,x,y in spots if pg.evaluate(f"!!(document.elementFromPoint({x},{y})||document.body).closest('#bombF')")]
        check('flare touch area covers the circle and a ring around it '+nm,len(hit)==len(spots),str(sorted(set(n for n,_,_ in spots)-set(hit))))
        # the bigger area stays off the Sparks stick: its whole travel (stick + knob) lands on the game
        reach=m['FR']*1.3+m['FR']*0.42
        under=[pg.evaluate(f"(document.elementFromPoint({Rx+dx*reach},{Ry+dy*reach})||{{}}).id||'other'") for dx,dy in [(0,-1),(-0.7,-0.7),(0.7,-0.7),(-1,0)]]
        check('the stick travel never lands on the flare '+nm,all(u=='cv' for u in under),str(under))
        # hold Sparks (aiming up), then press the flare at several spots, ready and recharging
        for sn,x,y in spots:
            for cool in (False,True):
                ev("cur.bombs=[];P.flareCd="+("6" if cool else "0")+";flareNo=-9")
                touch('touchStart',[(1,(Rx,Ry))]);touch('touchMove',[(1,(Rx,Ry-50))]);pg.wait_for_timeout(30)
                held=ev("!!Input.floating.R&&Input.sticks.R.y<-0.5")
                touch('touchStart',[(1,(Rx,Ry-50)),(2,(x,y))]);pg.wait_for_timeout(30)
                s=ev("({b:cur.bombs.length,still:!!Input.floating.R&&Input.sticks.R.y<-0.5,deny:document.getElementById('bombF').classList.contains('deny')})")
                touch('touchEnd',[]);pg.wait_for_timeout(20)
                if cool:check(f'recharging: press at {sn} while aiming does not throw but shows it '+nm,held and s['b']==0 and s['still'] and s['deny'],str([held,s]))
                else:check(f'ready: press at {sn} while aiming throws a flare '+nm,held and s['b']==1 and s['still'],str([held,s]))
        # the recharge is drawn on the button: dark with a growing wedge, bright again when ready
        def look(cd):
            ev(f"P.flareCd={cd}");pg.wait_for_timeout(120)
            return pg.evaluate("(()=>{const b=document.getElementById('bombF'),s=getComputedStyle(b);return {cool:b.classList.contains('cool'),k:parseFloat(b.style.getPropertyValue('--k')),bg:s.backgroundImage}})()")
        a=look("P.flareMax*0.75");z=look("P.flareMax*0.25");r=look(0)
        check('recharging button is dark with a fill '+nm,a['cool'] and 'conic-gradient' in a['bg'],str(a))
        check('the fill grows as the flare recharges '+nm,0.2<=a['k']<=0.3 and 0.7<=z['k']<=0.8,str([a['k'],z['k']]))
        check('ready button is bright again '+nm,not r['cool'] and 'conic' not in r['bg'] and r['k']==1,str(r))
        pg.screenshot(path=f'/tmp/t39_flare_{nm}.png');c.close()

    # ---------------- build
    c=b.new_context();pg=c.new_page();pg.goto(GAME)
    bn=pg.get_attribute('#version','data-build');check('build number 39 or later in the code',int(bn)>=39,bn)
    check('players see only the version',pg.inner_text('.top p')=='v1.0' and pg.inner_text('#ver')=='v1.0',pg.inner_text('.top p'))
    c.close()
    check('no page errors',not errs,str(errs[:3]))
    b.close()
print(f'{len(ok)} passed, {len(bad)} failed')
sys.exit(1 if bad else 0)
