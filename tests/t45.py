# Build 45: the CrazyGames package, and four checks for everyone.
# Runs the two real packages (itch.io, CrazyGames), unzipped, inside an iframe on another origin.
import os
os.environ['CC_NEW']='1'   # pages start without a save (see hook.py)
import sys, json, re, io, subprocess, tempfile, threading, functools, zipfile, http.server
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8797
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,str(i)[:500],flush=True)
KEY='candlecrypt.save.v1'
OLD={'bestFloor':4,'wins':1,'bestTime':700,'charIndex':0,'settings':{'muted':False},'ach':{'got':{'burnt_out':5},'stats':{'floorMax':4},'sets':{},'seen':[]}}
IG='Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 360.0.0.30.108 Android'
SPY="""window.__fs=0;for(const k of ['requestFullscreen','webkitRequestFullscreen'])Element.prototype[k]=function(){window.__fs++;return Promise.reject(new Error('no'))};
try{Object.getPrototypeOf(screen.orientation).lock=function(){window.__fs++;return Promise.reject(new Error('no'))}}catch(e){}"""

# ---------- the packages ----------
tmp=tempfile.mkdtemp();Z={}
for v,tool in (('itch','make_itch_zip.py'),('cg','make_crazygames_zip.py')):
    z=os.path.join(tmp,v+'.zip');r=subprocess.run([sys.executable,os.path.join(ROOT,'tools',tool),'--out',z],capture_output=True,text=True)
    check(f'{tool} works',r.returncode==0,r.stderr);zf=zipfile.ZipFile(z);Z[v]={n:zf.read(n) for n in zf.namelist()};zf.extractall(os.path.join(tmp,v))
check('same files in both packages',list(Z['itch'])==list(Z['cg']))
check('only index.html differs, only by the mark',all(Z['itch'][n]==Z['cg'][n] for n in Z['itch'] if n!='index.html') and Z['cg']['index.html'].replace(b' data-portal="crazygames"',b'')==Z['itch']['index.html'] and b'data-portal' not in Z['itch']['index.html'] and b'data-portal="crazygames"' in Z['cg']['index.html'])
html=Z['itch']['index.html'].decode();css=Z['itch']['css/style.css'].decode()
refs=re.findall(r'(?:src|href)="([^"]+)"',html)+re.findall(r'url\("?([^")]+)',css);loc=[r for r in refs if not r.startswith('https://zengrovegames.itch.io/')]
check('only relative paths',loc and not any(r.startswith('/') or '//' in r for r in loc),loc)
check('no SDK or other script',not re.search(r'<script[^>]+src="(?!js/)',html))
build=int(re.search(r'data-build="(\d+)"',html).group(1));check('build 45 or later',build>=45)
# against build 44 (from git). Only while this IS build 45: later builds change more on purpose.
REF=None
if build==45:
    r=subprocess.run(['git','-C',ROOT,'archive','ce6aaa8','index.html','css','js','fonts'],capture_output=True)
    if r.returncode==0:
        import tarfile;REF=os.path.join(tmp,'b44');os.makedirs(REF);tarfile.open(fileobj=io.BytesIO(r.stdout)).extractall(REF)
        same=[n for n in Z['itch'] if open(os.path.join(REF,n),'rb').read()==Z['itch'][n]]
        check('itch package: save, sound, ads, achievements and fonts are byte for byte those of build 44',set(Z['itch'])-set(same)<={'index.html','css/style.css','js/game.js','js/input.js'},sorted(set(Z['itch'])-set(same)))
        check('itch package: index.html differs only in the build number',open(os.path.join(REF,'index.html'),encoding='utf-8').read().replace('data-build="44"','data-build="45"')==html)
    else:check('build 44 found in git for the comparison',False,r.stderr)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        if s.path.startswith('/frame?'):
            v,w,h=s.path[7:].split(',')
            b=f'<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe allow="fullscreen; autoplay; screen-orientation" src="http://localhost:{PORT}/{v}/index.html" style="border:0;display:block;width:{w}px;height:{h}px"></iframe>'.encode()
            s.send_response(200);s.send_header('Content-Type','text/html');s.end_headers();s.wfile.write(b)
        else:super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(H,directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
def patch(route):
    v=re.search(r'/(itch|cg|b44)/js',route.request.url).group(1);body=open(os.path.join(tmp,v,'js','game.js'),encoding='utf-8').read();i=body.rstrip().rfind('}')
    route.fulfill(body=body[:i]+C.HOOK+"window.__ev=s=>eval(s);"+body[i:],content_type='application/javascript')

SIZES=[(907,510,False),(800,450,False),(844,390,True)]
VISIBLE="""(()=>{const out=[];for(const e of document.querySelectorAll('body *')){if(['SCRIPT','STYLE'].includes(e.tagName))continue;const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(!r.width||!r.height||c.visibility==='hidden'||c.display==='none')continue;
 const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data.trim()).join(' ').trim();out.push([e.tagName,e.id,t,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),parseFloat(c.fontSize)])}return out})()"""
STICKS="""(()=>{let n=0;const a=CanvasRenderingContext2D.prototype,f=a.arc;a.arc=function(x,y,r,...z){if(r===Input.FR&&this.getTransform().a===dpr)n++;return f.call(this,x,y,r,...z)};draw();a.arc=f;return n})()"""
with sync_playwright() as p:
    b=p.chromium.launch();errs=[];outside=[]
    def page(v,w,h,touch=False,save=None,ua=None,mobile=None,seed=False):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch if mobile is None else mobile,device_scale_factor=1,**({'user_agent':ua} if ua else {}))
        c.route('**/js/game.js',patch);c.add_init_script(SPY)
        if save:c.add_init_script(f"if(!localStorage.getItem('{KEY}'))localStorage.setItem('{KEY}',{json.dumps(json.dumps(save))});")
        g=c.new_page();g.on('pageerror',lambda e:errs.append(f'{v} {w}x{h} {e}'));g.on('request',lambda r:outside.append(r.url) if not re.match(r'(http://(localhost|127\.0\.0\.1):8797/|data:|blob:)',r.url) else None)
        g.goto(f'http://127.0.0.1:{PORT}/frame?{v},{w},{h}');g.wait_for_timeout(350);F=g.frames[1];return g,F,(lambda s:F.evaluate("s=>__ev(s)",s))
    txt=lambda F:' | '.join(x[2] for x in F.evaluate(VISIBLE) if x[2])

    # ---------- 1 and 2: everyone ----------
    for v in('itch','cg'):
        for w,h,t in SIZES+[(390,664,True)]:
            g,F,ev=page(v,w,h,t);n=f'{v} {w}x{h}'
            # build 49: the candle is part of the big picture (js/scene.js). Beside the name when the screen is wide, above it when it is upright; never behind the words
            q=ev("""(()=>{sceneTick();const o=ov.getBoundingClientRect(),C=ov.querySelectorAll('.sc canvas'),l=scn.live,s=l[0]&&l[0][2],q=scn.q,x=l[0][0]-22*s,y=l[0][1]-34*s,W=44*s,H=72*s,c=document.createElement('canvas');c.width=W*q;c.height=H*q;const g=c.getContext('2d');for(const k of C)g.drawImage(k,-x*q,-y*q);
              const d=g.getImageData(0,0,c.width,c.height).data;let m=0,n=0;for(let i=0;i<d.length;i+=4){m=Math.max(m,d[i]);if(d[i]>225&&d[i+1]>200)n++}
              const T=[...ov.querySelectorAll('h2,.story,.btn,.links')].map(e=>e.getBoundingClientRect()),B={l:x+o.left,t:y+o.top,r:x+W+o.left,b:y+H+o.top},h=T[0];let k=0;const f=drawBody;drawBody=function(...a){k++;return f(...a)};const id=requestAnimationFrame;requestAnimationFrame=()=>0;loop(performance.now());requestAnimationFrame=id;drawBody=f;
              return {n:l.length,side:scn.pt?B.b<=h.bottom&&Math.abs((B.l+B.r)/2-(h.left+h.right)/2)<2:B.l>=h.right-1,free:T.every(r=>r.right<=B.l+1||r.left>=B.r-1||r.top>=B.b-14*s||r.bottom<=B.t),whole:B.l>=o.left&&B.r<=o.right&&B.t>=o.top-12&&B.b<=o.bottom,fit:T.every(r=>r.top>=o.top&&r.bottom<=o.bottom+.5)&&ov.scrollHeight<=ov.clientHeight+1,bright:m,share:n/(c.width*c.height),behind:k}})()""")
            check(f'{n}: one candle beside or above the title, all fits',q['n']==1 and q['side'] and q['free'] and q['fit'],q)
            check(f'{n}: it is bright, whole, and the only one',q['bright']>240 and q['share']>.1 and q['whole'] and q['behind']==0,q)
            if (w,h) in((800,450),(844,390)):
                F.click('[data-a=start]')
                T="""(()=>{const P0=CanvasRenderingContext2D.prototype,f=P0.fillText,o=[];P0.fillText=function(t,x,y){o.push([String(t),y,this.globalAlpha]);return f.apply(this,arguments)};draw();P0.fillText=f;return o})()"""
                a=ev("state='pause';banner.l=2;"+T);c=ev("banner.l=-1;"+T);has=lambda L,s:[x for x in L if s in x[0] and x[2]>0]
                check(f'{n}: no torch line while "Floor 1" shows, there right after',has(a,'Descend to the core') and not has(a,'torches') and has(a,'Move') and has(c,'torches') and has(c,'torches')[0][2]==1 and not has(c,'Descend'))
            g.context.close()

    # ---------- 3 to 7: the CrazyGames package ----------
    BAN=re.compile(r'itch|full ?screen|save code|feedback|open in|copy link|played the test|sideways|watch an ad|zengrovegames@',re.I)
    for w,h,t in SIZES+[(390,664,True)]:
        for who,save,ua in(('new',None,None),('returning',OLD,None),('in-app',OLD,IG)):
            if who=='in-app' and not t:continue
            g,F,ev=page('cg',w,h,t,save,ua);n=f'CrazyGames {w}x{h} {who}';seen=[]
            r=F.evaluate("(()=>{const r=cv.getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight,document.documentElement.scrollHeight]})()")
            check(f'{n}: the game fills the frame',r[:4]==[0,0,w,h] and r[6]<=h,r);seen.append(txt(F))
            F.click('[data-a=start]');g.wait_for_timeout(120);seen.append(txt(F));cls=F.evaluate("document.body.className").split()
            check(f'{n}: Pause is there',F.locator('#pz2').is_visible());F.click('#pz2');g.wait_for_timeout(60);check(f'{n}: ... and pauses',ev('state')=='pause');seen.append(txt(F))
            F.click('[data-a=quit]');g.wait_for_timeout(60);seen.append(txt(F));F.click('[data-a=continue]');g.wait_for_timeout(100);check(f'{n}: Continue works',ev('state')=='play')
            ev('over()');seen.append(txt(F));check(f'{n}: Rekindle, free',F.locator('[data-a=revive]').inner_text().lower()=='rekindle (once per run)')
            F.click('[data-a=revive]');check(f'{n}: ... it works, once',ev("state==='play'&&P.hp>0"));ev('P.inv=0;over()');check(f'{n}: ... not twice',F.locator('[data-a=revive]').count()==0);seen.append(txt(F))
            F.click('[data-a=title-ad]');seen.append(txt(F));hit=[m.group(0) for s in seen for m in BAN.finditer(s)]
            check(f'{n}: no itch, save code, full screen or "sideways" anywhere',not hit and F.locator('a[href*=itch],a[href^=intent],[data-a=savecode],[data-a=fsplay],.inapp,.itchl').count()==0,hit)
            check(f'{n}: full screen never asked for, no rotation lock',F.evaluate('window.__fs')==0 and 'fs' not in cls and 'gv' in cls)
            check(f'{n}: no ads, no SDK',ev("!Ads.hasAds()&&!window.CrazyGames&&Ads.config.provider==='none'"));g.context.close()
    g,F,ev=page('itch',844,390,True);F.click('[data-a=start]');check('the itch package still asks for full screen on phones',F.evaluate('window.__fs')>0);g.context.close()

    # ---------- the itch package against build 44 ----------
    if REF:
        SHOT="""(()=>{const seed=s=>{let a=s;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};const out=[],R=Math.random;
          for(const f of [1,3,5,7,9]){seed(f*77);floorN=f;taken=[];P=newPlayer(CHARS[0]);genFloor();for(const r of [...rooms.values()].filter(r=>r.type!=='boss').slice(0,5)){cur=r;buildBg();tears=[];eb=[];parts=[];booms=[];glows=[];banner=null;shake=0;fade=0;now=100;r.en=[];if(r.type==='normal')spawnRoom(r);draw();out.push(cv.toDataURL().length+':'+[...cv.toDataURL()].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261))}}Math.random=R;return out})()"""
        for w,h,t in SIZES:
            got={}
            for v in('b44','itch'):
                g,F,ev=page(v,w,h,t,OLD);o=[]
                o.append(F.evaluate(VISIBLE));F.click('[data-a=start]');g.wait_for_timeout(80);o.append(F.evaluate(VISIBLE));ev("taken=ITEMS.slice(0,9).map(i=>i.n);togglePause()");g.wait_for_timeout(60);o.append(F.evaluate(VISIBLE));ev("runT=60;state='play';RS.ach.got=[];over()");g.wait_for_timeout(60);o.append(F.evaluate(VISIBLE))
                ev("ov.hidden=true;state='play';adActive=true");px=ev(SHOT) if (w,h)==(907,510) else None;got[v]=(o,px);g.context.close()
            strip=lambda o:[[e for e in s if e[1]!='toast' and e[0] not in('SMALL',) and 'Burnt' not in e[2]] for s in o]
            d=[(i,x,y) for i,(A,B) in enumerate(zip(strip(got['b44'][0]),strip(got['itch'][0]))) for x,y in zip(A,B) if x!=y]
            check(f'itch {w}x{h}, returning player: title, play, pause and defeat laid out as in build 44',not d and [len(s) for s in strip(got['b44'][0])]==[len(s) for s in strip(got['itch'][0])],d[:3])
            if got['itch'][1]:check('itch, returning player: 25 rooms look the same, pixel for pixel',got['b44'][1]==got['itch'][1] and len(set(got['itch'][1]))>15,len(set(got['itch'][1])))

    # ---------- 8: no text under 11 px ----------
    SCENES="""(()=>{const P0=CanvasRenderingContext2D.prototype,o=new Map(),W0={};for(const k of ['fillText','strokeText']){W0[k]=P0[k];P0[k]=function(t){const px=parseFloat(this.font.match(/([\\d.]+)px/)[1])*this.getTransform().a/dpr;const s=String(t);if(!o.has(s)||o.get(s)>px)o.set(s,px);return W0[k].apply(this,arguments)}}
      state='play';ov.hidden=true;const kinds=new Set();
      for(let f=1;f<=10;f++)for(let n=0;n<3;n++){floorN=f;taken=[];P=newPlayer(CHARS[0]);genFloor();
        for(const r of rooms.values()){cur=r;kinds.add(r.type);r.hid={};if(r.type==='boss')spawnBoss(r);if(r.items.length===0&&r.type==='normal'){placeMystery(r,CX,CY);r.chests.push({x:CX+80,y:CY,kind:'gold',open:false},{x:CX-80,y:CY,kind:'silver',open:false})}
          for(const it of r.items.length?r.items:[{x:CX,y:CY}]){P.x=it.x;P.y=it.y+30;P.flareCd=0;hint('A','B');draw()}for(const s of r.shop){P.x=s.x;P.y=s.y+20;draw()}}}
      snuffStart();draw();for(const k in W0)P0[k]=W0[k];state='pause';return {small:[...o].filter(x=>x[1]<11),n:o.size,min:Math.min(...o.values()),kinds:[...kinds]}})()"""
    for v in('itch','cg'):
        for w,h,t in SIZES[1:]+SIZES[:1]:
            g,F,ev=page(v,w,h,t,OLD);small=[]
            def look(w_):
                for e in F.evaluate(VISIBLE):
                    if e[2] and e[7]<11:small.append((w_,e[2],e[7]))
            look('title');F.click('[data-a=start]');r=ev(SCENES);n=f'{v} {w}x{h}'
            check(f'{n}: canvas text is 11 px or more',not r['small'] and r['n']>40 and {'shop','boss','normal','item'}<=set(r['kinds']),(r['small'][:4],r['n'],round(r['min'],2),r['kinds']))
            ev("state='play';togglePause()");look('pause')
            for a in('howto','achs','credits'):F.click(f'[data-a={a}]');look(a);F.click('[data-a=pauseback]')
            ev("taken=ITEMS.slice(0,9).map(i=>i.n);state='play';RS.ach.got=['X'];over()");toast=F.evaluate("[...document.querySelectorAll('#toast small')].map(e=>parseFloat(getComputedStyle(e).fontSize))");look('over');ev("state='play';win()");look('win')
            if v=='itch':ev("showTitle()");F.click('[data-a=savecode]');look('save');F.click('[data-a=sc-export]');look('export')
            check(f'{n}: menu text is 11 px or more',not small and all(x>=11 for x in toast),small[:4]);g.context.close()

    # ---------- 9: same speed at every refresh rate ----------
    g,F,ev=page('itch',907,510,False,OLD);F.click('[data-a=start]')
    SIM="""(HZ=>{const dt=1/HZ,R=Math.random,out={};adActive=true;const mi=Input.move,ai=Input.aim;let shots=0;const s0=shoot;shoot=function(...a){shots++;return s0(...a)};
      const room=()=>{state='play';floorN=5;taken=[];P=newPlayer(CHARS[0]);genFloor();cur.rocks=[];cur.lava=[];cur.spikes=[];cur.en=[];cur.sconces=[];cur.doors={};cur.spawned=true;cur.cleared=false;tears=[];eb=[];hitStop=0;P.inv=1e9;P.x=CX;P.y=CY};
      const run=(sec,f)=>{for(let i=0,n=Math.round(sec*HZ);i<n;i++){update(dt);if(f)f(i*dt)}};
      Math.random=()=>0.5;
      room();P.x=T+20;Input.move=()=>({x:1,y:0});Input.aim=()=>({x:0,y:0,m:0});run(1.5);out.walk=P.x-T-20;Input.move=()=>({x:0,y:0});
      for(const [k,rate] of [['fire',0],['fireFast',.16]]){room();if(rate)P.rate=rate;let c=0;const seen=new WeakSet();Input.aim=()=>({x:1,y:0,m:1});run(12,()=>{for(const b of tears)if(!seen.has(b)){seen.add(b);c++}});out[k]=c}
      room();let far=0;Input.aim=()=>({x:1,y:0,m:1});P.x=T+20;run(P.range*.9,()=>{for(const b of tears)far=Math.max(far,b.x)});out.spark=far-P.x;Input.aim=()=>({x:0,y:0,m:0});
      room();P.flareCd=18;let t0=0;run(20,t=>{if(!t0&&P.flareCd<=0)t0=t});out.flare=t0;
      for(const ty of ['bat','slime','spider','ghost']){room();P.x=W-T-20;const e=mk(ty,T+40,CY);e.wake=0;e.app=0;e.spd=e.spd||60;cur.en=[e];cur.sconces=[];let d=0,x=e.x,y=e.y;run(ty==='ghost'?2:3,()=>{d+=Math.hypot(e.x-x,e.y-y);x=e.x;y=e.y});if(ty!=='ghost')out[ty]=d}
      for(const k of ['wraith','eclipse','molten','devourer','moth','warden','brood'])for(const rage of [0,1]){room();cur.type='boss';cur.boss=k;const e=mk('boss',CX,T+90);Object.assign(e,{kind:k,r:34,mhp:1e6,hp:rage?3e5:1e6,wake:0,app:0,rg:rage,inv:0,mode:0,ph:3,ac:0,st:0,sp:0,n:0,vx:90,vy:70,phase:rage?2:1});cur.en=[e];shots=0;run(23.3,()=>{eb=[];e.hp=rage?3e5:1e6;cur.en=[e];P.x=CX;P.y=H-T-30});out[k+(rage?'Rage':'')]=shots}
      room();puff(CX,CY,'#fff',1);const q=parts[parts.length-1];parts=[q];q.vx=100;q.vy=0;q.l=9;const px=q.x;run(.5);out.particle=q.x-px;
      Math.random=R;Input.move=mi;Input.aim=ai;shoot=s0;adActive=false;return out})"""
    ev("0");r={hz:F.evaluate("([s,h])=>__ev(s)(h)",[SIM,hz]) for hz in(60,144,165)}
    for k in r[60]:
        a=[r[h][k] for h in(60,144,165)];lo,hi=min(a),max(a);tol=.12 if k=='particle' else .04
        check(f'same at 60, 144, 165 Hz: {k}',lo>0 and (hi-lo)/hi<=tol,[round(x,2) for x in a])
    g.context.close()
    # the real frame loop, driven at each rate by a fake screen
    CLOCK="window.__q=[];window.__t=1000;performance.now=()=>__t;window.requestAnimationFrame=f=>{__q.push(f);return __q.length};window.__run=(hz,s)=>{for(let i=0;i<Math.round(hz*s);i++){__t+=1000/hz;const q=__q;__q=[];q.forEach(f=>f(__t))}};"
    dist=[]
    for hz in(60,144,165):
        c=b.new_context(viewport={'width':907,'height':510});c.route('**/js/game.js',patch);c.add_init_script(CLOCK+f"localStorage.setItem('{KEY}',{json.dumps(json.dumps(OLD))});");g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(f'http://localhost:{PORT}/itch/index.html');g.evaluate(f'__run({hz},.2)');g.click('[data-a=start]')
        g.evaluate("__ev('cur.rocks=[];cur.doors={};P.x=T+20;P.y=CY')");g.keyboard.down('d');g.evaluate(f'__run({hz},1.5)');g.keyboard.up('d');dist.append(g.evaluate("__ev('[P.x-T-20,runT]')"));c.close()
    check('real frame loop: same walk and clock at 60, 144, 165 Hz',all(abs(d[0]/dist[0][0]-1)<.02 and abs(d[1]-1.5)<.03 for d in dist),dist)

    # ---------- 10: laptop with a touch screen ----------
    def finger(g,x,y):
        s=g.context.new_cdp_session(g);s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});g.wait_for_timeout(60);return lambda:s.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    CTRL="['#bombF','#padL','#padR','#bomb'].filter(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return r.width>0&&getComputedStyle(e).visibility!=='hidden'})"
    for v in('itch','cg'):
        for name,mob,w,h in(('mouse first',False,907,510),('screen first, landscape',True,844,390),('screen first, upright',True,390,664)):
            g,F,ev=page(v,w,h,True,OLD,mobile=mob);n=f'{v}, touch laptop ({name})';C.CC_MOUSE[0]=not mob;F.click('[data-a=start]');C.CC_MOUSE[0]=False;ev("document.body.classList.remove('fs');gvSync();cur.en=[]");g.wait_for_timeout(80)
            fl=lambda:ev(STICKS)+len(F.evaluate(CTRL));gv=F.evaluate("document.body.classList.contains('gv')")
            if not mob:check(f'{n}: no sticks before a touch',fl()==0)
            else:check(f'{n}: touch controls at first',fl()>0)
            up=finger(g,w//4,int(h*.7));on=fl();up();g.wait_for_timeout(50)
            if gv or mob:check(f'{n}: a touch shows them',on>0,on)
            F.evaluate("window.focus()");g.keyboard.press('d');g.wait_for_timeout(60);check(f'{n}: a key hides them',fl()==0,F.evaluate(CTRL))
            check(f'{n}: the hints speak of keys',ev('Input.touchy')==False)
            up=finger(g,w//4,int(h*.7));up();g.wait_for_timeout(1100)
            if gv or mob:check(f'{n}: touch brings them back',fl()>0)
            cy=F.evaluate("(()=>{const r=cv.getBoundingClientRect();return r.y+r.height/2})()")
            g.mouse.move(w//2,cy);g.mouse.move(w//2+30,cy+10);g.mouse.move(w//2+60,cy);g.wait_for_timeout(60);check(f'{n}: the mouse hides them',fl()==0,ev('Input.mouse.on'));g.context.close()

    # ---------- 11, 13 ----------
    for v in('itch','cg'):
        g,F,ev=page(v,800,450,False,OLD);check(f'{v}: text cannot be selected',F.evaluate("getComputedStyle(document.body).userSelect")=='none' and F.evaluate("(()=>{getSelection().selectAllChildren(ov);return getSelection().toString().trim()})()")=='')
        raw=json.loads(F.evaluate(f"localStorage.getItem('{KEY}')"));check(f'{v}: an old save loads as it is',all(raw.get(k)==x for k,x in OLD.items()))
        F.click('[data-a=start]');ev('over()');raw=json.loads(F.evaluate(f"localStorage.getItem('{KEY}')"))
        check(f'{v}: same save key and fields',set(raw)<={'bestFloor','wins','bestTime','charIndex','settings','ach','tips','flame','tutorial'} and F.evaluate("Object.keys(localStorage).every(k=>['candlecrypt.save.v1','candlecrypt.run.v1'].includes(k))") and raw['wins']==1,sorted(raw));g.context.close()
    check('css: user-select none on body with every prefix',all(re.search(r'body\{[^}]*'+re.escape(x)+r'user-select:none',css) for x in('-webkit-','-moz-','-ms-',';')))
    check('nothing is loaded from anywhere else',not outside,outside[:3]);check('no page errors',not errs,errs[:3]);b.close()
srv.shutdown();import shutil;shutil.rmtree(tmp,ignore_errors=True)
print(f'{len(ok)} passed, {len(bad)} failed');sys.exit(1 if bad else 0)
