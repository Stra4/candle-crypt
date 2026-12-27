# Build 41: light and colours only (Core cracks, lava, Wisp)
# - with the same seed every floor is generated exactly as in build 40 (the Core still draws 18 cracks' random numbers)
# - Core: 10 cracks, line #b8360f, glow rgba(255,70,20,.15); Magma Veins cracks unchanged
# - lava: light hole(...,55,0.65), colours #ffb04a / #d8400f / #6e1606
# - Wisp: light hole(e.x,e.y,30,0.4), blue glow radius 18 with centre rgba(122,224,255,.3)
import sys, json, os, hashlib, urllib.request
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
EXTRA="window.__ev=s=>eval(s);"
SEED=("window.__seed=s=>{let a=s>>>0;Math.random=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);"
      "t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};__seed(1234);")
# every room of floors 5, 7, 9 and 10 for three seeds: type, place, doors, rocks, cave walls, lava, spikes, torches,
# loot, plus a few draws from the generator after the floor is done (catches any change in how many numbers are used)
LAYOUT="""(()=>{state='pause';const out=[];for(const seed of [11,22,33])for(const f of [5,7,9,10]){__seed(seed*100+f);floorN=f;taken=[];genFloor();
 for(const r of rooms.values())out.push([seed,f,r.type,r.x,r.y,Object.keys(r.doors).sort().join(''),r.rocks.map(k=>[k.x,k.y,!!k.wall,!!k.m]),
  r.lava.map(l=>[l.x,l.y]),r.spikes.map(k=>[k.x,k.y,!!k.timed]),r.sconces.map(q=>[Math.round(q.x),Math.round(q.y)]),r.pick.map(h=>h.k),r.chests.map(c=>c.kind),r.boss||'',r.shape||'']);
 out.push(['after',seed,f,Math.random().toFixed(9),Math.random().toFixed(9)])}
 return JSON.stringify(out)})()"""
# fingerprint of build 40 (commit e0952b0), measured with the same seeds
B40='2aa22d135259c1bc0183e5f66fefe1aaf45888aa'

# canvas spy: strokes (style, width), radial gradients (args and colour stops)
SPY="""(()=>{const P=CanvasRenderingContext2D.prototype;window.__cv={strokes:[],grads:[]};
 const st=P.stroke;P.stroke=function(...a){__cv.strokes.push([String(this.strokeStyle),this.lineWidth]);return st.apply(this,a)};
 const rg=P.createRadialGradient;P.createRadialGradient=function(...a){const g=rg.apply(this,a),rec={a:a.map(v=>Math.round(v*100)/100),stops:[]};__cv.grads.push(rec);
  const ac=g.addColorStop.bind(g);g.addColorStop=(o,c)=>{rec.stops.push([o,String(c).replace(/ /g,'')]);return ac(o,c)};return g}})()"""
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,i,flush=True)
def patch(route):
    body=urllib.request.urlopen(route.request.url).read().decode();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+EXTRA+body[i:],content_type='application/javascript')
GAME=BASE+'index.html?ads=off'
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    pg=b.new_page(viewport={'width':1100,'height':760});pg.add_init_script(SEED);pg.add_init_script(SPY);pg.route('**/js/game.js',patch)
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(GAME);pg.wait_for_timeout(500);pg.click('#ov [data-a=start]');pg.wait_for_timeout(200)
    ev=lambda s:pg.evaluate(f"__ev({json.dumps(s)})")
    # --- same rooms as build 40 with the same seed
    s=ev(LAYOUT);fp=hashlib.sha1(s.encode()).hexdigest()
    check('same seed, same floors as build 40 (floors 5, 7, 9, 10)',fp==B40,fp)
    # --- cracks drawn into the background
    def cracks(f):
        ev(f"__seed(42);__cv.strokes=[];floorN={f};buildBg()");st=ev("__cv.strokes");return st
    st=cracks(9)
    check('Core: 10 cracks with line #b8360f',sum(1 for c,w in st if c=='#b8360f' and w==2)==10,str(sum(1 for c,w in st if c=='#b8360f')))
    check('Core: 10 crack glows rgba(255,70,20,.15)',sum(1 for c,w in st if c.replace(' ','')=='rgba(255,70,20,0.15)' and w==6)==10)
    check('Core: no yellow cracks left',not any(c in ('#ffd36a',) or c.replace(' ','')=='rgba(255,170,40,0.25)' for c,w in st))
    check('Core: same random numbers as 18 cracks',ev("__seed(42);floorN=9;buildBg();Math.random()")==ev("__seed(42);floorN=9;let n=0;const R=Math.random;Math.random=()=>{n++;return R()};buildBg();Math.random=R;window.__n=n;R()"))
    st=cracks(7)
    check('Magma Veins: its 10 cracks are unchanged',sum(1 for c,w in st if c=='#ff6a1a' and w==2)==10 and sum(1 for c,w in st if c.replace(' ','')=='rgba(255,80,20,0.22)')==10)
    # --- lava and Wisp in a dark room
    ev("""(()=>{__seed(7);__k.setFloor(9);const r=[...rooms.values()].find(q=>q.type==='normal');r.sconces=[];r.rocks=[];r.spikes=[];r.pick=[];r.items=[];r.chests=[];
      r.lava=[{x:48+10*48,y:48+2*48,p:0}];r.spawned=true;r.cleared=false;__k.setCur(r);r.en=[mk('wisp',300,320)];r.en[0].wake=9;P.x=120;P.y=216;banner=null;state='pause'})()""")
    ev("__cv.grads=[];draw()");G=ev("__cv.grads")
    U=lambda L:[json.loads(x) for x in dict.fromkeys(json.dumps(g) for g in L)]   # the game loop may draw the same frame again
    LX,LY=48+10*48+24,48+2*48+24
    lava_col=[g for g in G if g['a'][:2]==[LX,LY] and g['a'][5]==24]
    check('lava colours #ffb04a / #d8400f / #6e1606',bool(lava_col) and lava_col[0]['stops']==[[0,'#ffb04a'],[0.55,'#d8400f'],[1,'#6e1606']],str(lava_col[:1]))
    lava_light=U([g for g in G if g['a'][:2]==[LX,LY] and g['a'][5]!=24])
    check('lava light in the dark: radius 55, strength 0.65',[g['a'][5] for g in lava_light]==[55] and lava_light[0]['stops'][0]==[0,'rgba(0,0,0,0.65)'],str(lava_light))
    wx,wy=ev("[cur.en[0].x,cur.en[0].y]")
    wl=U([g for g in G if abs(g['a'][0]-wx)<0.01 and abs(g['a'][1]-wy)<0.01 and g['stops'] and g['stops'][0][1].startswith('rgba(0,0,0')])
    check('Wisp light in the dark: radius 30, strength 0.4',[g['a'][5] for g in wl]==[30] and wl[0]['stops'][0]==[0,'rgba(0,0,0,0.4)'],str(wl))
    wg=U([g for g in G if g['stops'] and g['stops'][0][1].startswith('rgba(122,224,255')])
    check('Wisp blue glow: radius 18, centre rgba(122,224,255,.3)',len(wg)==1 and wg[0]['a'][5]==18 and wg[0]['stops'][0][1].replace('0.','.') =='rgba(122,224,255,.3)',str(wg))
    # --- two Wisps light less than the candle
    m=ev("""(()=>{cur.lava=[];cur.en=[mk('wisp',480,150),mk('wisp',520,300)];for(const e of cur.en)e.wake=9;P.x=150;P.y=216;draw();
      const g=cv.getContext('2d'),R=(x0,y0,s0=30)=>{const s=dpr*S,X=Math.round(OX*dpr+(x0-s0)*s),Y=Math.round(OY*dpr+(y0-s0)*s),d=g.getImageData(X,Y,Math.round(2*s0*s),Math.round(2*s0*s)).data;let t=0;for(let i=0;i<d.length;i+=4)t+=(d[i]+d[i+1]+d[i+2])/3;return t/(d.length/4)};
      return {candle:R(150,200,60),wisps:R(500,225,60),dark:R(300,370,30)}})()""")
    check('two Wisps light less than the candle',m['wisps']<m['candle']*0.6,str({k:round(v,1) for k,v in m.items()}))
    # lava still burns the same
    ev("state='play';cur.en=[];cur.lava=[{x:48+5*48,y:48+2*48,p:0}];P.x=48+5*48+24;P.y=48+2*48+24;P.inv=0;P.fly=false;P.hp=P.maxHp;window.__force=1;update(1/60);window.__force=0")
    check('lava still hurts the same (1 wax)',ev("P.maxHp-P.hp")==1)
    bn=pg.get_attribute('#version','data-build');check('build number 41 or later, players see only the version',int(bn)>=41 and pg.inner_text('#version').startswith('v1.'),bn)
    check('no page errors',not errs,str(errs[:3]))
    b.close()
print(f'{len(ok)} passed, {len(bad)} failed')
sys.exit(1 if bad else 0)
