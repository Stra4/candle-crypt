# Build 48: the new look (js/look.js, js/icons.js). Only pictures: the rooms, the daily crypt and the saves are those of build 47.
#   T48_REF=1 BASE=http://localhost:PORT/ python3 tests/t48.py   prints the fingerprints of another build (measured on 652fe65, build 47)
import os,sys,json,re,hashlib,subprocess,tempfile,zipfile,urllib.request
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE);BASE=os.environ.get('BASE','http://localhost:8765/');GAME=BASE+'index.html?ads=off'
SK='candlecrypt.save.v1';OLD={'bestFloor':4,'wins':1,'bestTime':700,'charIndex':0,'settings':{'muted':True},'ach':{'got':{'burnt_out':5},'stats':{'floorMax':4},'sets':{},'seen':[]}}
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,'' if c and len(str(i))>200 else str(i)[:600],flush=True)
def patch(r):
    s=urllib.request.urlopen(r.request.url).read().decode();i=s.rstrip().rfind('}');r.fulfill(body=s[:i]+C.HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')

# seven days, ten floors each: one short fingerprint per floor (rooms, doors, rocks, lava, spikes, chests, relics, shops, torches, enemies, drops)
DAYS={'2026-12-28':'','2026-12-30':'','2027-01-01':'','2027-01-13':'','2027-02-14':'','2027-06-21':'','2028-02-29':''}
SIM=re.search(r'SIM=r"""(.*?)"""',open(HERE+'/t46.py',encoding='utf-8').read(),re.S)[1]
sha=lambda x,n:hashlib.sha256(json.dumps(x,sort_keys=True).encode()).hexdigest()[:n]

if not os.environ.get('T48_REF'):
    # ---------- the files ----------
    src={n:open(f'{ROOT}/js/{n}.js',encoding='utf-8').read() for n in('look','icons')}
    code={n:re.sub(r'/\*.*?\*/|(?<!:)//[^\n]*','',s,flags=re.S) for n,s in src.items()}
    check('Look and Icons: no Math.random() and no rand() of the game in the code',not any(re.search(r'Math\s*\.\s*random|\b(rand|rnd|ri|pick|sift|roll|inDay|iso)\s*\(',s) for s in code.values()))
    D=tempfile.TemporaryDirectory()
    NEW=['js/look.js','js/icons.js','fonts/alegreya-sans-latin-500-normal.woff2','fonts/alegreya-sans-latin-700-normal.woff2','fonts/OFL-Alegreya-Sans.txt','fonts/alegreya-sc-latin-700-normal.woff2','fonts/OFL-Alegreya-SC.txt']
    for v,allowed in(('itch',{'zengrovegames.itch.io'}),('crazygames',{'zengrovegames.itch.io'}),('y8',{'cdn.y8.com'})):
        f=f'{D.name}/{v}.zip';subprocess.run([sys.executable,f'{ROOT}/tools/make_{v}_zip.py','--out',f],check=True,stdout=subprocess.DEVNULL);z=zipfile.ZipFile(f);names=z.namelist()
        check(f'{v} zip: the new files are in it, as in the repository',all(n in names and z.read(n)==open(f'{ROOT}/{n}','rb').read() for n in NEW),[n for n in NEW if n not in names])
        T={n:z.read(n).decode() for n in names if n.endswith(('.html','.css','.js'))};hosts={h for s in T.values() for h in re.findall(r'(?:https?:|["\'(])//([\w.-]+\.\w+)',s)}
        check(f'{v} zip: no address but the known ones, none in the new files',hosts<=allowed and not any('//' in re.sub(r'(?m)(^|\s)//.*$','',T[n]) and re.search(r'https?://',T[n]) for n in('js/look.js','js/icons.js')),hosts)
        h=T['index.html'];refs=re.findall(r'(?:src|href)="(?!https?:|#)([^"]+)"',h)+['css/'+u for u in re.findall(r'url\("?([^")]+)',T['css/style.css'])]
        check(f'{v} zip: everything the page asks for is inside, look and icons before the game',all(os.path.normpath(r) in names for r in refs) and h.index('js/look.js')<h.index('js/icons.js')<h.index('js/game.js'),refs)

# what is drawn on the canvas while f() runs
SPY="""window.__pad=v=>Object.defineProperty(__ev("Input"),"padOn",{configurable:true,get:()=>v});window.__spy=f=>{const P=CanvasRenderingContext2D.prototype,T=[],K=[],W={};for(const k of ['fillText','strokeText']){W[k]=P[k];P[k]=function(t){if(this.globalAlpha>0)T.push(String(t));return W[k].apply(this,arguments)}}
 const Look=__ev('Look'),key=Look.key,stick=Look.stick;Look.key=(...a)=>{K.push(a[3]);return key(...a)};Look.stick=(...a)=>{K.push('stick');return stick(...a)};try{f()}finally{Object.assign(P,W);Look.key=key;Look.stick=stick}return {T:[...new Set(T)],K}};"""
with sync_playwright() as p:
    b=p.chromium.launch();errs=[];tag=['']
    def open_(w=907,h=510,touch=False,save=OLD,q='',dpr=1):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=dpr);c.route('**/js/game.js',patch)
        if save is not None:c.add_init_script(f"if(!localStorage.getItem('{SK}'))localStorage.setItem('{SK}',{json.dumps(json.dumps(save))})")
        g=c.new_page();g.on('pageerror',lambda e:errs.append(tag[0]+' '+str(e)));g.goto(GAME+q);g.wait_for_selector('#ov [data-a=start]');g.evaluate('document.fonts.ready');g.evaluate(SPY+"0");return g,lambda s:g.evaluate('s=>__ev(s)',s)

    # ---------- the daily crypt is that of build 47 ----------
    REF=json.loads(open(HERE+'/t48_days.json').read()) if os.path.exists(HERE+'/t48_days.json') else {}
    got={}
    for day in DAYS:
        tag[0]=day;g,ev=open_(q='&day='+day);x=ev(f"eval({json.dumps(SIM)});__walk('first',10,0)");g.context.close();got[day]=[sha([x['hero'],x['first'],x['s']],8)]+[sha(x['out'][f'f{f}'],8) for f in range(1,11)]
    if os.environ.get('T48_REF'):print(json.dumps(got));b.close();sys.exit(0)
    for day in DAYS:check(f'the crypt of {day}: ten floors as in build 47',got[day]==REF.get(day) and len(set(got[day]))==11,[i for i,(m,n) in enumerate(zip(got[day],REF.get(day) or [])) if m!=n])

    # ---------- icons ----------
    tag[0]='icons';g,ev=open_()
    r=ev("""(()=>{const N=[...ITEMS,...CURSES].map(i=>i.n),pic=n=>{const c=document.createElement('canvas');c.width=c.height=80;const q=c.getContext('2d');Icons.draw(q,n,40,40,2);const d=q.getImageData(0,0,80,80).data;let k=0,edge=0;for(let i=3;i<d.length;i+=4)if(d[i]>40){k++;const x=(i>>2)%80,y=(i>>2)/80|0;if(!x||!y||x===79||y===79)edge++}return [c.toDataURL(),k,edge]},P=N.map(pic);
      return {n:N.length,miss:N.filter(n=>!Icons.has(n)),extra:Icons.names.filter(n=>!N.includes(n)),same:N.length-new Set(P.map(x=>x[0])).size,thin:N.filter((n,i)=>P[i][1]<350),cut:N.filter((n,i)=>P[i][2]),plain:pic('nothing')[0]===P[0][0]}})()""")
    check('every relic and every curse has a picture of its own',r['n']==43 and not r['miss'] and not r['extra'] and r['same']==0 and not r['thin'],r);check('no picture is cut at its edge',not r['cut'],r['cut'])
    ev("state='pause';ov.hidden=true");g.context.close()
    tag[0]='icons in menus';g,ev=open_();g.click('[data-a=start]');ev("taken=['Hot Wax','Bat Wing','Dim Flame'];togglePause()");IM="[...document.querySelectorAll('#ov .pit span')].map(s=>[s.textContent,!!s.querySelector('img')&&s.querySelector('img').src===__ev('Icons.url('+JSON.stringify(s.textContent)+')')])"
    want=[['Hot Wax',True],['Bat Wing',True],['Dim Flame',True]];check('Pause: a picture beside every name',g.evaluate(IM)==want,g.evaluate(IM));g.click('[data-a=resume]');ev('over()');q=ev("[...ov.querySelectorAll('.rl [data-n]')].map(s=>[s.dataset.n,s.querySelector('img').src===Icons.url(s.dataset.n)])");check('end of a run: a picture for every relic',q==want,q)
    q=[]
    for i in range(3):g.hover(f'.rl [data-n] >> nth={i}');q.append([g.inner_text('.tip b'),g.is_visible('.tip b')])
    check('end of a run: the name of each one comes up under the mouse',q==want,q);g.context.close()

    # ---------- pictures take no random numbers of the game ----------
    tag[0]='random';g,ev=open_();r=ev("""(()=>{state='pause';ov.hidden=true;const M=Math.random;let n=0;const N=[...ITEMS,...CURSES].map(i=>i.n);Look.scale(.9);Math.random=()=>{n++;return M()};let s=0;SEED=()=>{s++;return .5};try{let id=0;
      for(const a of BIOMES.map(b=>b.n)){for(const t of ['start','normal','item','shop','altar','secret','boss'])Look.room({id:'t'+id++,area:a,seed:id,type:t,walls:[{x:T,y:T},{x:T*5,y:T*4}],torches:[180]});Look.wallPattern(ctx,a);
       for(const d of 'nsew')for(const k of [null,'boss','item','shop','altar'])for(const q of ['open','shut','sealed'])Look.door(ctx,d,100,100,a,k,q);for(let x=0;x<13;x++)Look.rock(ctx,T+x*T,T*3,a)}
      for(let x=0;x<8;x++)Look.lava(ctx,T+x*T,T,1);Look.torch(ctx,90,90,true,1);Look.torch(ctx,90,90,false,1);Look.hatch(ctx,90,90,true,1);Look.stand(ctx,9,9);Look.cloth(ctx,9,9);Look.twinkle(ctx,9,9,1);Look.plate(ctx,9,9,90,30);Look.ember(ctx,9,9,1,1);Look.flareIcon(ctx,9,9,1);Look.key(ctx,9,9,'E','12px serif');Look.stick(ctx,9,9,'#fff',1);Look.flame(ctx,9,9,1,1);
      for(const m of N){Icons.put(ctx,m,50,50);Icons.url(m)}}finally{Math.random=M;SEED=null}return [n,s]})()""");check('painting every room, door, rock and icon takes no random number',r==[0,0],r)
    r=ev("""(()=>{const pix=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=4)h=Math.imul(h^(d[i]<<16|d[i+1]<<8|d[i+2]),16777619)>>>0;return h};const o={area:'The Crypt',type:'normal',walls:[],torches:[]};return [1,2,3].map((i)=>pix(Look.room({...o,id:'s'+i,seed:i<3?7:8})))})()""")
    check('the same room is painted the same every time, another one differently',r[0]==r[1]!=r[2],r)
    r=ev("""(()=>{state='play';floorN=5;genFloor();draw();const a=pic;setQuality(.5);draw();const b=pic;saveRun();const s=localStorage.getItem('candlecrypt.run.v1');return {a:a!==b&&b.width<a.width,run:!/data:image|"pic"|lookN/.test(s)&&s.length<60000}})()""");check('a lower quality paints the room again at its size; no picture goes into the saved run',r['a'] and r['run'],r);g.context.close()

    # ---------- the readings never touch each other, a torch or the buttons ----------
    # in units of the game: the plates hud() draws, the torches where the rooms can have them, the buttons of the page
    HUD="""((o)=>{Object.assign(P,{maxHp:o.wax,hp:o.wax,coins:o.coins,flareCd:3});__pad(!!o.pad);if(o.mouse)Input.mouse.on=true;const out={},pl=Look.plate,names=[];const L=[];Look.plate=(c,x,y,w,h,...z)=>{L.push([x,y,x+w,y+h]);return pl(c,x,y,w,h,...z)};
      cur.en=[];if(o.boss){spawnBoss(cur);cur.bossName='The Warden & The Wraith'}banner=null;try{hud()}finally{Look.plate=pl}
      const R=cv.getBoundingClientRect(),dom=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),v=getComputedStyle(e);if(!r.width||v.visibility==='hidden'||v.display==='none')return null;return [(r.left-R.left-OX)/S,(r.top-R.top-OY)/S,(r.right-R.left-OX)/S,(r.bottom-R.top-OY)/S]};
      const top=L.map((r,i)=>[i,r]);out.wax=L.find(r=>r[0]<50&&r[1]<50);out.map=L.find(r=>r[2]>W-50&&r[1]<50);out.embers=L.find(r=>r[0]<50&&r[1]>H/2);if(o.boss)out.boss=L.find(r=>r[0]>50&&r[1]>H/2);out.n=L.length;
      for(const [k,s] of [['pause','#pz2'],['exit','#fsx'],['flare','#bombF']]){const r=dom(s);if(r)out[k]=r}
      for(const [i,[x,y]] of __torches.entries()){const Y=y<T?y-5:y;out['torch'+i]=[x-8,Y-32,x+8,Y+12]}return out})"""
    TOR="(()=>{const S=new Set();for(let i=0;i<40;i++){floorN=1+i%10;genFloor();for(const r of rooms.values())for(const q of r.sconces)S.add(q.x+','+q.y)}window.__torches=[...S].map(s=>s.split(',').map(Number));floorN=2;genFloor();cur=[...rooms.values()].find(r=>r.type==='boss');return S.size})()"
    for w,h,t in((800,450,False),(907,510,False),(844,390,True),(667,331,True)):
        tag[0]=f'hud {w}';g,ev=open_(w,h,t);g.click('[data-a=start]');g.wait_for_timeout(80);ev("state='pause'");n=ev(TOR);hit=[];every=set()
        for wax in(1,6,8,12):
            for coins in(0,999):
                for boss in(0,1):
                    for dev in((0,0),(1,0),(0,1)) if not t else((0,0),(1,0)):
                        o=ev(HUD+f"({{wax:{wax},coins:{coins},boss:{boss},pad:{dev[0]},mouse:{dev[1]}}})");k=o.pop('n');R=list(o.items());every|=set(o)
                        if k!=3+boss:hit.append(('plates',k))
                        for i,(m,x) in enumerate(R):
                            if not m.startswith('torch') and not m in('flare','exit','pause') and (x[0]<0 or x[1]<0 or x[2]>720 or x[3]>432):hit.append((m,'outside',x))
                            for q,y in R[i+1:]:
                                if x[0]<y[2] and y[0]<x[2] and x[1]<y[3] and y[1]<x[3] and not(m=='flare' or q=='flare') or {m,q}=={'flare','map'} and x[0]<y[2] and y[0]<x[2] and x[1]<y[3] and y[1]<x[3]:hit.append((wax,coins,m,q))
                        ev("__pad(false);Input.mouse.on=false")
        check(f'{w}x{h}: wax, Pause, map, embers, boss and torches never touch',not hit and n==4 and {'wax','map','embers','boss'}<=every and (not t or {'pause','flare'}<=every),hit[:4] or (n,sorted(every)))
        r=ev("""(()=>{const f=Look.fill,b=Look.box,o=[];let pl=null;const P=Look.plate;Look.plate=(c,x,y,w,h,...z)=>{P(c,x,y,w,h,...z);pl=[x,y,x+w,y+h]};floorN=8;for(let i=0;i<25;i++){genFloor();for(const r of rooms.values())r.visited=true;for(const r of rooms.values()){cur=r;Look.fill=(c,x,y,w,h,...z)=>{if(pl&&(y<pl[1]+1||y+h>pl[3]-1||x<pl[0]+1||x+w>pl[2]-1))o.push([x,y,w,h].map(v=>+v.toFixed(1)));return f(c,x,y,w,h,...z)};pl=null;minimap()}}Look.fill=f;Look.plate=P;return o})()""")
        check(f'{w}x{h}: the map stays inside its plate',not r,r[:3]);g.context.close()

    # ---------- the hints of the first room ----------
    HINT=['Move','Throw sparks','Throw a flare'];TOP='Hit the torches to light the room'
    for nm,t in(('computer',False),('phone',True)):
        tag[0]='hints '+nm;g,ev=open_(844 if t else 907,390 if t else 510,t,save=None);see=lambda:ev("banner=null;fade=0;__spy(draw)")
        r=see();check(f'{nm}: no hints behind the title',not set(HINT+[TOP])&set(r['T']) and not r['K'],r);g.click('[data-a=start]');g.wait_for_timeout(100)
        r=see();check(f'{nm}: the hints of the first room, dark',set(HINT+[TOP])<=set(r['T']),r)
        if t:check('phone: sticks, no keys',r['K']==['stick','stick'],r['K'])
        else:
            keys=lambda x:[k for k in x['K']];check('keyboard: WASD, arrows, E or Space',set(keys(r))=={'W','A','S','D','up','left','down','right','E','Space'},keys(r))
            r=ev("Input.mouse.on=true;__spy(draw)");check('mouse: WASD and the two buttons',set(r['K'])=={'W','A','S','D','mouse-left','mouse-right'},r['K']);r=ev("Input.mouse.on=false;__pad(true);__spy(draw)");check('gamepad: two sticks and RT',set(r['K'])=={'stick','RT'},r['K']);ev("__pad(false)")
        for a,js in(('pause','togglePause()'),('How to play',"show(HOWTO())"),('achievements',"show(ACHS('pauseback'))")):
            ev(js);r=see();check(f'{nm}: no hints behind {a}',not set(HINT+[TOP])&set(r['T']) and 'stick' not in r['K'] and 'W' not in r['K'],r)
        ev("showPause()" if ev("typeof showPause==='function'") else "0");ev("state='play';ov.hidden=true;for(const q of cur.sconces)q.lit=true");r=see();check(f'{nm}: lit, the hints stay and the torch line goes',set(HINT)<=set(r['T']) and TOP not in r['T'],r)
        ev("banner={t:'Floor 1',d:'x',l:2}");ev("state='pause';ov.hidden=false");r=ev("__spy(draw)");check(f'{nm}: no "Floor" banner behind a menu',ev("banner.t") not in r['T']);g.context.close()

    # ---------- an achievement over a menu ----------
    TO="""(()=>{const e=document.getElementById('toast');toastQ.length=0;toastOn=false;toast('Secret achievement','A flame for every hero · Purple flame');const an=e.getAnimations()[0];an.pause();an.currentTime=1600;const r=e.getBoundingClientRect(),B=e.parentElement.getBoundingClientRect(),v=getComputedStyle(e);
      const H=[...ov.querySelectorAll('h1,h2,h3')].map(h=>{const q=document.createRange();q.selectNodeContents(h);return [h.textContent,q.getBoundingClientRect()]}).filter(x=>x[1].width),hit=H.filter(([n,q])=>q.left<r.right&&r.left<q.right&&q.top<r.bottom&&r.top<q.bottom).map(x=>x[0]);return {hit,n:H.length,seen:+v.opacity>.9&&r.height>20&&r.top>=B.top&&r.bottom<=B.bottom,top:r.top}})()"""
    for w,h,t in((800,450,False),(907,510,False),(844,390,True),(667,331,True),(390,664,True)):
        tag[0]=f'toast {w}';g,ev=open_(w,h,t);res={}
        res['title']=ev(TO);g.click('[data-a=start]');g.wait_for_timeout(60)
        for n,js in(('pause',"togglePause()"),('defeat',"state='play';RS.ach.got=['X'];over()"),('victory',"state='play';win()"),('achievements',"show(ACHS('title'))")):ev(js);res[n]=ev(TO)
        check(f'{w}x{h}: an achievement over a menu covers no title',all(not r['hit'] and r['n'] and r['seen'] for r in res.values()),res);g.context.close()

    # ---------- the fonts ----------
    tag[0]='fonts';g,ev=open_()
    r=g.evaluate("""async()=>{const F=['700 100px "Alegreya SC"','500 100px "Alegreya Sans"','700 100px "Alegreya Sans"'];const c=document.createElement('canvas').getContext('2d'),o={};for(const f of F){const l=await document.fonts.load(f,'0123456789');c.font=f;const m=d=>{const q=c.measureText(d);return [q.actualBoundingBoxAscent,q.actualBoundingBoxDescent]};o[f]={loaded:l.length,d:[...'0123456789'].map(m)}}return o}""")
    for f,v in r.items():
        a=[x[0] for x in v['d']];check(f'{f}: 0 is as tall as 1, and every digit stands on the line',v['loaded']>0 and abs(a[0]-a[1])<=3 and max(a)-min(a)<=6 and all(x[1]<4 for x in v['d']) and a[1]>50,[[round(y,1) for y in x] for x in v['d']])
    bn=g.get_attribute('#version','data-build');check('build 48 or later, players see only the version',int(bn)>=48 and g.text_content('#version').startswith('v1.'),bn)
    check('no page errors',not errs,errs[:4]);b.close()
print(f'\nPASSED {len(ok)}  FAILED {len(bad)}')
sys.exit(1 if bad else 0)
