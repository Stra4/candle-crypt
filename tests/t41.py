# Build 41: light and colours only (Core cracks, lava, Wisp)
# - with the same seed every floor is generated exactly as in build 47; in a daily crypt the numbers the old pictures took are still taken
# - lava: light hole(...,55,0.65)
# Since build 48 js/look.js paints the rooms, so the cracks (now "veins") and the lava have its colours:
# - Core and Magma Veins: 9 thin veins, dark orange with a faint glow; no other area has them
# - lava: bright in the middle, dark at the edge, and it fills its tile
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
LAYOUT="""(()=>{state='pause';const out=[];for(const seed of [11,22,33])for(const f of [5,7,9,10]){__seed(seed*100+f);floorN=f;taken=[];const B=buildBg;buildBg=()=>{B();__seed(seed*100+f)};try{genFloor()}finally{buildBg=B}
 for(const r of rooms.values())out.push([seed,f,r.type,r.x,r.y,Object.keys(r.doors).sort().join(''),r.rocks.map(k=>[k.x,k.y,!!k.wall,!!k.m]),
  r.lava.map(l=>[l.x,l.y]),r.spikes.map(k=>[k.x,k.y,!!k.timed]),r.sconces.map(q=>[Math.round(q.x),Math.round(q.y)]),r.pick.map(h=>h.k),r.chests.map(c=>c.kind),r.boss||'',r.shape||'']);
 out.push(['after',seed,f,Math.random().toFixed(9),Math.random().toFixed(9)])}
 return JSON.stringify(out)})()"""
# the seed is set again right after the picture of the floor is prepared, because build 48 prepares it with fewer numbers.
# fingerprint of build 47 (commit 652fe65), measured in the same way
B47='c30fdf51436cde81a46f23653c8bbd60d53b68d1'
# daily crypt: where the day's numbers stand after buildBg(), for each area and three seeds, in build 47
NEXT='[[7920, 15839, 23758], [1483862144, 1362225679, 142377844], [688255019, 1745962581, 1214794653], [153092261, 132971367, 1097344936], [1781923619, 221685512, 1439011852]]'

NUM="[1,3,5,7,9].map(f=>[1,2,3].map(s=>{floorN=f;let a=s*7919+f;SEED=()=>{a=(a*16807)%2147483647;return a/2147483647};try{buildBg();return a}finally{SEED=null}}))"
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
    # --- same rooms as build 47 with the same seed
    s=ev(LAYOUT);fp=hashlib.sha1(s.encode()).hexdigest()
    check('same seed, same floors as build 47 (floors 5, 7, 9, 10)',fp==B47,fp)
    nx=json.dumps(ev(NUM));check('daily crypt: the pictures take the same numbers from the day as in build 47',nx==NEXT,nx)
    # --- the veins painted into the room
    def veins(f):
        ev(f"__cv.strokes=[];Look.room({{id:'v{f}',area:BIOMES.filter(b=>{f}>=b.from).pop().n,seed:42,type:'normal',walls:[],torches:[]}})");return [[c.replace(' ',''),round(w,1)] for c,w in ev("__cv.strokes")]
    for f,n in((9,'Core'),(7,'Magma Veins')):
        st=veins(f);cnt=lambda c,w:sum(1 for x in st if x==[c,w])
        check(f'{n}: 9 veins, dark orange and thin, with a bright thread',cnt('#c4430f',1.8)==9 and cnt('#ffb45a',.8)==9,str(st[:6]))
        glow=[x for x in st if x[1]==8];check(f'{n}: their glow is faint (alpha under .15)',len(glow)==9 and all(float(x[0].rstrip(')').split(',')[3])<.15 for x in glow),str(glow[:2]))
        check(f'{n}: no cracks of the old kind',not any(c in('#ffd36a','#b8360f','rgba(255,170,40,0.25)') for c,w in st))
    check('the other areas have no veins',not any(c=='#c4430f' for f in(1,3,5) for c,w in veins(f)))
    # --- lava and Wisp in a dark room
    ev("""(()=>{__seed(7);__k.setFloor(9);const r=[...rooms.values()].find(q=>q.type==='normal');r.sconces=[];r.rocks=[];r.spikes=[];r.pick=[];r.items=[];r.chests=[];
      r.lava=[{x:48+10*48,y:48+2*48,p:0}];r.spawned=true;r.cleared=false;__k.setCur(r);r.en=[mk('wisp',300,320)];r.en[0].wake=9;P.x=120;P.y=216;banner=null;state='pause'})()""")
    ev("__cv.grads=[];draw()");G=ev("__cv.grads")
    U=lambda L:[json.loads(x) for x in dict.fromkeys(json.dumps(g) for g in L)]   # the game loop may draw the same frame again
    LX,LY=48+10*48+24,48+2*48+24
    lg=ev("(()=>{const k=Look.k;Look.scale(k===1?1.2:1);__cv.grads=[];Look.lava(ctx,T,T,1);const g=__cv.grads.slice();Look.scale(k);return g})()");lava_col=[g for g in lg if g['stops'] and g['stops'][0][1]=='#ffe08a']
    check('lava colours, from the middle: #ffe08a / #ff9a2a / #f0500f / #c4340a',len(lava_col)>=1 and [x[1] for x in lava_col[0]['stops']]==['#ffe08a','#ff9a2a','#f0500f','#c4340a'],str(lg[:2]))
    q=ev("""(()=>{const out=[];for(let v=0;v<4;v++){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d'),x=T+v*T;g.scale(2,2);g.translate(24-x,24-T);Look.lava(g,x,T,1);const d=g.getImageData(0,0,192,192).data,L=(a,b)=>{const i=(b*192+a)*4;return d[i+3]<200?-1:(d[i]+d[i+1]+d[i+2])/3};
      out.push([L(96,88),...[[54,96],[138,96],[96,54],[96,138]].map(p=>L(...p))])}return out})()""")
    check('lava: bright in the middle, dark rim, and the pool reaches the sides of its tile',all(min(x)>=0 and x[0]>110 and max(x[1:])<x[0]*.8 for x in q),str(q))
    lava_light=U([g for g in G if g['a'][:2]==[LX,LY] and g['stops'] and g['stops'][0][1].startswith('rgba(0,0,0')])
    check('lava light in the dark: radius 55, strength 0.65',[g['a'][5] for g in lava_light]==[55] and lava_light[0]['stops'][0]==[0,'rgba(0,0,0,0.65)'],str(lava_light))
    wx,wy=ev("[cur.en[0].x,cur.en[0].y]")
    wl=U([g for g in G if abs(g['a'][0]-wx)<0.01 and abs(g['a'][1]-wy)<0.01 and g['stops'] and g['stops'][0][1].startswith('rgba(0,0,0')])
    check('Wisp light in the dark: radius 30, strength 0.4',[g['a'][5] for g in wl]==[30] and wl[0]['stops'][0]==[0,'rgba(0,0,0,0.4)'],str(wl))
    wg=ev("(()=>{const L=[],o=Look.glow;Look.glow=(c,x,y,r,rgb,a)=>{L.push([r,rgb,a]);o(c,x,y,r,rgb,a)};try{paintEnemy(cur.en[0])}finally{Look.glow=o}return L})()")
    check('Wisp blue glow (build 52, js/foes.js): one, radius 34, 110,215,255 at half strength',wg==[[34,'110,215,255',.5]],str(wg))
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
