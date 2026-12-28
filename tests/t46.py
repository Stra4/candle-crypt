# Build 46 (v1.2): the Daily Flame. Days, scores and random numbers are in js/daily.js, the rest in js/game.js
import os,sys,json,re,subprocess,threading,http.server,functools,base64,tempfile,zipfile
os.environ['CC_NEW']='1'
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hook as C
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8800
SK='candlecrypt.save.v1';RUN='candlecrypt.run.v1';DR='candlecrypt.dailyrun.v1'
ok=[];bad=[]
def check(n,c,i=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,'' if c and len(str(i))>160 else i,flush=True)
tmp=tempfile.TemporaryDirectory();D=tmp.name
for v,t in(('itch','itch'),('cg','crazygames')):
    subprocess.run([sys.executable,f'{ROOT}/tools/make_{t}_zip.py','--out',f'{D}/{v}.zip'],check=True,stdout=subprocess.DEVNULL)
    zipfile.ZipFile(f'{D}/{v}.zip').extractall(f'{D}/{v}')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        if s.path.startswith('/frame?'):
            v,w,h=s.path[7:].split(',');b=f'<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe allow="fullscreen;autoplay" src="http://localhost:{PORT}/{v}/index.html" style="border:0;display:block;width:{w}px;height:{h}px"></iframe>'.encode()
            s.send_response(200);s.send_header('Content-Type','text/html');s.end_headers();s.wfile.write(b)
        else:super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(H,directory=D));threading.Thread(target=srv.serve_forever,daemon=True).start()
def patch(r):
    s=open(ROOT+'/js/game.js',encoding='utf-8').read();i=s.rstrip().rfind('}')
    r.fulfill(body=s[:i]+C.HOOK+"window.__ev=s=>eval(s);"+s[i:],content_type='application/javascript')
OLD={'bestFloor':4,'wins':0,'bestTime':900.5,'charIndex':0,'settings':{'muted':False},'flame':'orange','tips':['x'],'tutorial':1,
     'ach':{'got':{'burnt_out':1},'stats':{'floorMax':4},'sets':{'relics':['Bat Wing']},'seen':[]}}
# One player's day. Every room of every floor, neighbours visited in one of several orders; returns what each room held and gave.
SIM=r"""window.__walk=(ord,floors,take)=>{const out={},R=x=>Math.round(x*10)/10;startDaily();const nm=i=>i.it.n+(i.hidden?'?':'')+(i.g?'/':'');
 const first=taken.slice();
 for(let f=1;f<=floors;f++){
  const key=r=>r.x+','+r.y,F={};out['f'+f]=F;
  F.map=[...rooms.values()].map(r=>[key(r),r.type,r.boss||'',Object.keys(r.doors).sort().join(''),Object.keys(r.hid||{}).sort().join(''),r.rocks.map(k=>[k.x,k.y,k.m?1:0]),r.lava.map(k=>[k.x,k.y]),r.spikes.map(k=>[k.x,k.y]),r.chests.map(c=>c.kind),r.items.map(nm),(r.shop||[]).map(w=>[w.k,w.it?w.it.n:'',w.price]),r.sconces.map(s=>[s.x,s.y])]);
  const seen=new Set([key(cur)]);let q=[cur];
  while(q.length){const a=ord==='last'?q.pop():q.shift();
   cur=a;const r=a;P.x=T+24;P.y=T+24;P.inv=99;
   if(!(floorN===FINAL&&r.type==='boss')){
    const g={en:r.en.filter(e=>!e.dead).map(e=>[e.type,e.kind||'',!!e.champ])};
    const pre=r.items.length;
    for(let k=0;k<12&&r.en.some(e=>!e.dead);k++)for(const e of (ord==='last'?[...r.en].reverse():[...r.en]))if(!e.dead){e.inv=0;e.ph=9;kill(e)}
    r.en.length=0;P.x=T+24;P.y=T+24;P.inv=99;eb=[];hitStop=0;state='play';update(1/60);
    for(const c of r.chests)if(!c.open){c.open=true;loot(c)}
    for(const k of [...r.rocks])if(k.m)explode({x:k.x+T/2,y:k.y+T/2});
    g.items=r.items.map(nm).sort();g.picks=r.pick.map(p=>p.k).sort().join();F['r'+key(r)]=g;
    booms=[];glows=[];r.en.length=0}
   if(take&&r.items.length){const i=r.items[0];if((i.it.max||1)<9&&!CURSES.includes(i.it))taken.push(i.it.n);r.items=[]}
   let ds=[...Object.entries(r.doors),...Object.entries(r.hid||{})].map(x=>[x[0],x[1]&&x[1].en?x[1]:null]).filter(x=>x[1]);if(ord!=='first')ds.reverse();
   for(const [d,b] of ds)if(!seen.has(key(b))){seen.add(key(b));cur=a;const o=a.doors[d];a.doors[d]=b;go(d);a.doors[d]=o;if(o===undefined)delete a.doors[d];q.push(b)}}
  F.n=seen.size;F.total=rooms.size;state='play';if(f<floors){nextFloor();state='play'}}
 const s=JSON.stringify(RS.d);return {hero:CHARS[ci].id,first,out,s,taken:taken.slice()}}"""
with sync_playwright() as p:
    b=p.chromium.launch();errs=[];tag=['']
    def ctx_(save=OLD,w=900,h=700,touch=False,day=None,query='',clip=True):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,permissions=['clipboard-read','clipboard-write'] if clip else [])
        c.route('**/js/game.js',patch)
        if save is not None:c.add_init_script(f"if(!localStorage.getItem('{SK}'))localStorage.setItem('{SK}',{json.dumps(json.dumps(save))})")
        return c
    def open_(c,url):
        g=c.new_page();g.on('pageerror',lambda e:errs.append(tag[0]+' '+str(e)));g.goto(url);g.wait_for_timeout(250);F=g.frames[-1];return g,F,lambda s:F.evaluate("s=>__ev(s)",s)
    U=f'http://localhost:{PORT}/itch/index.html?day='
    LS=lambda F,k:json.loads(F.evaluate(f"localStorage.getItem('{k}')") or 'null')
    walk=lambda ev,o,n=10,t=0:ev(f"window.__walk||eval({json.dumps(SIM)});__walk('{o}',{n},{t})")

    # ---- the same crypt for everyone
    tag[0]='same';A=ctx_();B_=ctx_({**OLD,'charIndex':1,'ach':{'got':{},'stats':{},'sets':{},'seen':[]}})
    tot=0;same=True;why='';full=True;dup=[]
    for day in('2026-12-28','2027-01-02','2027-01-13'):
        ga,Fa,ea=open_(A,U+day);gb,Fb,eb_=open_(B_,U+day);x=walk(ea,'first');y=walk(eb_,'last')
        for f in x['out']:
            for k in x['out'][f]:
                tot+=1
                if x['out'][f][k]!=y['out'][f].get(k):same=False;why=why or f"{day} {f} {k} {x['out'][f][k]} != {y['out'][f].get(k)}"
            full&=x['out'][f]['n']==x['out'][f]['total']
        same&=x['hero']==y['hero'] and x['first']==y['first'] and x['s']==y['s'];why=why or (x['s']+y['s'])
        if day=='2026-12-28':d1=x
        elif day=='2027-01-02':d2=x
        ga.close();gb.close()
    check(f'two players, rooms in another order: same maps, enemies, relics, embers and points ({tot} comparisons)',same,why[:700])
    check('the walk reached every room',full)
    check('another day, another crypt',d1['out']['f1']['map']!=d2['out']['f1']['map'] and d1['out']['f3']['map']!=d2['out']['f3']['map'])
    # a player who takes relics on the way: same maps and enemies, never a relic above its max
    g,F,ev=open_(A,U+'2026-12-28');z=walk(ev,'first',10,1)
    geo=lambda m:[r[:9]+[r[11]] for r in m]
    check('taking relics changes no map and no enemy',all(geo(z['out'][f]['map'])==geo(d1['out'][f]['map']) and all(z['out'][f][k]['en']==d1['out'][f][k]['en'] for k in d1['out'][f] if k[0]=='r') for f in d1['out']))
    over=ev("(()=>{const c={};for(const n of "+json.dumps(z['taken'])+")c[n]=(c[n]||0)+1;return Object.keys(c).filter(n=>c[n]>(ALLITEMS.find(i=>i.n===n).max||1))})()")
    check('no relic above its max in a run that takes everything',over==[],over)
    same_slots=sum(z['out'][f][k]['items']==d1['out'][f][k]['items'] for f in d1['out'] for k in d1['out'][f] if k[0]=='r');n_slots=sum(len(z['out'][f])-3 for f in z['out'])
    check('most rooms still give the same relics',same_slots>n_slots*.8,f'{same_slots}/{n_slots}')
    g.close()

    # ---- 60 days in a row
    tag[0]='60 days';g,F,ev=open_(A,U+'2026-12-28')
    r=ev("""(()=>{const o=[];let d='2026-12-28';for(let i=0;i<60;i++){const s=Daily.spec(d);const h=CHARS.findIndex(c=>c.id===s.hero),it=ITEMS.find(x=>x.n===s.relic),cu=CURSES.some(c=>c.n===s.relic);
      enterDaily(d);ci=h;begin(false,it);const seen=[];for(let f=1;f<=10;f++){if(f>1)nextFloor();const R=[...rooms.values()];seen.push(R.length);for(const r of R){cur=r;if(r.type==='normal')spawnRoom(r);if(r.type==='boss')spawnBoss(r)}
       const c={};for(const n of taken)c[n]=(c[n]||0)+1;for(const r of R)for(const l of [r.items,...Object.values(r.plan)])for(const i of l)c[i.it.n]=(c[i.it.n]||0)+1;for(const n in c)if(c[n]>(ALLITEMS.find(i=>i.n===n).max||1))seen.push('dup '+n+' '+d+' f'+f)}
      o.push([d,s.hero,s.relic,!!it&&!cu&&!it.t&&!(it.noMelee&&s.hero==='tallow')&&(s.relic!=='Owl Eye'||s.hero!=='tealight'),seen.join()]);leaveDaily();Save.clearDailyRun();d=Daily.add(d,1)}return o})()""")
    check('60 days in a row play without a fault, hero and first relic fit',len(r)==60 and all(x[3] for x in r) and not any('dup' in x[4] for x in r),[x for x in r if not x[3] or 'dup' in x[4]][:3])
    check('all five heroes, a new one every day',all(r[i][1]!=r[i+1][1] for i in range(59)) and all(8<=[x[1] for x in r].count(h)<=16 for h in('candle','tallow','match','lantern','tealight')))
    check('every day is different',len({x[4]+x[2] for x in r})==60);check('60 days give many first relics',len({x[2] for x in r})>=10)
    ev("ci=0;showTitle()")
    check('the first relics are never a curse nor a trade-off',ev("Object.values(Daily.FIRST).flat().every(n=>{const i=ITEMS.find(x=>x.n===n);return i&&!i.t})"))
    check('normal floors are still random',ev("(()=>{const s=()=>JSON.stringify([...rooms.values()].map(r=>[r.x,r.y,r.type,r.rocks.length]));floorN=3;genFloor();const a=s();genFloor();const b=s();showTitle();return a!==b&&SEED===null&&daily===null})()"))
    g.close();A.close();B_.close()

    # ---- the flag, and the clock
    tag[0]='clock';c=ctx_();g,F,ev=open_(c,f'http://127.0.0.1:{PORT}/itch/index.html');real=ev("new Date().toISOString().slice(0,10)")
    check('without ?day it is today, in UTC',ev("Daily.today()")==real);g.close()
    c.route('http://zengrove.itch.zone/**',lambda rt:rt.fulfill(path=D+'/itch'+rt.request.url.split('itch.zone')[1].split('?')[0]) if 'game.js' not in rt.request.url else patch(rt))
    g,F,ev=open_(c,'http://zengrove.itch.zone/index.html?day=2030-01-01');check('?day is ignored online',ev("Daily.today()")==real,ev("Daily.today()"));g.close();c.close()

    # ---- a day: title, screen, run, score. Nothing of the normal game moves
    tag[0]='flow';c=ctx_(OLD);g,F,ev=open_(c,U+'2026-12-28')
    check('title: Daily Flame with New',F.inner_text('#ov [data-a=daily]').split()==['Daily','Flame','New'],F.inner_text('#ov [data-a=daily]'))
    F.click('[data-a=start]');ev("floorN=2;genFloor();P.coins=7;saveRun();togglePause()");F.click('[data-a=quit]');norm=F.evaluate(f"localStorage.getItem('{RUN}')");sv0=LS(F,SK)
    check('there is a normal run to continue',norm is not None and F.locator('[data-a=continue]').count()==1)
    F.click('[data-a=daily]');t=F.inner_text('#ov');s=ev("Daily.spec('2026-12-28')");hn=ev(f"CHARS.find(c=>c.id==='{s['hero']}').n")
    check('daily screen texts',all(x in t for x in['Daily Flame','One crypt, the same for everyone, for one day.','Today you are '+hn,'You start with '+s['relic'],"Light today's flame",'Back','Today']) and re.search(r'New crypt in \d+h \d+m',t),t)
    check('seven candles, none lit, today outlined',F.locator('.wicks span').count()==7 and F.locator('.wicks .lit').count()==0 and F.locator('.wicks span.td').count()==1 and 'none' not in F.evaluate("getComputedStyle(document.querySelector('.wicks .td .bd')).strokeDasharray"))
    check('A/D and the arrows change nothing here',(g.keyboard.press('d'),g.keyboard.press('ArrowRight'),ev("ci"))[2]==0)
    locked=ev(f"!Ach.heroOpen('{s['hero']}')")
    F.focus('[data-a=daily-go]');g.keyboard.press('Enter');g.wait_for_timeout(100)
    check('Enter starts the daily, not a normal run',ev("state==='play'&&!!daily&&floorN===1&&CHARS[ci].id")==s['hero'])
    check('the first relic is on',ev("taken")==[s['relic']]);check('a locked hero plays and stays locked',locked and ev(f"!Ach.heroOpen('{s['hero']}')"))
    pts=ev("""(()=>{const r=[...rooms.values()].find(r=>r.type==='normal');cur=r;spawnRoom(r);r.spawned=true;const n=r.en.length;const sl=mk('slime',300,200);r.en.push(sl);kill(sl);const bat=mk('bat',300,200);r.en.push(bat);kill(bat);
      const a=RS.d.k;for(const e of[...r.en])if(e.no!==undefined)kill(e);const k=RS.d.k;r.en=[];r.spawned=false;spawnRoom(r);for(const e of[...r.en])kill(e);return [n,a,k,RS.d.k]})()""")
    check('10 points per enemy of the room; summoned and split ones give none; never twice',pts[1]==0 and pts[2]==pts[0] and pts[3]==pts[0],pts)
    check('points: floor 500, boss 200, enemy 10, win 3000',ev("Daily.score({f:5,b:5,k:74,w:0})")==4240 and ev("Daily.score({f:10,b:10,k:1,w:1})")==10010)
    # leave and continue the daily: own place, the normal run is the same bytes
    ev("nextFloor();saveRun();togglePause()");check('pause shows the daily and its points','Daily Flame · floor 2' in F.inner_text('#ov'))
    F.click('[data-a=quit]');check('the daily run has its own place',LS(F,DR)['day']=='2026-12-28' and F.evaluate(f"localStorage.getItem('{RUN}')")==norm)
    lay=ev("JSON.stringify(Save.getDailyRun().rooms.map(r=>[r.x,r.y,r.type]))")
    g.reload();g.wait_for_timeout(250);F=g.frames[-1]
    check('title keeps the normal Continue and the chosen hero','Floor 2' in F.inner_text('[data-a=continue]') and ev("ci")==0)
    F.click('[data-a=daily]');check('daily Continue for the same day','Continue · Floor 2' in F.inner_text('#ov'));F.click('[data-a=daily-cont]')
    check('the daily goes on where it was',ev("daily.day==='2026-12-28'&&floorN===2&&RS.d.f===1&&JSON.stringify([...rooms.values()].map(r=>[r.x,r.y,r.type]))")==lay)
    fight=ev("""(()=>{const r=[...rooms.values()].find(r=>r.type==='normal');cur=r;r.visited=r.spawned=true;spawnRoom(r);const a=r.en.map(e=>[e.type,!!e.champ]);saveRun();loadRun();return [a,cur.en.map(e=>[e.type,!!e.champ])]})()""")
    check('Continue in a fight brings the same enemies',fight[0]==fight[1] and len(fight[0])>0,fight)
    ev("RS.d={f:5,b:5,k:74,w:0};over()");g.wait_for_timeout(150);t=F.inner_text('#ov')
    check('end screen',all(x in t for x in['Your flame went out','4,240','Your best today','5 floors cleared 2,500 · 5 bosses 1,000 · 74 enemies 740','1 day burning. A new crypt opens tomorrow.','Try again','Share score','Back']),t)
    check('no Rekindle in the daily','Rekindle' not in t);check('today lights up at the end',F.locator('.wicks .td.lit.now').count()==1)
    F.click('[data-a=daily-share]');g.wait_for_timeout(150);clip=F.evaluate("navigator.clipboard.readText()")
    check('share: date, score, seven candles, itch link',clip.split('\n')[1:]==['28 Dec 2026 · 4,240 points','▫️'*6+'🕯️','https://zengrovegames.itch.io/candle-crypt'] and 'Copied' in F.inner_text('[data-a=daily-share]'),clip)
    F.evaluate("void(Object.defineProperty(navigator,'clipboard',{get:()=>undefined}),document.execCommand=()=>false)");F.click('[data-a=daily-share]')
    check('no clipboard: the text is there, selected',F.evaluate("(a=>a.value.slice(a.selectionStart,a.selectionEnd))(document.getElementById('dsh'))")==clip);F.click('[data-a=daily-end]')
    F.click('[data-a=retry]');check('Try again starts the same day again',ev("daily.day==='2026-12-28'&&floorN===1&&taken.length===1&&RS.d.f===0"))
    ev("RS.d={f:1,b:1,k:3,w:0};over()");t=F.inner_text('#ov');check('a lower score keeps the best','730' in t and 'Your best today: 4,240' in t)
    F.click('[data-a=retry]');ev("floorN=10;genFloor();RS.d={f:9,b:10,k:80,w:0};win()");t=F.inner_text('#ov')
    check('victory: 3,000 and the tenth floor','The core burns again' in t and '10 floors cleared 5,000' in t and 'victory 3,000' in t and '10,800' in t,t)
    F.click('[data-a=daily]');t=F.inner_text('#ov');check('the daily screen shows the score','Your best today: 10,800' in t);F.click('[data-a=title]')
    sv=LS(F,SK);check('wins, best floor, best time and hero untouched',all(sv[k]==sv0[k] for k in('bestFloor','wins','bestTime','charIndex')),sv)
    check('one new field in the save, the rest as before',set(sv)-set(sv0)=={'daily'} and sv['daily']=={'days':{'2026-12-28':[10800,1]}},sv.get('daily'))
    check('achievements count in the daily',sv['ach']['stats']['wins']==1 and 'last_light' in sv['ach']['got'])
    check('the normal run is the same, byte for byte',F.evaluate(f"localStorage.getItem('{RUN}')")==norm and F.evaluate(f"localStorage.getItem('{DR}')") is None)
    check('no New once played',F.inner_text('#ov [data-a=daily]')=='Daily Flame')
    F.click('[data-a=continue]');check('the normal Continue works',ev("!daily&&floorN===2&&P.coins===7&&ci===0"))
    ev("over()");check('normal end after today is played: no invitation','waiting' not in F.inner_text('#ov'));g.close()

    # ---- the day turns, the row of days
    tag[0]='days';g,F,ev=open_(c,U+'2026-12-29');check('next day: New is back','New' in F.inner_text('[data-a=daily]'))
    F.click('[data-a=daily]');check('yesterday still burns','1 day burning' in F.inner_text('#ov') and F.locator('.wicks .lit').count()==1)
    F.click('[data-a=daily-go]');ev("RS.d={f:2,b:2,k:10,w:0};saveRun()")
    ev("Daily.today=()=>'2026-12-30';togglePause()");check('pause after midnight tells what happens','A new day has begun' in F.inner_text('#ov'));F.click('[data-a=resume]')
    ev("over()");t=F.inner_text('#ov');d=LS(F,SK)['daily']['days'];check('a run over midnight counts for the day it began',d=={'2026-12-28':[10800,1],'2026-12-29':[1500,2]} and 'Your best that day' in t and "Today's crypt" in t and 'A new crypt is open.' in t,(d,t));g.close()
    g,F,ev=open_(c,U+'2026-12-30');F.click('[data-a=daily]');F.click('[data-a=daily-go]');ev("RS.d={f:0,b:0,k:9,w:0};saveRun()");g.close()
    g,F,ev=open_(c,U+'2027-01-01');d=LS(F,SK)['daily']['days'];check('a run left on an earlier day: scored for that day, no Continue',d.get('2026-12-30')==[90,3] and LS(F,DR) is None,d)
    F.click('[data-a=daily]');t=F.inner_text('#ov');check('a missed day puts the row out','burning' not in t and 'daily-cont' not in F.inner_html('#ov'),t)
    F.click('[data-a=daily-go]');ev("over()");check('and it starts again from 1','1 day burning' in F.inner_text('#ov'))
    r=ev("(()=>{Save.set('daily',{days:{}});let d='2026-01-01';for(let i=0;i<40;i++){Daily.record(d,100+i);d=Daily.add(d,1)}return Save.get('daily').days})()");check('40 days in a row count 40, only the last ones are kept',max(x[1] for x in r.values())==40 and len(r)<=14)
    ev("Save.set('daily',{days:{'2026-12-28':[10800,1],'2026-12-29':[1500,2]}})")
    # save codes
    code=ev("Save.exportCode()");old='CC1-'+base64.urlsafe_b64encode(json.dumps(OLD).encode()).decode().rstrip('=')
    def fnv(s):
        h=0x811c9dc5
        for ch in s:h^=ord(ch);h=(h*0x01000193)&0xffffffff
        return '%06x'%(h&0xffffff)
    old+='-'+fnv(old[4:]);J=json.dumps
    check('a new save code keeps the daily',ev(f"Save.parseCode({J(code)})")['daily']['days']['2026-12-28']==[10800,1])
    check('an old save code still loads',ev(f"(()=>{{const o=Save.parseCode({J(old)});if(!o)return false;Save.importData(o);return Daily.streak()===0&&!Save.get('daily')&&Save.get('wins')===0&&Save.get('bestTime')===900.5}})()"))
    g.reload();g.wait_for_timeout(250);F=g.frames[-1];check('and the game opens with it',F.locator('[data-a=daily]').count()==1);g.close()
    g,F,ev=open_(c,U+'2026-12-29');F.evaluate(f"localStorage.setItem('{SK}','{json.dumps({**OLD,'daily':{'days':{'x':1,'2026-12-28':['a',2],'2026-12-29':[50,'b']}}})}')");g.reload();g.wait_for_timeout(200);F=g.frames[-1];F.click('[data-a=daily]');check('damaged days are ignored',F.locator('.wicks .lit').count()==0);c.close()

    # ---- new player, and the normal end screen
    tag[0]='new';c=ctx_(None);g,F,ev=open_(c,U+'2026-12-28');check('new player: no Daily Flame on the title',F.locator('#ov.newp').count()==1 and F.locator('[data-a=daily]').count()==0)
    F.click('[data-a=start]');ev("over()");t=F.inner_text('#ov');check("after the first run: Today's crypt is waiting, Try again stays","Today's crypt is waiting" in t and 'Try again' in t)
    ev("P.revived=true;over()");check('Try again is the main button',F.inner_text('#ov .btn.main')=='Try again');F.click('[data-a=daily]');check('it opens the Daily Flame',F.inner_text('#ov h2')=='Daily Flame')
    F.click('[data-a=title]');check('and the title now has it',F.locator('[data-a=daily]').count()==1)
    F.click('[data-a=start]');ev("win()");check('also after a victory',"Today's crypt is waiting" in F.inner_text('#ov') and F.inner_text('#ov .btn.main')=='Play again');c.close()

    # ---- gamepad
    tag[0]='pad';c=ctx_();c.add_init_script("window.__gp={connected:true,mapping:'standard',index:0,id:'pad',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[__gp]")
    g,F,ev=open_(c,U+'2026-12-28')
    def press(i):F.evaluate(f"__gp.buttons[{i}]={{pressed:true,value:1}}");g.wait_for_timeout(90);F.evaluate(f"__gp.buttons[{i}]={{pressed:false,value:0}}");g.wait_for_timeout(90)
    press(12);ev("scFocus(ov.querySelector('[data-a=daily]'))");press(0);check('gamepad A opens the Daily Flame',F.inner_text('#ov h2')=='Daily Flame')
    press(0);check('gamepad A lights it',ev("state==='play'&&!!daily"));ev("over();scFocus(ov.querySelector('[data-a=daily]'))");press(0);check('gamepad: Back from the end',ev("state==='title'&&!daily"));c.close()

    # ---- every screen fits, both versions
    miss=[];small=[];n=0
    LOOK="(()=>{const o=document.getElementById('ov'),V=[innerWidth,innerHeight],bad=[];if(o.scrollHeight-o.clientHeight>1||o.scrollWidth-o.clientWidth>1)bad.push('scroll '+(o.scrollHeight-o.clientHeight));for(const e of o.querySelectorAll('button,h2,p,.wicks span,canvas,textarea,em')){const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).display==='none')continue;if(r.left<-1||r.top<-1||r.right>V[0]+1||r.bottom>V[1]+1)bad.push(e.tagName+' '+e.textContent.slice(0,20))}const sm=[...o.querySelectorAll('*')].filter(e=>e.offsetParent&&[...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<11).map(e=>e.textContent.slice(0,20));return [bad,sm]})()"
    for v in('itch','cg'):
        for w,h,t in[(800,450,False),(844,390,True),(734,331,True),(390,664,True)]:
            tag[0]=f'{v} {w}';c=ctx_(OLD,w,h,t);g,F,ev=open_(c,f'http://127.0.0.1:{PORT}/frame?{v},{w},{h}');F.evaluate("void(Element.prototype.requestFullscreen=()=>Promise.reject(1))")
            def look(name):
                global n
                n+=1;x,y=F.evaluate(LOOK)
                if x:miss.append((v,w,name,x[:4]))
                if y:small.append((v,w,name,y[:4]))
            look('title');W="document.body.classList.remove('fs');gvSync();"
            F.click('[data-a=daily]');look('daily');F.click('[data-a=daily-go]');g.wait_for_timeout(120);ev(W+"RS.d={f:9,b:9,k:234,w:0};saveRun();togglePause()");look('pause');F.click('[data-a=quit]');look('daily with Continue')
            F.click('[data-a=daily-cont]');g.wait_for_timeout(120);ev(W+"floorN=10;win()");look('victory');txt=F.evaluate("__ev('shareText()')");F.evaluate("void(Object.defineProperty(navigator,'clipboard',{get:()=>undefined}),document.execCommand=()=>false)");F.click('[data-a=daily-share]');look('share');F.click('[data-a=daily-end]')
            if v=='cg' and w==800:check('CrazyGames: no link in the shared text nor on the screens','http' not in txt and 'itch' not in (txt+F.inner_text('#ov')).lower() and 'points' in txt,txt)
            F.click('[data-a=daily]');look('daily with score');F.click('[data-a=title]');ev("Save.set('daily',{days:{}});showTitle()");F.click('[data-a=start]');g.wait_for_timeout(120);ev(W+"togglePause()");F.click('[data-a=quit]');look('title with Continue')
            F.click('[data-a=continue]');g.wait_for_timeout(120);ev(W+"over()");look('normal end');c.close()
    check(f'{n} screens fit in 800x450, 844x390, 734x331 and 390x664, both versions',not miss,miss[:8]);check('no text under 11px',not small,small[:5])
    check('no page errors',not errs,errs[:5]);b.close()
srv.shutdown();tmp.cleanup();print(f'\nPASSED {len(ok)}  FAILED {len(bad)}',bad);sys.exit(1 if bad else 0)
