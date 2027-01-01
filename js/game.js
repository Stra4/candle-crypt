/* Candle Crypt — © 2026 Zengrove Games. All rights reserved. Not open source: see LICENSE. */
/* Candle Crypt — the game itself.
   Uses: Save (js/storage.js), Sound (js/audio.js), Ads (js/ads.js), Input (js/input.js). */
{
const STUDIO='Zengrove Games',YEAR=2026,CONTACT='zengrovegames@gmail.com';
const cv=document.getElementById('cv'),ov=document.getElementById('ov');let ctx=cv.getContext('2d');
/* Build 45: the package for a game portal is this same code with data-portal="..." on <html> (the tools/make_*_zip.py add it).
   PORTAL: the game only fills its frame, and shows nothing that leads to itch, nor the save codes.
   PAGEFS (CrazyGames): the page around the game also owns full screen and the "turn your phone" screen. Without the mark nothing changes. */
const PORTAL=!!document.documentElement.dataset.portal,PAGEFS=document.documentElement.dataset.portal==='crazygames';
/* embed mode: inside an iframe (itch and similar) the game fills the frame; css/style.css does the layout */
const EMBED=(()=>{try{return window.self!==window.top}catch(e){return true}})();if(EMBED)document.body.classList.add('embed');
/* game view (body.gv): the game fills the window, sticks float at the bottom corners, flare above the right stick.
   body.fs = full screen was asked for (it may have been refused: then the game just fills the window).
   Touch screens in landscape ALWAYS use the game view, full screen or not, in a frame (itch) or not:
   one layout for the controls everywhere. */
const TOUCHLAND=matchMedia('(pointer:coarse) and (orientation:landscape)');
/* NOFS: a touch device where a page cannot go full screen (iPhone). Asked of the browser itself, never guessed from the device's name */
const NOFS=!PAGEFS&&(()=>{const e=document.documentElement,d=document;return matchMedia('(pointer:coarse)').matches&&!((e.requestFullscreen&&d.fullscreenEnabled)||(e.webkitRequestFullscreen&&d.webkitFullscreenEnabled))})();
if(NOFS)document.body.classList.add('nofs');
// CANFS: this page may ask for full screen itself (never on CrazyGames, not on iPhone, not in a frame that forbids it)
const CANFS=!PAGEFS&&!NOFS&&(()=>{const e=document.documentElement,d=document;return !!((e.requestFullscreen&&d.fullscreenEnabled)||(e.webkitRequestFullscreen&&d.webkitFullscreenEnabled))})();
if(CANFS)document.body.classList.add('fullok');
const inGV=()=>document.body.classList.contains('gv');
function gvSync(){document.body.classList.toggle('gv',PORTAL||document.body.classList.contains('fs')||TOUCHLAND.matches)}
try{TOUCHLAND.addEventListener('change',gvSync)}catch(e){try{TOUCHLAND.addListener(gvSync)}catch(_){}}
gvSync();
/* the build number, read from the label in index.html, so it is written in one place only */
/* players see only the version ("v1.1"); the build number lives in data-build, for the code and the itch zip name */
const VEREL=document.getElementById('version'),BUILD=(VEREL&&VEREL.dataset.build)||'',VERSION=((VEREL||{}).textContent||'').trim();
const W=720,H=432,T=48,CX=W/2,CY=H/2;
/* Build 42: browsers built into other apps (Instagram, Messenger, Facebook, TikTok, any Android WebView) draw slowly.
   The user agent is the same inside an iframe, so this works on itch too. */
const UA=navigator.userAgent||'',INAPP=/Instagram|FBAN|FBAV|FB_IAB|Messenger|Orca-Android|musical_ly|BytedanceWebview|trill|;\s?wv\)/i.test(UA),ANDROID=/Android/i.test(UA);
/* canvas pixels per CSS pixel. It only ever goes down, see quality(). Only sharpness depends on it: the game itself works in W x H units. */
let dpr=Math.min(INAPP?1:2,window.devicePixelRatio||1);
let VW=W,VH=H,S=1,OX=0,OY=0,MX=0,MY=0,MW=W,MH=H;
function resize(){const b=cv.getBoundingClientRect();VW=Math.max(1,b.width);VH=Math.max(1,b.height);cv.width=Math.round(VW*dpr);cv.height=Math.round(VH*dpr);S=Math.min(VW/W,VH/H);OX=(VW-W*S)/2;OY=(VH-H*S)/2;MX=-OX/S;MY=-OY/S;MW=VW/S;MH=VH/S;
 // where the overlay buttons go: Pause/Exit on the left wall just under the wax bar; the flare no higher than under the map
 const st=document.documentElement.style;st.setProperty('--hudx',Math.round(OX+4*S)+'px');st.setProperty('--hudy',Math.round(OY+42*S)+'px');st.setProperty('--mapb',Math.round(OY+54*S)+'px');
 Look.scale(dpr*S)} // the kept pictures (js/look.js) are painted at the size they are shown
try{new ResizeObserver(resize).observe(cv)}catch(e){addEventListener('resize',resize)}resize();
/* Build 45: small canvas text never drops under 11 real pixels when the game is shown small (up to 20% bigger, no more) */
const fpx=n=>n*S>=11?n:Math.min(11.01/S,n*1.2);
/* Build 48: two fonts everywhere, in the canvas and in the menus: Alegreya SC for names and numbers, Alegreya Sans for sentences */
const SCF='"Alegreya SC",Georgia,serif',SANS='"Alegreya Sans",system-ui,sans-serif',scf=(n,w=700)=>`${w} ${fpx(n)}px ${SCF}`,sans=(n,w=500)=>`${w} ${fpx(n)}px ${SANS}`;
if(document.fonts&&document.fonts.load)for(const f of['500 14px '+SANS,'700 14px '+SANS])document.fonts.load(f).catch(()=>{});
/* Build 46, the Daily Flame (js/daily.js): `daily` is null in a normal run, or {day}. While a floor or a room of the daily crypt is
   being made, `SEED` holds a stream of random numbers worked out from the date, the floor and the room, so what is in a room does
   not depend on the order the doors are opened. In a normal run, and in the fighting itself, rand() is plain Math.random(). */
let daily=null,SEED=null,genning=false,planning=false;
const rand=()=>SEED?SEED():Math.random();
function inDay(key,fn){if(!daily)return fn();const old=SEED;SEED=Daily.stream(daily.day+'|'+floorN+'|'+key);try{return fn()}finally{SEED=old}}
// a part of its own: takes one number from the stream around it, however many it uses itself
function iso(fn){if(!SEED)return fn();const old=SEED,own=Daily.stream(Math.floor(old()*4294967296));SEED=own;try{return fn()}finally{SEED=old}}
const roomKey=r=>r.x+','+r.y,roll=(r,k)=>inDay(k+roomKey(r),rand);
const sift=a=>SEED?Daily.shuffle(a,SEED):a.sort(()=>Math.random()-0.5);
const rnd=(a,b)=>a+rand()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(rand()*a.length)];
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const DIRS={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]},OPP={n:'s',s:'n',e:'w',w:'e'};
const DOORC={n:{x:CX,y:T/2},s:{x:CX,y:H-T/2},w:{x:T/2,y:CY},e:{x:W-T/2,y:CY}};
const ECOL={bat:'#bfae8a',slime:'#b08a34',skull:'#8a8090',boss:'#8a8290',spider:'#2a2428',ghost:'#5a4a7a',charger:'#5a4a3a',gloom:'#3a2a4a',eye:'#c9a46a',wisp:'#7ae0ff',snuffer:'#4a4048',rat:'#a89a94',mimic:'#c78a4a',draft:'#bfe8da',glass:'#bff2ff',mirror:'#7fb0ff',squib:'#d8321c',toad:'#8d5148',taper:'#7a4ab0',gulper:'#8a6878'};
const BIOMES=[
 {n:'The Crypt',from:1,wall:[285,13,14],floor:['#4f3d48','#2a1f28'],rock:[285,9,33],bg:'#140c17',dark:'6,3,10',da:.72,deco:null},
 {n:'The Caverns',from:3,wall:[24,24,14],floor:['#5c4733','#2a1d12'],rock:[28,20,32],bg:'#140c06',dark:'8,5,2',da:.72,deco:'roots'},
 {n:'Crystal Depths',from:5,wall:[205,26,14],floor:['#2e4b5a','#14212a'],rock:[200,22,34],bg:'#071016',dark:'2,6,12',da:.7,deco:'crystal'},
 {n:'Magma Veins',from:7,wall:[6,28,11],floor:['#4c2620','#1c0e0b'],rock:[10,10,22],bg:'#110504',dark:'14,3,2',da:.68,deco:'lava'},
 {n:'The Core',from:9,wall:[20,55,13],floor:['#5e2b10','#2a0d04'],rock:[16,28,22],bg:'#190602',dark:'22,6,0',da:.55,deco:'core'}];
const FINAL=10;const NIGHT={'The Crypt':.93,'The Caverns':.94,'Crystal Depths':.9,'Magma Veins':.87,'The Core':.88};
const biome=()=>{let b=BIOMES[0];for(const x of BIOMES)if(floorN>=x.from)b=x;return b};
const BOSS={devourer:{n:'The Hollow Wick',d:'What you become if your flame goes out',hp:420,r:44},eclipse:{n:'The Eclipse',d:'A black sun that opens its eye only to strike',hp:110,r:44},moth:{n:'The Moth Queen',d:'Drawn to the last flame',hp:100,r:40},warden:{n:'The Warden',d:'Stone guardian of the crypt',hp:60,r:38},brood:{n:'Brood Mother',d:'Her children are never far away',hp:70,r:34},wraith:{n:'The Wraith',d:'It drifts between the walls',hp:65,r:32},molten:{n:'Molten Heart',d:'A shard of the burning core',hp:90,r:34}};
function bossFor(f){if(f>=FINAL)return 'devourer';if(f===FINAL-1)return 'moth';if(f===FINAL-2)return 'eclipse';let pool=['warden'];if(f>=2)pool=['warden','brood'];if(f>=3)pool=['brood','wraith','twin'];if(f>=4)pool=['wraith','twin','molten','brood'];if(f>=6)pool=['twin','molten','wraith','brood','duo','duo'];return pick(pool)}
const KCOL={gold:'#ffc83a',silver:'#d3dbe3'},KNAME={gold:'gold',silver:'silver'};
// wax seals replace keys: melt them with embers. 'gold' = great seal, 'silver' = seal
const SEAL={gold:6,silver:4},SEALNAME={gold:'great seal',silver:'seal'};
const ITEMS=[
 {n:'Hot Wax',max:3,d:'Damage up',c:'#ff6a2e',f:p=>p.dmg+=1.2},
 {n:'Bat Wing',max:2,d:'Move faster',c:'#9b7bff',f:p=>p.spd+=40},
 {n:'Short Wick',max:3,d:'Throw sparks more often',c:'#ffd23e',f:p=>p.rate=Math.max(0.12,p.rate*0.75)},
 {n:'Triple Spark',d:'Three sparks per throw',c:'#ff9b3e',f:p=>{p.multi=Math.max(p.multi,3);p.rate*=1.12}},
 {n:'Wax Reservoir',max:2,d:'More wax: your candle grows',c:'#ff4d6d',f:p=>{p.maxHp=Math.min(MAXHP,p.maxHp+2);p.hp=Math.min(p.maxHp,p.hp+2)}},
 {n:'Long Wick',max:2,d:'More range',c:'#7fd6ff',f:p=>{p.range*=1.35;p.ts+=40}},
 {n:'Big Flame',max:2,d:'Bigger, stronger sparks',c:'#ffb12e',f:p=>{p.tr+=3;p.dmg+=0.6}},
 {n:'Twin Wick',d:'Two sparks per throw',c:'#ffe07a',f:p=>{p.multi=Math.max(p.multi,2)}},
 {n:'Owl Eye',d:'Sparks seek out enemies',c:'#7bffb0',f:p=>p.homing=true},
 {n:'Piercing Flame',d:'Sparks pass through enemies',c:'#ff5ad1',f:p=>p.pierce=true},
 {n:'Flare Pouch',d:'Your flare recharges much faster',c:'#ff7a3e',f:p=>p.flareMax*=0.65},
 {n:'Magnet',d:'Pulls embers and pickups to you',c:'#ff4040',f:p=>p.magnet=true},
 {n:'Ember Pouch',d:'+15 embers',c:'#ff7a3e',f:p=>p.coins+=15},
 // build items: each one pushes the run in a direction
 {n:'Ember Coat',d:'Your hits set enemies on fire',c:'#ff5a1a',f:p=>p.burn=true},
 {n:'Crystal Prism',d:'Sparks bounce off walls once',c:'#7fe0f0',noMelee:1,f:p=>p.bounce=true},
 {n:'Splitting Spark',d:'Sparks split in two when they hit',c:'#ffe7a0',noMelee:1,f:p=>p.split=true},
 {n:'Moth Companion',max:2,d:'A moth circles you, biting enemies and eating shots',c:'#d9c9a0',f:p=>p.moths=(p.moths||0)+1},
 {n:'Blast Wick',d:'Bigger, stronger flares',c:'#ff8a3e',f:p=>p.blast=true},
 {n:'Blood Wax',d:'Every 12 kills restore a little wax',c:'#c2283c',f:p=>p.leech=true},
 {n:'Sunshard',d:'Up to +50% damage the more torches are lit',c:'#fff2a8',f:p=>p.sun=true},
 {n:'Lantern Glass',d:'Your light reaches much further',c:'#ffd36a',f:p=>p.light*=1.35},
 // light items: they play with torches, darkness and the creatures that live in it
 {n:'Kindling',d:'Torches light up as you walk past them',c:'#ffa63e',f:p=>p.kindle=true},
 {n:'Shadow Eater',noMelee:1,d:'Hurt Shades even in the dark, at half damage',c:'#8a6ad8',f:p=>p.shadowEat=true},
 {n:'Iron Snuffer Cap',d:'Your torches can no longer be put out',c:'#9aa0aa',f:p=>p.capped=true},
 {n:'Night Eyes',d:'See the outlines of enemies in the dark',c:'#b8a8ff',f:p=>p.nightEyes=true},
 {n:'Torch Bearer',d:'Lighting a torch gives +40% damage for 6 seconds',c:'#ffcf5a',f:p=>p.bearer=true},
 {n:'Ember Heart',d:'At your last wax, your light burns at its brightest',c:'#ff5a3a',f:p=>p.emberHeart=true},
 // trade-offs: something good, something bad
 {n:'Heavy Wax',t:1,d:'Damage ++ · Fire rate -- · Shot speed -',c:'#b07a40',f:p=>{p.dmg*=1.6;p.rate*=1.45;p.ts*=0.85}},
 {n:'Thin Wick',t:1,d:'Fire rate ++ · Damage --',c:'#f0e0b0',f:p=>{p.rate=Math.max(0.1,p.rate*0.6);p.dmg*=0.7}},
 {n:'Close Flame',t:1,d:'Damage ++ · Range --',c:'#ff3b3b',f:p=>{p.dmg*=2.1;p.range*=0.5}},
 {n:'Scatter Wick',t:1,d:'Five sparks per throw · Damage --',c:'#ffb870',f:p=>{p.multi=5;p.dmg*=0.55}},
 {n:'Glass Candle',t:1,d:'Damage x2.4 · Less wax',c:'#cfe6ff',f:p=>{p.dmg*=2.4;p.maxHp=Math.max(2,p.maxHp-2);p.hp=Math.min(p.hp,p.maxHp)}},
 {n:'Smoldering Core',t:1,d:'Damage + · Your light shrinks',c:'#8a3a22',f:p=>{p.dmg+=1.5;p.light*=0.7}},
 {n:'Dark Pact',t:1,noMelee:1,d:'Damage +35% while the room is dark · -30% once every torch burns',c:'#3a2a5a',f:p=>p.pact=true},
 {n:'Candle Stub',t:1,d:'+1 wax · Your light shrinks',c:'#e8d6b0',f:p=>{p.maxHp=Math.min(MAXHP,p.maxHp+2);p.hp=Math.min(p.maxHp,p.hp+2);p.light*=0.7}},
 {n:'Smoke Wings',t:1,rare:1,d:'Float over traps and rocks · Your light shrinks',c:'#c8c0d0',f:p=>{p.fly=true;p.light*=0.8}}];
// curses: only ever hidden inside an Unknown relic
const CURSES=[
 {n:'Damp Wick',curse:1,d:'Range -',c:'#5a3f98',f:p=>p.range*=0.7},
 {n:'Cracked Wax',curse:1,d:'Damage -',c:'#5a3f98',f:p=>p.dmg*=0.8},
 {n:'Leaden Feet',curse:1,d:'Speed -',c:'#5a3f98',f:p=>p.spd*=0.85},
 {n:'Clogged Wick',curse:1,d:'Fire rate -',c:'#5a3f98',f:p=>p.rate*=1.25},
 {n:'Dim Flame',curse:1,d:'Your light shrinks',c:'#5a3f98',f:p=>p.light*=0.75},
 // health curses never kill on their own: at least half a heart and one heart container remain
 {n:'Bleeding Wick',curse:1,d:'You lose some wax',c:'#5a3f98',f:p=>{p.hp=Math.max(1,p.hp-2);p.inv=1;puff(p.x,p.y,'#ff4d6d',14)}},
 {n:'Brittle Wax',curse:1,d:'Your candle shrinks',c:'#5a3f98',f:p=>{p.maxHp=Math.max(2,p.maxHp-2);p.hp=Math.min(p.hp,p.maxHp)}}];
const ALLITEMS=ITEMS.concat(CURSES);
// RS.ach: what this run has done towards achievements (saved with the run)
const newAR=()=>({cleared:0,floorHurt:false,barely:false,bossHurt:true,bossLit:true,eclipseBad:true,mothDive:true,got:[]});
// RS.d: points of the Daily Flame, see Daily.score
const newRS=()=>({kills:0,rooms:1,embers:0,bosses:0,ach:newAR(),...(daily?{d:{f:0,b:0,k:0,w:0}}:{})});
let hitSrc=null;
/* Build 49: who gave the last hit, only for the picture and the words of the defeat screen. foe: the enemy that moves right now, so that its
   shots remember it. shotBy: whose shot this hit is (apart from hitSrc, which counts for achievements). Null when nobody did it: lava, spikes */
let foe=null,shotBy=null,endBy=null;
// Build 53, only in the room you are in and never saved: fires left by a Cinder Toad, holes of the Tallow Rats, and the moment after a spark was thrown
let fires=[],holes=[],shotT=0;
let RS=newRS(),adActive=false,wasPlaying=false,runT=0,coinLeft=10,FL={gold:true,silver:true},state='title',floorN=1,rooms,cur,P,tears=[],eb=[],parts=[],booms=[],glows=[],flashT=0,hitStop=0,banner=null,shake=0,fade=0,taken=[],best=1,now=0,hintCd=0,bombCd=0;
Save.load();best=Save.get('bestFloor')||1;

/* ---------- audio ---------- */
/* sound lives in js/audio.js */
Sound.load();const initAudio=()=>Sound.init(),snd=(f,d,t,v)=>Sound.play(f,d,t,v);

/* ---------- floor generation ---------- */
const CHARS=[
 {id:'candle',n:'Candle',d:'Balanced all-rounder. Throws sparks at medium range.',s:[3,3,3,3],hp:6,spd:170,dmg:3.5,rate:0.38,range:0.75,ts:330,tr:6,r:12,flare:18},
 {id:'tallow',n:'Tallow',d:'Hits hardest, but only up close. Its swing also swats away enemy shots.',s:[4,5,2,1],hp:8,spd:155,dmg:8,rate:0.42,range:1,r:13,flare:18,melee:true},
 {id:'match',n:'Match',d:'Very little wax, but very fast with rapid-fire sparks.',s:[1,2,5,3],hp:3,spd:245,dmg:2.8,rate:0.22,range:0.7,ts:380,tr:5,r:10,flare:18},
 {id:'lantern',n:'Lantern',d:'Slow and sturdy. Heavy, slow sparks that hit hard. Its flare recharges fast.',s:[4,4,1,4],hp:8,spd:135,dmg:6.5,rate:0.62,range:0.95,ts:260,tr:9,r:13,flare:13},
 {id:'tealight',n:'Tealight',d:'Small and hard to hit. Weak sparks that hunt down enemies.',s:[2,1,3,3],hp:4,spd:185,dmg:2.4,rate:0.3,range:0.85,ts:300,tr:5,r:9,flare:18,homing:true}];
let ci=+Save.get('charIndex')||0;if(!(ci>=0&&ci<CHARS.length))ci=0;if(!Ach.heroOpen(CHARS[ci].id))ci=0;
let flameId=Save.get('flame')||'orange';if(!Ach.flames().some(f=>f.id===flameId))flameId='orange';
const newPlayer=(C=CHARS[0])=>({x:CX,y:CY,r:C.r,spd:C.spd,hp:C.hp,maxHp:C.hp,dmg:C.dmg,rate:C.rate,cd:0,range:C.range,ts:C.ts||330,tr:C.tr||6,multi:1,inv:0,ax:0,ay:1,coins:0,flareMax:C.flare||18,flareCd:0,keys:{gold:0,silver:0},homing:!!C.homing,pierce:false,magnet:false,light:1,moths:0,kills:0,melee:!!C.melee,char:C.id,slash:null});
const MAXHP=12;
let spikeT=0,entry={x:CX,y:CY};const spikePer=()=>Math.max(1.6,3-0.15*floorN);
// 0 = down, 1 = warning (tips showing), 2 = up and dangerous
function spikeState(k){if(!k.timed)return 2;const per=spikePer(),u=(spikeT+k.ph)%per;return u>=per-0.9?2:u>=per-1.3?1:0} // hard cap: 6 hearts
/* Build 44: how many of a relic (or curse) are in this run: taken, plus those lying on this floor in any room
   (pedestals, "choose one", hidden "?", shop, Wax Altar, chest and boss drops). So nothing is offered beyond its max. */
const copies=k=>{let n=taken.filter(t=>t===k).length;if(rooms)for(const r of rooms.values()){for(const o of r.items)if(o.it&&o.it.n===k)n++;for(const w of r.shop)if(w.it&&w.it.n===k)n++;if(r.plan)for(const p in r.plan)for(const o of r.plan[p])if(o.it.n===k)n++}return n};
// the daily order: a whole shuffled list, and the first relic of it that is still allowed
const firstOf=(all,pool)=>iso(()=>sift([...all]).find(i=>pool.includes(i))||null);
function nextItem(rare){const n=copies;const rareOk=rare&&rand()<0.33;const pool=ITEMS.filter(i=>(rareOk||!i.rare)&&n(i.n)<(i.max||1)&&!(i.n==='Candle Stub'&&P&&P.maxHp>=MAXHP)&&!(i.n==='Wax Reservoir'&&P&&P.maxHp>=MAXHP)&&!(P&&P.melee&&(i.noMelee||i.n==='Owl Eye'||i.n==='Piercing Flame'))&&!(P&&P.homing&&i.n==='Owl Eye'));if(SEED)return firstOf(ITEMS,pool);return pool.length?pick(pool):null}
// put an item on a pedestal, or ordinary loot once every item has been found
function nextCurse(){const pool=CURSES.filter(i=>copies(i.n)<(i.max||1));if(SEED)return firstOf(CURSES,pool);return pool.length?pick(pool):null}
// an Unknown relic: usually a normal item, sometimes a curse. You only find out by taking it.
function placeMystery(r,x,y){if(SEED)iso(()=>mystery0(r,x,y));else mystery0(r,x,y)}
function mystery0(r,x,y){let it=rand()<0.35?nextCurse():nextItem();if(!it)it=nextCurse()||nextItem();if(it)r.items.push({x,y,it,hidden:true});else addLoot(r)}
const dmgNow=()=>{let d=P.dmg;if(P.tbT>0)d*=1.4;if(P.sun&&cur&&cur.sconces.length)d*=1+0.5*cur.sconces.filter(q=>q.lit).length/cur.sconces.length;return d};
function placeItem(r,x,y,canChoose){if(SEED)iso(()=>item0(r,x,y,canChoose));else item0(r,x,y,canChoose)}
function item0(r,x,y,canChoose){if(canChoose&&rand()<1/7){const its=[];for(let i=0;i<3;i++){let it=null;for(let t=0;t<8&&!it;t++){const c=nextItem();if(c&&!its.includes(c))it=c}if(it)its.push(it)}
  if(its.length>=2){const g=rand();const xs=its.length===3?[x-90,x,x+90]:[x-50,x+50];its.forEach((it,i)=>r.items.push({x:xs[i],y,it,g}));return}}
 const it=nextItem(true);if(it)r.items.push({x,y,it});else{addLoot(r);addLoot(r)}}
/* Cave-shaped rooms: some floor tiles become solid wall. Row 3 and column 6 (the paths
   between the doors) always stay open, and any pocket the player could not reach is filled in. */
function makeShape(r){const B=new Set(),add=(c,w)=>{if(c===6||w===3||c<0||c>12||w<0||w>6)return;B.add(c+','+w)};
 const kind=pick(['cross','L','pillars','cave','cave','hall','diamond']);
 if(kind==='cross')for(const [c0,w0] of [[0,0],[10,0],[0,5],[10,5]])for(let c=c0;c<c0+3;c++)for(let w=w0;w<w0+2;w++)add(c,w);
 if(kind==='L'){const cs=rand()<0.5?[8,9,10,11,12]:[0,1,2,3,4],ws=rand()<0.5?[0,1,2]:[4,5,6];for(const c of cs)for(const w of ws)add(c,w)}
 if(kind==='pillars')for(const [c,w] of [[2,1],[3,1],[9,1],[10,1],[2,5],[3,5],[9,5],[10,5]])add(c,w);
 if(kind==='hall'){for(let c=0;c<13;c++){add(c,0);add(c,6)}for(const c of [0,1,11,12]){add(c,1);add(c,5)}}
 if(kind==='diamond')for(let c=0;c<13;c++)for(let w=0;w<7;w++)if(Math.abs(c-6)/6+Math.abs(w-3)/3>1.35)add(c,w);
 if(kind==='cave')for(let c=0;c<13;c++)for(let w=0;w<7;w++){const e=Math.min(c,12-c,w,6-w);if((e===0&&rand()<0.55)||(e===1&&rand()<0.18))add(c,w)}
 const seen=new Set(['6,3']),q=[[6,3]];
 while(q.length){const [c,w]=q.pop();for(const [dc,dw] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nw=w+dw,k=nc+','+nw;if(nc<0||nc>12||nw<0||nw>6||seen.has(k)||B.has(k))continue;seen.add(k);q.push([nc,nw])}}
 for(let c=0;c<13;c++)for(let w=0;w<7;w++){const k=c+','+w;if(!seen.has(k))B.add(k)}
 for(const k of B){const [c,w]=k.split(',').map(Number);r.rocks.push({x:T+c*T,y:T+w*T,v:0,wall:true})}r.shape=kind}
function makeRocks(r){const n=ri(0,6);for(let i=0;i<n;i++){const c=ri(1,11),w=ri(1,5);if(c===6||w===3)continue;const x=T+c*T,y=T+w*T;if(r.rocks.some(k=>k.x===x&&k.y===y))continue;r.rocks.push({x,y,v:rnd(-6,6),m:rand()<0.12})}
 if(CB.deco==='lava'||CB.deco==='core'){const m=ri(1,CB.deco==='core'?4:3);for(let i=0;i<m;i++){const c=ri(1,11),w=ri(1,5);if(c===6||w===3)continue;const x=T+c*T,y=T+w*T;if(r.rocks.some(k=>k.x===x&&k.y===y)||r.lava.some(k=>k.x===x&&k.y===y))continue;r.lava.push({x,y,p:rnd(0,10)})}}
 // spike traps from floor 2: some always out, some popping in and out; more and faster deeper down
 if(floorN>=2){const m=Math.min(5,ri(1,2)+Math.floor(floorN/3));for(let i=0;i<m*3&&r.spikes.length<m;i++){const c=ri(1,11),w=ri(1,5);if(c===6||w===3)continue;const x=T+c*T,y=T+w*T;
  if(r.rocks.some(k=>k.x===x&&k.y===y)||r.lava.some(k=>k.x===x&&k.y===y)||r.spikes.some(k=>k.x===x&&k.y===y))continue;r.spikes.push({x,y,timed:rand()<0.6,ph:rnd(0,3)})}}}
// embers: a budget per floor; in the daily each room gets its own share of it (dealt in planFloor)
const canCoin=()=>daily&&!genning?(cur.coins>0?(cur.coins--,true):false):coinLeft>0?(coinLeft--,true):false;
function addLoot(r){if(planning)return;let k=pick(['coin','coin','coin','coin','coin','half','half']);if(k==='coin'&&!canCoin()){if(rand()<0.7)return;k='half'}addPick(r,k)}
const SLOTS=[-60,60,-180,180,-240,240,-90,90,-150,150,-210,210];
function addPick(r,k){const i=r.slot++;r.pick.push({x:CX+SLOTS[i%12],y:CY+(i>=12?(i%2?-T:T):0),k})}
function addChest(r,kind,mim){const used=r.chests.map(c=>c.x);const x=[CX,CX-120,CX+120].find(v=>!used.includes(v))??CX;r.chests.push({x,y:CY,kind,open:false,...(mim?{mim}:{})})}
function genFloor(){if(!daily){makeFloor();firstPic();return}genning=true;try{inDay('floor',makeFloor)}finally{genning=false}planFloor();firstPic()}
/* The daily crypt: the relics that chests, veined rocks, cleared rooms and the boss of this floor will drop are chosen now, room by
   room, and kept in r.plan. Chosen when they drop, the same relic could turn up in another room for a player who took another way. */
function planFloor(){planning=true;
 const keep=(r,key,put)=>{const n=r.items.length;inDay('it'+key+roomKey(r),()=>put(r));r.plan[key]=r.items.splice(n)};
 for(const r of rooms.values())r.plan={};
 for(const r of rooms.values()){
  r.chests.forEach((c,i)=>{c.id='c'+i;if(chestItem(r,c))keep(r,c.id,()=>placeItem(r,c.x,c.y))});
  for(const k of r.rocks)if(k.m&&roll(r,rockKey(k))>=0.95)keep(r,rockKey(k),()=>placeMystery(r,k.x+T/2,k.y+T/2));
  if(clearMystery(r))keep(r,'clear',()=>placeMystery(r,CX,CY-96));
  // the chests that will turn up here (cleared room, veined rock) and are Mimics: the relic some of them give
  const mim=key=>{const m=isMimic(r,key);if(m&&mimicItem(r,m))keep(r,m,()=>placeMystery(r,CX,CY))};
  if(r.type==='normal'){const q=roll(r,'clear');if(q>=0.43&&q<0.52)mim('clear')}
  for(const k of r.rocks)if(k.m){const q=roll(r,rockKey(k));if(q>=0.8&&q<0.95)mim(rockKey(k))}
  if(r.type==='boss'&&floorN<FINAL&&bossItem(r))keep(r,'boss',()=>placeItem(r,CX,CY-92,true))}
 planning=false;
 const fights=inDay('embers',()=>sift([...rooms.values()].filter(r=>r.type==='normal'||r.type==='boss')));for(const r of rooms.values())r.coins=0;
 for(const r of rooms.values()){const n=Math.min(coinLeft,3*r.chests.length);r.coins+=n;coinLeft-=n}
 for(let i=0;coinLeft>0&&fights.length;i++,coinLeft--)fights[i%fights.length].coins++}
// chances asked twice in the daily: when the floor is planned and when the thing happens
const rockKey=k=>'rock'+k.x+','+k.y,chestItem=(r,c)=>c.kind==='gold'||(c.kind==='silver'&&roll(r,'seal'+(c.id||''))<0.25);
const clearMystery=r=>r.type==='normal'&&floorN>=2&&roll(r,'clearq')<0.04,bossItem=r=>roll(r,'bossq')<0.5;
// Build 53: 16% of the brown chests are a Wax Mimic, from floor 2 on. The name of the Mimic (kept in chest.mim), or '' for an ordinary chest
const isMimic=(r,key)=>floorN>=2&&roll(r,'mim'+key)<0.16?'mim'+key:'',mimicItem=(r,m)=>roll(r,m+'q')<0.35;
// something drops a relic: the planned one in the daily crypt, a new one in a normal run
function drop(r,key,live,x,y){if(!daily||!r.plan||!(key in r.plan)){live();return}const l=r.plan[key];delete r.plan[key];if(!l.length){addLoot(r);addLoot(r);return}
 if(x!==undefined&&l.length===1){l[0].x=x;l[0].y=y}r.items.push(...l)}
function makeFloor(){
 buildBg();spikeT=0;coinLeft=ri(10,20);
 rooms=new Map();const key=(x,y)=>x+','+y;
 const add=(x,y,type)=>{const r={x,y,type,doors:{},lk:{},hid:{},rocks:[],lava:[],spikes:[],sconces:[],en:[],pick:[],items:[],chests:[],shop:[],bombs:[],reward:[],trap:null,slot:0,spawned:false,visited:false,cleared:false};rooms.set(key(x,y),r);return r};
 const link=(a,d,b)=>{a.doors[d]=b;b.doors[OPP[d]]=a};
 const nCount=(x,y)=>{let n=0;for(const d in DIRS)if(rooms.has(key(x+DIRS[d][0],y+DIRS[d][1])))n++;return n};
 const free=(x,y)=>x>=0&&y>=0&&x<=8&&y<=8&&!rooms.has(key(x,y));
 const start=add(4,4,'start');const target=Math.min(7+floorN,12);let tries=0;
 while(rooms.size<target&&tries++<3000){const r=pick([...rooms.values()]);const d=pick(Object.keys(DIRS));const nx=r.x+DIRS[d][0],ny=r.y+DIRS[d][1];
  if(!free(nx,ny)||nCount(nx,ny)>1)continue;link(r,d,add(nx,ny,'normal'))}
 const dd=new Map([[start,0]]),q=[start];
 while(q.length){const r=q.shift();for(const d in r.doors){const nb=r.doors[d];if(!dd.has(nb)){dd.set(nb,dd.get(r)+1);q.push(nb)}}}
 const others=[...rooms.values()].filter(r=>r!==start).sort((a,b)=>dd.get(b)-dd.get(a));
 const ends=others.filter(r=>Object.keys(r.doors).length===1);
 const boss=ends[0]||others[0];boss.type='boss';boss.boss=bossFor(floorN);if(boss.boss==='duo'){const k=sift(['warden','brood','wraith']);boss.duo=[k[0],k[1]]}
 const attach=type=>{const c=[];for(const r of rooms.values())if(r.type==='normal'||r.type==='start')for(const d in DIRS){const nx=r.x+DIRS[d][0],ny=r.y+DIRS[d][1];if(free(nx,ny)&&nCount(nx,ny)===1)c.push([r,d,nx,ny])}
  if(!c.length)return null;const [r,d,nx,ny]=pick(c);const n=add(nx,ny,type);link(r,d,n);return n};
 const spare=ends.filter(r=>r!==boss);
 let item=spare.shift();if(item)item.type='item';else item=attach('item');
 let shop=spare.shift();if(shop)shop.type='shop';else shop=attach('shop');
 if(floorN>=2&&rand()<0.35){let al=spare.shift();if(al)al.type='altar';else al=attach('altar');const ai=al&&nextItem();if(al&&ai)al.shop=[{k:'item',it:ai,price:3,wax:true,x:CX,y:CY+4}];else if(al)al.type='normal'}
 if(item){if(floorN>=3&&rand()<0.25)placeMystery(item,CX,CY);else placeItem(item,CX,CY,true)}
 for(const r of rooms.values())if(r.type==='normal'){if(rand()<0.7)makeShape(r);makeRocks(r)}
 // secret rooms: each one hides behind a single cracked wall, so every crack leads somewhere new
 const makeSecret=()=>{const cand=[];for(let x=0;x<=8;x++)for(let y=0;y<=8;y++){if(!free(x,y))continue;const nbs=[];let bad=false;for(const d in DIRS){const nb=rooms.get(key(x+DIRS[d][0],y+DIRS[d][1]));if(nb){if(nb.type==='boss')bad=true;else if(nb.type!=='secret')nbs.push(d)}}if(nbs.length&&!bad)cand.push([x,y,nbs])}
  if(!cand.length)return;const [sx,sy,nbs]=pick(cand);const s=add(sx,sy,'secret');const d=pick(nbs);const nb=rooms.get(key(sx+DIRS[d][0],sy+DIRS[d][1]));
  link(s,d,nb);s.hid[d]=true;nb.hid[OPP[d]]=true;
  const n=ri(3,5);for(let i=0;i<n;i++)addLoot(s);if(rand()<0.35)placeMystery(s,CX,CY)};
 makeSecret();if(floorN>=3&&rand()<0.5)makeSecret();
 // gold & silver locks
 const norm=[...rooms.values()].filter(r=>r.type==='normal');const host=()=>norm.length?pick(norm):start;
 const lockDoor=(room,c)=>{const d=Object.keys(room.doors).find(k=>!room.hid[k]);if(!d)return false;room.lk[d]=c;room.doors[d].lk[OPP[d]]=c;return true};
 const mode=pick(['both','gold','silver','both','gold','silver']);FL={gold:mode!=='silver',silver:mode!=='gold'};
 if(FL.gold&&!(rand()<0.5&&item&&lockDoor(item,'gold')))addChest(host(),'gold');
 if(FL.silver&&!(rand()<0.5&&shop&&lockDoor(shop,'silver')))addChest(host(),'silver');
 const kh=sift([...norm]);
 if(FL.gold)(kh[0]||start).reward.push('coin','coin','coin');if(FL.silver)(kh[1]||kh[0]||start).reward.push('coin','coin');
 if(shop){const pool=[{k:'heart',price:4},{k:'half',price:2},{k:'heart',price:4}];
  const wares=[];const wi=rand()<0.3?nextItem():null;if(wi)wares.push({k:'item',it:wi,price:15});
  const want=wares.length?3:2;for(const w of sift(pool)){if(wares.length>=want)break;if(!wares.some(v=>v.k===w.k))wares.push(w)}
  const xs=wares.length===3?[CX-120,CX,CX+120]:wares.length===2?[CX-70,CX+70]:[CX-150,CX-50,CX+50,CX+150];shop.shop=wares.map((w,i)=>({...w,x:xs[i],y:CY+20}))}
 const SC=[[CX-180,T-8],[CX+180,T-8],[T-8,CY+96],[W-T+8,CY+96]];
 for(const r of rooms.values()){const all=r.type==='boss'||r.type==='shop'||r.type==='altar',lit=r.type==='start'||r.type==='item'||r.type==='shop'||r.type==='altar';
  const okS=SC.filter(([x,y])=>{const px=lim(x,T+10,W-T-10),py=lim(y,T+10,H-T-10);return !r.rocks.some(k=>k.wall&&px>=k.x&&px<k.x+T&&py>=k.y&&py<k.y+T)});
  const ps=all?okS:sift([...okS]).slice(0,2);r.sconces=ps.map(([x,y],i)=>({x,y,lit:lit||(r.type==='boss'&&floorN===1&&i<2)}))}
 cur=start;start.visited=true;start.spawned=true;
}

/* ---------- entities ---------- */
/* Build 53: the nine new small enemies. Health (s: the health step of the floor), size and the clocks they start with. What they do is in NEWAI */
const NEWFOE={rat:s=>({r:10,hp:3.2*s,spd:128+floorN*3,face:1}),mimic:s=>({r:14,hp:11*s,jt:.2,st:1.2,opn:0}),draft:s=>({r:13,hp:5*s,st:rnd(1.4,2.6),blow:0,ba:0}),glass:s=>({r:14,hp:7*s,spd:52,ct:rnd(1.6,2.6),shut:0}),
 mirror:s=>({r:12,hp:8*s,sc:0}),squib:s=>({r:12,hp:3*s,lit:0,wt:0,wa:rnd(0,6.28)}),toad:s=>({r:15,hp:9*s,jt:rnd(.8,1.6),air:0}),taper:s=>({r:12,hp:7*s}),gulper:s=>({r:15,hp:12*s,spd:46+floorN,fed:0,full:0,dz:0})};
/* Who lives where: one list for each area, [who, how often, from which floor]. ONLY: at most so many in one room.
   The Snuffer is not here: it comes first in some rooms, see fill(). The Mimic neither: it is a chest */
const ROSTER=[[['bat',3],['slime',3],['spider',2],['skull',2],['rat',2],['ghost',2,2]],
 [['draft',2.4],['rat',1.4],['charger',2],['spider',2],['ghost',1],['slime',1],['gloom',1],['eye',1,4]],
 [['wisp',1.4],['glass',2],['eye',1.2],['mirror',1,6],['ghost',1],['bat',1],['skull',1]],
 [['squib',2],['toad',2],['charger',1.4],['spider',1.4],['gloom',1],['eye',1],['rat',1]],
 [['gulper',1.4],['taper',1.2],['toad',1],['wisp',1.2],['ghost',1.2],['squib',1],['draft',1],['charger',1]]];
const ONLY={mirror:1,taper:1,wisp:1,draft:2,gulper:1,glass:3,eye:2,gloom:2};
function pickFoe(have){const L=ROSTER[BIOMES.indexOf(CB)].filter(([k,,from])=>floorN>=(from||1)&&!(have.filter(o=>o.type===k).length>=ONLY[k]));
 let q=rand()*L.reduce((a,o)=>a+o[1],0);for(const [k,often] of L)if((q-=often)<=0)return k;return L[0][0]}
function mk(type,x,y,small){const s=1+0.35*(floorN-1);const e={type,x,y,t:rnd(0,6),flash:0,wake:0.6,vx:0,vy:0,n:0,small};
 if(type==='bat')Object.assign(e,{r:11,hp:3*s,spd:80+floorN*8});
 if(type==='slime')Object.assign(e,small?{r:10,hp:2.5*s,jt:rnd(0.2,0.6),wake:0.25}:{r:15,hp:7*s,jt:rnd(0.4,1.2)});
 if(type==='skull')Object.assign(e,{r:14,hp:5*s,st:rnd(1,2)});
 if(type==='charger')Object.assign(e,{r:13,hp:6*s,cool:rnd(0.5,1.5),ch:0,wt:0,wa:rnd(0,6.28)});
 if(type==='eye')Object.assign(e,{r:13,hp:6*s,st:rnd(1.5,2.5)});
 if(type==='wisp')Object.assign(e,{r:11,hp:5*s,oa:rnd(0,6.28),st:rnd(1.5,2.5)});
 if(type==='gloom')Object.assign(e,{r:15,hp:8*s});
 if(type==='spider')Object.assign(e,{r:10,hp:3*s,jt:rnd(0.3,0.8),dt:0});
 if(type==='ghost')Object.assign(e,{r:13,hp:6*s,tt:rnd(1.5,2.5),app:0});
 if(type==='snuffer')Object.assign(e,{r:13,hp:7*s,spd:70+floorN*5,sn:0});
 if(NEWFOE[type])Object.assign(e,NEWFOE[type](s));
 if(type==='boss')Object.assign(e,{r:38,hp:60+25*(floorN-1),ac:1.6,ch:0,wind:0,wake:0.9});
 e.mhp=e.hp;return e}
/* Build 38: open floor? Inside the room, clear of rocks, cave walls and lava (with a margin r). */
function openAt(rm,x,y,r){if(x<T+r||x>W-T-r||y<T+r||y>H-T-r)return false;const hit=k=>x>k.x-r&&x<k.x+T+r&&y>k.y-r&&y<k.y+T+r;return !rm.rocks.some(hit)&&!rm.lava.some(hit)}
/* Build 39: the tiles you can walk to from the doors without breaking a rock.
   Rocks and cave walls block; spikes and lava do not. The paths between the doors (row 3, column 6) are always open. */
const reachMemo=new WeakMap(),tileOf=(x,y)=>lim(Math.floor((x-T)/T),0,12)+','+lim(Math.floor((y-T)/T),0,6);
function reachable(rm){const sig=rm.rocks.length+'/'+rm.rocks.map(k=>k.x+k.y*7).reduce((a,b)=>a+b,0),m=reachMemo.get(rm);if(m&&m.sig===sig)return m.set;
 const solid=new Set(rm.rocks.map(k=>tileOf(k.x+T/2,k.y+T/2))),set=new Set(),q=[];
 const add=(c,w)=>{const k=c+','+w;if(c<0||c>12||w<0||w>6||set.has(k)||solid.has(k))return;set.add(k);q.push([c,w])};add(6,3);
 while(q.length){const [c,w]=q.pop();add(c+1,w);add(c-1,w);add(c,w+1);add(c,w-1)}reachMemo.set(rm,{sig,set});return set}
const reachAt=(rm,x,y)=>reachable(rm).has(tileOf(x,y));
/* a free spot about d away from the player: many angles and distances, or null (then the enemy stays put) */
function openNear(e,d){const a0=rnd(0,6.28);for(const k of [1,0.8,1.2,0.65,1.35])for(let i=0;i<16;i++){const a=a0+i*Math.PI/8,x=P.x+Math.cos(a)*d*k,y=P.y+Math.sin(a)*d*k;if(openAt(cur,x,y,e.r)&&reachAt(cur,x,y))return {x,y}}return null}
/* safety net: an enemy that walks (or the slow Watcher) never stays in a pocket closed off by rocks.
   It moves to the nearest open tile the player can walk to. Flyers that chase you cross rocks freely and are left alone. */
function unstick(e){if(e.type==='boss'||['bat','ghost','wisp','draft','mirror'].includes(e.type)||e.air>0)return;const k=tileOf(e.x,e.y);
 if(reachable(cur).has(k)||cur.rocks.some(r=>tileOf(r.x+T/2,r.y+T/2)===k))return;
 let best=null,bd=1e9;for(const t of reachable(cur)){const [c,w]=t.split(',').map(Number),x=T+c*T+T/2,y=T+w*T+T/2,d=Math.hypot(x-e.x,y-e.y)+(openAt(cur,x,y,e.r)?0:500);if(d<bd){bd=d;best={x,y}}}
 if(best){e.x=best.x;e.y=best.y}}
function spawnRoom(r){inDay('en'+roomKey(r),()=>fill(r))}
function fill(r){const n=ri(3,4)+Math.min(floorN-1,5);
 const champ=floorN>=3?Math.min(0.35,0.07*(floorN-2)):0;
 const part=k=>{if(SEED)SEED=Daily.stream(daily.day+'|'+floorN+'|'+roomKey(r)+k)};
 for(let i=0;i<n;i++){let x=CX,y=CY,ok=false,tr=0;part('p'+i);
  while(!ok&&tr++<80){x=rnd(T+30,W-T-30);y=rnd(T+30,H-T-30);ok=Math.hypot(x-P.x,y-P.y)>180&&openAt(r,x,y,22)&&reachAt(r,x,y)}
  if(!ok){let bd=-1;for(let c=0;c<13;c++)for(let w=0;w<7;w++){const tx=T+c*T+T/2,ty=T+w*T+T/2,dd=Math.hypot(tx-P.x,ty-P.y);if(dd>bd&&openAt(r,tx,ty,14)&&reachAt(r,tx,ty)){bd=dd;x=tx;y=ty}}}
  part('t'+i); // where it stands depends on your door (never next to you); what it is does not
  const ty=i===0&&floorN>=3&&r.sconces.length&&rand()<0.45?'snuffer':pickFoe(r.en);const e=mk(ty,x,y);if(e.type!=='snuffer'&&rand()<champ){e.champ=true;e.hp*=2;e.mhp=e.hp;e.r+=3}if(SEED){e.no=i;e.luck=rand()}r.en.push(e)}}
function go(d){const nb=cur.doors[d];cur=nb;flk.dash=0;if(firstRoom){firstRoom=false;Ads.track('first_room_done')}if(cur.type==='secret')Ach.unlock('crack_in_wall');tears=[];eb=[];booms=[];glows=[];fires=[];holes=[];
 if(d==='w'){P.x=W-T-P.r-6;P.y=CY}else if(d==='e'){P.x=T+P.r+6;P.y=CY}else if(d==='n'){P.y=H-T-P.r-6;P.x=CX}else{P.y=T+P.r+6;P.x=CX}
 fade=0.55;entry={x:P.x,y:P.y};
 if(!nb.visited){nb.visited=true;RS.rooms++;if(nb.type==='secret')banner={t:'Secret room',d:'Grab whatever you find',l:2};if(nb.type==='shop')banner={t:'Shop',d:'Walk over something to buy it',l:2.4};if(nb.type==='altar')banner={t:'Wax Altar',d:'Trade your own wax for power',l:2.6}}
 if(!nb.spawned){nb.spawned=true;if(nb.type==='normal')spawnRoom(nb);
  if(nb.type==='boss'){spawnBoss(nb);snd(90,0.8,'sawtooth',0.06)}}
 if(!(nb.type==='normal'&&nb.en.length&&flickTip())&&nb.type!=='boss'&&!(banner&&banner.l>0))roomTips(nb);saveRun()}
function mkBoss(kind,x,y,mul=1){const B=BOSS[kind],s=1+0.35*(floorN-1);const e={type:'boss',kind,x,y,t:rnd(0,6),flash:0,wake:0.9,vx:0,vy:0,n:0,r:mul<1?Math.round(B.r*0.8):B.r,hp:B.hp*s*mul,ac:1.6,ch:0,wind:0,sp:0,ph:2,app:0};
 if(kind==='devourer'){e.hp=B.hp;e.phase=1;e.st=0;e.relit=0}
 e.mhp=e.hp;if(kind==='molten'){const a=rnd(0.5,1.1)+Math.PI*ri(0,1);e.vx=Math.cos(a)*110;e.vy=Math.sin(a)*110}return e}
/* Boss health is set from the player's real damage when they walk in, aimed at a fight length.
   Build 18's health is the floor: a boss is never weaker than it used to be. */
function playerDPS(){const shots=P.melee?1:P.multi>=5?1+4*0.8:P.multi===3?1+2*0.85:P.multi===2?1.9:1;
 // Boss health counts what you have when you walk in.
 let d=P.dmg*shots/P.rate;if(P.burn)d+=(0.6+P.dmg*0.15)*2*0.8;if(P.moths)d+=P.moths*1.5;
 // ...but Dark Pact and Sunshard count at what they are worth in this room right now (Torch Bearer never)
 if(cur&&cur.sconces.length){const lit=cur.sconces.filter(q=>q.lit).length/cur.sconces.length;if(P.sun)d*=1+0.5*lit;if(P.pact)d*=lit<1?1.35:0.7}else if(P.pact)d*=1.35;return d}
const BOSS_HIT=0.6; // share of damage an average player actually lands on a boss
/* Target fight length in seconds for floors 2-7. Testers can try other values with ?bosstime=12 in the address (default 8). */
const MIDT=(()=>{try{const v=parseFloat(new URLSearchParams(location.search).get('bosstime'));return v>=3&&v<=60?v:8}catch(e){return 8}})();
function bossTime(k){if(k==='devourer')return 22.5; // per life; it has two
 if(floorN<=1)return 11;if(k==='moth')return MIDT*1.55;if(k==='eclipse')return MIDT*1.4*0.56; // the closed eye shrugs off most hits, so it needs less health
 return MIDT}
function spawnBoss(r){inDay('boss'+roomKey(r),()=>boss0(r))}
function boss0(r){const k=r.boss;let list;Object.assign(RS.ach,{bossHurt:false,bossLit:false,eclipseBad:false,mothDive:false});
 if(k==='twin')list=[mkBoss('warden',CX-110,CY-20,0.6),mkBoss('warden',CX+110,CY-20,0.6)];
 else if(k==='duo')list=[mkBoss(r.duo[0],CX-110,CY-20,0.6),mkBoss(r.duo[1],CX+110,CY-20,0.6)];
 else list=[mkBoss(k,CX,k==='devourer'?CY-40:CY-20)];
 const want=playerDPS()*BOSS_HIT*bossTime(list[0].kind)*(list.length>1?1.15:1)/list.length;for(const e of list){e.hp=Math.max(e.hp,want);e.mhp=e.hp}
 r.en.push(...list);r.bossMax=list.reduce((a,e)=>a+e.mhp,0);r.bossName=k==='twin'?'Twin Wardens':list.map(e=>BOSS[e.kind].n).join(' & ');
 banner={t:r.bossName,d:list.length>1?'Two of them this time':BOSS[k].d,l:2.6}}
function tip(id,t,d){const seen=Save.get('tips')||[];if(seen.includes(id))return false;seen.push(id);Save.set('tips',seen);banner={t,d,l:3.6};return true}
// the first room with enemies: there, and not in the first room, a player hears about the flicker
const flickTip=()=>tip('flicker','Flicker',(Input.padOn?'Press A':Input.touchy?'Tap the smoke button':'Press F or Shift')+' to dash through danger');
function roomTips(r){if(r.en.some(e=>e.type==='ghost')&&tip('shade','Shade','It can only be hurt in the light'))return true;
 if(r.en.some(e=>e.type==='snuffer')&&tip('snuffer','Snuffer','It puts out your torches. Stop it!'))return true;
 if(r.type==='altar')return tip('altar','Wax altar','Pay with your own wax: less life, less light');if(Object.keys(r.lk).length||r.chests.some(c=>c.kind!=='brown'&&!c.open))return tip('seal','Wax seal','Melt it with embers: walk into it');
 if(Object.keys(r.hid).length)return tip('crack','A cracked wall','Your flame leans toward it. Throw a flare at it');
 if(r.items.some(o=>o.hidden))return tip('relic','Unknown relic','It may be a blessing or a curse');
 if(r.spikes.length)return tip('spikes','Spikes','Listen for the click before they rise');
 if(r.type==='shop')return tip('shop','Shop','Walk over something to buy it with embers')}
/* Build 44: has this player ever finished a run? Worked out from what is saved anyway: floorMax is written when a run starts and
   the run record goes when it ends, so "started one, and none in progress" means finished. bestFloor, wins and got cover older saves. */
function isNew(){if(Ach.all||Save.getRun())return false;const a=Save.get('ach')||{};
 return !(((a.stats||{}).floorMax||0)>=1||(Save.get('wins')||0)>0||(Save.get('bestFloor')||1)>1||Object.keys(a.got||{}).length)}
const snuffStart=()=>{for(const q of cur.sconces)q.lit=false};
// the first room of a run while its torches are still out: only a new player's run starts like that
const firstDark=()=>floorN===1&&cur.x===4&&cur.y===4&&cur.sconces.some(q=>!q.lit);
/* Build 48: the hints are keys and sticks carved in the floor, dark room or lit. Never behind a menu */
function drawEngraving(){if(floorN!==1||cur.x!==4||cur.y!==4||!ov.hidden)return;const dark=firstDark(),gp=Input.padOn,tch=!gp&&Input.touchy&&!Input.mouse.on,mo=!gp&&Input.mouse.on,x1=CX-198,x2=CX+198,y=CY-10,yb=H-T-40,F='700 15px '+SCF;
 const word=(t,x,y,al='center')=>{ctx.font=scf(16);ctx.textAlign=al;ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='rgba(8,4,12,.78)';ctx.strokeText(t,x,y);ctx.fillStyle='#ffe3b3';ctx.fillText(t,x,y)};
 if(gp||tch){Look.stick(ctx,x1,y,'#b585e8',now);Look.stick(ctx,x2,y,'#ffa940',now+2)}
 else{Look.key(ctx,x1,y-14,'W',F);Look.key(ctx,x1-28,y+14,'A',F);Look.key(ctx,x1,y+14,'S',F);Look.key(ctx,x1+28,y+14,'D',F);
  if(mo)Look.key(ctx,x2,y,'mouse-left',F);else{Look.key(ctx,x2,y-14,'up',F);Look.key(ctx,x2-28,y+14,'left',F);Look.key(ctx,x2,y+14,'down',F);Look.key(ctx,x2+28,y+14,'right',F)}}
 word('Move',x1,y+47);word('Throw sparks',x2,y+47);
 if(tch)Look.flareIcon(ctx,CX-66,yb+2,.72);else if(gp)Look.key(ctx,CX-64,yb,'RT',F,34);else if(mo)Look.key(ctx,CX-62,yb,'mouse-right',F);else{Look.key(ctx,CX-104,yb,'E',F);Look.key(ctx,CX-60,yb,'Space',F,52)}
 word('Throw a flare',CX+(tch||gp||mo?-40:-26),yb+5,'left');
 // the torch line sits right under the "Floor 1" banner, so it waits until that has gone, then fades in
 if(dark){ctx.globalAlpha=banner?lim(-banner.l*2.5,0,1):1;if(ctx.globalAlpha>0){ctx.font=scf(20);ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='rgba(8,4,12,.85)';ctx.strokeText('Hit the torches to light the room',CX,T+92);ctx.fillStyle='#ffc45a';ctx.fillText('Hit the torches to light the room',CX,T+92)}ctx.globalAlpha=1}}
function floorSub(){const lk=FL.gold&&FL.silver?'gold and silver locks':FL.gold?'a gold lock':'a silver lock';return CB.n+' · '+lk}
function floorBanner(){if(daily&&floorN===1){banner={t:'Daily Flame',d:`You are ${CHARS[ci].n} · You start with ${taken[0]}`,l:3.4};return}if(floorN>=FINAL){banner={t:'The Heart of the World',d:'Floor '+FINAL+' · The Hollow Wick waits',l:3.4};return}
 if(floorN===1){banner={t:'Floor 1',d:'Descend to the core and rekindle it',l:3.4};return}
 const fresh=floorN===CB.from;banner=fresh?{t:CB.n,d:'Floor '+floorN,l:3.2}:{t:'Floor '+floorN,d:CB.n,l:2.6}}
function floorStart(){const A=RS.ach;A.floorHurt=false;A.barely=floorN>=2&&P.hp===1;Ach.max('floorMax',floorN);
 if(floorN>=3)Ach.unlock('deeper_still');if(floorN>=7)Ach.unlock('into_the_fire');if(floorN>=9)Ach.unlock('heart_of_world')}
// leaving a floor: every room with enemies and the boss cleared?
function floorDone(){const A=RS.ach;if(floorN===1)Ach.unlock('first_flicker');if(!A.floorHurt)Ach.unlock('untouched');
 if(A.barely&&floorN>=2&&P.hp<=1&&[...rooms.values()].every(r=>!(r.type==='normal'||r.type==='boss')||r.cleared))Ach.unlock('barely_burning')}
function bossBeaten(){const A=RS.ach,k=cur.boss;if(k==='warden'||k==='twin'||(k==='duo'&&cur.duo&&cur.duo.includes('warden')))Ach.add('wardenWins');
 if(!A.bossHurt)Ach.unlock('waxproof');if(!A.bossLit)Ach.unlock('night_owl');if(k==='eclipse'&&!A.eclipseBad)Ach.unlock('total_eclipse');if(k==='moth'&&!A.mothDive)Ach.unlock('moth_to_flame')}
function nextFloor(){floorDone();if(daily)RS.d.f++;floorN++;Save.set('tutorial',1);if(!daily&&floorN>best){best=floorN;Save.set('bestFloor',best);}
 genFloor();P.x=CX;P.y=CY;flk.dash=0;entry={x:CX,y:CY};tears=[];eb=[];booms=[];glows=[];fires=[];holes=[];fade=1;floorBanner();floorStart();snd(300,0.6,'triangle',0.06);saveRun();if(!daily){Ads.track('floor_reached',floorN);if(!P.revived)Ads.prepareRewarded()}}
function pushOut(o,k){const i=k.wall?0:4,x0=k.x+i,y0=k.y+i,x1=k.x+T-i,y1=k.y+T-i,cx=lim(o.x,x0,x1),cy=lim(o.y,y0,y1),dx=o.x-cx,dy=o.y-cy,d=Math.hypot(dx,dy);
 if(d>=o.r)return;
 if(d===0){const l=o.x-x0,r=x1-o.x,u=o.y-y0,b=y1-o.y,m=Math.min(l,r,u,b);if(m===l)o.x=x0-o.r;else if(m===r)o.x=x1+o.r;else if(m===u)o.y=y0-o.r;else o.y=y1+o.r}
 else{o.x=cx+dx/d*o.r;o.y=cy+dy/d*o.r}}
const inRock=(x,y,k)=>{const i=k.wall?0:4;return x>k.x+i&&x<k.x+T-i&&y>k.y+i&&y<k.y+T-i};
function sparkBurst(x,y,n,cols){for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(160,430);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:rnd(0.3,0.65),ml:0.65,c:pick(cols||['#ffffff','#fff2c0','#ffe08a','#ffcf5a']),s:rnd(1.6,3.2)})}}
function puff(x,y,c,n){for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(40,170);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:rnd(0.25,0.6),ml:0.6,c,s:rnd(2,4.5)})}}
function shoot(x,y,a,s,c){eb.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:6,c,by:foe})}
function ring(e,n){for(let i=0;i<n;i++)shoot(e.x,e.y,i/n*Math.PI*2+e.t,140+floorN*10)}
function hint(t,d){if(hintCd>0)return;hintCd=2;banner={t,d,l:1.6};snd(200,0.15,'square',0.03)}
function hurt(n){const src=hitSrc,by=src||shotBy;hitSrc=null;shotBy=null;if(P.inv>0||state!=='play'||cur.won>0)return;P.hp-=n;const A=RS.ach;if(A){A.floorHurt=true;if(cur.type==='boss')A.bossHurt=true;if(src&&src.kind==='moth'&&src.ch>0)A.mothDive=true}P.inv=1;shake=0.3;Input.rumble(180,0.8);snd(130,0.3,'sawtooth',0.07);puff(P.x,P.y,'#ff4d6d',10);if(P.hp<=0){P.hp=0;endBy=by?{...by}:null;over()}}
/* Build 38: no loot is ever stuck. A drop (embers, wax, keys, items, chests) that lands in a rock, a cave wall,
   lava or outside the floor, or where the player cannot walk, moves to the nearest open tile the player can reach. */
const settled=new WeakSet();
function settleLoot(){const all=[...cur.pick,...cur.items,...cur.chests].filter(o=>!settled.has(o));if(!all.length)return;
 const tk=(x,y)=>Math.floor((x-T)/T)+','+Math.floor((y-T)/T),solid=(c,w)=>{const x=T+c*T,y=T+w*T,m=k=>k.x===x&&k.y===y;return cur.rocks.some(m)||cur.lava.some(m)};
 const c0=lim(Math.floor((P.x-T)/T),0,12),w0=lim(Math.floor((P.y-T)/T),0,6),seen=new Set([c0+','+w0]),q=[[c0,w0]];
 while(q.length){const [c,w]=q.pop();for(const [dc,dw] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nw=w+dw,k=nc+','+nw;if(nc<0||nc>12||nw<0||nw>6||seen.has(k)||solid(nc,nw))continue;seen.add(k);q.push([nc,nw])}}
 const inside=(x,y,k)=>x>k.x+2&&x<k.x+T-2&&y>k.y+2&&y<k.y+T-2;
 for(const o of all){settled.add(o);
  const good=o.x>=T+10&&o.x<=W-T-10&&o.y>=T+10&&o.y<=H-T-10&&!cur.rocks.some(k=>inside(o.x,o.y,k))&&!cur.lava.some(k=>inside(o.x,o.y,k))&&[[0,0],[14,0],[-14,0],[0,14],[0,-14]].some(([dx,dy])=>seen.has(tk(o.x+dx,o.y+dy)));
  if(good)continue;let best=null,bd=1e9;
  for(const k of seen){const [c,w]=k.split(',').map(Number),x=T+c*T+T/2,y=T+w*T+T/2;if(cur.spikes.some(s=>s.x===x-T/2&&s.y===y-T/2))continue;
   const busy=[...cur.pick,...cur.items,...cur.chests].some(v=>v!==o&&Math.hypot(v.x-x,v.y-y)<20),dd=Math.hypot(x-o.x,y-o.y)+(busy?400:0);if(dd<bd){bd=dd;best={x,y}}}
  if(best){o.x=best.x;o.y=best.y}}}
function kill(e){if(e.dead)return;
 if(e.kind==='devourer'&&!e.relit){e.relit=1;e.hp=e.mhp;e.inv=3;e.flash=0;eb=[];for(const q of cur.sconces)if(q.lit&&snuff(q))puff(q.x,q.y,'#5a3f98',14)
  cur.en=cur.en.filter(o=>o===e||o.type!=='gloom');cur.pick.push({x:Math.min(W-T-40,Math.max(T+40,2*CX-e.x)),y:Math.min(H-T-40,Math.max(T+40,2*CY-e.y+60)),k:'half'});banner={t:'The Hollow Wick rekindles',d:'It will not go out so easily. Hold on to your flame',l:3};shake=0.9;puff(e.x,e.y,'#2a1a3a',60);snd(55,1.4,'sawtooth',0.09);snd(40,1.6,'sine',0.08);return}e.dead=1;e.hp=0;RS.kills++;if(daily&&e.no!==undefined&&!(cur.ks||(cur.ks=[])).includes(e.no)){cur.ks.push(e.no);RS.d.k++} // points once each, also after Continue
 if(e.type==='snuffer'){Ach.add('snuffers');/* the light it stole bursts out of it */booms.push({x:e.x,y:e.y-8,l:0.35,R:80,warm:1});sparkBurst(e.x,e.y-8,30,['#ffe38a','#ffb12e','#ff8a3e','#fff2c0']);puff(e.x,e.y-4,'#ffb12e',12);shake=Math.max(shake,0.3);hitStop=0.1;Sound.hiss(0.35,0.1,2200);snd(880,0.35,'triangle',0.05);Input.rumble(90,0.35)}P.flareCd=Math.max(0,P.flareCd-1);if(e.type==='boss')RS.bosses++;if(e.hole)e.hole.gone=1;
 for(let i=0;i<(e.got||0);i++)cur.pick.push({x:e.x+i*12-6,y:e.y,k:'coin',back:1}); // what a Rat stole: counted once already
 if(P.leech){P.kills++;if(P.kills%12===0&&P.hp<P.maxHp){P.hp++;puff(P.x,P.y,'#ff4d6d',10);snd(880,0.15,'sine',0.05)}}puff(e.x,e.y,ECOL[e.type],e.type==='boss'?50:18);snd(160,0.25,'sawtooth',0.05);
 if(e.type==='boss'){shake=0.6;for(let i=0;i<3;i++)if(canCoin())cur.pick.push({x:e.x+rnd(-30,30),y:e.y+rnd(-20,20),k:'coin'})}
 else if((e.champ||(daily?e.luck:Math.random())<0.3)&&canCoin())cur.pick.push({x:e.x,y:e.y,k:'coin'});
 if(e.type==='snuffer')cur.pick.push({x:e.x,y:e.y,k:'coin'});if(e.type==='slime'&&!e.small)for(const s of[-1,1]){const m=mk('slime',e.x+s*12,e.y,true);if(daily)m.luck=(e.luck*7+0.3*s+1)%1;cur.en.push(m)}
 if(e.type==='mimic')mimicLoot(e);if(e.type==='squib')bang(e)}
/* is this spot lit? your own flame, a burning torch, a flare, or a fully lit room */
const roomLit=()=>cur.sconces.length>0&&cur.sconces.every(q=>q.lit);
function lightAt(x,y){if(cur.sconces.length&&cur.sconces.every(q=>q.lit))return true;if(Math.hypot(x-P.x,y-P.y+12)<lightR()*0.62)return true;
 for(const q of cur.sconces)if(q.lit&&Math.hypot(x-q.x,y-q.y-12)<150)return true;for(const b of booms)if(Math.hypot(x-b.x,y-b.y)<200)return true;for(const g of glows)if(Math.hypot(x-g.x,y-g.y)<105*Math.min(1,g.t/0.6))return true;for(const b of cur.bombs)if(Math.hypot(x-b.x,y-b.y)<75)return true;return false}
function damage(e,n){if(e.dead)return;if(e.inv>0){if(Math.random()<0.3)puff(e.x,e.y-10,'#fff2d8',3);return}const lt=e.type==='ghost'?lightAt(e.x,e.y):true;if(e.type==='ghost'&&!lt){if(!P.shadowEat){if(Math.random()<0.5)puff(e.x,e.y,'#2a2238',4);e.flash=0;return}n*=0.5}
 if(P.pact)n*=roomLit()?0.7:1.35;if(e.kind==='eclipse'&&!e.open){n*=0.15;RS.ach.eclipseBad=true;if(Math.random()<0.3)puff(e.x+rnd(-30,30),e.y+rnd(-30,30),'#b48cff',3)}if(e.shield>0)n*=0.35;if(e.shut)n*=0.25;if(e.type==='squib')lightFuse(e);e.hp-=n;e.flash=0.1;if(e.hp<=0)kill(e)}
/* ---------- Build 53: what the nine new enemies do ----------
   Everything here happens in a fight, so its chance is plain Math.random() also in the daily crypt (SEED is empty by then) */
/* A brown chest that is a Mimic (chest.mim) stays a chest: it is saved, painted and stood on the floor like one, and keeps no door shut.
   Come close or hit it, and it becomes an enemy. home: the chest it was, so that a run saved in between has the chest again */
function wakeMimic(c){const {x,y,mim}=c;c.gone=true;const e=mk('mimic',x,y);Object.assign(e,{wake:0,opn:1.5,no:mim,home:{x,y,kind:'brown',open:false,mim}});cur.en.push(e);banner={t:'Wax Mimic',d:'That was no chest',l:2.2};snd(150,.4,'sawtooth',.07);return e}
const mimics=(x,y,r)=>cur.chests.filter(c=>c.mim&&!c.gone&&Math.hypot(c.x-x,c.y-y)<r+16);
function mimicLoot(e){const m=e.no;inDay('loot'+m+roomKey(cur),()=>{addLoot(cur);addLoot(cur);if(mimicItem(cur,m))drop(cur,m,()=>placeMystery(cur,e.x,e.y),e.x,e.y)})}
function lightFuse(e){if(e.lit>0||e.dead)return;e.lit=1.5;snd(1400,.5,'sawtooth',.02);puff(e.x,e.y-20,'#ffe38a',8)}
// a Squib never just dies, it goes off: on you, on every other enemy near it, on torches and sleeping Mimics
function bang(e){booms.push({x:e.x,y:e.y,l:.35,R:64,warm:1});sparkBurst(e.x,e.y,34,['#ffe38a','#ffb12e','#ff6a3e','#fff2c0']);shake=Math.max(shake,.3);Sound.hiss(.4,.12,1300);snd(120,.35,'sawtooth',.07);
 if(Math.hypot(P.x-e.x,P.y-e.y)<58+P.r){hitSrc=e;hurt(1)}
 for(const o of [...cur.en])if(o!==e&&!o.dead&&!(o.app>0)&&Math.hypot(o.x-e.x,o.y-e.y)<82+o.r){if(o.type==='squib'){lightFuse(o);o.lit=Math.min(o.lit,.18)}else damage(o,7*(1+.35*(floorN-1)))}
 for(const c of mimics(e.x,e.y,82))wakeMimic(c);for(const q of cur.sconces)if(Math.hypot(q.x-e.x,q.y-e.y)<90)lightSc(q)}
/* A spark (b) or Tallow's swing (no b) reaches an enemy that has its own way with it. True: that was all, no damage and nothing else */
function soaks(e,b){if(e.type==='squib'){lightFuse(e);puff(e.x,e.y-8,'#ffe38a',3);return true}
 if(e.type==='gulper'&&!(e.dz>0)){if(e.full>0)return true;e.fed++;damage(e,(b?b.dmg:dmgNow())*.35);puff(e.x,e.y,'#ffb12e',3);snd(500+e.fed*60,.06,'sine',.03);if(e.fed>=6&&!e.dead){e.full=.75;snd(240,.7,'sine',.05)}return true}
 if(e.type!=='glass'||!e.shut)return false;snd(1500,.08,'triangle',.03);if(!b){puff(e.x,e.y,'#dff8ff',5);return false} // a swing still hurts it, a little
 puff(b.x,b.y,'#dff8ff',5);if(e.rf>now)return true;e.rf=now+.22; // as from a mirror: rb is who sent it back, dm what it does to the others
 const l=Math.hypot(b.x-e.x,b.y-e.y)||1,X=(b.x-e.x)/l,Y=(b.y-e.y)/l,q=Math.min(0,2*(b.vx*X+b.vy*Y));shoot(e.x+X*(e.r+5),e.y+Y*(e.r+5),Math.atan2(b.vy-q*Y,b.vx-q*X),215,'#bff2ff');Object.assign(eb[eb.length-1],{by:e,rb:e,dm:b.dmg});return true}
/* Where a Rat gets away: a hole in the wall far from you, never at a door or under a torch, and the way there from tile to tile around the rocks */
function ratHole(e){const L=[],R=reachable(cur),mid=t=>{const [c,w]=t.split(',').map(Number);return {x:T+c*T+T/2,y:T+w*T+T/2}};
 for(const w of [1,2,4]){L.push({t:'0,'+w,x:T+13,a:-Math.PI/2});L.push({t:'12,'+w,x:W-T-13,a:Math.PI/2})}for(const c of [2,3,4,8,9,10])L.push({t:c+',6',y:H-T-13,a:Math.PI});
 const free=L.filter(o=>R.has(o.t)),all=(free.length?free:[...R].map(t=>({t,a:null}))).map(o=>({...mid(o.t),...o}));let h=null,m=-1;for(const o of all){const d=Math.hypot(o.x-P.x,o.y-P.y);if(d>m){m=d;h=o}}
 const from=tileOf(e.x,e.y),next=new Map([[h.t,null]]),q=[h.t];while(q.length&&!next.has(from)){const t=q.shift(),[c,w]=t.split(',').map(Number);for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(c+i)+','+(w+j);if(R.has(k)&&!next.has(k)){next.set(k,t);q.push(k)}}}
 e.way=[];for(let t=next.get(from);t&&t!==h.t;t=next.get(t))e.way.push(mid(t));e.hole={x:h.x,y:h.y,a:h.a,t:2};holes.push(e.hole)}
// is this spot in the wind of a Draft? 0, or how strong
function inWind(e,x,y,m=1){const c=Math.cos(e.ba),s=Math.sin(e.ba),X=x-e.x,Y=y-e.y,l=X*c+Y*s;return l>0&&l<280&&Math.abs(Y*c-X*s)<(24+l*.34)*m?1-l/360:0}
// dx, dy: from it to you; d: how far; ux, uy: that way
const NEWAI={
 rat(e,dt,dx,dy,d,ux,uy){const run=(x,y,v)=>{e.x+=x*v*dt;e.y+=y*v*dt;e.face=x<0?-1:1};
  if(e.hole){let to=e.way[0]||e.hole,X=to.x-e.x,Y=to.y-e.y,l=Math.hypot(X,Y)||1;e.ht=(e.ht||0)+dt;
   if(e.way.length&&l<14){e.way.shift();return}
   if((!e.way.length&&l<16)||e.ht>9){e.dig=(e.dig||0)+dt;if(Math.random()<dt*24)puff(e.x,e.y,'#8a7a6a',1);if(e.dig>.7){e.dead=1;e.hole.gone=1;puff(e.x,e.y,'#cbb594',10);snd(720,.12,'sine',.05);snd(480,.16,'sine',.05)}return} // gone, with your embers
   const w=Math.sin(e.t*9)*.3;run(X/l-Y/l*w,Y/l+X/l*w,132)}
  else if(e.fl>0){e.fl-=dt;const a=Math.atan2(-uy,-ux)+Math.sin(e.t*4)*.5;let x=Math.cos(a),y=Math.sin(a);if(e.x<T+e.r+3||e.x>W-T-e.r-3)y=e.y<CY?1:-1;if(e.y<T+e.r+3||e.y>H-T-e.r-3)x=e.x<CX?1:-1;run(x,y,170)}
  else{const w=Math.sin(e.t*7)*.7,v=e.spd*(roomLit()?.8:1);run(ux-uy*w,uy+ux*w,v);
   if(d<e.r+P.r+2&&P.inv<=0){const n=Math.min(P.coins,2);if(n){P.coins-=n;e.got=n;ratHole(e);snd(900,.1,'square',.03);puff(P.x,P.y-6,'#ffb12e',6)}else e.fl=1.2}}},
 mimic(e,dt,dx,dy,d,ux,uy){if(e.opn>0){const was=e.opn;e.opn-=dt;if(was>1&&e.opn<=1){snd(210,.25,'sawtooth',.06);puff(e.x,e.y-8,'#f3e6cc',14);shake=Math.max(shake,.15)}return}
  e.jt-=dt;e.st-=dt;if(e.jt<=0){e.vx=ux*290;e.vy=uy*290;e.jt=.85;snd(200,.08,'square',.03)}const f=Math.pow(.02,dt);e.x+=e.vx*dt;e.y+=e.vy*dt;e.vx*=f;e.vy*=f;
  if(e.st<=0){e.st=2.3;const a=Math.atan2(dy,dx);for(let i=-1;i<=1;i++)shoot(e.x,e.y,a+i*.3,150+floorN*8,'#ffb12e');snd(260,.15,'sawtooth',.04)}},
 draft(e,dt,dx,dy,d,ux,uy){const k=d>185?1:d<135?-1:0,w=30*Math.sin(e.t*.7);e.x+=(ux*k*46-uy*w)*dt;e.y+=(uy*k*46+ux*w)*dt;
  if(!(e.blow>0)){e.st-=dt;if(e.st<=.6&&!e.aim){e.aim=1;snd(300,.5,'sine',.03)}if(!e.aim)e.ba=Math.atan2(dy,dx);if(e.st<=0){e.blow=1.15;Sound.hiss(.9,.06,900)}return}
  e.blow-=dt;const c=Math.cos(e.ba),s=Math.sin(e.ba),q=inWind(e,P.x,P.y);
  if(q&&!P.fly&&!(flk.dash>0)){P.x=lim(P.x+c*190*q*dt,T+P.r,W-T-P.r);P.y=lim(P.y+s*190*q*dt,T+P.r,H-T-P.r);for(const k of cur.rocks)pushOut(P,k)}
  for(const b of tears){const g=inWind(e,b.x,b.y);b.vx+=c*900*g*dt;b.vy+=s*900*g*dt}
  for(const g of cur.sconces)if(g.lit&&inWind(e,g.x,g.y+12,.8)&&(e.sn=(e.sn||0)+dt)>.5){e.sn=0;if(snuff(g))puff(g.x,g.y-20,'#8a8090',12)}
  if(e.blow<=0){e.aim=0;e.st=rnd(2.6,3.6)}},
 glass(e,dt,dx,dy,d,ux,uy){e.ct-=dt;if(e.ct<=0){e.shut=e.shut?0:1;e.ct=e.shut?1.5:rnd(2,2.8);snd(e.shut?900:600,.1,'triangle',.03)}if(!e.shut){e.x+=ux*e.spd*dt;e.y+=uy*e.spd*dt;e.face=ux<0?-1:1}},
 mirror(e,dt){const X=2*CX-P.x-e.x,Y=2*CY-P.y-e.y,l=Math.hypot(X,Y)||1,v=Math.min(l*6,P.spd*.92);e.x+=X/l*v*dt;e.y+=Y/l*v*dt;e.sc-=dt;if(shotT>0&&e.sc<=0){e.sc=Math.max(.9,P.rate*2.2);shoot(e.x,e.y-6,Math.atan2(-P.ay,-P.ax),190+floorN*6,'#7fb0ff')}},
 squib(e,dt,dx,dy,d,ux,uy){if(e.lit>0){e.lit-=dt;const v=132+floorN*3;e.x+=ux*v*dt;e.y+=uy*v*dt;if(e.lit<=0||d<e.r+P.r+4)kill(e);return}
  e.wt-=dt;if(e.wt<=0){e.wa=rnd(0,6.28);e.wt=rnd(.8,1.8)}e.x+=Math.cos(e.wa)*34*dt;e.y+=Math.sin(e.wa)*34*dt;if(d<96)lightFuse(e)},
 toad(e,dt,dx,dy,d,ux,uy){if(e.air>0){e.air-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.air>0)return;
   fires.push({x:e.x,y:e.y+8,r:30,t:3.4,by:e});for(let i=0;i<6;i++)shoot(e.x,e.y,i*Math.PI/3+e.t,118+floorN*5,'#ff9a3a');shake=Math.max(shake,.12);snd(90,.25,'square',.05);puff(e.x,e.y+8,'#ff8a3e',12);e.jt=rnd(1.4,2.1);return}
  e.jt-=dt;if(e.jt>0)return;let l=Math.min(200,d);while(l>10&&!(openAt(cur,e.x+ux*l,e.y+uy*l,e.r)&&reachAt(cur,e.x+ux*l,e.y+uy*l)))l-=20;l=Math.max(0,l); // over rocks, never down onto one
  e.air=.56;e.vx=ux*l/.56;e.vy=uy*l/.56;snd(330,.15,'triangle',.04)},
 taper(e){for(const o of cur.en)if(!o.dead&&o.type!=='taper'&&o.type!=='boss'&&Math.hypot(o.x-e.x,o.y-e.y)<185)o.shield=.12},
 gulper(e,dt,dx,dy,d,ux,uy){if(e.full>0){e.full-=dt;if(e.full<=0){for(let i=0;i<8;i++)shoot(e.x,e.y,i*Math.PI/4,150+floorN*5,'#ffb12e');snd(180,.4,'sawtooth',.06);puff(e.x,e.y,'#ffb12e',22);e.dz=2.4;e.fed=0}}
  else if(e.dz>0)e.dz-=dt;else{e.x+=ux*e.spd*dt;e.y+=uy*e.spd*dt}}};
/* Build 52: the flicker, for every hero. The flame goes out, a short dash the way you walk (or last walked), and nothing hurts meanwhile.
   It lives here and not in P, so none of it is ever saved with a run. Its smoke takes plain Math.random(), never the numbers of a daily crypt */
const FLICK={dash:.17,speed:3.7*170,safe:.36,out:.55,dim:.34,quiet:.3,cool:3.5};
let flk;const flickReset=()=>{flk={dash:0,out:0,cd:0,lit:0,dx:0,dy:0,lx:0,ly:1}};flickReset();
function flick(){if(state!=='play'||!ov.hidden||adActive||cur.won>0||flk.cd>0)return;const v=Input.move(),still=!(v.x||v.y),x=still?flk.lx:v.x,y=still?flk.ly:v.y,l=Math.hypot(x,y)||1,R=a=>(Math.random()-.5)*a;
 Object.assign(flk,{dash:FLICK.dash,out:FLICK.out,cd:FLICK.cool,dx:x/l,dy:y/l});P.inv=Math.max(P.inv,FLICK.safe);
 for(let i=0;i<10;i++)parts.push({x:P.x+R(12),y:P.y-14+R(12),vx:R(40),vy:-10-Math.random()*40,l:.6,ml:.6,c:'rgba(196,184,214,.7)',s:4});Sound.hiss(.18,.05,2600)}
function flickTick(dt){if(flk.lit>0)flk.lit-=dt;if(flk.cd>0){flk.cd-=dt;if(flk.cd<=0){flk.cd=0;flk.lit=.4}}
 if(flk.out>0){flk.out-=dt;if(flk.out<=0){flk.out=0;puff(P.x,P.y-18,'#ffb12e',8);snd(700,.08,'triangle',.03)}}}
let flareNo=-9;function placeBomb(){if(state!=='play'||adActive)return;if(P.flareCd>0){if(now-flareNo>0.25){flareNo=now;snd(170,0.06,'square',0.03);for(const id of['bomb','bombF']){const b=document.getElementById(id);if(b){b.classList.remove('deny','ready');void b.offsetWidth;b.classList.add('deny')}}}return}
 P.flareCd=P.flareMax;const m=Math.hypot(P.ax,P.ay)||1,tx=lim(P.x+P.ax/m*110,T+14,W-T-14),ty=lim(P.y+P.ay/m*110,T+14,H-T-14);
 cur.bombs.push({x:tx,y:ty,sx:P.x,sy:P.y-14,fly:0.3,t:1.0});snd(500,0.15,'triangle',0.04)}
function explode(b){const R=P.blast?125:90;for(const c of mimics(b.x,b.y,R))wakeMimic(c);booms.push({x:b.x,y:b.y,l:0.35,R});glows.push({x:b.x,y:b.y,t:2.2,a:rnd(-0.7,0.7)});flashT=0.16;sparkBurst(b.x,b.y,40);shake=0.16;Sound.hiss(0.45,0.13,1600);snd(1500,0.3,'sine',0.045);snd(330,0.35,'triangle',0.05);Input.rumble(140,0.45);
 let fk=0;for(const e of cur.en)if(Math.hypot(e.x-b.x,e.y-b.y)<R+e.r&&!(e.app>0)){const was=e.dead;damage(e,P.blast?20:12);if(!was&&e.dead){fk++;if(e.type==='ghost')Ach.unlock('shadow_boxer')}}if(fk>=5)Ach.unlock('pyromaniac');
 cur.rocks=cur.rocks.filter(k=>{if(k.wall)return true;if(Math.hypot(k.x+T/2-b.x,k.y+T/2-b.y)<R+16){puff(k.x+T/2,k.y+T/2,'#6d6070',14);const kx=k.x+T/2,ky=k.y+T/2;
  if(k.m){puff(kx,ky,'#ffcc33',18);snd(1100,0.25,'triangle',0.05);inDay(rockKey(k)+roomKey(cur),()=>{const q=rand();
   if(q<0.4){for(let i=0;i<ri(2,3);i++)if(canCoin())cur.pick.push({x:kx+rnd(-12,12),y:ky+rnd(-10,10),k:'coin'})}
   else if(q<0.65)cur.pick.push({x:kx,y:ky,k:'half'});else if(q<0.8)cur.pick.push({x:kx,y:ky,k:'half'});else if(q<0.95){const m=isMimic(cur,rockKey(k));cur.chests.push({x:kx,y:ky,kind:'brown',open:false,...(m?{mim:m}:{})})}else drop(cur,rockKey(k),()=>placeMystery(cur,kx,ky))})}
  else if((daily?roll(cur,rockKey(k)):Math.random())<0.2&&canCoin())cur.pick.push({x:kx,y:ky,k:'coin'});return false}return true});
 for(const q of cur.sconces)if(Math.hypot(q.x-b.x,q.y-b.y)<R+20)lightSc(q);
 for(const d in cur.hid){if(dist(b,DOORC[d])<R+40){const nb=cur.doors[d];delete cur.hid[d];delete nb.hid[OPP[d]];puff(DOORC[d].x,DOORC[d].y,'#8a7a84',24);banner={t:'Secret door!',d:'Something was hidden behind the wall',l:2.2};setTimeout(()=>snd(660,0.5,'triangle',0.06),150)}}}
function loot(c){inDay('loot'+(c.id||c.x+','+c.y)+roomKey(cur),()=>loot0(c))}
function loot0(c){const n=c.kind==='brown'?ri(2,3):ri(4,5);
 if(chestItem(cur,c)){c.gone=true;drop(cur,c.id,()=>placeItem(cur,c.x,c.y),c.x,c.y);if(c.kind==='silver')for(let i=0;i<2;i++)addLoot(cur);return}
 for(let i=0;i<n;i++)addLoot(cur)}

/* ---------- update ---------- */
/* Build 45: the same game at 60, 144 or 165 Hz. A quick repeating timer (sparks, boss volleys) can only fire on a frame, so faster
   screens used to fire up to 10% more often. again() gives the next wait: as long as it is at 60 Hz, minus what was overshot. */
const again=(left,t,dt)=>Math.ceil(t*60-1e-6)/60+Math.max(left,-dt);
let frameK=1; // this frame's length in 60ths of a second, for effects made while drawing
function snuff(q){if(P.capped){puff(q.x,q.y-20,'#9aa0aa',6);return false}q.lit=false;return true}
function lightSc(q){if(q.lit)return;q.lit=true;Ach.add('torches');cur.litByMe=(cur.litByMe||0)+1;if(cur.type==='boss')RS.ach.bossLit=true;if(P.bearer){P.tbT=6;puff(P.x,P.y-16,'#ffcf5a',10)}puff(q.x,q.y,'#ffb12e',12);snd(880,0.2,'triangle',0.04);
 if(cur.sconces.every(o=>o.lit)&&!cur.allLit){cur.allLit=true;if(cur.litByMe>=cur.sconces.length)Ach.add('roomsLit');if((cur.type==='normal'||cur.type==='secret')&&canCoin())addPick(cur,'coin');hint('Room lit',P.pact?'Every torch is burning · your Dark Pact weakens':'Every torch is burning')}}
function swing(a){const reach=40+28*P.range+(P.tr-6)*2,arc=P.multi>=5?1.75:P.multi===3?1.5:P.multi===2?1.2:0.95,cy=P.y-4;P.slash={a,l:0.16,reach,arc};
 shotT=.12;const inArc=(x,y,extra)=>{const dx=x-P.x,dy=y-cy,d=Math.hypot(dx,dy);if(d>reach+extra)return false;let da=Math.atan2(dy,dx)-a;da=Math.atan2(Math.sin(da),Math.cos(da));return Math.abs(da)<=arc||d<extra+P.r};
 let hit=false;for(const c of cur.chests)if(c.mim&&!c.gone&&inArc(c.x,c.y,14))wakeMimic(c);
 for(const e of cur.en){if(e.dead||e.app>0||e.wake>0)continue;if(!inArc(e.x,e.y,e.r))continue;hit=true;if(!soaks(e)){damage(e,dmgNow());if(P.burn)e.burn=2}if(e.type!=='boss'){e.x+=Math.cos(a)*18;e.y+=Math.sin(a)*18}puff(e.x,e.y,'#ffd27a',6)}
 eb=eb.filter(b=>{if(!inArc(b.x,b.y,b.r))return true;puff(b.x,b.y,'#d59bff',4);return false});
 for(const q of cur.sconces)if(!q.lit&&inArc(q.x,q.y,16))lightSc(q);
 snd(hit?150:220,0.12,'sawtooth',0.04)}
function bossAI(e,dt,ux,uy){if(e.inv>0)e.inv-=dt;if(e.stun>0){e.stun-=dt;e.vx=0;e.vy=0;return}const rage=e.hp<e.mhp/2;if(rage&&!e.rg&&e.kind!=='devourer'){e.rg=1;e.inv=0.8;shake=0.3;snd(80,0.5,'sawtooth',0.06)}if(e.kind==='devourer')return devourer(e,dt,ux,uy);if(e.kind==='eclipse')return eclipseAI(e,dt,ux,uy,rage);if(e.kind==='moth')return mothAI(e,dt,ux,uy,rage);
 if(e.kind==='warden')return warden(e,dt,ux,uy);if(e.kind==='brood')return brood(e,dt,ux,uy,rage);if(e.kind==='wraith')return wraith(e,dt,ux,uy,rage);return molten(e,dt,ux,uy,rage)}
function devourer(e,dt,ux,uy){const f=e.hp/e.mhp,ph=e.relit?3:f>0.5?1:2,fury=e.relit&&f<0.5;
 if(ph!==e.phase){e.phase=ph;if(ph===2){banner={t:'The Hollow Wick stirs',d:'Its smoke snuffs out the light',l:2.2};e.inv=1.2;ring(e,20)}shake=0.5;snd(70,0.8,'sawtooth',0.08)}
 if(e.inv>0)return;
 const d=Math.hypot(P.x-e.x,P.y-e.y)||1,pull=(fury?55:32)*dt;P.x-=(P.x-e.x)/d*pull;P.y-=(P.y-e.y)/d*pull;
 const sp=ph===3?50:30;e.x+=ux*sp*dt;e.y+=uy*sp*dt;e.ac-=dt;e.sp+=dt*(ph===3?1.6:0.9);
 if(ph>=2){e.st-=dt;if(e.st<=0){e.st=again(e.st,fury?0.13:0.17,dt);const arms=ph===3?4:3;for(let i=0;i<arms;i++)shoot(e.x,e.y-20,e.sp+i*Math.PI*2/arms,125,'#b8a8c8')}}
 if(e.ac<=0){e.n++;e.ac=ph===1?1.8:ph===2?2.4:2.0;const lit=cur.sconces.filter(q=>q.lit);
  if(ph===1){if(e.n%2)ring(e,16);else{const a=Math.atan2(uy,ux);for(let i=-3;i<=3;i++)shoot(e.x,e.y,a+i*0.12,210,'#b8a8c8')}}
  else if(ph===2){if(lit.length&&e.n%2){const q=pick(lit);snuff(q);puff(q.x,q.y,'#5a3f98',16);snd(90,0.4,'sine',0.06)}else if(cur.en.filter(o=>o.type==='gloom').length<3){const g=mk('gloom',e.x+rnd(-60,60),e.y+50);g.wake=0.4;cur.en.push(g)}}
  else{const a=Math.atan2(uy,ux);for(let i=-2;i<=2;i++)shoot(e.x,e.y,a+i*0.2,240,'#ff7a5a');if(e.n%3===0&&lit.length){const q=pick(lit);if(snuff(q))puff(q.x,q.y,'#5a3f98',16)}}}}
/* The Eclipse: shielded by its corona; the eye opens only while it attacks, and only then does it really take damage */
function eclipseAI(e,dt,ux,uy,rage){e.ph-=dt;e.x+=ux*25*dt;e.y+=uy*25*dt;
 if(e.ph<=0){e.open=!e.open;e.ph=e.open?(rage?2.6:2.2):(rage?2:2.8);e.ac=e.open?0.4:0.3;if(e.open){snd(520,0.4,'sine',0.06);shake=0.15}}
 e.ac-=dt;if(e.ac>0||(!e.open&&e.ph<0.02))return; // build 45: no volley in the very frame the eye opens (it came or not depending on the refresh rate)
 if(!e.open){e.ac=rage?0.85:1.15;const n=rage?22:18;for(let i=0;i<n;i++){const a=i*Math.PI*2/n+e.t*0.5;shoot(e.x+Math.cos(a)*50,e.y+Math.sin(a)*50,a,105+floorN*5,'#b48cff')}}
 else{e.ac=again(e.ac,rage?0.1:0.14,dt);e.sp+=0.28;const a=Math.atan2(uy,ux)+Math.sin(e.sp)*0.7;shoot(e.x,e.y,a,230,'#ff4d8a')}}
/* The Moth Queen: flutters, dives at you, sheds dust, calls smaller fliers when angry */
function mothAI(e,dt,ux,uy,rage){
 if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.vx=ux*400;e.vy=uy*400;e.ch=0.65;snd(160,0.3,'sawtooth',0.05)}return}
 if(e.ch>0){e.ch-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(Math.random()<dt*18)shoot(e.x,e.y,rnd(0,6.28),60,'#e8dcb8');return}
 e.x+=(ux*40+Math.cos(e.t*2.3)*70)*dt;e.y+=(uy*30+Math.sin(e.t*3.1)*50)*dt;e.ac-=dt;
 if(e.ac<=0){e.n++;e.ac=rage?1.2:1.7;const p=e.n%3;
  if(p===0)for(let i=0;i<14;i++)shoot(e.x,e.y,i*0.449+e.t,90+floorN*6,'#e8dcb8');
  else if(p===1){if(rage&&cur.en.filter(o=>o.type==='bat'&&!o.dead).length<4){for(const sd of[-1,1]){const b=mk('bat',e.x+sd*40,e.y);b.wake=0.3;cur.en.push(b)}snd(300,0.2,'sine',0.04)}
   else{const a=Math.atan2(uy,ux);for(let i=-2;i<=2;i++)shoot(e.x,e.y,a+i*0.25,170,'#d9c9ff')}}
  else e.wind=floorN<=2?0.9:0.65}}
function brood(e,dt,ux,uy,rage){
 if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.vx=ux*380;e.vy=uy*380;e.ch=0.55;snd(120,0.25,'square',0.05)}return}
 if(e.ch>0){e.ch-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;return}
 e.x+=ux*55*dt;e.y+=uy*55*dt;e.ac-=dt;
 if(e.ac<=0){e.n++;e.ac=(rage?1.6:2.2)-Math.min(0.5,(floorN-1)*0.08);const p=e.n%3;
  if(p===0){if(cur.en.filter(o=>o.type==='spider'&&!o.dead).length<6)for(const s of[-1,1]){const k=mk('spider',e.x+s*30,e.y+24);k.wake=0.3;cur.en.push(k)}snd(260,0.2,'sine',0.04)}
  else if(p===1){const a=Math.atan2(uy,ux),n=rage?5:3;for(let i=0;i<n;i++)shoot(e.x,e.y,a+(i-(n-1)/2)*0.22,170+floorN*10,'#efeaf5')}
  else e.wind=floorN<=2?0.75:0.5}}
function wraith(e,dt,ux,uy,rage){e.ph-=dt;
 if(!e.mode){e.x+=ux*40*dt;e.y+=uy*40*dt;e.ac-=dt;
  if(e.ac<=0){e.ac=again(e.ac,rage?0.09:0.13,dt);e.sp+=0.37;for(const o of rage?[0,2.094,4.189]:[0,Math.PI])shoot(e.x,e.y,e.sp+o,125+floorN*8)}
  if(e.ph<=0){e.mode=1;e.ph=0.8;e.app=0.8;e.moved=false}}
 else{e.app=Math.max(0.001,e.ph);
  if(e.ph<=0.4&&!e.moved){const q=openNear(e,200);if(q){e.x=q.x;e.y=q.y}e.moved=true}
  if(e.ph<=0){e.app=0;e.mode=0;e.ph=rage?2.4:3;ring(e,rage?16:12);const a=Math.atan2(P.y-e.y,P.x-e.x);for(let i=-2;i<=2;i++)shoot(e.x,e.y,a+i*0.15,200);snd(480,0.3,'sine',0.05)}}}
function molten(e,dt,ux,uy,rage){const sp=rage?1.45:1;e.x+=e.vx*sp*dt;e.y+=e.vy*sp*dt;
 if(e.x<=T+e.r)e.vx=Math.abs(e.vx);if(e.x>=W-T-e.r)e.vx=-Math.abs(e.vx);if(e.y<=T+e.r)e.vy=Math.abs(e.vy);if(e.y>=H-T-e.r)e.vy=-Math.abs(e.vy);
 e.ac-=dt;if(e.ac<=0){e.ac=again(e.ac,rage?0.17:0.24,dt);e.sp+=0.21;const arms=rage?6:4;for(let i=0;i<arms;i++)shoot(e.x,e.y,e.sp+i*Math.PI*2/arms,115+floorN*6,'#ff7a2e')}
 e.ph-=dt;if(e.ph<=0){e.ph=3.5;const a=Math.atan2(uy,ux);for(let i=-1;i<=1;i++)shoot(e.x,e.y,a+i*0.12,260,'#ffd36a');snd(200,0.2,'sawtooth',0.04)}}
function warden(e,dt,ux,uy){
 if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.vx=ux*330;e.vy=uy*330;e.ch=0.9;snd(110,0.3,'square',0.05)}return}
 if(e.ch>0){e.ch-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.x<=T+e.r||e.x>=W-T-e.r||e.y<=T+e.r||e.y>=H-T-e.r){e.ch=0;shake=0.35;ring(e,8)}return}
 e.x+=ux*45*dt;e.y+=uy*45*dt;e.ac-=dt;
 if(e.ac<=0){e.n++;const rage=e.hp<e.mhp/2;e.ac=(rage?1.5:2.1)-Math.min(0.5,(floorN-1)*0.12);const p=e.n%3;
  if(p===0)ring(e,rage?16:12);
  else if(p===1){const a=Math.atan2(uy,ux);for(let i=-2;i<=2;i++)shoot(e.x,e.y,a+i*0.18,190+floorN*10)}
  else e.wind=floorN<=2?0.95:0.6}}
function update(dt){/* hit-stop: the world holds still for a moment when a special enemy dies */if(hitStop>0.001){hitStop-=dt;return}hitStop=0;runT+=dt;if(RS.ach.barely&&P.hp>1)RS.ach.barely=false;if(cur.won>0){cur.won-=dt;if(cur.won<=0){win();return}}
 const mv=Input.move(),ma=mouseAim(),av=ma?{x:ma.x,y:ma.y,m:Input.mouse.down?1:0}:Input.aim();let mx=mv.x,my=mv.y;const ax=av.x,ay=av.y,am=av.m;
 const locked=cur.en.length>0,open=d=>cur.doors[d]&&!locked&&!cur.lk[d]&&!cur.hid[d],r=P.r;
 if(mx||my){flk.lx=mx;flk.ly=my}
 // a flicker goes in small steps, so that it stops at rocks and walls however slow the screen is
 const ft=Math.min(Math.max(0,flk.dash),dt),gx=flk.dx*FLICK.speed*ft+mx*P.spd*(dt-ft),gy=flk.dy*FLICK.speed*ft+my*P.spd*(dt-ft),steps=ft>0?Math.ceil(Math.hypot(gx,gy)/5)||1:1;flk.dash-=ft;
 for(let i=0;i<steps;i++){let nx=P.x+gx/steps,ny=P.y+gy/steps,x0=T+r,x1=W-T-r,y0=T+r,y1=H-T-r;
 if(Math.abs(P.y-CY)<T/2){if(open('w'))x0=-60;if(open('e'))x1=W+60}
 if(Math.abs(P.x-CX)<T/2){if(open('n'))y0=-60;if(open('s'))y1=H+60}
 nx=lim(nx,x0,x1);ny=lim(ny,y0,y1);
 if(nx<T+r||nx>W-T-r)ny=lim(ny,CY-T/2+r,CY+T/2-r);
 if(ny<T+r||ny>H-T-r)nx=lim(nx,CX-T/2+r,CX+T/2-r);
 P.x=nx;P.y=ny;for(const k of cur.rocks)if(!P.fly||k.wall)pushOut(P,k);if(!P.fly)for(const l of cur.lava)if(P.x>l.x+9&&P.x<l.x+T-9&&P.y>l.y+9&&P.y<l.y+T-9)hurt(1)}
 if(P.tbT>0)P.tbT-=dt;if(P.kindle)for(const q of cur.sconces)if(!q.lit&&Math.hypot(P.x-q.x,P.y-q.y)<85)lightSc(q);
 const prevT=spikeT;spikeT+=dt;
 for(const k of cur.spikes){const st=spikeState(k);
  if(k.timed){const per=spikePer(),was=(prevT+k.ph)%per,is=(spikeT+k.ph)%per;if(was<per-0.9&&is>=per-0.9&&Math.hypot(P.x-k.x-T/2,P.y-k.y-T/2)<260)snd(900,0.05,'square',0.03)}
  if(st!==2)continue;
  if(!P.fly&&P.x>k.x+8&&P.x<k.x+T-8&&P.y>k.y+8&&P.y<k.y+T-8)hurt(1);
  for(const e of cur.en){if(e.dead||e.wake>0||['bat','ghost','wisp','eye','draft','mirror','boss'].includes(e.type)||e.air>0||e.scd>0)continue;
   if(e.x>k.x+4&&e.x<k.x+T-4&&e.y>k.y+4&&e.y<k.y+T-4){e.scd=0.6;damage(e,2+floorN*0.5);puff(e.x,e.y,'#c9c2cc',5)}}}
 if(P.x<T-16)return go('w');if(P.x>W-T+16)return go('e');if(P.y<T-16)return go('n');if(P.y>H-T+16)return go('s');
 // coloured locks
 if(!locked)for(const d in cur.lk){const c=cur.lk[d];const push=(d==='w'&&mx<-0.3&&P.x<=T+r+1&&Math.abs(P.y-CY)<T/2)||(d==='e'&&mx>0.3&&P.x>=W-T-r-1&&Math.abs(P.y-CY)<T/2)||(d==='n'&&my<-0.3&&P.y<=T+r+1&&Math.abs(P.x-CX)<T/2)||(d==='s'&&my>0.3&&P.y>=H-T-r-1&&Math.abs(P.x-CX)<T/2);
  if(!push)continue;
  if(P.coins>=SEAL[c]){P.coins-=SEAL[c];Ach.add('seals');delete cur.lk[d];delete cur.doors[d].lk[OPP[d]];puff(DOORC[d].x,DOORC[d].y,'#c2283c',24);puff(DOORC[d].x,DOORC[d].y,'#ffb12e',12);snd(780,0.35,'triangle',0.06)}
  else hint('Sealed with wax','Melt the '+SEALNAME[c]+' with '+SEAL[c]+' embers')}
 // shooting
 P.cd-=dt;shotT-=dt;
 if(am>0.35){P.ax=ax/am;P.ay=ay/am;
  if(P.cd<=0&&!(flk.out>FLICK.out-FLICK.quiet)){P.cd=again(P.cd,P.rate,dt);shotT=.12;const base=Math.atan2(P.ay,P.ax);if(P.melee)swing(base);else{const offs=P.multi>=5?[-0.4,-0.2,0,0.2,0.4]:P.multi===3?[-0.2,0,0.2]:P.multi===2?[-0.09,0.09]:[0];
   for(const o of offs){const a=base+o;tears.push({x:P.x+Math.cos(a)*10,y:P.y-6+Math.sin(a)*10,vx:Math.cos(a)*P.ts+mx*P.spd*0.25,vy:Math.sin(a)*P.ts+my*P.spd*0.25,life:P.range,r:P.tr,dmg:dmgNow(),hits:P.pierce?new Set():null})}
   snd(720,0.07,'triangle',0.035)}}}
 else if(ma){P.ax=ma.x;P.ay=ma.y}else if(mx||my){P.ax=mx;P.ay=my}
 for(const b of tears){
  if(P.homing){let tg=null,bd=260;for(const e of cur.en){if(e.dead||(e.app>0)||e.wake>0)continue;const d=dist(b,e);if(d<bd){bd=d;tg=e}}
   if(tg){const sp=Math.hypot(b.vx,b.vy),a=Math.atan2(b.vy,b.vx);let da=Math.atan2(tg.y-b.y,tg.x-b.x)-a;da=Math.atan2(Math.sin(da),Math.cos(da));const na=a+lim(da,-5*dt,5*dt);b.vx=Math.cos(na)*sp;b.vy=Math.sin(na)*sp}}
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(const q of cur.sconces)if(!q.lit&&Math.hypot(b.x-q.x,b.y-q.y)<26){lightSc(q);b.dead=1}if(b.dead)continue;
  const wall=b.x<T||b.x>W-T||b.y<T||b.y>H-T;
  if(wall&&P.bounce&&!b.bounced&&b.life>0){if(b.x<T||b.x>W-T)b.vx*=-1;if(b.y<T||b.y>H-T)b.vy*=-1;b.x=lim(b.x,T,W-T);b.y=lim(b.y,T,H-T);b.bounced=1;b.life+=0.15;puff(b.x,b.y,'#7fe0f0',4)}
  else if(b.life<=0||wall||cur.rocks.some(k=>inRock(b.x,b.y,k))){b.dead=1;puff(b.x,b.y,'#ffb12e',5);continue}
  for(const c of cur.chests)if(c.mim&&!c.gone&&dist(b,c)<14+b.r){damage(wakeMimic(c),b.dmg);puff(b.x,b.y,'#ffd27a',4);b.dead=1}if(b.dead)continue;
  for(const e of cur.en){if(e.dead||(e.app>0)||(b.hits&&b.hits.has(e))||b.ign===e)continue;
   if(dist(b,e)<e.r+b.r){if(soaks(e,b)){b.dead=1;break}damage(e,b.dmg);if(P.burn)e.burn=2;
    if(P.split&&!b.child){const a=Math.atan2(b.vy,b.vx),sp=Math.hypot(b.vx,b.vy);for(const o of[-0.7,0.7])tears.push({x:b.x,y:b.y,vx:Math.cos(a+o)*sp,vy:Math.sin(a+o)*sp,life:0.3,r:Math.max(3,b.r*0.7),dmg:b.dmg*0.5,hits:null,child:1,ign:e})}if(e.type!=='boss'){e.x+=b.vx*0.03;e.y+=b.vy*0.03}
    puff(b.x,b.y,'#ffd27a',4);snd(300,0.05,'square',0.025);if(b.hits)b.hits.add(e);else{b.dead=1;break}}}}
 tears=tears.filter(b=>!b.dead);
 for(const e of cur.en){if(e.dead)continue;foe=e;e.t+=dt;e.flash-=dt;if(e.mcd>0)e.mcd-=dt;if(e.scd>0)e.scd-=dt;if(e.shield>0)e.shield-=dt;
  if(e.burn>0){e.burn-=dt;e.bt=(e.bt||0)-dt;if(e.bt<=0){e.bt=0.5;damage(e,0.6+P.dmg*0.15);puff(e.x,e.y-6,'#ff8a1e',3)}if(e.dead)continue}
  if(e.wake>0){e.wake-=dt;continue}
  const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  if(e.type==='bat'){const w=Math.sin(e.t*5)*0.8;e.x+=(ux-uy*w)*e.spd*dt;e.y+=(uy+ux*w)*e.spd*dt}
  else if(e.type==='slime'){e.jt-=dt;if(e.jt<=0){const a=Math.atan2(uy,ux)+rnd(-0.4,0.4),sp=e.small?260:230;e.vx=Math.cos(a)*sp;e.vy=Math.sin(a)*sp;e.jt=rnd(0.9,1.5)*(e.small?0.7:1)}
   e.x+=e.vx*dt;e.y+=e.vy*dt;const f=Math.pow(0.03,dt);e.vx*=f;e.vy*=f}
  else if(e.type==='spider'){e.jt-=dt;if(e.jt<=0){const a=Math.atan2(uy,ux)+rnd(-1.2,1.2);e.vx=Math.cos(a)*270;e.vy=Math.sin(a)*270;e.dt=0.28;e.jt=rnd(0.55,0.9)}
   if(e.dt>0){e.dt-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt}}
  else if(e.type==='charger'){e.cool-=dt;
   if(e.ch>0){e.ch-=dt;const ox=e.x,oy=e.y;e.x+=e.vx*dt;e.y+=e.vy*dt;for(const k of cur.rocks)pushOut(e,k);e.x=lim(e.x,T+e.r,W-T-e.r);e.y=lim(e.y,T+e.r,H-T-e.r);if(Math.hypot(e.x-ox,e.y-oy)<e.vs*dt*0.5){e.ch=0;shake=Math.max(shake,0.12)}}
   else{e.wt-=dt;if(e.wt<=0){e.wa=rnd(0,6.28);e.wt=rnd(1,2)}e.x+=Math.cos(e.wa)*40*dt;e.y+=Math.sin(e.wa)*40*dt;
    if(e.cool<=0&&d<330&&(Math.abs(dx)<16||Math.abs(dy)<16)){const sp=300+floorN*12;e.vs=sp;if(Math.abs(dx)<16){e.vx=0;e.vy=Math.sign(dy)*sp}else{e.vy=0;e.vx=Math.sign(dx)*sp}e.ch=1.2;e.cool=1.4;snd(240,0.15,'square',0.03)}}}
  else if(e.type==='eye'){e.x+=Math.cos(e.t*0.5)*18*dt;e.y+=Math.sin(e.t*0.4)*18*dt;e.st-=dt;
   if(e.st<=0){e.st=rnd(2.6,3.4)-Math.min(0.8,floorN*0.06);for(let i=0;i<8;i++)shoot(e.x,e.y,i*Math.PI/4+e.t,130+floorN*8);snd(300,0.15,'sine',0.035)}}
  else if(e.type==='wisp'){e.oa+=1.2*dt;const tx=P.x+Math.cos(e.oa)*155,ty=P.y+Math.sin(e.oa)*155,qx=tx-e.x,qy=ty-e.y,qd=Math.hypot(qx,qy)||1,v=Math.min(qd*3,130);e.x+=qx/qd*v*dt;e.y+=qy/qd*v*dt;e.st-=dt;
   if(e.st<=0){e.st=rnd(2,2.6);const a=Math.atan2(dy,dx);for(let i=-1;i<=1;i++)shoot(e.x,e.y,a+i*0.22,155+floorN*7,'#7ae0ff')}}
  else if(e.type==='snuffer'){const lit=P.capped?[]:cur.sconces.filter(q=>q.lit);
   if(lit.length){let q=lit[0],qd=1e9;for(const o of lit){const dd=Math.hypot(o.x-e.x,o.y-e.y);if(dd<qd){qd=dd;q=o}}
    const tx=lim(q.x,T+e.r,W-T-e.r),ty=lim(q.y+10,T+e.r,H-T-e.r),gx=tx-e.x,gy=ty-e.y,gd=Math.hypot(gx,gy)||1;
    if(gd>6){e.x+=gx/gd*e.spd*dt;e.y+=gy/gd*e.spd*dt;e.sn=0}else{e.sn+=dt;if(e.sn>0.45){e.sn=0;snuff(q);puff(q.x,q.y-20,'#4a4048',16);puff(q.x,q.y-20,'#8a8090',8);snd(110,0.35,'sine',0.05)}}}
   else{e.sn=0;e.x+=ux*55*dt;e.y+=uy*55*dt}}
  else if(e.type==='gloom'){e.x+=(ux+Math.sin(e.t*2)*0.4)*48*dt;e.y+=(uy+Math.cos(e.t*2)*0.4)*48*dt}
  else if(e.type==='skull'){e.x+=Math.cos(e.t*0.8)*22*dt;e.y+=Math.sin(e.t*0.6)*22*dt;e.st-=dt;
   if(e.st<=0){e.st=rnd(1.5,2.2)-Math.min(0.5,floorN*0.06);shoot(e.x,e.y,Math.atan2(dy,dx),150+floorN*12);snd(420,0.12,'sine',0.035)}}
  else if(e.type==='ghost'){e.tt-=dt;
   if(e.app>0){e.app-=dt;if(e.app<=0){for(let i=0;i<4;i++)shoot(e.x,e.y,i*Math.PI/2,150+floorN*10);snd(520,0.2,'sine',0.04)}}
   else{e.x+=ux*35*dt;e.y+=uy*35*dt;if(e.tt<=0){const q=openNear(e,170);if(q){e.x=q.x;e.y=q.y}e.app=0.7;e.tt=rnd(2.6,3.4)}}}
  else if(NEWAI[e.type]){NEWAI[e.type](e,dt,dx,dy,d,ux,uy);if(e.dead)continue}
  else bossAI(e,dt,ux,uy);
  for(const k of cur.rocks)if(k.wall||!(['bat','ghost','wisp','eye','draft','mirror'].includes(e.type)||e.air>0))pushOut(e,k);unstick(e);
  e.x=lim(e.x,T+e.r,W-T-e.r);e.y=lim(e.y,T+e.r,H-T-e.r);
  if(d<e.r+P.r*0.8&&!(e.app>0)&&e.type!=='squib'&&!(e.air>0)&&!(e.opn>0)){ // a Squib only hurts when it goes off, a Toad not in the air, a Mimic not before it is open
   hitSrc=e;hurt(e.type==='boss'?(floorN<=2||e.kind==='devourer'?1:2):1)}}
 for(const f of fires){f.t-=dt;if(!P.fly&&Math.hypot(P.x-f.x,(P.y-f.y)*1.5)<f.r-6){shotBy=f.by;hurt(1)}}fires=fires.filter(f=>f.t>0);for(const h of holes)if(h.gone)h.t-=dt;holes=holes.filter(h=>h.t>0);
 flickTick(dt);P.flareCd=Math.max(0,P.flareCd-dt);for(const b of cur.bombs){if(b.fly>0)b.fly-=dt;b.t-=dt;if(b.t<=0){b.dead=1;explode(b)}}cur.bombs=cur.bombs.filter(b=>!b.dead);
 cur.en=cur.en.filter(e=>!e.dead);
 if(P.moths){P.mothA=(P.mothA||0)+3*dt;for(let i=0;i<P.moths;i++){const a=P.mothA+i*Math.PI,qx=P.x+Math.cos(a)*34,qy=P.y-6+Math.sin(a)*34;
  for(const e of cur.en){if(e.dead||e.app>0||e.wake>0)continue;if(Math.hypot(e.x-qx,e.y-qy)<e.r+7&&!(e.mcd>0)){e.mcd=0.35;damage(e,1.5+P.dmg*0.3);puff(qx,qy,'#e8dcb8',3)}}
  eb=eb.filter(b=>{if(Math.hypot(b.x-qx,b.y-qy)<b.r+8){puff(b.x,b.y,'#d59bff',4);return false}return true})}
  cur.en=cur.en.filter(e=>!e.dead)}
 for(const b of eb){b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<T||b.x>W-T||b.y<T||b.y>H-T||cur.rocks.some(k=>inRock(b.x,b.y,k))){b.dead=1;puff(b.x,b.y,'#b46cff',4);continue}
  if(b.rb){const o=cur.en.find(o=>o!==b.rb&&!o.dead&&!(o.app>0)&&!(o.wake>0)&&dist(b,o)<b.r+o.r);if(o){b.dead=1;damage(o,b.dm);puff(b.x,b.y,'#dff8ff',6);continue}} // sent back by a Glassback: it hits the others too
  if(dist(b,P)<b.r+P.r-2){b.dead=1;shotBy=b.by;hurt(1)}}
 eb=eb.filter(b=>!b.dead);cur.en=cur.en.filter(e=>!e.dead);
 if(state!=='play')return;
 // room cleared
 if(cur.spawned&&!cur.cleared&&cur.en.length===0){cur.cleared=true;if(cur.type==='normal'||cur.type==='boss')RS.ach.cleared++;if(cur.type==='boss'){bossBeaten();if(daily)RS.d.b++}
  for(const k of cur.reward)addPick(cur,k);cur.reward=[];
  if(cur.type==='normal'){snd(520,0.3,'triangle',0.05);inDay('clear'+roomKey(cur),()=>{const q=rand();
   if(q<0.25){const n=ri(1,3);for(let i=0;i<n;i++)if(canCoin())addPick(cur,'coin')}else if(q<0.33)addPick(cur,'half');else if(q<0.35)addPick(cur,'heart');else if(q<0.43){if(canCoin())addPick(cur,'coin')}else if(q<0.52)addChest(cur,'brown',isMimic(cur,'clear'));if(clearMystery(cur))drop(cur,'clear',()=>placeMystery(cur,CX,CY-96))})}
  if(cur.type==='boss'&&floorN>=FINAL){cur.won=2.8;eb=[];for(const q of cur.sconces)q.lit=true;banner={t:'The Hollow Wick falls',d:'The heart of the world begins to burn...',l:2.8};shake=0.8;snd(300,1.2,'triangle',0.08)}
  else if(cur.type==='boss'){cur.trap={t:1.2,armed:false};addPick(cur,'heart');if(bossItem(cur))drop(cur,'boss',()=>placeItem(cur,CX,CY-92,true));else inDay('bossloot',()=>{addLoot(cur);addLoot(cur)});eb=[];banner={t:'Victory!',d:'The trapdoor in the middle leads deeper',l:2.6};snd(520,0.6,'triangle',0.06)}
  saveRun()}
 settleLoot();
 // pickups
 cur.pick=cur.pick.filter(h=>{const d=dist(h,P),want=(h.k!=='heart'&&h.k!=='half')||P.hp<P.maxHp;
  if(P.magnet&&want&&d<150&&d>1){h.x+=(P.x-h.x)/d*240*dt;h.y+=(P.y-h.y)/d*240*dt}
  if(d>=P.r+10||!want)return true;
  if(h.k==='heart'||h.k==='half'){P.hp=Math.min(P.maxHp,P.hp+(h.k==='half'?1:2));snd(880,0.15,'sine',0.05);puff(h.x,h.y,'#ff4d6d',10)}
  else if(h.k==='coin'){P.coins++;if(!h.back)RS.embers++;snd(1200,0.08,'square',0.03)}
  else if(h.k==='bomb'){P.bombs++;snd(400,0.12,'square',0.04)}
  else{const c=h.k.slice(4);P.keys[c]++;banner={t:(c==='gold'?'Gold':'Silver')+' key',d:'Opens the '+c+' lock on this floor',l:2.4};snd(990,0.3,'triangle',0.05);puff(h.x,h.y,KCOL[c],14)}
  return false});
 for(const c of cur.chests)if(c.mim&&!c.gone&&dist(c,P)<74)wakeMimic(c);
 for(const c of cur.chests){if(c.open||c.gone||dist(c,P)>=P.r+16)continue;
  if(c.kind==='brown'||P.coins>=SEAL[c.kind]){if(c.kind!=='brown'){P.coins-=SEAL[c.kind];Ach.add('seals')}c.open=true;snd(700,0.3,'triangle',0.05);puff(c.x,c.y,c.kind==='brown'?'#c78a4a':KCOL[c.kind],16);loot(c)}
  else hint('Sealed chest','Melt the '+SEALNAME[c.kind]+' with '+SEAL[c.kind]+' embers')}
 cur.chests=cur.chests.filter(c=>!c.gone);
 let took=null;cur.items=cur.items.filter(o=>{if(took||dist(o,P)>=P.r+16)return true;took=o;const it=o.it;it.f(P);taken.push(it.n);if(!it.curse)Ach.addTo('relics',it.n);banner={t:it.n,d:(it.curse?'Cursed! ':'')+it.d,l:3};if(it.curse){snd(140,0.5,'sawtooth',0.06);shake=0.3}else snd(990,0.4,'triangle',0.06);puff(P.x,P.y,it.c,26);return false});
 if(took&&took.g){cur.items=cur.items.filter(o=>{if(o.g!==took.g)return true;puff(o.x,o.y-14,'#9a8aa8',14);return false})}
 cur.shop=cur.shop.filter(w=>{if(dist(w,P)>=P.r+14)return true;
  if((w.k==='heart'||w.k==='half')&&P.hp>=P.maxHp)return true;
  if(w.wax){if(P.hp<=w.price){hint('Not enough wax','The altar takes '+w.price+' wax, and you must keep at least 1');return true}
   P.hp-=w.price;w.it.f(P);taken.push(w.it.n);Ach.add('altars');Ach.addTo('relics',w.it.n);banner={t:w.it.n,d:w.it.d,l:3};puff(P.x,P.y-10,'#fff2d8',24);puff(CX,CY-20,'#c2283c',16);shake=0.25;snd(160,0.5,'triangle',0.06);snd(990,0.4,'triangle',0.05);return false}
  if(P.coins<w.price){hint('Not enough embers','This costs '+w.price);return true}
  P.coins-=w.price;snd(1000,0.25,'triangle',0.05);Ach.add('spent',w.price);
  if(w.k==='item'){w.it.f(P);taken.push(w.it.n);Ach.addTo('relics',w.it.n);banner={t:w.it.n,d:w.it.d,l:3}}
  else if(w.k==='heart'||w.k==='half')P.hp=Math.min(P.maxHp,P.hp+(w.k==='half'?1:2));
  return false});
 if(cur.trap){const tr=cur.trap,dc=Math.hypot(P.x-CX,P.y-CY);tr.t-=dt;if(dc>40)tr.armed=true;if(tr.t<=0&&tr.armed&&dc<20)return nextFloor()}
 for(const d in cur.hid){const C=DOORC[d];if(Math.hypot(P.x-C.x,P.y-C.y)<170&&Math.random()<dt*2.5)parts.push({x:C.x+rnd(-12,12),y:C.y+rnd(-6,6),vx:rnd(-15,15),vy:rnd(20,45),l:rnd(0.5,0.9),ml:0.9,c:'#8a7a70',s:rnd(1.5,2.5)})}
 P.inv-=dt;hintCd-=dt;if(P.slash){P.slash.l-=dt;if(P.slash.l<=0)P.slash=null}shake=Math.max(0,shake-dt);fade=Math.max(0,fade-dt*2.5);if(banner)banner.l-=dt;
 for(const b of booms)b.l-=dt;booms=booms.filter(b=>b.l>0);flashT=Math.max(0,flashT-dt);
 for(const g of glows){g.t-=dt;if(Math.random()<dt*14)parts.push({x:g.x+rnd(-3,3),y:g.y-6,vx:rnd(-40,40),vy:rnd(-90,-30),l:0.35,ml:0.35,c:pick(['#fff2c0','#ffcf5a','#ff8a3e']),s:2})}glows=glows.filter(g=>g.t>0);
 const drag=Math.pow(0.9,dt*60);for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=drag;p.vy*=drag;p.l-=dt}parts=parts.filter(p=>p.l>0);
}

/* ---------- drawing ---------- */
let noShadow=false;
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function shadow(x,y,rx){if(noShadow)return;ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x,y,rx,rx*0.35,0,0,7);ctx.fill()}
function circ(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
let CB=BIOMES[0],brickPat=null,lookN=0,pic=null,picRoom=null,picK=0;
/* Build 48: what a room looks like is painted by js/look.js, once, when you walk in. lookN: one number per floor for the pictures only */
function buildBg(){CB=biome();if(SEED)dayNumbers(CB.deco);lookN=Math.floor(Math.random()*1e6);picRoom=null;Look.keep([]);brickPat=Look.wallPattern(ctx,CB.n)}
const roomSpec=r=>({id:lookN+'|'+floorN+'|'+roomKey(r),area:CB.n,seed:lookN+r.x*131+r.y*17,type:r.type,walls:r.rocks.filter(k=>k.wall),torches:r.sconces.filter(q=>q.y<T).map(q=>q.x)});
function roomPic(){if(picRoom!==cur||picK!==Look.k){picRoom=cur;picK=Look.k;pic=Look.room(roomSpec(cur))}return pic}
/* Build 50: the next rooms are painted while you play in this one, so that walking in does not stop the picture for a moment.
   One small step after each frame: first the small pictures of this room, then the rooms behind its doors, always the one whose door is nearest now.
   Only this room and the ones behind its doors are kept (the room you came from is one of them): at most 5.
   A room behind a cracked wall is left out until the wall opens. Walk in too early and the rest is painted at once, as before. */
let prepFor='',prepList=null,stocked='';
function roomThings(r){return c=>{ // what stands in it, as the draw functions ask for it
 for(const d in r.doors)if(!r.hid[d]){const k=doorKind(r,d);if(r.lk[d])Look.door(c,d,0,0,CB.n,k,'sealed');Look.door(c,d,0,0,CB.n,k,'open');if(r.type==='normal'||r.type==='boss')Look.door(c,d,0,0,CB.n,k,'shut')}
 Look.glow(c,0,0,9,Look.area(CB.n).warm,1);if(r.sconces.length)Look.torch(c,0,T,true,0);for(const k of r.rocks)if(!k.wall)Look.rock(c,k.x,k.y,CB.n);for(const l of r.lava)Look.lava(c,l.x,l.y,0);
 if(r.type==='shop')Look.stand(c,0,0);for(const o of[...r.items,...r.shop])if(o.it){Look.stand(c,0,0);Look.glow(c,0,0,36,rgbOf(o.hidden?'#9a7ad8':o.it.c),.5);if(o.hidden)Look.cloth(c,0,0);else Icons.put(c,o.it.n,0,0)}
 if(r.type==='boss'){Look.hatch(c,0,0,false,0);Look.hatch(c,0,0,true,0);for(const k of r.duo||[r.boss==='twin'?'warden':r.boss])if(k==='warden'){for(const l of['calm','mad','dazed'])Look.put(c,wardenPic(l),0,0);for(const m of[false,true])Look.put(c,wardenFist(m),0,0)}else if(Bosses.R[k])Bosses.parts(c,k)}
 if(r.type==='shop'||r.type==='altar'){const old=ctx,q=cur;ctx=c;cur=r;try{if(r.type==='shop')drawStall();else drawAltar()}finally{ctx=old;cur=q}}}}
function prepStep(){if(!cur||!P)return false;const f=lookN+'|'+floorN+'|'+roomKey(cur)+'|'+Look.k+'|'+Object.keys(cur.hid).length;
 if(f!==prepFor){prepFor=f;const L=Object.keys(cur.doors).filter(d=>!cur.hid[d]),N=L.map(d=>cur.doors[d]);
  Look.keep([cur,...N].map(r=>roomSpec(r).id));prepList=L.map((d,i)=>({at:DOORC[d],pic:roomSpec(N[i]),things:roomThings(N[i])}));prepList.unshift({at:P,things:roomThings(cur)});
  if(stocked!==lookN+'|'+Look.k){stocked=lookN+'|'+Look.k;Look.stock(5);return true}} // the first frame of a floor: the screen is still dark
 while(prepList.length){let j=null,m=1e9;for(const q of prepList){const f=Math.hypot(q.at.x-P.x,q.at.y-P.y);if(f<m){m=f;j=q}}if(j.pic&&Look.prepare(j.pic))return true;j.pic=null;if(Look.ready(j.things))return true;prepList.splice(prepList.indexOf(j),1)}
 return false}
// the first room of a floor: painted whole while the screen is dark
function firstPic(){roomPic();const t=roomThings(cur);while(Look.ready(t));}
/* The daily crypt of a date must stay the one the earlier builds made. buildBg() used to take numbers from the day's stream for its roots,
   crystals and cracks, before the floor was planned: the same numbers are still taken here, and nothing is painted with them. */
function dayNumbers(d){const steps=()=>{for(let j=0;j<ri(3,6);j++){rnd(0,1);rnd(0,1)}};
 if(d==='roots'){for(let i=0;i<16;i++){rnd(0,1);ri(0,30);ri(0,15);rnd(2,4);steps()}for(let i=0;i<40;i++)rnd(0,1)}
 if(d==='crystal'){for(let i=0;i<14;i++){const v=ri(0,3)<2?rnd(T+10,W-T-10)-CX:rnd(T+10,H-T-10)-CY;if(Math.abs(v)<40)continue;for(let j=0;j<4;j++)rnd(0,1)}for(let i=0;i<90;i++)rnd(0,1)}
 if(d==='lava'||d==='core')for(let i=0;i<(d==='core'?18:10);i++){rnd(0,1);rnd(0,1);steps()}}
function drawCrack(C,col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(C.x-11,C.y-14);ctx.lineTo(C.x-3,C.y-3);ctx.lineTo(C.x-9,C.y+5);ctx.lineTo(C.x-1,C.y+14);ctx.moveTo(C.x-3,C.y-3);ctx.lineTo(C.x+9,C.y-7);ctx.lineTo(C.x+13,C.y-12);ctx.moveTo(C.x-9,C.y+5);ctx.lineTo(C.x+7,C.y+9);ctx.stroke()}
function spikeVis(k){const cx=k.x+T/2,cy=k.y+T/2,LR=lightR(),d=Math.hypot(cx-P.x,cy-P.y);let v=lim(1-(d-LR*0.45)/(LR*0.5),0,1);
 for(const q of cur.sconces)if(q.lit&&Math.hypot(cx-q.x,cy-q.y)<190)v=1;return v}
function drawSpike(k){const vis=spikeVis(k);if(vis<=0.01)return;ctx.globalAlpha=vis;drawSpike0(k);ctx.globalAlpha=1}
const SPK={null:{p:['#3a2a26','#2a2430'],s:['#a89488','#c9c2cc'],hi:'rgba(255,255,255,.5)',w:4},
 roots:{p:['#3a2c1e','#2e2418'],s:['#8a7456','#a08a68'],hi:'rgba(255,240,210,.35)',w:5.5},
 crystal:{p:['#1c2c38','#16242e'],s:['#8fdcf0','#b8ecff'],hi:'rgba(255,255,255,.85)',w:3.6,tilt:1},
 lava:{p:['#1e1210','#1a0e0c'],s:['#2e2420','#3a2e28'],hi:'#ff7a2a',w:4.5,tip:1},
 core:{p:['#5a4238','#4c3a44'],s:['#1c1218','#261a22'],hi:'#ff3a2a',w:4,tip:1}};
function drawSpike0(k){const x=k.x,y=k.y,st=spikeState(k),Z=SPK[CB.deco]||SPK.null,ti=k.timed?1:0;ctx.fillStyle=Z.p[ti];rr(x+5,y+5,T-10,T-10,5);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=2;ctx.stroke();if(CB.deco==='core'){ctx.strokeStyle='rgba(255,196,150,.34)';ctx.lineWidth=1.3;rr(x+7,y+7,T-14,T-14,4);ctx.stroke()} // a plate with a rim, not a hole
 const h=st===2?13:st===1?4+Math.sin(now*60):0;
 [[0.3,0.3],[0.7,0.3],[0.3,0.7],[0.7,0.7]].forEach(([a,b],i)=>{const sx=x+T*a,sy=y+T*b,w=Z.w,lean=Z.tilt?[-2,1.5,2,-1.5][i]:0,hh=h*(Z.tilt?[1,0.8,0.9,1.1][i]:1);circ(sx,sy+2,w-0.5,'#0d0a10');
  if(h>0){ctx.fillStyle=Z.s[ti];ctx.beginPath();ctx.moveTo(sx-w,sy+3);ctx.lineTo(sx+lean,sy+3-hh);ctx.lineTo(sx+w,sy+3);ctx.closePath();ctx.fill();
   if(Z.tip){ctx.fillStyle=Z.hi;ctx.beginPath();ctx.moveTo(sx+lean*0.7-w*0.35,sy+3-hh*0.6);ctx.lineTo(sx+lean,sy+3-hh);ctx.lineTo(sx+lean*0.7+w*0.35,sy+3-hh*0.6);ctx.closePath();ctx.fill()}
   else{ctx.fillStyle=Z.hi;ctx.beginPath();ctx.moveTo(sx-1,sy+2);ctx.lineTo(sx+lean,sy+3-hh);ctx.lineTo(sx+1.5,sy+2);ctx.closePath();ctx.fill()}}})}
function drawLava(l){Look.lava(ctx,l.x,l.y,now)}
function padlock(x,y,c){ctx.strokeStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y-4,5,Math.PI,0);ctx.stroke();ctx.fillStyle=c;rr(x-8,y-4,16,13,3);ctx.fill();circ(x,y+1,2,'#2a1a10');ctx.fillStyle='#2a1a10';ctx.fillRect(x-1,y+1,2,5)}
const doorKind=(r,d)=>{const k=t=>t==='boss'||t==='item'||t==='shop'||t==='altar'?t:null;return k(r.doors[d].type)||k(r.type)}; // the frame shows what is behind the door, from both sides
function drawDoor(d,nb,locked){const C=DOORC[d];if(cur.hid[d]){drawCrack(C,'rgba(0,0,0,.65)',2);return}
 const lk=cur.lk[d];Look.door(ctx,d,C.x,C.y,CB.n,doorKind(cur,d),lk?'sealed':locked?'shut':'open');if(lk)waxSeal(C.x,C.y,lk)}
function drawRock(k){Look.rock(ctx,k.x,k.y,CB.n);if(k.m){for(const [a,b] of [[16,18],[28,24],[22,30],[32,16]])circ(k.x+a,k.y+b,1.8,'#ffcc33');ctx.strokeStyle='rgba(255,200,60,.55)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(k.x+14,k.y+20);ctx.lineTo(k.x+24,k.y+26);ctx.lineTo(k.x+33,k.y+18);ctx.stroke()}}
function hp(x,y,s){ctx.beginPath();ctx.moveTo(x,y+s/4);ctx.bezierCurveTo(x,y,x-s/2,y,x-s/2,y+s/4);ctx.bezierCurveTo(x-s/2,y+s/2,x,y+s*0.65,x,y+s*0.9);ctx.bezierCurveTo(x,y+s*0.65,x+s/2,y+s/2,x+s/2,y+s/4);ctx.bezierCurveTo(x+s/2,y,x,y,x,y+s/4)}
function heart(x,y,s,f){hp(x,y,s);ctx.fillStyle='#3b1c26';ctx.fill();ctx.strokeStyle='#120810';ctx.lineWidth=2;ctx.stroke();
 if(f>0){ctx.save();if(f<2){ctx.beginPath();ctx.rect(x-s,y-2,s,s+4);ctx.clip()}hp(x,y,s);ctx.fillStyle='#e8384f';ctx.fill();ctx.restore()}}
function coin(x,y,s=1){Look.ember(ctx,x,y,s,now)}
function bombIco(x,y,s=1,hot=0){circ(x,y,8*s,'#1d1a22');circ(x-2.5*s,y-2.5*s,2.5*s,'#5d5866');ctx.strokeStyle='#8a6a40';ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(x+4*s,y-6*s);ctx.quadraticCurveTo(x+8*s,y-12*s,x+11*s,y-10*s);ctx.stroke();
 if(hot)circ(x+11*s,y-10*s,2.5*s+Math.random()*1.5,Math.random()<0.5?'#ffe38a':'#ff8a1e')}
function keyIco(x,y,c,s=1){ctx.strokeStyle=c;ctx.lineWidth=2.6*s;ctx.beginPath();ctx.arc(x-6*s,y,4*s,0,7);ctx.stroke();ctx.beginPath();ctx.moveTo(x-2*s,y);ctx.lineTo(x+9*s,y);ctx.moveTo(x+6*s,y);ctx.lineTo(x+6*s,y+4*s);ctx.moveTo(x+9*s,y);ctx.lineTo(x+9*s,y+4*s);ctx.stroke()}
function drawPick(h){const b=Math.sin(now*4+h.x)*2,y=h.y+b;shadow(h.x,h.y+9,7);
 if(h.k==='heart'||h.k==='half')waxPick(h.x,y,h.k==='heart');else if(h.k==='coin')coin(h.x,y);else if(h.k==='bomb')bombIco(h.x,y);
 else{const c=KCOL[h.k.slice(4)];const g=ctx.createRadialGradient(h.x,y,1,h.x,y,18);g.addColorStop(0,c+'66');g.addColorStop(1,c+'00');ctx.fillStyle=g;ctx.fillRect(h.x-18,y-18,36,36);keyIco(h.x,y,c,1.1)}}
function drawWaxBar(){const x0=18,y0=13,h=16,u=P.maxHp<=8?13.4:(107.2+(P.maxHp-8)*4)/P.maxHp,len=P.maxHp*u,fill=Math.max(0,P.hp)*u,low=P.hp<=2,c=ctx;Look.plate(c,8,5,len+38,32,10);
 if(low){Look.box(c,8.8,5.8,len+36.4,30.4,9);c.strokeStyle=`rgba(255,70,40,${.45+.4*Math.sin(now*8)})`;c.lineWidth=2;c.stroke()}
 Look.fill(c,x0-1,y0-1,len+2,h+2,5,'#07040a');for(let i=0;i<P.maxHp;i++)Look.fill(c,x0+i*u+1.2,y0+1.6,u-2.4,h-3.2,3,'rgba(255,240,220,.07)');
 if(fill>0){const g=c.createLinearGradient(0,y0,0,y0+h);g.addColorStop(0,'#fffaf0');g.addColorStop(.45,'#f3e2c0');g.addColorStop(1,'#c9ae7e');Look.fill(c,x0,y0,fill,h,4.4,g);for(let i=1;i<P.hp;i+=2)Look.fill(c,x0+i*u-2.4,y0+h-4,4.8,5.6+((i*7)%4),2.4,'#d8bf92');
  Look.fill(c,x0+4,y0+2.4,Math.max(2,fill-9),2.4,1.2,'rgba(255,255,255,.75)');c.fillStyle='rgba(120,84,40,.42)';for(let i=1;i<P.hp;i++)c.fillRect(x0+i*u-.6,y0+5,1.2,h-6)}
 const fx=x0+fill,fy=y0+h/2;c.strokeStyle='#4a3226';c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(fx,fy);c.lineTo(fx+4.6,fy);c.stroke();Look.glow(c,fx+10,fy,17,'255,150,45',.5);
 c.save();c.translate(fx+9,fy);c.rotate(Math.PI/2);Look.flame(c,0,0,low?.62+.12*Math.sin(now*30):.74,now,low?'#ff4a2a':'#ff7a1c');c.restore()}
function waxPick(x,y,big,s=1){s*=big?1.15:0.8;const g=ctx.createRadialGradient(x,y,1,x,y,14*s);g.addColorStop(0,'rgba(255,240,200,.35)');g.addColorStop(1,'rgba(255,240,200,0)');ctx.fillStyle=g;ctx.fillRect(x-14*s,y-14*s,28*s,28*s);
 ctx.fillStyle='#f3e6cc';ctx.beginPath();ctx.moveTo(x,y-9*s);ctx.quadraticCurveTo(x+7*s,y,x+6*s,y+4*s);ctx.arc(x,y+4*s,6*s,0,Math.PI);ctx.quadraticCurveTo(x-7*s,y,x,y-9*s);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.7)';ctx.beginPath();ctx.ellipse(x-2*s,y+1*s,1.5*s,3*s,0.3,0,7);ctx.fill();if(big){ctx.fillStyle='#d9c39c';ctx.beginPath();ctx.ellipse(x+2.5*s,y+6*s,2*s,1.2*s,0,0,7);ctx.fill()}}
function drawFlare(b){const k=b.fly>0?1-b.fly/0.3:1,x=b.sx+(b.x-b.sx)*k,y=b.sy+(b.y-b.sy)*k-Math.sin(k*Math.PI)*30;shadow(b.x,b.y+8,6*k+2);
 ctx.save();ctx.translate(x,y);ctx.rotate(k*6);ctx.fillStyle='#b0302a';rr(-3,-8,6,14,2);ctx.fill();ctx.fillStyle='#e8d6c0';ctx.fillRect(-3,2,6,3);ctx.restore();
 const f=1+Math.random()*0.5;circ(x,y-9,4*f,'rgba(255,90,40,.85)');circ(x,y-9,2*f,'#fff2a8');if(b.fly<=0&&Math.random()<0.5*frameK)parts.push({x,y:y-9,vx:rnd(-30,30),vy:rnd(-60,-20),l:0.3,ml:0.3,c:'#ffb12e',s:2})}
function drawGlow(g){const f=Math.min(1,g.t/0.6);ctx.globalAlpha=f;shadow(g.x,g.y+3,7);ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.PI/2+g.a);ctx.fillStyle='#8a2a24';rr(-3,-7,6,13,2);ctx.fill();ctx.fillStyle='#e8d6c0';ctx.fillRect(-3,3,6,2);ctx.restore();
 const fl=1+Math.random()*0.6,fx=g.x-Math.cos(g.a)*7,fy=g.y-Math.sin(g.a)*7-2;circ(fx,fy,6*fl,'rgba(255,120,60,.55)');circ(fx,fy,3.4*fl,'#fff6d8');ctx.globalAlpha=1}
/* the flare: a ring that fills clockwise while it recharges, and the key that throws it. show=false: only the button on phones is brought up to date */
function drawFlareMeter(x,y,show=true){const k=lim(1-P.flareCd/P.flareMax,0,1),ready=P.flareCd<=0,dn=now-flareNo<0.4,c=ctx;if(dn)x+=Math.sin((now-flareNo)*70)*3*(1-(now-flareNo)/0.4);
 if(show){if(ready)Look.glow(c,x,y,20,'255,150,50',.45);circ(x,y,12.4,'#120a14');c.lineWidth=3;c.lineCap='round';c.strokeStyle='rgba(255,255,255,.13)';c.beginPath();c.arc(x,y,12,0,7);c.stroke();
  if(k>0){c.strokeStyle=ready?'#ffb12e':'#b06a34';c.beginPath();c.arc(x,y,12,-Math.PI/2,-Math.PI/2+k*Math.PI*2);c.stroke()}c.globalAlpha=ready?1:.42;Look.flareIcon(c,x,y,.62);c.globalAlpha=1}
 const cool=!ready;if(cool!==flareCoolShown){const was=flareCoolShown;flareCoolShown=cool;for(const id of['bomb','bombF']){const b=document.getElementById(id);if(b)b.classList.toggle('cool',cool)}
  const f=document.getElementById('bombF');if(f&&was===true&&!cool){f.classList.remove('ready','deny');void f.offsetWidth;f.classList.add('ready')}}
 const kk=ready?1:Math.round(k*100)/100;if(kk!==flareKShown){flareKShown=kk;const f=document.getElementById('bombF');if(f){f.style.setProperty('--k',kk);const a=f.querySelector('.ring .arc');if(a){a.style.strokeDasharray=kk*100+' 100';a.style.opacity=kk<0.01?0:1}}}}
let flareCoolShown=null,flareKShown=-1;
// the flicker's button on phones: the same ring as under the hero
let flickShown=-1;function drawFlickBtn(){const k=flk.cd>0?Math.round((1-flk.cd/FLICK.cool)*100)/100:1;if(k===flickShown)return;flickShown=k;const b=document.getElementById('flk');if(!b)return;b.classList.toggle('cool',k<1);const a=b.querySelector('.arc');a.style.strokeDasharray=k*100+' 100';a.style.opacity=k<.01?0:1}
function waxSeal(x,y,kind,s=1){const big=kind==='gold',k=s*1.2*(big?1.12:1);ctx.fillStyle='#8a1a22';ctx.beginPath();for(let i=0;i<10;i++){const a=i*0.628,r=(i%2?10:12)*k;i?ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}ctx.closePath();ctx.fill();
 circ(x,y,8.5*k,'#b8262e');ctx.font=scf(Math.round(15.5*s));ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3.2*s;ctx.strokeStyle='#3a0a0e';ctx.strokeText(SEAL[kind],x,y+5*s);ctx.fillStyle=big?'#ffe08a':'#ffffff';ctx.fillText(SEAL[kind],x,y+5*s)}
function drawChest(c){const x=c.x,y=c.y,col=c.kind==='brown'?'#8a5a2b':c.kind==='gold'?'#6a4a3a':'#5e4a44',dark=c.kind==='brown'?'#5a3818':'#3a2620';shadow(x,y+12,18);
 ctx.fillStyle=dark;rr(x-17,y-6,34,18,3);ctx.fill();ctx.fillStyle=col;rr(x-15,y-4,30,14,2);ctx.fill();
 if(c.open){ctx.fillStyle='#1a0f0a';ctx.fillRect(x-15,y-8,30,5);ctx.fillStyle=dark;rr(x-17,y-20,34,10,3);ctx.fill()}
 else{ctx.fillStyle=dark;rr(x-17,y-16,34,12,4);ctx.fill();ctx.fillStyle=col;rr(x-15,y-14,30,8,3);ctx.fill();ctx.fillStyle=c.kind==='brown'?'#d9b25a':'#2a1a10';ctx.fillRect(x-3,y-8,6,7);if(c.kind!=='brown')waxSeal(x,y-6,c.kind,0.75)}}
/* Build 48: every relic has its own picture (js/icons.js). What is written about it goes on top of the darkness: see drawLabels() */
const LABELS=[],rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join();
function drawItem(o,label=true,bare=false){const c=o.hidden?'#9a7ad8':o.it.c,y=o.y-19+Math.sin(now*3+o.x)*2.4;if(!bare)Look.stand(ctx,o.x,o.y);Look.glow(ctx,o.x,y,36,rgbOf(c),.5);
 if(o.hidden){Look.cloth(ctx,o.x,o.y-12);ctx.font=scf(17);ctx.textAlign='center';ctx.fillStyle='#f0e4ff';ctx.fillText('?',o.x,o.y-10)}else Icons.put(ctx,o.it.n,o.x,y);
 Look.twinkle(ctx,o.x+13,y-9,now+o.x);if(label&&dist(o,P)<110)LABELS.push([o.x,o.y-68,o.hidden?'Unknown relic':o.it.n,o.hidden?'A blessing or a curse':o.it.d,!o.hidden&&o.it.t])}
function drawLabels(){const c=ctx;for(const [x0,y,a,b,hot] of LABELS){c.font=scf(17);let w=c.measureText(a).width;if(b){c.font=sans(13.5);w=Math.max(w,c.measureText(b).width)}w+=26;const x=lim(x0,T+w/2-14,W-T-w/2+14);
  Look.fill(c,x-w/2,y-19,w,b?42:26,8,'rgba(14,8,18,.88)');Look.box(c,x-w/2,y-19,w,b?42:26,8);c.strokeStyle='rgba(255,190,110,.32)';c.lineWidth=1.2;c.stroke();c.textAlign='center';c.font=scf(17);c.fillStyle='#ffe9c4';c.fillText(a,x,y-1);if(b){c.font=sans(13.5);c.fillStyle=hot?'#ffb870':'#d9c9bd';c.fillText(b,x,y+15)}}LABELS.length=0}
// what something costs: a small plate with an ember or a drop of wax
function priceTag(x,y,t,ok,ico){const c=ctx;c.font=scf(16);const w=c.measureText(t).width+32;Look.fill(c,x-w/2,y-11,w,22,7,'rgba(14,8,18,.9)');Look.box(c,x-w/2,y-11,w,22,7);c.strokeStyle=ok?'#d0923c':'#574459';c.lineWidth=1.3;c.stroke();ico(x-w/2+12.5,y);c.font=scf(16);c.textAlign='left';c.fillStyle=ok?'#ffe9c4':'#a08f9c';c.fillText(t,x-w/2+23,y+5.4)}
function drawMoths(){if(!P.moths)return;for(let i=0;i<P.moths;i++){const a=(P.mothA||0)+i*Math.PI,x=P.x+Math.cos(a)*34,y=P.y-6+Math.sin(a)*34,f=Math.abs(Math.sin(now*28+i));
 ctx.fillStyle='rgba(240,228,200,.9)';ctx.beginPath();ctx.ellipse(x-4,y,5,2+3*f,0.4,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(x+4,y,5,2+3*f,-0.4,0,7);ctx.fill();
 ctx.fillStyle='#8a7a5a';ctx.beginPath();ctx.ellipse(x,y,2,4.5,0,0,7);ctx.fill();circ(x-1,y-3,0.9,'#1a1020');circ(x+1,y-3,0.9,'#1a1020')}}
/* Build 49: the Wax Altar and the shop stall. What does not move is painted once and kept (Look.sprite); only flames, eyes and breathing move */
function drawAltar(){const x=CX,y=CY+26,F=Look.fill;
 Look.put(ctx,Look.sprite('altar',140,100,c=>{Look.oval(c,0,30,66,13,'rgba(0,0,0,.45)');F(c,-54,20,108,12,3,'#1b1218');F(c,-52,21,104,9,2.4,'#5b4b59');F(c,-46,-8,92,30,3,'#1b1218');F(c,-44,-6,88,27,2.4,'#463845');F(c,-44,-6,24,27,2.4,'#5e4e5c');F(c,22,-6,22,27,2.4,'#352a35');
  c.strokeStyle='rgba(226,150,70,.75)';c.lineWidth=1.8;c.beginPath();c.arc(0,8,8,0,7);c.stroke();for(let i=0;i<8;i++){const a=i/8*6.283;c.beginPath();c.moveTo(Math.cos(a)*10,8+Math.sin(a)*10);c.lineTo(Math.cos(a)*13.4,8+Math.sin(a)*13.4);c.stroke()}
  F(c,-54,-17,108,12,4,'#1b1218');F(c,-52,-15.4,104,8.6,3,'#8a7788');F(c,-52,-15.4,104,3.4,1.7,'#b3a0b0');for(const [d,h] of [[-44,20],[-34,11],[-25,26],[-14,8],[18,10],[27,22],[36,13],[45,18]])F(c,d-4,-13,8,h,4,'#efe2c6');F(c,-50,-16.4,42,5,2.4,'#fff6e0');F(c,14,-16.4,36,5,2.4,'#fff6e0');
  for(const [d,h] of ALTARC){F(c,d-5.2,-15-h,10.4,h+2,3,'#1b1218');F(c,d-3.8,-13.8-h,7.6,h+1,2.2,'#c4343e');F(c,d-3.8,-13.8-h,2.6,h+1,1.3,'#ea6a70')}}),x,y);
 for(const [d,h,k] of ALTARC)Look.flame(ctx,x+d,y-20-h,k,now*1.1+d);
 for(const w of cur.shop){drawItem(w,true,true);priceTag(w.x,w.y+58,w.price+' wax',P.hp>w.price,(x,y)=>waxPick(x,y,true,.62))}}
const ALTARC=[[-44,24,.72],[-33,14,.5],[44,22,.72],[34,30,.6]]; // its red candles: place, height, flame
/* The stall is always on the left, never in the middle, so it hides no door and tells nothing about a secret one.
   It is only a picture: nothing in the room stops the candle that did not stop it before */
function drawStall(){const x=CX-156,y=T+30,b=Math.sin(now*1.8)*1.2,F=Look.fill,O='#1b1016';
 Look.put(ctx,Look.sprite('merchant',76,130,c=>{const M=(f,p)=>{c.fillStyle=f;c.beginPath();p();c.fill()};
  F(c,-31,-37,62,56,12,O);F(c,-28.6,-34.6,57.2,52,10,'#6a452c');F(c,-28.6,-34.6,57.2,9,4.5,'#8a5f3e'); // the pack, full of candles
  for(const [d,h] of [[-22,13],[-14,19],[14,17],[22,12]]){F(c,d-4,-35-h,8,h+5,2.6,O);F(c,d-2.7,-33.8-h,5.4,h+3,1.8,d<0?'#efe2c6':'#d8c49c');c.strokeStyle=O;c.lineWidth=1.5;c.beginPath();c.moveTo(d,-34-h);c.lineTo(d+.8,-37.6-h);c.stroke()}
  M('#150b1c',()=>{c.moveTo(-28,26);c.bezierCurveTo(-30,-4,-20,-34,0,-38);c.bezierCurveTo(20,-34,30,-4,28,26)});M('#4b3566',()=>{c.moveTo(-25.6,26);c.bezierCurveTo(-27,-3,-18,-31,0,-35.4);c.bezierCurveTo(18,-31,27,-3,25.6,26)});M('#372549',()=>{c.moveTo(4,-35);c.bezierCurveTo(20,-30,27,-3,25.6,26);c.lineTo(10,26);c.bezierCurveTo(17,4,16,-18,4,-35)});
  Look.oval(c,0,-13,14.4,13.4,'#150b1c');Look.oval(c,0,-12,12,11.2,'#07030a');c.strokeStyle='#ffb12e';c.lineWidth=2;c.beginPath();c.moveTo(-7,3);c.quadraticCurveTo(0,7.4,7,3);c.stroke();Look.oval(c,0,6,2.6,2.6,'#ffd36a')}),x,y+b);
 const open=now%4.2<.14?.15:1;for(const s of[-1,1]){Look.glow(ctx,x+s*4.8,y-12.6+b,8,'255,177,46',.65);Look.oval(ctx,x+s*4.8,y-12.6+b,2.5,3*open,'#ffc65a')}
 Look.put(ctx,Look.sprite('stall',180,120,c=>{Look.oval(c,0,49,82,8,'rgba(0,0,0,.45)');for(const s of[-1,1]){F(c,s*70-4,-32,8,80,2,'#3c2415');F(c,s*70-2.6,-31,2.6,78,1,'#8a5c36')}
  F(c,-76,14,152,34,4,O);F(c,-74,24,148,22,3,'#5c3a21');for(let i=0;i<7;i++)F(c,-73+i*21,25,19.4,20,1.6,i&1?'#684327':'#73492b');F(c,-78,12,156,13,4,O);F(c,-76.4,13.4,152.8,9,3,'#a3703f');F(c,-76.4,13.4,152.8,3,1.5,'#c98f56');
  for(let i=0;i<9;i++){const a=-70+i*15.55;c.fillStyle=i&1?'#e9d8b6':'#a52d3a';c.beginPath();c.moveTo(a,22);c.lineTo(a+15.55,22);c.lineTo(a+15.55,30);c.quadraticCurveTo(a+7.8,38,a,30);c.fill()}
  for(const s of[-1,1]){F(c,s*14-4.6,9,9.2,7,3.4,'#150b1c');F(c,s*14-3.2,10,6.4,4.6,2.2,'#8a6aa8');F(c,s*70-7.6,-36,15.2,20,3,O);F(c,s*70-5,-32.4,10,13,2,'#ffc94f');for(const v of[-37.4,-18.6])F(c,s*70-8.6,v,17.2,4.4,1.6,'#6b7585')}
  for(const [d,h] of [[-56,11],[-47,7],[44,8],[54,12]])F(c,d-3.4,13-h,6.8,h+1,2,'#efe2c6')}),x,y);
 for(const [d,h] of [[-56,11],[54,12]])Look.flame(ctx,x+d,y+9-h,.46,now+d);
 for(const s of[-1,1]){Look.glow(ctx,x+s*70,y-26,44,'255,190,80',.42);Look.flame(ctx,x+s*70,y-24,.4,now+s)}}
function drawShop(){drawStall();
 for(const w of cur.shop){if(w.k==='item')drawItem(w,true);else{Look.stand(ctx,w.x,w.y);if(w.k==='heart'||w.k==='half')waxPick(w.x,w.y-15+Math.sin(now*3+w.x)*2,w.k==='heart',1.5)}
  priceTag(w.x,w.y+37,w.price,P.coins>=w.price,(x,y)=>coin(x,y,.8))}}
function drawTrap(){Look.hatch(ctx,CX,CY,cur.trap.armed&&cur.trap.t<=0,now)}
let lean=0;
function flameCol(){const f=Ach.flame(flameId);if(f.id!=='rainbow')return f;const h=(now*90)%360;return {o:`hsl(${h},95%,58%)`,i:`hsl(${(h+50)%360},100%,86%)`}}
let doused=false; // the flame of the hero in the room is out for a moment (a flicker). Heroes in menus and big pictures always burn
function drawBody(k,x,y,ax,ay){const FC=flameCol();
 const eyes=(oy,sp=4)=>{const ex=ax*2.5,ey=ay*2;circ(x-sp+ex,y+oy+ey,2.4,'#2a1520');circ(x+sp+ex,y+oy+ey,2.4,'#2a1520')};
 const flame=(fx,fy,s=1)=>doused?Foes.smoulder(ctx,fx,fy+6*s,now):Look.flame(ctx,fx,fy+2.7*s,.86*s,now,FC.o,FC.i,lean*.9+Math.sin(now*5)*.08);
 const wick=(wy,h=4)=>{ctx.strokeStyle='#3a2a20';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,wy);ctx.lineTo(x,wy-h);ctx.stroke()};
 if(k==='tallow'){ctx.fillStyle='#c8463a';rr(x-13,y-8,26,23,6);ctx.fill();ctx.fillStyle='#a8342a';rr(x+5,y-8,6,13,3);ctx.fill();ctx.fillStyle='#e8826f';ctx.fillRect(x-10,y-5,3,14);
  ctx.strokeStyle='#2a1520';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-9,y-3);ctx.lineTo(x-2,y);ctx.moveTo(x+9,y-3);ctx.lineTo(x+2,y);ctx.stroke();eyes(3,4.5);wick(y-8);flame(x,y-22,1.3)}
 else if(k==='match'){ctx.fillStyle='#e2c08a';rr(x-4,y-2,8,18,2);ctx.fill();ctx.fillStyle='#c9a46a';ctx.fillRect(x+1,y-2,3,18);
  ctx.fillStyle='#c22d2d';ctx.beginPath();ctx.ellipse(x,y-7,8,8.5,0,0,7);ctx.fill();ctx.fillStyle='#e85a4a';ctx.beginPath();ctx.ellipse(x-3,y-10,3,2.5,0,0,7);ctx.fill();eyes(-6,3.4);flame(x,y-22,0.9)}
 else if(k==='lantern'){ctx.strokeStyle='#4a4450';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y-12,6,Math.PI,0);ctx.stroke();
  ctx.fillStyle='#3a3440';rr(x-12,y-11,24,27,4);ctx.fill();ctx.fillStyle=doused?'#3b2d38':'rgba(255,205,110,.9)';rr(x-8,y-7,16,18,3);ctx.fill();flame(x,y-1,0.55);
  ctx.fillStyle='#5a5462';ctx.fillRect(x-13,y-12,26,4);ctx.fillRect(x-13,y+13,26,4);eyes(7,4)}
 else if(k==='tealight'){ctx.fillStyle='#9aa3ad';rr(x-12,y,24,12,3);ctx.fill();ctx.fillStyle='#c9d1d9';ctx.fillRect(x-12,y,24,3);ctx.fillStyle='#f3ead8';ctx.beginPath();ctx.ellipse(x,y+1,10,3.5,0,0,7);ctx.fill();eyes(7,4);wick(y+1);flame(x,y-11,0.8)}
 else{ctx.fillStyle='#f3e6cc';rr(x-10,y-8,20,22,5);ctx.fill();ctx.fillStyle='#dcc8a4';rr(x+3,y-8,5,12,2.5);ctx.fill();ctx.fillStyle='#fffaf0';ctx.fillRect(x-7,y-5,3,13);eyes(2,4);wick(y-8);flame(x,y-19,1)}}
const PSC=1.2; // heroes are drawn 20% bigger; the hit circle (P.r) stays the same
function drawPlayer(){const x=P.x,y=P.y;shadow(x,y+14,P.r*PSC);if(P.inv>Math.max(0,flk.out-FLICK.out+FLICK.safe+.03)&&Math.floor(P.inv*14)%2)return; // a flicker protects too, but does not blink: the flame that went out says it
 const out=flk.out>0,wax=lim(P.hp/P.maxHp,0,1),melts=P.char==='candle';if(!out)Look.glow(ctx,x,y-20+(melts?14*(1-wax)*PSC:0),62,'255,180,75',.5);
 lean=0;for(const d in cur.hid){const C=DOORC[d],dx=C.x-x,dy=C.y-y,dd=Math.hypot(dx,dy);if(dd<230){const k=(1-dd/230)*1.1;lean+=dx/dd*k+Math.abs(dy/dd)*k*0.6*Math.sin(now*14)}}lean=lim(lean,-1,1);
 const fy=P.fly?-9+Math.sin(now*4)*2:0;if(P.fly&&Math.random()<0.25)parts.push({x:x+rnd(-8,8),y:y+10,vx:rnd(-8,8),vy:-12,l:0.6,ml:0.6,c:'rgba(210,200,220,.6)',s:3});
 ctx.save();ctx.translate(x,y+14+fy);ctx.scale(PSC,PSC);
 if(melts){const F=flameCol();ctx.translate(0,-14);Foes.candle(ctx,now,{wax,out,ax:P.ax,ay:P.ay,o:F.o,i:F.i,lean:lean*.9+Math.sin(now*5)*.08})} // Build 52: its picture melts with its wax
 else{ctx.translate(-x,-(y+14));doused=out;try{drawBody(P.char,x,y,P.ax,P.ay)}finally{doused=false}}ctx.restore();lean=0;
 // the ring of the flicker: it fills under the hero, shines for a moment when it is full, and is gone
 if(!out&&(flk.cd>0||flk.lit>0)){const k=1-flk.cd/FLICK.cool,a=flk.cd>0?.6:flk.lit/.4;ctx.lineCap='round';ctx.lineWidth=2.2;ctx.strokeStyle='rgba(12,6,18,.6)';ctx.beginPath();ctx.arc(x,y+25,6,0,7);ctx.stroke();
  ctx.strokeStyle=`rgba(217,207,232,${a})`;ctx.beginPath();ctx.arc(x,y+25,6,-Math.PI/2,-Math.PI/2+k*Math.PI*2);ctx.stroke()}}
function drawSlash(){const S=P.slash;if(!S)return;const k=S.l/0.16,cy=P.y-4;ctx.globalAlpha=k;ctx.fillStyle='rgba(255,190,90,.3)';ctx.beginPath();ctx.moveTo(P.x,cy);ctx.arc(P.x,cy,S.reach,S.a-S.arc,S.a+S.arc);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#ffe7a0';ctx.lineWidth=4*k+1;ctx.beginPath();ctx.arc(P.x,cy,S.reach,S.a-S.arc,S.a+S.arc);ctx.stroke();ctx.globalAlpha=1}
/* Build 48: a hit turns the whole body white, not a disc on top of it: the enemy is painted again on a small canvas, without its shadow, and tinted */
const fc=document.createElement('canvas');
const reach=(e,m)=>Math.max(e.r*2.1+m,e.type==='boss'&&Bosses.R[e.kind]?Bosses.reach(e.kind)*e.r/Bosses.R[e.kind]+4:0); // how far from its middle an enemy paints
function drawEnemy(e){if(e.kind==='devourer')return;paintEnemy(e);blink(e)} // the Hollow Wick is painted once, above the darkness: see drawDark()
function blink(e){if(!(e.flash>0)||e.wake>0)return;const R=reach(e,34),k=Look.k,n=Math.ceil(2*R*k);if(fc.width<n)fc.width=fc.height=n;const g=fc.getContext('2d'),old=ctx;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,fc.width,fc.height);g.setTransform(k,0,0,k,(R-e.x)*k,(R-e.y)*k);
 ctx=g;noShadow=true;try{paintEnemy(e)}finally{ctx=old;noShadow=false}g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='#fff6e2';g.fillRect(0,0,n,n);ctx.globalAlpha=e.type==='boss'?.36:.78;ctx.drawImage(fc,0,0,n,n,e.x-R,e.y-R,n/k,n/k);ctx.globalAlpha=1}
/* Build 52: the ten small enemies are painted by js/foes.js. Here is only what they are doing: where they look, and whether they are about to strike */
function foeAim(e){if(e.look!==undefined)return e.look;if(e.type==='charger'&&e.ch>0)return Math.atan2(e.vy,e.vx);if(e.face)return e.face<0?Math.PI:0;
 let q=P;if(e.type==='snuffer'){let m=1e9;for(const o of cur.sconces)if(o.lit){const d=Math.hypot(o.x-e.x,o.y-e.y);if(d<m){m=d;q=o}}} // its pole points at the nearest burning torch
 return Math.atan2(q.y-e.y,q.x-e.x)}
const foeMad=e=>{switch(e.type){case 'skull':case 'eye':return lim(1-e.st/.5,0,1);case 'mimic':return e.opn>1?0:1;case 'draft':return e.blow>0?1:0;case 'squib':return e.lit>0?1:0;
 case 'toad':return e.air>0?Math.sin(lim(1-e.air/.56,0,1)*Math.PI):0;case 'gulper':return e.full>0?1:Math.min(1,e.fed/6)*.6;default:return e.ch>0?1:0}};
function drawFoe(e){const k=e.r/Foes.R[e.type];ctx.save();if(e.type==='ghost'&&e.app>0)ctx.globalAlpha*=.25+.6*(1-e.app/.7);
 ctx.translate(e.x+(e.opn>1?Math.sin(now*60)*1.6:0),e.y);ctx.scale(k,k); // a Mimic shakes before it opens
 Foes.draw(ctx,e.type,e.t,{a:foeAim(e),mad:foeMad(e),lit:e.type!=='ghost'||lightAt(e.x,e.y),small:!!e.small,got:e.got,shut:!!e.shut,flat:noShadow});ctx.restore();
 if(e.dz>0&&!noShadow)Foes.stars(ctx,e.x,e.y-e.r-13,now,Math.min(1,e.dz*3))}
// Build 53, on the floor under everyone: rat holes, fires, and the threads of a Black Taper
function drawTraces(){for(const h of holes)if(h.a!==null)Foes.hole(ctx,h.a===Math.PI?h.x:h.x<CX?T-1:W-T+1,h.a===Math.PI?H-T+1:h.y,h.a);
 for(const f of fires)Foes.blaze(ctx,f.x,f.y,f.r,Math.min(1,f.t*2),now);
 drawThreads(true)}
// a thread to someone in the light lies on the floor, one to someone in the dark is drawn over the darkness, or it would be lost
function drawThreads(lit){for(const e of cur.en)if(e.type==='taper'&&!e.dead&&!(e.wake>0))for(const o of cur.en)if(o.shield>0&&lightAt(o.x,o.y)===lit)Foes.thread(ctx,e.x,e.y,o.x,o.y,o.r)}
function paintEnemy(e){const x=e.x,y=e.y,t=e.t;const fire=()=>{const fl=Math.sin(now*24+x)*2;ctx.fillStyle='rgba(255,120,30,.85)';ctx.beginPath();ctx.ellipse(x,y-e.r-5,4,7+fl,0,0,7);ctx.fill();ctx.fillStyle='#ffe38a';ctx.beginPath();ctx.ellipse(x,y-e.r-3,2,3.5,0,0,7);ctx.fill()};if(e.burn>0&&e.type==='boss')fire();if(e.champ){const g=ctx.createRadialGradient(x,y,2,x,y,e.r+16);g.addColorStop(0,'rgba(255,60,60,.55)');g.addColorStop(1,'rgba(255,60,60,0)');ctx.fillStyle=g;ctx.fillRect(x-e.r-16,y-e.r-16,2*e.r+32,2*e.r+32)}ctx.globalAlpha=e.wake>0?0.35+0.65*(1-e.wake/0.9):1;
 if(e.type==='boss')drawBoss(e);else{drawFoe(e);if(e.burn>0)fire()} // on their heads: some are taller than their fire
 ctx.globalAlpha=1}
function drawSconce(q){Look.torch(ctx,q.x,q.y,q.lit,now);if(q.lit&&Math.random()<0.08*frameK)parts.push({x:q.x+rnd(-3,3),y:q.y-26,vx:rnd(-10,10),vy:rnd(-50,-25),l:0.6,ml:0.6,c:'#ffb12e',s:1.6})}
/* Build 48: fire is warm on the stones. The lights are gathered on a small canvas (a quarter of the size, they are soft anyway) and go on
   the picture in one step, over the darkness, under the eyes and the shots: 'overlay' many times a frame is slow on phones */
const wl=document.createElement('canvas'),wx=wl.getContext('2d');
function warmLight(){const A=Look.area(CB.n),w=Math.ceil(MW/4),h=Math.ceil(MH/4),g=(x,y,r,a)=>{x0=Math.min(x0,x-r);y0=Math.min(y0,y-r);x1=Math.max(x1,x+r);y1=Math.max(y1,y+r);Look.glow(wx,x,y,r,A.warm,a*A.k)};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; // only the part with light in it goes on the picture
 if(wl.width!==w||wl.height!==h){wl.width=w;wl.height=h}
 wx.setTransform(1,0,0,1,0,0);wx.clearRect(0,0,w,h);wx.setTransform(.25,0,0,.25,-MX/4,-MY/4);g(P.x,P.y-12,Math.min(330,lightR()*1.02),.76);for(const q of cur.sconces)if(q.lit)g(q.x,q.y+4,210,.54);for(const b of glows)g(b.x,b.y,150,.6);for(const l of cur.lava)g(l.x+T/2,l.y+T/2,70,.5);
 x0=lim(Math.floor((x0-MX)/4)-1,0,w);y0=lim(Math.floor((y0-MY)/4)-1,0,h);x1=lim(Math.ceil((x1-MX)/4)+1,0,w);y1=lim(Math.ceil((y1-MY)/4)+1,0,h);if(x1<=x0||y1<=y0)return;
 ctx.globalCompositeOperation='overlay';ctx.drawImage(wl,x0,y0,x1-x0,y1-y0,MX+x0*4,MY+y0*4,(x1-x0)*4,(y1-y0)*4);ctx.globalCompositeOperation='source-over'}
const GLINT={gloom:'#ffffff',wisp:'#bff2ff',ghost:'#e8ddff',snuffer:'#ffd34a',rat:'#ffce7a',draft:'#bff5e4',glass:'#9fe4ff',mirror:'#8fbcff',toad:'#ffa04a',taper:'#b78aff',gulper:'#ffb12e',squib:'#ffd27a'}; // their eyes in the dark
const lc=document.createElement('canvas'),lx=lc.getContext('2d');
const lightR=()=>(70+(P.emberHeart&&P.hp<=2?10:Math.min(P.hp,10))*24)*(P.light||1)*(flk.out>0?FLICK.dim:1)*(1+0.03*Math.sin(now*9));
/* Build 48: the darkness is painted at half the size of the canvas. It has only soft edges, so it looks the same and costs a quarter */
function drawDark(){const dw=Math.ceil(cv.width/2),dh=Math.ceil(cv.height/2);if(lc.width!==dw||lc.height!==dh){lc.width=dw;lc.height=dh}
 const L=lx;L.setTransform(1,0,0,1,0,0);L.globalCompositeOperation='source-over';L.clearRect(0,0,lc.width,lc.height);L.setTransform(dpr*S/2,0,0,dpr*S/2,dpr*OX/2,dpr*OY/2);
 let a=NIGHT[CB.n]||0.9;if(cur.sconces.length&&cur.sconces.every(q=>q.lit))a*=0.5;
 L.fillStyle=`rgba(${CB.dark},${a})`;L.fillRect(MX,MY,MW,MH);
 L.globalCompositeOperation='destination-out';
 const hole=(x,y,r,k=1)=>{if(r<=1)return;const g=L.createRadialGradient(x,y,r*0.15,x,y,r);g.addColorStop(0,`rgba(0,0,0,${k})`);g.addColorStop(0.6,`rgba(0,0,0,${k*0.6})`);g.addColorStop(1,'rgba(0,0,0,0)');L.fillStyle=g;L.fillRect(x-r,y-r,2*r,2*r)};
 hole(P.x,P.y-12,lightR());
 for(const e of cur.en)if(e.type==='boss'&&!e.dead&&e.kind!=='devourer')hole(e.x,e.y,e.r+46,0.5);
 if(P.moths)for(let i=0;i<P.moths;i++){const a=(P.mothA||0)+i*Math.PI;hole(P.x+Math.cos(a)*34,P.y-6+Math.sin(a)*34,30,0.6)}
 for(const q of cur.sconces)if(q.lit)hole(q.x,q.y+12,200+Math.sin(now*7+q.x)*6,0.95);
 if(firstDark())for(const q of cur.sconces)if(!q.lit)hole(q.x,q.y-4,52,0.85); // the smouldering wicks can just be seen, so they can be found
 let n=0;for(const b of tears){if(n++>30)break;hole(b.x,b.y,34,0.8)}
 for(const l of cur.lava)hole(l.x+T/2,l.y+T/2,55,0.65);
 for(const o of cur.items)hole(o.x,o.y-10,55,0.7);
 for(const h of cur.pick)if(h.k.startsWith('key'))hole(h.x,h.y,36,0.7);
 for(const b of booms)hole(b.x,b.y,220*(b.l/0.35),1);
 for(const g of glows)hole(g.x,g.y-4,(150+Math.sin(now*23+g.x)*8)*Math.min(1,g.t/0.6),0.9);
 for(const b of cur.bombs)hole(b.x,b.y,70,0.8);
 if(cur.trap)hole(CX,CY,60,0.6);if(cur.type==='shop')hole(CX,T+44,90,0.8);if(cur.type==='altar')hole(CX,CY,130,0.85);
 for(const e of cur.en){if(e.type==='wisp')hole(e.x,e.y,30,0.4);else if(e.kind==='molten')hole(e.x,e.y,170,0.9);else if(e.type==='mirror'||e.type==='gulper'||e.lit>0)hole(e.x,e.y,44,0.6)}
 for(const f of fires)hole(f.x,f.y,54,0.7*Math.min(1,f.t*2));
 if(CB.deco==='crystal')for(const k of cur.rocks)if(!k.wall)hole(k.x+T/2,k.y+T/2,30,0.16);
 L.globalCompositeOperation='source-over';
 const blob=(x,y,r,k)=>{const g=L.createRadialGradient(x,y,r*0.2,x,y,r);g.addColorStop(0,`rgba(${CB.dark},${k})`);g.addColorStop(1,`rgba(${CB.dark},0)`);L.fillStyle=g;L.fillRect(x-r,y-r,2*r,2*r)};
 for(const e of cur.en){if(e.type==='gloom'&&!(e.wake>0))blob(e.x,e.y,120,0.8);else if(e.kind==='devourer')blob(e.x,e.y,230,0.75);else if(e.kind==='moth')blob(e.x,e.y,150,0.45)}
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(lc,0,0,lc.width*2,lc.height*2);ctx.restore();warmLight();
 // what still shows in the dark: eye glints, the final boss, enemy shots
 const LR=lightR();
 for(const e of cur.en){if(e.wake>0||e.kind==='devourer'||e.shut||e.opn>1)continue;const dd=Math.hypot(e.x-P.x,e.y-P.y),k=lim((dd-LR*0.55)/(LR*0.5),0,1);if(k<=0||lightAt(e.x,e.y))continue;
  ctx.globalAlpha=k*(e.app>0?0.2:0.85);const c=GLINT[e.type]||'#ff4d6d';
  if(e.kind==='warden'){const m=e.r/38*1.06;for(const i of[-1,1])circ(e.x+i*12*m,e.y-4.4*m,3.6*m,e.wind>0||e.ch>0?'#ff4330':'#ffb12e')} // in his own eyes
  else if(Bosses.R[e.kind]){const m=e.r/Bosses.R[e.kind];for(const [x,y,r] of Bosses.eyes(e.kind,e.t,e.eo||0))circ(e.x+x*m,e.y+y*m,r*m,c)}
  else{const m=e.r/Foes.R[e.type];for(const [x,y,r] of Foes.eyes(e.type,e.t,foeAim(e)))circ(e.x+x*m,e.y+y*m,Math.max(1.4,r*m),c)}ctx.globalAlpha=1}
 drawEngraving();
 for(const e of cur.en)if(e.kind==='devourer'){drawBoss(e);blink(e);if(Math.abs(P.x-e.x)<100&&P.y>e.y-110&&P.y<e.y+80)drawPlayer()} // above the darkness, and so is its white blink. Its cloak is wider than what hurts: the candle is painted again on top, never hidden
 for(const h of cur.pick){const p=0.5+0.5*Math.sin(now*3+h.x*0.1),wax=h.k==='heart'||h.k==='half';ctx.globalAlpha=0.35+0.35*p;circ(h.x,h.y+(wax?4:0),wax?3:2.4,wax?'#fff2d8':'#ff9a3e');ctx.globalAlpha=0.12+0.1*p;circ(h.x,h.y+(wax?4:0),9,wax?'#fff2d8':'#ff9a3e');ctx.globalAlpha=1}
 for(const c of cur.chests)if(!c.open){ctx.globalAlpha=0.3+0.2*Math.sin(now*2+c.x);circ(c.x,c.y-6,2.5,c.kind==='brown'?'#d9b25a':'#ff5a5a');ctx.globalAlpha=1}
 for(const d in cur.hid){ctx.globalAlpha=0.35+0.15*Math.sin(now*2);drawCrack(DOORC[d],'#d8b08a',1.4);ctx.globalAlpha=1}
 for(const k of cur.rocks)if(k.m){ctx.globalAlpha=0.45+0.35*Math.sin(now*3+k.x);circ(k.x+22,k.y+24,1.8,'#ffd36a');circ(k.x+32,k.y+16,1.4,'#ffd36a');ctx.globalAlpha=1}
 for(const k of cur.spikes)if(spikeState(k)===1&&spikeVis(k)>0.05){ctx.globalAlpha=0.6*spikeVis(k);ctx.strokeStyle='#ff6a3a';ctx.lineWidth=1.5;ctx.strokeRect(k.x+6,k.y+6,T-12,T-12);ctx.globalAlpha=1}
 for(const b of cur.bombs){const R=P.blast?125:90;ctx.setLineDash([6,7]);ctx.strokeStyle=`rgba(255,236,180,${b.fly>0?0:0.2+0.3*(1-b.t)})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,R,0,7);ctx.stroke();ctx.setLineDash([])}
 for(const b of eb)glowDot(b.x,b.y,b.r,b.c||'#d59bff',b.c?b.c+'4d':'rgba(160,80,255,.3)')}
/* charge warnings are drawn above the darkness: a warning you cannot see is not a warning */
function drawTele(){if(P.nightEyes)for(const e of cur.en){if(e.dead||e.wake>0||lightAt(e.x,e.y))continue;ctx.strokeStyle='rgba(190,170,255,.45)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(e.x,e.y,e.r+3,0,7);ctx.stroke()}
 for(const e of cur.en){if(e.dead||e.wake>0)continue;if(e.blow>0||e.aim){ctx.save();ctx.translate(e.x,e.y);Foes.wind(ctx,e.ba,e.blow>0,now);ctx.restore()}
  if(e.lit>0){ctx.strokeStyle=`rgba(255,110,50,${.35+.3*Math.sin(now*30)})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,60,0,7);ctx.stroke()}} // the wind of a Draft, and how far a lit Squib reaches
 ctx.globalAlpha=.7;drawThreads(false);ctx.globalAlpha=1;
 for(const e of cur.en){if(e.type!=='boss'||e.dead)continue;if(e.wind>0){const a=Math.atan2(P.y-e.y,P.x-e.x),len=Math.min(260,Math.hypot(P.x-e.x,P.y-e.y)+30),pu=0.35+0.3*Math.sin(now*24);
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(a);ctx.fillStyle=`rgba(255,70,60,${pu*0.45})`;ctx.fillRect(e.r*0.6,-e.r*0.55,len-e.r*0.6,e.r*1.1);
  ctx.fillStyle=`rgba(255,120,90,${pu+0.2})`;ctx.beginPath();ctx.moveTo(len+14,0);ctx.lineTo(len-8,-16);ctx.lineTo(len-8,16);ctx.closePath();ctx.fill();ctx.restore()}}}
/* Build 49: the Warden, a stone head with two loose fists. Three faces, each painted once and kept: 'calm' (amber eyes),
   'mad' (red eyes, a burning mouth, fists up and shaking: he is about to charge, or charging) and 'dazed' (dark eyes, head to one side, fists on the floor) */
const wardenPic=look=>Look.sprite('warden'+look,120,130,c=>{const O='#17101b',mad=look==='mad',dazed=look==='dazed',ec=mad?'#ff4330':'#ffb12e',P=(p,f)=>{c.fillStyle=f;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()},F=Look.fill;c.lineJoin='round';
 const B=[[-33,-18],[-24,-35],[-6,-41],[14,-39],[27,-32],[35,-16],[36,16],[27,33],[-26,34],[-36,17]];P(B,mad?'#7a5058':'#655c71');c.globalCompositeOperation='destination-over';c.strokeStyle=O;c.lineWidth=5.5;c.stroke();c.globalCompositeOperation='source-over';
 P([[-33,-18],[-24,-35],[-6,-41],[14,-39],[27,-32],[20,-26],[-16,-28],[-26,-14]],mad?'#b08a94':'#9a90a7');P([[35,-16],[36,16],[27,33],[10,34],[22,14],[24,-14],[27,-32]],mad?'#57343c':'#463e52');P([[-33,-18],[-26,-14],[-28,14],[-20,34],[-26,34],[-36,17]],mad?'#93656e':'#7d738a');
 F(c,-24,-14,48,16,6,O);if(!dazed){const g=c.createRadialGradient(0,-5,3,0,-5,38);g.addColorStop(0,ec+(mad?'aa':'77'));g.addColorStop(1,ec+'00');c.fillStyle=g;c.beginPath();c.arc(0,-5,38,0,7);c.fill()}
 for(const s of[-1,1]){if(dazed){c.strokeStyle='#8d8299';c.lineWidth=2.6;c.lineCap='round';c.beginPath();c.moveTo(s*8,-7);c.lineTo(s*17,-1);c.moveTo(s*17,-7);c.lineTo(s*8,-1);c.stroke()}
  else{P([[s*4.6,-1.6],[s*19.6,-2.2],[s*20,-8.6],[s*6,-5.8]],ec);Look.oval(c,s*12,-4.4,3.4,1.7,'#fff6d0',-s*.1)}}
 P([[-31,-22],[-22,-26],[22,-25],[31,-20],[28,-10],[6,-7.4],[0,-10.4],[-6,-7.4],[-28,-11]],O);P([[-29.4,-21],[-21,-24.4],[21,-23.4],[29.4,-19],[26.6,-11.6],[6,-9.4],[0,-12.6],[-6,-9.4],[-26.6,-12.6]],mad?'#a5747e':'#877c94');P([[-29.4,-21],[-21,-24.4],[21,-23.4],[29.4,-19],[20,-19.6],[-20,-20.4]],mad?'#cfa2a8':'#b3a9bf');
 F(c,-18,9,36,15,4,O);F(c,-15.4,11.4,30.8,10.2,2.4,mad?'#ff6a2a':dazed?'#1d1218':'#3a1d18');for(const x of[-10,-3.4,3.4,10]){c.fillStyle=O;c.fillRect(x-2.2,10,4.4,13);c.fillStyle='#8d95a3';c.fillRect(x-1.2,10.6,2.2,11.8)}
 c.strokeStyle=O;c.lineWidth=2;c.beginPath();c.moveTo(-31,2);c.lineTo(-24,8);c.lineTo(-27,18);c.lineTo(-22,26);c.moveTo(17,-37);c.lineTo(13,-31);c.lineTo(17,-27);c.moveTo(25,20);c.lineTo(30,13);c.stroke();
 for(const [x,y,r] of [[-22,-33,3.6],[-16,-36,3],[-27,-26,3],[-31,-12,2.6],[24,28,3],[18,32,2.6]])Look.oval(c,x,y,r,r,'#6f9a4e');Look.oval(c,-20,-34,1.6,1.6,'#a4cc72');
 for(const [x,h] of [[-3,9],[5,6]]){F(c,x-3.8,-40.4-h,7.6,h+4,2,O);F(c,x-2.5,-39-h,5,h+2,1.4,'#e9dabb');c.strokeStyle=O;c.lineWidth=1.5;c.beginPath();c.moveTo(x,-39-h);c.lineTo(x+.8,-43-h);c.stroke()}}); // people left candles on him: they went out long ago
const wardenFist=mad=>Look.sprite('wardenfist'+mad,40,44,c=>{const F=[[-12,-8],[-4,-14],[8,-12],[13,-2],[11,10],[2,15],[-9,11]],P=(p,f)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(f){c.fillStyle=f;c.fill()}};c.lineJoin='round';
 P(F);c.strokeStyle='#17101b';c.lineWidth=5;c.stroke();P(F,mad?'#74505a':'#5f566b');P([[-12,-8],[-4,-14],[8,-12],[3,-4],[-8,-2]],mad?'#b08a94':'#8d8299');c.lineWidth=1.8;for(const q of[-5,1,7]){c.beginPath();c.moveTo(q,1);c.lineTo(q+.6,11);c.stroke()}});
function drawWarden(e,mad){const k=e.r/38*1.06,t=e.t,dazed=e.stun>0,look=dazed?'dazed':mad?'mad':'calm',shy=e.wind>0?Math.sin(now*55)*1.6:0,bob=dazed?3:Math.sin(t*2.2);shadow(e.x,e.y+38*k,42*k);ctx.save();ctx.translate(e.x+shy*k,e.y+bob);
 for(const s of[-1,1]){const fx=s*49,fy=dazed?27:8+Math.sin(t*2.6+s)*5+(e.wind>0?-17:mad?-8:0);shadow(fx*k,38*k,11*k);ctx.save();ctx.translate(fx*k,fy*k);ctx.scale(s,1);Look.put(ctx,wardenFist(mad),0,0,k);ctx.restore()}
 if(dazed)ctx.rotate(.13+Math.sin(now*3)*.04);Look.put(ctx,wardenPic(look),0,0,k);ctx.restore()}
function drawBoss(e){if(e.stun>0)for(let i=0;i<5;i++){const a=now*3+i*1.2566;glowDot(e.x+Math.cos(a)*(e.r+8),e.y-e.r*0.6+Math.sin(a)*9,3,'#fff2c0','rgba(255,220,140,.4)')}if(e.inv>0){ctx.strokeStyle='rgba(255,236,200,'+(0.25+0.25*Math.sin(now*22))+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,e.r+12,0,7);ctx.stroke()}const x=e.x,y=e.y,t=e.t,mad=e.wind>0||e.ch>0;
 if(e.kind==='warden')drawWarden(e,mad);
 else bossLook(e,mad)}
/* Build 51: the other six are painted by js/bosses.js. Here: when each one shows its anger, all from numbers the fight already has */
function bossLook(e,mad){const K=e.kind,k=e.r/Bosses.R[K];if(K==='wraith'){mad=!!e.mode||!!e.rg;ctx.globalAlpha*=e.app>0?0.15+0.85*(1-e.app/0.8):0.92}else if(K==='molten')mad=e.ph<.6||!!e.rg;
 else if(K==='eclipse'&&!noShadow)e.eo=(e.eo||0)+((e.open?1:0)-(e.eo||0))*(1-Math.pow(0.85,frameK));
 const [dy,rx]=BSHADOW[K];shadow(e.x,e.y+dy*k,rx*k);ctx.save();ctx.translate(e.x,e.y);ctx.scale(k,k);Bosses.draw(ctx,K,e.t,{mad,open:e.eo||0,ph:e.phase||1,flat:noShadow});ctx.restore()}
const BSHADOW={brood:[40,40],wraith:[54,20],molten:[50,32],eclipse:[60,36],moth:[50,44],devourer:[48,62]}; // how far under its middle, and how wide
function glowDot(x,y,r,c,h){circ(x,y,r*2,h);circ(x,y,r,c);circ(x-r*0.3,y-r*0.3,r*0.4,'rgba(255,255,255,.8)')}
// the plate at the top right: the floor, and the map around you
function minimap(){const c=ctx,w=138,h=40,bx=W-w-8,by=5,mx=bx+93,my=by+h/2,X=12.2,Y=7.4;Look.plate(c,bx,by,w,h,10);c.textAlign='left';c.font=scf(12);c.fillStyle='#b6a2b4';c.fillText('Floor',bx+11,by+15);c.font=scf(19);c.fillStyle='#ffe3b0';c.fillText(floorN,bx+11,by+33);const q=c.measureText(floorN).width;c.font=scf(12.5);c.fillStyle='#a593a5';c.fillText('/'+FINAL,bx+12+q,by+33);
 c.fillStyle='rgba(255,230,200,.1)';c.fillRect(bx+49,by+7,1.2,h-14);const MC={boss:'#ff4a5e',item:'#ffc83a',shop:'#6fe39a',secret:'#c98bff',altar:'#ff9a6a'},cell=(x,y,w,h,f)=>Look.fill(c,x-w/2,y-h/2,w,h,1.8,f),seen=r=>r.visited||Object.entries(r.doors).some(([d,n])=>n.visited&&!r.hid[d]),near=r=>Math.abs(r.x-cur.x)<=3&&Math.abs(r.y-cur.y)<=2;
 for(const r of rooms.values())if(r.visited&&near(r))for(const [d,n] of Object.entries(r.doors))if(!r.hid[d]&&near(n)){const [dx,dy]=DIRS[d];c.fillStyle='#6b5a68';c.fillRect(mx+(r.x-cur.x)*X+dx*X/2-(dx?2:1),my+(r.y-cur.y)*Y+dy*Y/2-(dy?2:1),dx?4:2,dy?4:2)}
 for(const r of rooms.values()){if(!near(r)||!seen(r))continue;const x=mx+(r.x-cur.x)*X,y=my+(r.y-cur.y)*Y;if(r===cur)cell(x,y,12.4,8,'rgba(255,190,90,.45)');cell(x,y,10,5.8,r===cur?'#fff2d8':r.visited?'#9c8898':'#4b3d48');if(MC[r.type])circ(x,y,2,MC[r.type])}}
/* Build 48: the readings sit on plates in the corners: wax top left, floor and map top right, embers and flare bottom left, a boss at the bottom.
   In the game view on a phone the flare button itself shows the recharge, so the ring is not drawn twice */
function hud(){const c=ctx,gp=Input.padOn,tch=Input.touchy&&!Input.mouse.on&&!gp,ring=!(tch&&inGV()),y=H-23;drawWaxBar();c.font=scf(19);const nw=c.measureText(P.coins).width,kw=tch?0:gp?34:26;Look.plate(c,8,H-39,nw+42+(ring?32+(kw?kw+4:0):0),32,10);coin(26,y,1.12);c.font=scf(19);c.textAlign='left';c.fillStyle='#ffe9c8';c.fillText(P.coins,39,y+6.4);
 const x=39+nw+27;if(ring){c.fillStyle='rgba(255,230,200,.1)';c.fillRect(x-19,H-32,1.2,18);if(kw)(!gp&&Input.mouse.on)?(c.save(),c.translate(x+17+kw/2,y+.4),c.scale(.78,.78),Look.key(c,0,0,'mouse-right'),c.restore()):Look.key(c,x+17+kw/2,y+1,gp?'RT':'E','700 14px '+SCF,gp?30:22)}drawFlareMeter(x,y,ring);drawFlickBtn();minimap();
 const bs=cur.en.filter(e=>e.type==='boss'),b=bs.length?{hp:bs.reduce((a,e)=>a+Math.max(0,e.hp),0),mhp:cur.bossMax||1}:null;
 if(b){const w=330,x=CX-w/2,y=H-44,bw=w-28,k=lim(b.hp/b.mhp,0,1);Look.plate(c,x,y,w,39,10,.96);c.font=scf(16);c.textAlign='center';c.fillStyle='#ffe3b0';c.fillText(cur.bossName||'',CX,y+16);Look.fill(c,x+14,y+21.4,bw,11,4,'#07040a');
  if(k>0){const g=c.createLinearGradient(0,y+21,0,y+33);g.addColorStop(0,'#ff6a5a');g.addColorStop(.5,'#d32a3c');g.addColorStop(1,'#8a1426');Look.fill(c,x+15,y+22.4,Math.max(6,(bw-2)*k),9,3.4,g);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+19,y+23.8,Math.max(0,(bw-10)*k),1.6)}c.fillStyle='rgba(0,0,0,.45)';for(let i=1;i<4;i++)c.fillRect(x+14+bw*i/4,y+22,1.4,10)}
 if(banner&&banner.l>0&&ov.hidden){const y=T+8;c.globalAlpha=Math.min(1,banner.l*2);let g=c.createLinearGradient(CX-250,0,CX+250,0);g.addColorStop(0,'rgba(10,5,12,0)');g.addColorStop(.25,'rgba(10,5,12,.82)');g.addColorStop(.75,'rgba(10,5,12,.82)');g.addColorStop(1,'rgba(10,5,12,0)');c.fillStyle=g;c.fillRect(CX-250,y,500,58);
  g=c.createLinearGradient(CX-190,0,CX+190,0);g.addColorStop(0,'rgba(255,177,46,0)');g.addColorStop(.5,'rgba(255,177,46,.9)');g.addColorStop(1,'rgba(255,177,46,0)');c.fillStyle=g;c.fillRect(CX-190,y+1,380,1.4);c.fillRect(CX-190,y+56,380,1.4);
  c.textAlign='center';c.fillStyle='#ffc45a';c.font=scf(28);c.fillText(banner.t,CX,y+31);c.fillStyle='#e8d6c0';c.font=sans(14.5);c.fillText(banner.d,CX,y+48);c.globalAlpha=1}}
// mouse aiming: the cursor in game coordinates and the direction from the candle to it
const mDir={x:0,y:1};let aimCls=false,padCls=false;
function mouseAim(){const m=Input.mouse;if(!m.on)return null;const dx=(m.x-OX)/S-P.x,dy=(m.y-OY)/S-(P.y-6),d=Math.hypot(dx,dy);if(d>6){mDir.x=dx/d;mDir.y=dy/d}return mDir}
function drawAim(){const m=Input.mouse;if(!m.on||state!=='play'||adActive)return;const x=(m.x-OX)/S,y=(m.y-OY)/S,r=m.down?5.5:7.5;
 ctx.lineWidth=4;ctx.strokeStyle='rgba(10,5,12,.7)';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();
 ctx.lineWidth=1.8;ctx.strokeStyle='#ffcf6a';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();
 ctx.fillStyle='#ffcf6a';ctx.beginPath();ctx.arc(x,y,1.5,0,7);ctx.fill()}
function draw(){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#07040a';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.setTransform(dpr*S,0,0,dpr*S,dpr*OX,dpr*OY);
 if((OX>0.5||OY>0.5)&&brickPat){ctx.fillStyle=brickPat;ctx.fillRect(MX,MY,MW,MH)}
 if(!cur)return;ctx.drawImage(roomPic(),0,0,W,H);
 ctx.save();if(shake>0)ctx.translate(rnd(-1,1)*shake*12,rnd(-1,1)*shake*12);
 const locked=cur.en.length>0;for(const d in cur.doors)drawDoor(d,cur.doors[d],locked);for(const q of cur.sconces)drawSconce(q);
 for(const l of cur.lava)drawLava(l);for(const k of cur.spikes)drawSpike(k);for(const k of cur.rocks)if(!k.wall)drawRock(k);if(cur.trap)drawTrap();if(cur.type==='shop')drawShop();if(cur.type==='altar')drawAltar();
 for(const c of cur.chests)drawChest(c);for(const h of cur.pick)drawPick(h);{let nb=null,nd=110;for(const o of cur.items){const d=dist(o,P);if(d<nd){nd=d;nb=o}}for(const o of cur.items)drawItem(o,o===nb);
  if(cur.items.some(o=>o.g)){const g=cur.items.find(o=>o.g);LABELS.push([CX,g.y+52,'Choose one'])}}
 for(const b of cur.bombs)drawFlare(b);for(const g of glows)drawGlow(g);
 drawTraces();
 const ents=[...cur.en.map(e=>({y:e.y,f:()=>drawEnemy(e)})),...(state==='title'&&ov.classList.contains('newp')?[]:[{y:P.y,f:drawPlayer}])].sort((a,b)=>a.y-b.y);for(const o of ents)o.f();
 drawSlash();drawMoths();
 for(const b of tears)glowDot(b.x,b.y,b.r,P.homing?'#b8ffd2':'#ffcf5a','rgba(255,160,40,.3)');
 for(const b of booms){const k=1-b.l/0.35,R=b.R||90,g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,30+k*R);const wm=b.warm;g.addColorStop(0,wm?`rgba(255,236,170,${0.95*(1-k)})`:`rgba(255,255,255,${0.95*(1-k)})`);g.addColorStop(0.35,wm?`rgba(255,160,50,${0.6*(1-k)})`:`rgba(255,240,200,${0.6*(1-k)})`);g.addColorStop(1,wm?'rgba(255,110,20,0)':'rgba(255,220,150,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,30+k*R,0,7);ctx.fill();
  ctx.strokeStyle=wm?`rgba(255,180,70,${0.85*(1-k)})`:`rgba(255,250,230,${0.8*(1-k)})`;ctx.lineWidth=3*(1-k)+1;ctx.beginPath();ctx.arc(b.x,b.y,R*(0.35+0.65*k),0,7);ctx.stroke()}
 for(const p of parts){ctx.globalAlpha=Math.max(0,p.l/p.ml);ctx.fillStyle=p.c;ctx.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s)}ctx.globalAlpha=1;
 drawDark();drawLabels();drawTele();
 ctx.restore();if(flashT>0){ctx.fillStyle=`rgba(255,246,225,${flashT/0.16*0.16})`;ctx.fillRect(MX,MY,MW,MH)}if(state!=='title')hud();else LABELS.length=0;if(cur.won>0){const k=1-cur.won/2.8;ctx.fillStyle=`rgba(255,${190+Math.round(k*50)},120,${Math.min(0.95,k*1.1)})`;ctx.fillRect(MX,MY,MW,MH)}if(fade>0){ctx.fillStyle=`rgba(5,2,8,${Math.min(1,fade)})`;ctx.fillRect(MX,MY,MW,MH)}
 drawAim();
 if(inGV()&&Input.touchy&&ov.hidden){const FS=Input.floating,FR=Input.FR;ctx.setTransform(dpr,0,0,dpr,0,0);
  for(const k of['L','R']){const f=FS[k],ox=f?f.ox:(k==='L'?95:VW-95),oy=f?f.oy:VH-95;
   ctx.globalAlpha=f?0.32:0.12;circ(ox,oy,FR,'#e8d6f0');ctx.globalAlpha=f?0.75:0.25;circ(ox+(f?f.x:0)*FR*0.7,oy+(f?f.y:0)*FR*0.7,FR*0.42,k==='L'?'#b585e8':'#ffa940');ctx.globalAlpha=1}}}

/* ---------- flow & input ---------- */
function show(h){scn=null;document.body.classList.remove('titled');ov.classList.remove('hasinapp','newp','dl','scn','pt','lo','over','won');ov.classList.toggle('menu',state!=='title');ov.innerHTML=h;ov.hidden=false;const b=ov.querySelector('button');if(b){b.focus({preventScroll:true});if(Input.padOn)b.classList.add('padfocus')}}
/* Build 44: while a menu is open (title, pause, defeat, victory) the touch controls are hidden: body.menu, see css/style.css */
const menuSync=()=>{document.body.classList.toggle('menu',!ov.hidden);if(ov.hidden)document.body.classList.remove('titled')};menuSync();new MutationObserver(menuSync).observe(ov,{attributes:true,attributeFilter:['hidden']});
function start(){leaveDaily();if(!Ach.heroOpen(CHARS[ci].id)){if(state==='title')renderPick();return}begin(isNew())}
let firstRoom=false;
function begin(first,relic){sendEnd();firstRoom=!!first&&!daily;if(NOFS)goFs();initAudio();quiet=false;entry={x:CX,y:CY};floorN=1;runT=0;RS=newRS();taken=[];endBy=null;P=newPlayer(CHARS[ci]);flickReset();if(relic){relic.f(P);taken.push(relic.n);Ach.addTo('relics',relic.n)}genFloor();if(first)snuffStart();tears=[];eb=[];parts=[];booms=[];glows=[];fires=[];holes=[];shake=0;hitStop=0;state='play';ov.hidden=true;floorBanner();fade=1;floorStart();saveRun();if(!daily){Ads.track('run_start');Ads.prepareRewarded()}}
/* ---------- the run in progress: saved on its own, resumed from the title ----------
   Saved on entering a room, clearing it, a new floor, pause and when the page is hidden.
   If you left mid-fight you come back at that room's door and its enemies return in full.
   Dying or winning deletes it, so one run can only be played once. */
const ROOMKEYS=['x','y','type','lk','hid','rocks','lava','spikes','sconces','en','pick','items','chests','shop','reward','trap','slot','spawned','visited','cleared','boss','duo','allLit','shape','bossMax','bossName','coins','ks']; // the last two, and plan: daily only
function saveRun(){if(!P||!rooms||!cur||cur.won>0||(state!=='play'&&state!=='pause'))return;
 /* Build 53: a Mimic that woke up is saved as the chest it was, and alone in a cleared room it does not bring the others back.
    Embers in the mouth of a Rat are yours again, since the Rat starts over */
 const mims=cur.en.filter(e=>e.home),fight=cur.en.length>mims.length||(mims.length>0&&!cur.cleared),rs=[];
 for(const r of rooms.values()){const o={};for(const k of ROOMKEYS)if(r[k]!==undefined)o[k]=r[k];
  o.doors={};for(const d in r.doors)o.doors[d]=r.doors[d].x+','+r.doors[d].y;
  o.items=r.items.map(i=>({...i,it:i.it.n}));o.shop=r.shop.map(w=>w.it?{...w,it:w.it.n}:w);
  if(r.plan){o.plan={};for(const k in r.plan)o.plan[k]=r.plan[k].map(i=>({...i,it:i.it.n}))}
  if(r===cur&&fight){o.en=[];o.spawned=false;o.cleared=false}else o.en=[];
  if(r===cur&&mims.length)o.chests=[...r.chests.filter(c=>!c.gone),...mims.map(e=>e.home)];rs.push(o)}
 const p={...P,slash:null,inv:0,coins:P.coins+cur.en.reduce((a,e)=>a+(e.got||0),0)};if(cur.en.length){p.x=entry.x;p.y=entry.y}
 try{(daily?Save.setDailyRun:Save.setRun)({...(daily?{day:daily.day}:{}),ci,floorN,runT,RS,taken,coinLeft,FL,spikeT,cur:cur.x+','+cur.y,entry,P:p,rooms:JSON.parse(JSON.stringify(rs))})}catch(e){}}
function loadRun(){const d=daily?Save.getDailyRun():Save.getRun();if(!d)return false;
 try{const find=n=>ALLITEMS.find(i=>i.n===n);
  ci=lim(d.ci|0,0,CHARS.length-1);floorN=d.floorN;runT=d.runT;RS=d.RS;if(!RS.ach)RS.ach={...newAR(),floorHurt:true};taken=d.taken;coinLeft=d.coinLeft;FL=d.FL;spikeT=d.spikeT||0;entry=d.entry||{x:CX,y:CY};
  rooms=new Map();for(const o of d.rooms){o.items=o.items.map(i=>({...i,it:find(i.it)})).filter(i=>i.it);o.shop=o.shop.map(w=>w.k==='item'?{...w,it:find(w.it)}:w).filter(w=>w.k!=='item'||w.it);if(o.plan)for(const k in o.plan)o.plan[k]=o.plan[k].map(i=>({...i,it:find(i.it)})).filter(i=>i.it);o._d=o.doors;o.doors={};o.bombs=[];rooms.set(o.x+','+o.y,o)}
  for(const r of rooms.values()){for(const k in r._d){const nb=rooms.get(r._d[k]);if(nb)r.doors[k]=nb}delete r._d}
  // a run saved before build 44 may hold a relic too many: swap it for one that is still allowed
  for(const r of rooms.values()){const over=o=>o.it&&copies(o.it.n)>(o.it.max||1);
   for(const l of [r.items,r.shop])for(const o of [...l])if(over(o)){const it=(o.it.curse&&nextCurse())||nextItem();if(it)o.it=it;else l.splice(l.indexOf(o),1)}}
  cur=rooms.get(d.cur);if(!cur)throw 0;quiet=false;P=Object.assign(newPlayer(CHARS[ci]),d.P);flickReset();
  buildBg();tears=[];eb=[];parts=[];booms=[];fires=[];holes=[];shake=0;hitStop=0;
  if(!cur.spawned){cur.spawned=true;if(cur.type==='normal')spawnRoom(cur);if(cur.type==='boss')spawnBoss(cur)}
  firstPic();return true}catch(e){if(daily)Save.clearDailyRun();else Save.clearRun();return false}}
/* numbers for a portal's statistics (Ads.track: goes nowhere on itch, GitHub and CrazyGames).
   The minutes of a run are sent once: a run that can still be rekindled has not ended until the player leaves the defeat screen */
let endMin=null;function sendEnd(){if(endMin===null)return;const m=endMin;endMin=null;Ads.track('run_minutes',m)}
const runMin=()=>Math.round(runT/6)/10;
function continueRun(){leaveDaily();resume()}
function resume(){initAudio();if((Input.touchy||NOFS)&&!document.body.classList.contains('fs'))goFs();if(!loadRun()){if(daily)showDaily();else showTitle();return}state='play';ov.hidden=true;fade=1;P.inv=1.5;if(!daily&&!P.revived)Ads.prepareRewarded();
 banner={t:'Floor '+floorN,d:CB.n+' · Welcome back',l:2.4}}
function addContinue(){const d=Save.getRun(),row=ov.querySelector('.row');if(!d||!row||ov.querySelector('[data-a=continue]'))return;
 const C=CHARS[lim(d.ci|0,0,CHARS.length-1)];const b=document.createElement('button');b.className='btn main cont';b.dataset.a='continue';b.textContent='Continue · '+C.n+' · Floor '+d.floorN;
 row.parentNode.insertBefore(b,row);const p=row.querySelector('[data-a=start]');if(p){p.classList.remove('main');p.textContent='New run'}const f=row.querySelector('[data-a=fsplay]');if(f)f.remove();b.focus({preventScroll:true})}
/* Build 51: a new run throws the saved one away. From floor 2 on, ask first; the safe answer is the one already chosen */
function askNew(n){show(`<h2 data-sc data-ask>Start over?</h2><p>Your run on floor ${n} will be lost.</p><div class="row"><button class="btn main" data-a="title">Keep my run</button><button class="btn" data-a="startover">Start over</button></div>`)}
const asking=()=>!ov.hidden&&!!ov.querySelector('[data-ask]');
const heroName=id=>(CHARS.find(c=>c.id===id)||{}).n;
function endNotes(){const nh=Ach.newHeroes().map(heroName),got=RS.ach.got;let h='';if(nh.length)h+=`<p class="newh">New hero unlocked: ${nh.join(', ')}</p>`;
 if(got.length)h+=`<p class="note">Achievements this run: ${got.join(' · ')}</p>`;return h}
/* Build 49: what the defeat and the victory say. The relics are pictures: their names come up under the mouse, under a finger, and with left and right */
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const relicRow=()=>taken.length?`<div class="rl${taken.length>9?' many':''}" role="list" aria-label="Relics of this run">${taken.map(n=>{const it=ALLITEMS.find(i=>i.n===n)||{};return `<span role="listitem" class="${it.curse?'cu':it.t?'tr':''}" data-n="${n}" data-d="${it.d||''}" aria-label="${n}: ${it.d||''}"><img src="${Icons.url(n)}" alt="" draggable="false"></span>`}).join('')}<div class="tip" hidden></div></div>`:'';
const floorRow=()=>`<div class="way" role="img" aria-label="Floor ${floorN} of ${FINAL}. Best: floor ${best}">${Array.from({length:FINAL},(_,i)=>`<i class="${i<floorN?'on':''}${i+1===best?' b':''}"></i>`).join('')}</div>`;
const runNumbers=()=>`<div class="st">${[[clock(runT),'Time'],[RS.kills,RS.kills===1?'Enemy':'Enemies'],[RS.rooms,RS.rooms===1?'Room':'Rooms'],[RS.bosses,RS.bosses===1?'Boss':'Bosses'],[RS.embers,RS.embers===1?'Ember':'Embers']].map(([a,b])=>`<span><b>${a}</b>${b}</span>`).join('')}</div>`;
const FOES={bat:'An Ash Moth',slime:'A Wax Blob',spider:'A Soot Crawler',skull:'A Smoke Puffer',ghost:'A Shade',charger:'A Snuff Beetle',eye:'A Watcher',snuffer:'A Snuffer',wisp:'A Cold Wisp',gloom:'A Gloom',
 rat:'A Tallow Rat',mimic:'A Wax Mimic',draft:'A Draft',glass:'A Glassback',mirror:'Your Reflection',squib:'A Squib',toad:'A Cinder Toad',taper:'A Black Taper',gulper:'An Ember Gulper'};
// the name of whoever gave the last hit, or '' when we do not know it: lava and spikes have no name
const foeName=e=>!e?'':e.type==='boss'?(cur.boss==='twin'?'One of the Twin Wardens':(BOSS[e.kind]||{}).n||''):FOES[e.type]||'';
const fellTo=()=>{const n=foeName(endBy);return n?`${n} snuffed you out in ${CB.n}.`:`${CHARS[ci].n} fell in ${CB.n}.`};
// the words on the left (or below) and an empty place where the picture has its candle
const endScreen=(kind,html)=>{show(`${SCHTML}<div class="L">${html}</div><div class="slot"></div>`);ov.classList.add('scn',kind);setScene(kind)};
function win(){floorDone();Ach.add('wins');Ach.addTo('winsBy',CHARS[ci].id);Ach.unlock('last_light');if(runT<Ach.SPEED_BURN)Ach.unlock('speed_burn');if(CHARS[ci].id==='match')Ach.unlock('struck_match');if(P.revived)Ach.unlock('second_wind');
 if(daily){RS.d.f++;RS.d.w=1;dailyOver();return}
 state='won';Save.clearRun();const wins=(Save.get('wins')||0)+1;Save.set('wins',wins);let bt=Save.get('bestTime')||0;if(!bt||runT<bt){bt=runT;Save.set('bestTime',bt)}Ads.happytime();Ads.track('run_won');endMin=runMin();sendEnd();
 endScreen('won',`<h2>The core burns again</h2><p class="sub">${CHARS[ci].n} rekindled the heart of the world. The sun will rise once more.</p>${runNumbers()}${relicRow()}${endNotes()}<p class="note">Wins: ${wins} · Best time: ${clock(bt)}</p><div class="row"><button class="btn main" data-a="start">Play again</button>${dailyBtn()}<button class="btn" data-a="title">Change character</button></div>`)}
let overNotes=''; // endNotes() announces a new hero once: kept for when the defeat screen is drawn again
function over(note,again){if(RS.ach.cleared<3)Ach.unlock('burnt_out');if(floorN>=FINAL&&cur.type==='boss'&&cur.en.some(e=>e.kind==='devourer'&&!e.dead))Ach.unlock('so_close');
 if(daily){dailyOver();return}
 state='over';Save.clearRun();if(floorN>best){best=floorN;Save.set('bestFloor',best)}
 const free=!Ads.hasAds(),canRevive=!P.revived&&(free||Ads.rewardedAvailable());
 if(!again){overNotes=endNotes();Ads.track('run_lost',floorN);endMin=runMin()}if(!canRevive&&note===undefined)sendEnd();
 endScreen('over',`<h2>Your flame went out</h2><p class="sub">${fellTo()}</p>${floorRow()}${runNumbers()}${relicRow()}${overNotes}${note?`<p class="note">${note}</p>`:''}<div class="row">${canRevive?`<button class="btn main" data-a="revive">${free?'Rekindle (once per run)':'Watch an ad to rekindle'}</button>`:''}<button class="btn${canRevive?'':' main'}" data-a="retry">Try again</button>${dailyBtn()}<button class="btn" data-a="title-ad">Change character</button></div>${canRevive?`<p class="note${free?' dup':''}">${free?'You can continue once per run.':'Continue this run once, with half your wax.'}</p>`:''}`)}
/* rewarded: continue the same run once, on the same floor and room */
/* Rekindle: half your wax, 2.5 s untouchable, shots cleared, bosses thrown back.
   The Hollow Wick (4 s) and the Molten Heart (2 s) are blinded by your new flame: no attacks, but you can hit them. */
function rekindle(){endMin=null;Ads.track('rekindle');P.revived=true;P.hp=Math.max(2,Math.ceil(P.maxHp/2));P.inv=2.5;eb=[];fires=[];state='play';ov.hidden=true;
  for(const e of cur.en){if(e.type!=='boss'||e.dead)continue;let dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy);if(d<1){dx=0;dy=-1;d=1}
   if(d<260){const k=260/d;e.x=lim(P.x+dx*k,T+e.r,W-T-e.r);e.y=lim(P.y+dy*k,T+e.r,H-T-e.r);if(Math.hypot(e.x-P.x,e.y-P.y)<200){e.x=lim(2*CX-P.x,T+e.r,W-T-e.r);e.y=lim(2*CY-P.y,T+e.r,H-T-e.r)}}
   e.vx=0;e.vy=0;e.ch=0;e.wind=0;if(e.kind==='devourer')e.stun=4;if(e.kind==='molten')e.stun=2}
  banner={t:'Rekindled',d:'Your flame burns again',l:2.2};saveRun();puff(P.x,P.y,'#ffb12e',30);snd(660,0.5,'triangle',0.06)}
function revive(){if(!Ads.hasAds()){rekindle();return}const p=P; // an ad that opens late still counts, but only for the run it was meant for
 Ads.showRewardedAd(()=>{if(P!==p||state!=='over'||p.revived)return;rekindle();setTimeout(awayPause,150)},code=>over(code==='dismissed'?'The ad was closed early, so there is no rekindle this time.':'No ad was available right now.',true))}
/* interstitial: a break between runs, after a game over */
function retry(){Ads.showInterstitial(()=>{if(daily)startDaily();else start();setTimeout(awayPause,150)},'retry')}
function titleAfterAd(){Ads.showInterstitial(()=>showTitle(),'title')}
function statsHTML(){const items=taken.map(n=>{const it=ALLITEMS.find(i=>i.n===n)||{};return `<span class="${it.curse?'cu':it.t?'tr':''}"><img src="${Icons.url(n)}" alt="">${n}</span>`}).join('');
 return `<div class="pst"><span>Damage <b>${dmgNow().toFixed(1)}</b></span><span>Fire rate <b>${(1/P.rate).toFixed(1)}/s${P.multi>1?' ×'+P.multi:''}</b></span><span>Range <b>${Math.round(P.melee?40+28*P.range:P.range*P.ts)}</b></span><span>Speed <b>${Math.round(P.spd)}</b></span></div>${items?`<div class="pit">${items}</div>`:''}`}
// Build 53: one short sentence for each of the nine new enemies
const FOETIP={'Tallow Rat':'steals up to 2 embers and runs. Catch it to get them back.','Wax Mimic':'looks like a brown chest, until you come close or hit it.',Draft:'blows you back, bends your sparks and puts out torches.',Glassback:'closes its shell and sends your sparks back, at anyone.',
 Reflection:'moves opposite to you and throws when you throw.',Squib:'lights up when you hit it or come near. Then run: it bursts.','Cinder Toad':'jumps, and leaves fire where it lands.','Black Taper':'shields those tied to it by a thread. Put it out first.','Ember Gulper':'swallows sparks and spits them out. Hit it while it sees stars.'};
const HOWTO=()=>{const g=Input.padOn,t=!g&&Input.touchy;return `<h2>How to play</h2><ul class="howto">
<li>${g?'<b>Move</b>: left stick · <b>Throw sparks</b>: right stick · <b>Flare</b>: RT or RB · <b>Pause</b>: Start · <b>Menus</b>: D-pad, A, B':`<b>Move</b>: ${t?'left stick':'WASD'} · <b>Throw sparks</b>: ${t?'right stick':'arrow keys, or aim with the mouse and hold the left button'} · <b>Flare</b>: ${t?'flare button':'Space, E or right click'} · <b>Pause</b>: ${t?'Pause':'P'}`}</li>
<li><b>Flicker</b> (${g?'A':t?'smoke button':'F or Shift'}): your flame goes out for a moment and you dash the way you move. Nothing can hurt you.</li>
<li>Your <b>wax is your life and your light</b>. The less wax you have, the less you see.</li>
<li>Hit <b>torches</b> to light them. Light every torch in a room and the dark lifts.</li>
<li><b>Shades</b> can only be hurt in the light. <b>Snuffers</b> put your torches out.</li>
<li>The other creatures of the crypt:<ul class="foes">${Object.entries(FOETIP).map(([n,d])=>`<li><b>${n}</b> ${d}</li>`).join('')}</ul></li>
<li>A <b>flare</b> bursts into blinding light: it burns enemies, breaks rocks, lights torches and opens cracked walls, then keeps burning for a moment. Each enemy you defeat makes it recharge faster.</li>
<li>Spend <b>embers</b> on wax seals and shops. A <b>Wax Altar</b> takes 3 wax for an item.</li>
<li>Reach floor 10 and defeat <b>The Hollow Wick</b> to rekindle the heart of the world.</li></ul>
<div class="row"><button class="btn main" data-a="pauseback">Back</button></div>`};
// the Achievements screen: heroes still to unlock, then every achievement by group
const ACHS=back=>{const L=Ach.list();
 const H=Object.keys(Ach.HEROES).map(id=>{const o=Ach.heroOpen(id);return `<div class="ach${o?' got':''}"><b>${heroName(id)}</b><span>${o?'Unlocked':Ach.heroLock(id)}</span></div>`}).join('');
 const G=Ach.CATS.map(c=>{const it=L.filter(a=>a.cat===c);return it.length?`<h3>${c}</h3>`+it.map(a=>`<div class="ach${a.got?' got':''}"><b>${a.hidden?'???':a.n}</b><span>${a.hidden?'A secret achievement':a.d}${a.prog&&!a.got&&!a.hidden?' · '+a.prog:''}</span>${a.reward&&!a.hidden?`<em>${a.reward}</em>`:''}</div>`).join(''):''}).join('');
 return `<h2>Achievements</h2><p class="keys" style="display:block">${Ach.count()} of ${Ach.total}</p><div class="achl"><h3>Heroes</h3>${H}${G}</div><div class="row"><button class="btn main" data-a="${back}">Back</button></div>`};
// a small note in the corner when an achievement is earned; play goes on
/* Build 50: every note plays exactly once. One animation for every screen (css/style.css), so a menu that opens or closes only moves it.
   During play it hangs from the top. Over a menu placeToast() finds a place where it covers no word, button or picture of a relic;
   if there is none, not even on one small line (.sm), the note waits, hidden and stopped, until there is. */
const toastEl=document.getElementById('toast'),toastQ=[];let toastOn=false;
function toast(t,b){toastQ.push([t,b]);if(!toastOn)nextToast()}
function nextToast(){const q=toastQ.shift();if(!q||!toastEl){toastOn=false;return}toastOn=true;toastEl.innerHTML=`<small>${q[0]}</small><b>${q[1]}</b>`;toastEl.classList.remove('show');void toastEl.offsetWidth;toastEl.classList.add('show');placeToast();
 snd(1180,0.18,'triangle',0.04);setTimeout(()=>snd(1570,0.25,'triangle',0.04),110)}
if(toastEl)toastEl.addEventListener('animationend',()=>{toastEl.classList.remove('show','wait');nextToast()});
function toastWalls(){const L=[],add=r=>{if(r.width>0&&r.height>0)L.push(r)},see=e=>{const c=getComputedStyle(e);return c.visibility!=='hidden'&&c.display!=='none'};
 const w=document.createTreeWalker(ov,NodeFilter.SHOW_TEXT),g=document.createRange();while(w.nextNode()){const n=w.currentNode;if(n.data.trim()&&see(n.parentElement)){g.selectNodeContents(n);for(const r of g.getClientRects())add(r)}}
 for(const e of[...ov.querySelectorAll('button,a,textarea,input,img,.card,.newh,.way,.wicks span,.tip'),...document.querySelectorAll('.top .btn,.fsbar .btn')])if(see(e))add(e.getBoundingClientRect());return L}
function placeToast(){if(!toastOn)return;const s=toastEl.style;toastEl.classList.remove('sm');if(ov.hidden){s.cssText='';toastBanner();return}
 s.position=getComputedStyle(ov).position==='fixed'?'fixed':'absolute';const L=toastWalls();if(fitToast(L))return;toastEl.classList.add('sm');fitToast(L)} // no room for it: once more on a single small line
// during play: on a small screen it would lie on "Floor 2" and the other banners of the room, so it waits until they have gone
function toastBanner(){toastEl.classList.toggle('wait',!!banner&&banner.l>0&&toastEl.offsetTop+toastEl.offsetHeight>OY+(T+8)*S)}
function fitToast(L){const s=toastEl.style,w=toastEl.offsetWidth,h=toastEl.offsetHeight,o=ov.getBoundingClientRect(),G=toastEl.classList.contains('sm')?2:5;
 const free=(x,y)=>!L.some(r=>x-G<r.right&&x+w+G>r.left&&y-G<r.bottom&&y+h+G>r.top);
 const x0=o.left+8,x1=Math.min(o.right,innerWidth)-w-8,y0=Math.max(o.top,0)+(G>2?8:3),y1=Math.min(o.bottom,innerHeight)-h-(G>2?8:3),mid=(x0+x1)/2,far=x1;let at=null;
 // over the big picture (on the right, or on top when upright), or low in the middle; then the nearest free place
 const up=ov.classList.contains('pt'),want=scn?(up?[mid,y0]:[lim(o.left+o.width*.73-w/2,x0,x1),y1]):[mid,y1];
 if(x1>=x0&&y1>=y0){let bd=1e9;const X=[want[0],mid,x0,far],Y=[want[1],y0,y1];for(let x=x0;x<=x1;x+=16)X.push(x);for(let y=y0;y<=y1;y+=8)Y.push(y);for(const y of Y)for(const x of X){const d=Math.hypot(x-want[0],y-want[1]);if(d<bd&&free(x,y)){bd=d;at=[x,y]}}}
 toastEl.classList.toggle('wait',!at);if(!at)return false;const q=s.position==='fixed'?{left:0,top:0}:toastEl.offsetParent.getBoundingClientRect(),b=s.position==='fixed'?[0,0]:[toastEl.offsetParent.clientLeft,toastEl.offsetParent.clientTop];
 s.left=at[0]+w/2-q.left-b[0]+'px';s.top=at[1]-q.top-b[1]+'px';return true}
if(toastEl){new MutationObserver(placeToast).observe(ov,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']});ov.addEventListener('scroll',placeToast,true);addEventListener('resize',placeToast)}
Ach.onUnlock=d=>{if(RS&&RS.ach)RS.ach.got.push(d.n);toast(d.hidden?'Secret achievement':'Achievement',d.n+(d.flame?' · '+Ach.flame(d.flame).n+' flame':''))};
const CREDITS=back=>`<h2>Credits</h2><p><b>Candle Crypt</b> by <b>${STUDIO}</b></p><p>© ${YEAR} ${STUDIO}. All rights reserved.</p>
<p style="font-size:13px;color:var(--dim)">Graphics are drawn in code and sounds are generated in code. Fonts: Alegreya SC and Alegreya Sans by The Alegreya Project Authors, SIL Open Font License 1.1.</p>
<p style="font-size:13px;color:var(--dim)">Bugs and ideas: ${CONTACT}</p>
<div class="row"><button class="btn main" data-a="${back}">Back</button></div>`;
/* ---------- save codes: the screens. The code itself is made and checked in js/storage.js (Save) ---------- */
const ITCH=/(^|\.)itch\.(io|zone)$/i.test(location.hostname);
let scFrom='home',scRec=null,scText='';
const inSC=()=>!ov.hidden&&!!ov.querySelector('[data-sc],[data-dl]'); // screens with their own keys: Enter, A and D there never start a run or change hero
const scSum=r=>{const s=Ach.summary(r);return `<div class="sum sc4"><span><b>${s.bestFloor}</b>Best floor</span><span><b>${s.wins}</b>Wins</span><span><b>${s.heroes}/${s.heroTotal}</b>Heroes</span><span><b>${s.achs}/${s.achTotal}</b>Achievements</span></div>`};
const SC_HOME=()=>`<h2 data-sc>Save code</h2><p>Your progress lives in this browser. To take it to another device or to the new home of the game, copy your save code here and paste it there.</p><div class="row"><button class="btn main" data-a="sc-export">Copy my save code</button><button class="btn" data-a="sc-paste">Paste a save code</button><button class="btn" data-a="title">Back</button></div>`;
function scFocus(b){ov.querySelectorAll('.padfocus').forEach(x=>x.classList.remove('padfocus'));if(!b)return;b.focus({preventScroll:true});if(Input.padOn&&b.tagName==='BUTTON')b.classList.add('padfocus')}
function scExport(){const code=Save.exportCode();
 show(`<h2 data-sc>Your save code</h2>${scSum(Save.record())}<textarea class="sccode" id="scc" rows="3" readonly spellcheck="false" aria-label="Your save code">${code}</textarea><p class="scmsg" id="scm" role="status" hidden></p><div class="row"><button class="btn main" data-a="sc-copy">Copy</button><button class="btn" data-a="sc-home">Back</button></div><p class="keys" style="display:block">Heroes, flames, achievements and records are included. A run in progress is not, so finish it first.</p>`)}
async function scCopy(b){const ta=document.getElementById('scc'),m=document.getElementById('scm');if(!ta)return;let ok=false;
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(ta.value);ok=true}}catch(e){}
 if(!ok){try{ta.focus({preventScroll:true});ta.setSelectionRange(0,ta.value.length);ok=document.execCommand('copy')}catch(e){ok=false}scFocus(b)}
 if(ok){b.textContent='Copied ✓';m.hidden=true}else{ta.focus({preventScroll:true});ta.setSelectionRange(0,ta.value.length);m.textContent='Select the code and copy it.';m.hidden=false}}
function scPaste(err,val){
 show(`<h2 data-sc>Paste a save code</h2><textarea class="sccode" id="scp" rows="3" placeholder="CC1-..." spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Save code"></textarea>${err?'<p class="scerr" role="alert">That code does not look right. Check that you copied all of it.</p>':''}<div class="row"><button class="btn main" data-a="sc-load">Load</button><button class="btn" data-a="sc-pback">Back</button></div><p class="keys" style="display:block">You will see what the code contains before anything changes.</p>`);
 const t=document.getElementById('scp');if(val)t.value=val;
 t.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();scLoad()}});
 if(!Input.padOn&&!Input.touchy)scFocus(t)}
function scLoad(){const t=document.getElementById('scp');if(!t)return;const v=t.value,r=Save.parseCode(v);if(!r){scPaste(true,v);return}scRec=r;scText=v;
 show(`<h2 data-sc>Load this progress?</h2>${scSum(r)}<p class="scerr">This replaces the progress on this device. It cannot be undone.</p><div class="row"><button class="btn main" data-a="sc-yes">Yes, load it</button><button class="btn" data-a="sc-no">Cancel</button></div>`);
 scFocus(ov.querySelector('[data-a=sc-no]'))}
function scAction(a,b){if(a==='sc-export')scExport();else if(a==='sc-copy')scCopy(b);else if(a==='sc-home')show(SC_HOME());else if(a==='sc-paste')scPaste();
 else if(a==='sc-itch'){scFrom='title';scPaste()}else if(a==='sc-pback'){if(scFrom==='title')showTitle();else show(SC_HOME())}else if(a==='sc-load')scLoad();
 else if(a==='sc-no')scPaste(false,scText);else if(a==='sc-yes'){if(scRec&&Save.importData(scRec)){scRec=null;location.reload()}else scPaste(true,scText)}}
/* Build 50: the time of the run, only here; it stands still in the pause. The line under it: while Speed Burn can still be won */
const runTime=()=>`<b class="rt">Time ${clock(runT)}</b>`,speedNote=()=>!Ach.has('speed_burn')&&runT<Ach.SPEED_BURN?`<p class="sb">Speed Burn: finish in under ${clock(Ach.SPEED_BURN)}</p>`:'';
function togglePause(){if(adActive)return;if(state==='play'){state='pause';saveRun();show(`<h2>Paused</h2><p>${daily?`Daily Flame · floor ${floorN} · ${runTime()} · ${pts(Daily.score(RS.d))} points${dayOver()?'<br>A new day has begun: this run ends if you leave it':' · progress saved'}`:`Floor ${floorN} · ${runTime()} · progress saved`}</p>${speedNote()}${statsHTML()}<div class="row"><button class="btn main" data-a="resume">Resume</button><button class="btn" data-a="quit">${daily&&dayOver()?'End run':'Save &amp; quit'}</button></div><div class="row" style="margin-top:6px"><button class="btn sm" data-a="sound">Sound: ${Sound.muted?'off':'on'}</button>${CANFS?'<button class="btn sm" data-a="fs">Full screen</button>':''}<button class="btn sm" data-a="howto">How to play</button><button class="btn sm" data-a="hints">Show hints again</button><button class="btn sm" data-a="achs">Achievements</button><button class="btn sm" data-a="credits">Credits</button></div>`)}
 else if(state==='pause'){playerBack();state='play';ov.hidden=true}}
/* Build 47: the player left (another tab or window, a click outside the frame, a locked phone): pause, and no sound in any screen.
   Back again: sound at once, or on the first press if the browser says nothing; the game itself waits for Resume.
   A controller that drops out only pauses (Input 'blur' below). */
function awayPause(){if(Sound.away&&state==='play')togglePause()}
function playerLeft(){Sound.setAway(true);awayPause()}
function playerBack(){if(Sound.away&&!document.hidden)Sound.setAway(false)}
addEventListener('blur',playerLeft);addEventListener('focus',playerBack);
document.addEventListener('visibilitychange',()=>{if(document.hidden)playerLeft();else if(document.hasFocus())playerBack()});
ov.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(Ads.busy)return;const a=b.dataset.a;if(a.startsWith('ia-')){inappAction(a,b);return}if(a.startsWith('sc-')){scAction(a,b);return}if(a==='savecode'){scFrom='home';show(SC_HOME());return}if(a==='start'||a==='startover'){const d=Save.getRun();if(a==='start'&&d&&d.floorN>1){askNew(d.floorN);return}if((d||ov.classList.contains('newp'))&&!NOFS&&matchMedia('(pointer:coarse)').matches)goFs();start()}else if(a==='continue')continueRun();else if(a==='quit'){saveRun();if(daily)showDaily();else showTitle()}else if(a==='daily'){showDaily()}else if(a==='daily-go'){dailyFs();startDaily()}else if(a==='daily-cont'){dailyFs();continueDaily()}else if(a==='daily-share')dailyShare(b);else if(a==='daily-end')dailyEnd();else if(a==='sound'){initAudio();Sound.setMuted(!Sound.muted);Save.set('settings',Object.assign({},Save.get('settings'),{muted:Sound.muted}));b.textContent='Sound: '+(Sound.muted?'off':'on');const hb=document.getElementById('snd');if(hb)hb.textContent='Sound: '+(Sound.muted?'off':'on')}
 else if(a==='howto')show(HOWTO());else if(a==='achs')show(ACHS(state==='title'?'title':'pauseback'));else if(a==='flame'){const fl=Ach.flames();const i=fl.findIndex(f=>f.id===flameId);flameId=fl[(i+1)%fl.length].id;Save.set('flame',flameId);renderPick()}else if(a==='credits')show(CREDITS(state==='title'?'title':'pauseback'));else if(a==='pauseback'){state='play';togglePause()}
 else if(a==='hints'){Save.set('tips',[]);b.textContent='Hints will show again';b.disabled=true}else if(a==='fsplay'){goFs();start()}else if(a==='hero')pickChar(+b.dataset.i);else if(a==='prev')selChar(-1);else if(a==='next')selChar(1);else if(a==='title')showTitle();else if(a==='revive')revive();else if(a==='retry')retry();else if(a==='title-ad')titleAfterAd();else if(a==='fs'){goFs();ov.querySelector('[data-a=resume]').focus({preventScroll:true})}else{if(a==='resume')fsAgain();togglePause()}});
document.getElementById('pz').addEventListener('click',togglePause);
document.getElementById('pz2').addEventListener('click',togglePause);
let fsNative=false;
/* Build 51: a phone that lost full screen (a call, another app) gets it back with Resume, as it already did with Continue,
   but not if the player closed it with the X button (fsOff). Upright only if this visit had it before (fsHad): who plays upright without it goes on so */
let fsOff=false,fsHad=false;
const fsAgain=()=>{if(CANFS&&Input.touchy&&!fsOff&&(fsHad||innerWidth>innerHeight)&&!document.body.classList.contains('fs'))goFs()};
async function goFs(){if(PAGEFS)return;fsOff=false;document.body.classList.add('fs');gvSync();window.scrollTo(0,0);if(NOFS){fitView();return}
 const el=document.documentElement;
 try{if(el.requestFullscreen&&!document.fullscreenElement){await el.requestFullscreen({navigationUI:'hide'});fsNative=true}else if(el.webkitRequestFullscreen){el.webkitRequestFullscreen();fsNative=true}}catch(e){if(!Input.touchy)toast('Full screen','Not available here · the game fills the window')}
 try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape')}catch(e){}}
/* Build 43: a touch device that cannot put a page in full screen (iPhone). "Play" fills the visible part of the browser instead,
   and follows it when the browser's bars come and go: --vvh is that height, used in css/style.css */
const typing=()=>/^(TEXTAREA|INPUT)$/.test((document.activeElement||{}).tagName||'');
function fitView(){if(!NOFS||typing())return;const v=window.visualViewport;if(v&&Math.abs(v.scale-1)>0.01)return; // zoomed in, or the keyboard is up
 document.documentElement.style.setProperty('--vvh',(v?v.height:innerHeight)+'px');if(inGV()&&(window.scrollX||window.scrollY))window.scrollTo(0,0)}
if(NOFS){fitView();addEventListener('resize',fitView);addEventListener('orientationchange',()=>{fitView();setTimeout(fitView,300)});document.addEventListener('focusout',()=>setTimeout(fitView,300));
 if(window.visualViewport){visualViewport.addEventListener('resize',fitView);visualViewport.addEventListener('scroll',fitView)}
 document.querySelector('.rot p').textContent=ANDROID?'':'Not turning? Unlock rotation in Control Center.';document.getElementById('fsx2').textContent='Back'}
function exitFs(){document.body.classList.remove('fs');gvSync();Input.reset();
 try{if(document.fullscreenElement)document.exitFullscreen();else if(document.webkitFullscreenElement)document.webkitExitFullscreen()}catch(e){}
 try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch(e){}fsNative=false}
const fsChange=()=>{if(document.fullscreenElement||document.webkitFullscreenElement)fsHad=true;if(fsNative&&!(document.fullscreenElement||document.webkitFullscreenElement)){fsNative=false;document.body.classList.remove('fs');gvSync()}};
document.addEventListener('fullscreenchange',fsChange);document.addEventListener('webkitfullscreenchange',fsChange);
document.getElementById('fsb').addEventListener('click',goFs);
// in a frame that does not allow full screen, the header button would do nothing useful: hide it
if(EMBED&&!(document.fullscreenEnabled||document.webkitFullscreenEnabled))document.getElementById('fsb').hidden=true;
document.getElementById('fsin').addEventListener('click',goFs);
for(const id of['fsx','fsx2'])document.getElementById(id).addEventListener('click',()=>{fsOff=true;exitFs();if(state==='play')togglePause()});
const sb=document.getElementById('snd');sb.textContent='Sound: '+(Sound.muted?'off':'on');sb.addEventListener('click',()=>{initAudio();Sound.setMuted(!Sound.muted);sb.textContent='Sound: '+(Sound.muted?'off':'on')});
/* input lives in js/input.js — here we only say what each action does */
Input.bindPad(document.getElementById('padL'),Input.sticks.L);Input.bindPad(document.getElementById('padR'),Input.sticks.R);
Input.attachFloating(cv,inGV);
Input.attachMouse(cv,()=>state==='play'&&!adActive);
Input.bindButton(document.getElementById('bomb'),'bomb');Input.bindButton(document.getElementById('bombF'),'bomb');
Input.on('pause',()=>togglePause());
// gamepad in menus: D-pad up/down picks a button, A presses it, B goes back
function ovButtons(){return [...ov.querySelectorAll('button:not([disabled]):not(.hb),a[href]')].filter(b=>b.offsetParent!==null)}
function padFocus(d){if(ov.hidden||Ads.busy)return;const bs=ovButtons();if(!bs.length)return;let i=bs.findIndex(b=>b.classList.contains('padfocus'));if(i<0)i=bs.indexOf(document.activeElement);
 bs.forEach(b=>b.classList.remove('padfocus'));i=i<0?0:(i+d+bs.length)%bs.length;bs[i].classList.add('padfocus');bs[i].focus({preventScroll:true})}
Input.on('up',()=>padFocus(-1));Input.on('down',()=>padFocus(1));
Input.on('padA',()=>{if(ov.hidden&&!Ads.busy)flick();if(ov.hidden||Ads.busy)return; // one press does one thing: the A that closes a menu is not a flicker
 playerBack();const f=document.activeElement,s=ov.querySelector('.padfocus')||(f&&(f.tagName==='BUTTON'||f.tagName==='A')&&ov.contains(f)?f:null);if(s){s.click();return}if(inSC())return;
 if(state==='title'){if(Save.getRun())continueRun();else start()}else if(state==='over')retry();else if(state==='pause')togglePause()});
Input.on('padB',()=>{if(ov.hidden||Ads.busy||state==='over')return;const b=ov.querySelector('[data-a=pauseback],[data-a=title],[data-a=resume],[data-a=sc-home],[data-a=sc-pback],[data-a=sc-no]');if(b)b.click()});
Input.on('bomb',()=>placeBomb());Input.on('flick',flick);Input.bindButton(document.getElementById('flk'),'flick');
Input.on('confirm',()=>{if(ov.hidden||Ads.busy||inSC())return;{const f=document.activeElement;if(f&&ov.contains(f)&&(/^daily/.test((f.dataset||{}).a||'')||f.matches('.row .btn,.lnk')))return} // Enter presses that button itself
 if(state==='title'){if(Save.getRun())continueRun();else start()}else if(state==='over')retry()});
Input.on('left',()=>{if(asking())padFocus(-1);else if(state==='title'&&!ov.hidden&&!inSC()&&!ov.classList.contains('newp'))selChar(-1);else stepRelic(-1)});
Input.on('right',()=>{if(asking())padFocus(1);else if(state==='title'&&!ov.hidden&&!inSC()&&!ov.classList.contains('newp'))selChar(1);else stepRelic(1)});
Input.on('blur',()=>{if(state==='play')togglePause()});
{const v=document.getElementById('ver');if(v&&VERSION)v.textContent=VERSION}
// on itch only: a way in for players who come from the test version
if(PORTAL)ov.querySelectorAll('[data-a=fsplay],.links').forEach(e=>{if(!e.matches('.links')){if(PAGEFS)e.remove();return}
 const c=e.querySelector('.copy');e.replaceChildren(e.querySelector('[data-a=achs]'),c)});
if(ITCH&&!PORTAL){const r=ov.querySelector('.row');if(r){const p=document.createElement('p');p.className='itchl';p.innerHTML='<button class="lnk" data-a="sc-itch">Played the test version? Paste your save code</button>';r.after(p)}}
ov.querySelector('.hrow').innerHTML=CHARS.map((c,i)=>`<button class="hb" data-a="hero" data-i="${i}" tabindex="-1" aria-label="${c.n}"></button>`).join('');
const TITLE_HTML=ov.innerHTML;
function renderPick(){const C=CHARS[ci],n=document.getElementById('cn');if(!n)return;ov.querySelectorAll('.hb').forEach((b,i)=>b.setAttribute('aria-pressed',i===ci));const open=Ach.heroOpen(C.id);n.textContent=C.n;const cdE=document.getElementById('cd');cdE.textContent=open?C.d:'Locked · '+Ach.heroLock(C.id);cdE.classList.toggle('lockt',!open);
 const card=ov.querySelector('.card');if(card)card.classList.toggle('locked',!open);for(const k of ['start','fsplay']){const b=ov.querySelector(`[data-a=${k}]`);if(b)b.disabled=!open}
 const fb=document.getElementById('fl'),fl=Ach.flames();if(fb){fb.hidden=fl.length<2||!open;fb.textContent='Flame: '+Ach.flame(flameId).n}
 document.getElementById('cs').innerHTML=['Health','Damage','Speed','Range'].map((l,j)=>`<span><em>${l}</em>${[1,2,3,4,5].map(i=>`<i class="${i<=C.s[j]?'on':''}"></i>`).join('')}</span>`).join('')}
function selChar(d){pickChar((ci+d+CHARS.length)%CHARS.length)}
function pickChar(i){ci=i;Save.set('charIndex',ci);renderPick();snd(600,0.05,'triangle',0.03)}
/* Build 38: behind the title there is always a quiet, empty first room, never what is left of the last run */
let quiet=false;
function quietRoom(){floorN=1;taken=[];RS=newRS();P=newPlayer(CHARS[ci]);flickReset();genFloor();if(isNew())snuffStart();entry={x:CX,y:CY};
 tears=[];eb=[];parts=[];booms=[];glows=[];fires=[];holes=[];banner=null;shake=0;hitStop=0;flashT=0;fade=0;quiet=true}
/* Build 44: the title of a player who has not finished a run yet: name, story, one big Play, three small links */
function newTitle(){if(!isNew())return;ov.querySelectorAll('.pick,.keys,.tk,.padk,.itchl,.copy,[data-a=fsplay],[data-a=daily]').forEach(e=>e.remove());ov.classList.add('newp');
 const c=document.createElement('div');c.className='slot';ov.append(c)} // the picture puts one big candle there
function showTitle(){sendEnd();state='title';leaveDaily();bankDaily();if(NOFS){document.body.classList.remove('fs');gvSync()}if(!quiet)quietRoom();show(TITLE_HTML);renderPick();{const nh=Ach.newHeroes();if(nh.length){const p=document.createElement('p');p.className='newh';p.textContent='New hero unlocked: '+nh.map(heroName).join(', ');const pk=ov.querySelector('.pick');if(pk)pk.prepend(p)}}const p=ov.querySelector('[data-a=start]');if(p){p.focus({preventScroll:true});ov.querySelectorAll('.padfocus').forEach(b=>b.classList.remove('padfocus'));if(Input.padOn)p.classList.add('padfocus')}addContinue();dailyTag();newTitle();inappBox();titleScene()}
/* ---------- Build 46: the Daily Flame, screens and flow. Days, points and random numbers: js/daily.js ---------- */
let homeCi=null; // the hero you had picked, given back when you leave the daily crypt
const pts=n=>String(n).replace(/\B(?=(\d{3})+$)/g,','),many=(n,w)=>pts(n)+' '+w+(n===1?'':w==='boss'?'es':w==='enemy'?'':'s');
const dayOver=()=>!!daily&&daily.day!==Daily.today();
function leaveDaily(){if(homeCi!==null){ci=homeCi;homeCi=null}daily=null}
function enterDaily(day){if(homeCi===null)homeCi=ci;daily={day}}
// a run left unfinished on an earlier day cannot go on: what it had scored counts for that day
function bankDaily(){const r=Save.getDailyRun();if(!r||r.day===Daily.today())return;const n=Daily.score((r.RS||{}).d);if(n>0)Daily.record(r.day,n);Save.clearDailyRun()}
const dailyRun=()=>{const r=Save.getDailyRun();return r&&r.day===Daily.today()?r:null},dailyPlayed=()=>Daily.best(Daily.today())!==null||!!dailyRun();
const dailyBtn=()=>dailyPlayed()?'':'<button class="btn dly" data-a="daily">Today\'s crypt<span class="lg"> is waiting</span></button>';
function dailyTag(){const b=ov.querySelector('[data-a=daily]');if(b&&!dailyPlayed())b.insertAdjacentHTML('beforeend','<em>New</em>')}
function dailyFs(){if(!NOFS&&matchMedia('(pointer:coarse)').matches&&!document.body.classList.contains('fs'))goFs()}
function startDaily(){const r=Save.getDailyRun();if(r){const n=Daily.score((r.RS||{}).d);if(n>0)Daily.record(r.day,n);Save.clearDailyRun()} // a run given up still counts
 enterDaily(Daily.today());const s=Daily.spec(daily.day);ci=CHARS.findIndex(c=>c.id===s.hero);begin(false,ITEMS.find(i=>i.n===s.relic));Ads.track('daily_start')}
function continueDaily(){const r=dailyRun();if(!r){showDaily();return}enterDaily(r.day);resume()}
const wickRow=now=>`<div class="wicks" role="img" aria-label="Days played this week: ${Daily.last7().filter(d=>d.lit).length} of 7">`+Daily.last7().map(d=>`<span class="${d.lit?'lit':''}${d.today?' td':''}${d.lit&&d.day===now?' now':''}"><svg viewBox="0 0 40 52" aria-hidden="true"><circle class="gl" cx="20" cy="16" r="15"/><path class="wk" d="M20 28v-7"/><rect class="bd" x="10" y="27" width="20" height="21" rx="5"/><circle class="ey" cx="16.5" cy="37" r="2"/><circle class="ey" cx="23.5" cy="37" r="2"/><g class="fl"><ellipse cx="20" cy="15" rx="5" ry="9"/><ellipse class="fi" cx="20" cy="17" rx="2.5" ry="5"/></g></svg>${d.name}</span>`).join('')+'</div>';
const burning=n=>n===1?'1 day burning':pts(n)+' days burning';
const nextCrypt=()=>{const m=Math.max(1,Math.ceil(Daily.left()/60000));return `New crypt in ${Math.floor(m/60)}h ${m%60}m`};
const dailyFoot=()=>{const n=Daily.streak();return (n?burning(n)+' · ':'')+nextCrypt()};
let dlDay='';
function showDaily(){sendEnd();state='title';if(NOFS){document.body.classList.remove('fs');gvSync()}leaveDaily();bankDaily();if(!quiet)quietRoom();dlDay=Daily.today();
 const s=Daily.spec(dlDay),r=dailyRun(),sc=Daily.best(dlDay);
 show(`<h2 data-dl>Daily Flame</h2><p>One crypt, the same for everyone, for one day.</p>${wickRow()}<div class="card dcard"><canvas id="dpc" width="72" height="72"></canvas><div><b>Today you are ${heroName(s.hero)}</b><p>You start with ${s.relic}</p></div></div>${sc===null?'':`<p class="dbest">Your best today: <b>${pts(sc)}</b></p>`}<div class="row">${r?`<button class="btn main" data-a="daily-cont">Continue · Floor ${r.floorN}</button><button class="btn" data-a="daily-go">Start over</button>`:'<button class="btn main" data-a="daily-go">Light today\'s flame</button>'}<button class="btn" data-a="title">Back</button></div><p class="dfoot" id="dcd">${dailyFoot()}</p>`);
 ov.classList.add('menu','dl');const m=ov.querySelector('.btn.main');if(m)scFocus(m)}
// while the Daily Flame screen is open: today's hero, the clock, and the new crypt when the day turns
function dailyTick(){const c=document.getElementById('dpc');if(!c)return;if(dlDay!==Daily.today()){showDaily();return}drawHero(c,Daily.spec(dlDay).hero,false);const e=document.getElementById('dcd'),t=dailyFoot();if(e&&e.textContent!==t)e.textContent=t}
let dEnd=null;
function dailyOver(){state='over';Save.clearDailyRun();const n=Daily.score(RS.d),old=Daily.best(daily.day);Ads.track('daily_score',n);dEnd={day:daily.day,n,d:RS.d,top:Daily.record(daily.day,n),lit:old===null};dailyEnd();dEnd.lit=false}
function dailyEnd(){const e=dEnd,d=e.d,p=Daily.PTS,late=e.day!==Daily.today(),b=Daily.best(e.day);
 endScreen(d.w?'won':'over',`<h2>${d.w?'The core burns again':'Your flame went out'}</h2><div class="dbig">${pts(e.n)}</div><p class="dtop">${e.top?`Your best ${late?'that day':'today'}`:`Your best ${late?'that day':'today'}: ${pts(b)}`}</p><p class="dpts">${[many(d.f,'floor')+' cleared '+pts(d.f*p.floor),many(d.b,'boss')+' '+pts(d.b*p.boss),(d.k===1?'1 enemy':pts(d.k)+' enemies')+' '+pts(d.k*p.enemy),...(d.w?['victory '+pts(p.win)]:[])].map(x=>`<span>${x}</span>`).join(' · ')}</p>${wickRow(e.lit?e.day:'')}<p class="dfoot">${Daily.streak()?burning(Daily.streak())+'. ':''}${late?'A new crypt is open.':'A new crypt opens tomorrow.'}</p><div class="row"><button class="btn main" data-a="retry">${late?"Today's crypt":'Try again'}</button><button class="btn" data-a="daily-share">Share score</button><button class="btn" data-a="daily">Back</button></div>`);
 ov.classList.add('dl')}
// the text to share: date, the day's best score, seven candles; the link only where links are allowed
function shareText(){const [y,m,d]=dEnd.day.split('-').map(Number),mo=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1];
 return `Candle Crypt · Daily Flame\n${d} ${mo} ${y} · ${pts(Daily.best(dEnd.day)||0)} points\n${Daily.last7().map(x=>x.lit?'🕯️':'▫️').join('')}${PORTAL?'':'\n'+GAMEURL}`}
async function dailyShare(b){const t=shareText();let ok=false;try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(t);ok=true}}catch(e){}
 if(!ok)ok=copyOld(t);if(ok){b.textContent='Copied ✓';return}
 show(`<h2>Share score</h2><p>Select the text and copy it.</p><textarea class="sccode" id="dsh" rows="4" readonly spellcheck="false" aria-label="Your score">${t}</textarea><div class="row"><button class="btn main" data-a="daily-end">Back</button></div>`);
 ov.classList.add('dl');const a=document.getElementById('dsh');a.focus({preventScroll:true});a.setSelectionRange(0,t.length)}
// the old way to copy, for pages where the clipboard is closed (some frames and in-app browsers)
function copyOld(text){const t=document.createElement('textarea');let ok=false;t.value=text;t.readOnly=true;t.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text';document.body.append(t);
 try{t.focus({preventScroll:true});t.setSelectionRange(0,text.length);ok=document.execCommand('copy')}catch(e){}t.remove();return ok}
/* Build 42: in an in-app browser the title (and only the title) suggests opening the game in the real browser.
   Android gets a real link, used only when the player taps it; iPhone has no such link, so it gets the instruction. */
const GAMEURL='https://zengrovegames.itch.io/candle-crypt',
 INTENT='intent://zengrovegames.itch.io/candle-crypt#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end',
 INAPP_HOW='Tap ••• and choose Open in browser';
let inappOff=false,inappHint=false,inappT=0;
function inappBox(){if(PORTAL||!INAPP||inappOff||state!=='title'||ov.querySelector('.inapp'))return;const d=document.createElement('div');d.className='inapp';
 d.innerHTML=`<p>For smooth play, open this game in your browser.<span class="iahow" role="status"${ANDROID&&!inappHint?' hidden':''}>${INAPP_HOW}</span></p><div class="iarow">${ANDROID?`<a class="btn main" data-a="ia-open" target="_top" href="${INTENT}">Open in browser</a>`:''}<button class="btn" data-a="ia-copy">Copy link</button><button class="lnk" data-a="ia-off">Play here anyway</button></div>`;
 ov.prepend(d);ov.classList.add('hasinapp')}
function inappAction(a,b){if(a==='ia-off'){inappOff=true;clearTimeout(inappT);const d=ov.querySelector('.inapp');if(d)d.remove();ov.classList.remove('hasinapp');const p=ov.querySelector('[data-a=continue],[data-a=start]');if(p)p.focus({preventScroll:true})}
 else if(a==='ia-copy')inappCopy(b);
 else if(a==='ia-open'){ // the link does the work; if the page is still in view 1.5 seconds later, it did nothing here
  let left=false;const gone=()=>{if(document.hidden)left=true};document.addEventListener('visibilitychange',gone);clearTimeout(inappT);
  inappT=setTimeout(()=>{document.removeEventListener('visibilitychange',gone);if(left||document.hidden)return;inappHint=true;const h=ov.querySelector('.iahow');if(h)h.hidden=false},1500)}}
async function inappCopy(b){let ok=false;try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(GAMEURL);ok=true}}catch(e){}
 if(!ok)ok=copyOld(GAMEURL);
 if(ok)b.textContent='Copied ✓';else{const h=ov.querySelector('.iahow');if(h){h.textContent='zengrovegames.itch.io/candle-crypt';h.hidden=false}}}
/* ---------- Build 49: the big picture behind the title, the defeat and the victory (js/scene.js) ----------
   Two canvases fill the overlay: the first is painted when something changes (size, hero), the second has only flames and smoke.
   The words and buttons are ordinary HTML; the picture looks where they ended up and builds itself around them:
   the heroes stand on their own buttons (.hb), and one empty place (.slot) keeps room for the candle on the other screens. */
const SCHTML='<div class="sc" aria-hidden="true"><canvas></canvas><canvas></canvas></div>';
let scn=null; // {mode:'title'|'new'|'over'|'won', ...} while such a screen is open
const CALM=matchMedia('(prefers-reduced-motion:reduce)'),FOOT={candle:14,tallow:15,match:16,lantern:17,tealight:12};
function setScene(mode){scn={mode,key:'',live:[],odd:0};sceneFit()}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(scn)scn.w=0}); // measured with other letters: once more
function titleScene(){ov.classList.add('scn');document.body.classList.add('titled');setScene(ov.classList.contains('newp')?'new':'title')}
// the size of the screen decides the size of the words (--u) and where they stand: beside the picture, or under it on upright phones (.pt)
function sceneFit(){const w=ov.clientWidth,h=ov.clientHeight;if(!w||!h)return;
 const n=ov.childElementCount+ov.querySelectorAll('.inapp [hidden]').length;if(w!==scn.w||h!==scn.h||n!==scn.n){scn.w=w;scn.h=h;scn.n=n;const pt=w<h*1.1,u=pt?lim(Math.min(w/390,h/640),.8,1.9):lim(Math.min(w/1024,h/576),.5,2.4);scn.pt=pt;scn.u=u;ov.classList.toggle('pt',pt);ov.classList.toggle('lo',!pt&&h<=430);let z=u;const fit=()=>ov.style.setProperty('--u',z+'px');fit();while(z>(pt?.62:.5)&&ov.scrollHeight>h+1){z*=.96;fit()}} // many relics, a new hero, long names: the words get a little smaller rather than fall off
 const el=ov.querySelector(scn.mode==='title'?'.hrow':'.slot');if(!el)return;const o=ov.getBoundingClientRect(),b=el.getBoundingClientRect(),x=b.left-o.left,y=b.top-o.top+ov.scrollTop,q=Math.min(dpr,Math.sqrt(4e6/(w*h)));
 const key=[w,h,x,y,b.width,b.height,q,ci,scn.mode==='title'?CHARS.map(c=>Ach.heroOpen(c.id)):''].join();if(key===scn.key)return;scn.key=key;paintScene({x,y,w:b.width,h:b.height},q)}
// a hero on its own small canvas, with its flame left out: heroPic says where the flame goes. asleep: its flame is out; dark: still locked
const heroPics=new Map();
function heroPic(id,px,dark){px=Math.max(.5,Math.round(px*8)/8);const key=id+px+dark;let r=heroPics.get(key);if(r)return r;const c=document.createElement('canvas'),g=c.getContext('2d'),old=ctx,fire=Look.flame;let fl=null;c.width=Math.ceil(60*px);c.height=Math.ceil(70*px);g.scale(px,px);
 ctx=g;Look.flame=(a,x,y,s)=>{fl=[x-30,y-52-FOOT[id],s]};try{drawBody(id,30,52,0,.1)}finally{ctx=old;Look.flame=fire}
 r={c:dark?Scene.dark(c,1.1*px):c,fl:dark?null:fl};if(heroPics.size>40)heroPics.clear();heroPics.set(key,r);return r}
function putHero(c,id,x,y,s,q,dark){const p=heroPic(id,s*q,dark);c.drawImage(p.c,x-30*s,y-(52+FOOT[id])*s,60*s,70*s);if(p.fl)scn.live.push([x+p.fl[0]*s,y+p.fl[1]*s,p.fl[2]*s])}
// the shape of whoever gave the last hit, big and dim behind the candle (a long horn or pole points aside, not into it). Painted from a copy, on its own canvas, without chance and without sparks
function foeShape(c,x,y,size,q){const tall=endBy.kind==='devourer'?1:endBy.kind==='moth'?.4:['taper','mirror','squib'].includes(endBy.type)?(ov.classList.contains('pt')?1.3:.7):0;y+=size*.36*tall;size*=1-.2*tall; // a high head, wide wings or a flame on top: all of it stays in the picture
 const e={...endBy,x:P.x,y:P.y-30,t:1.2,wind:0,ch:0,stun:0,inv:0,flash:0,burn:0,wake:0,app:0,champ:false,vx:0,vy:0,st:9,opn:0,blow:0,shut:0,air:0,fed:0,full:0,dz:0,got:0,shield:0,look:{charger:2.45,snuffer:2.9}[endBy.type]},R=reach(e,30),k=size/(e.type==='boss'?e.r:e.r*1.25),n=Math.ceil(2*R*k*q),o=document.createElement('canvas'),g=o.getContext('2d'),old=ctx,rnd0=Math.random,ps=parts;o.width=o.height=n;g.setTransform(k*q,0,0,k*q,(R-e.x)*k*q,(R-e.y)*k*q);
 const sc=cur.sconces,sp=Look.sprite;ctx=g;noShadow=true;parts=[];cur.sconces=[];Math.random=()=>.999;
 Look.sprite=(key,w,h,paint)=>{const z=document.createElement('canvas'),a=k*q*1.1;z.width=Math.ceil(w*a);z.height=Math.ceil(h*a);const t=z.getContext('2d');t.scale(a,a);t.translate(w/2,h/2);paint(t);return{c:z,w:z.width/a,h:z.height/a,x:w/2,y:h/2}}; // its stones as sharp as this size asks
 try{paintEnemy(e)}finally{ctx=old;noShadow=false;parts=ps;cur.sconces=sc;Math.random=rnd0;Look.sprite=sp}
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(12,6,20,.5)';g.fillRect(0,0,n,n);const m=R*k;c.save();c.shadowColor='rgba(150,100,170,.5)';c.shadowBlur=16*q;c.drawImage(o,x-m,y-m,2*m,2*m);c.restore();
 if(e.kind==='warden')for(const s of[-1,1])Look.glow(c,x+s*12.6*k*e.r/38,y-4.4*k*e.r/38,24*k*e.r/38,'255,176,60',.8);
 else if(Bosses.R[e.kind]){const z=k*e.r/Bosses.R[e.kind];for(const [X,Y,r] of Bosses.eyes(e.kind,e.t,e.eo||0)){const q=e.phase===3?EYEC.eclipse:EYEC[e.kind];Look.glow(c,x+X*z,y+Y*z,(2+r*3.2)*z,q,.8);circ2(c,x+X*z,y+Y*z,r*.62*z,q)}}}
const circ2=(c,x,y,r,q)=>{c.fillStyle=`rgb(${q})`;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const EYEC={brood:'255,176,60',wraith:'214,170,255',molten:'255,214,110',eclipse:'255,90,150',moth:'255,140,60',devourer:'180,140,255'};
function paintScene(b,q){const {w,h,mode,pt,u}=scn,C=ov.querySelectorAll('.sc canvas'),c=C[0].getContext('2d',{alpha:false});scn.live=[];scn.ember=null;scn.done=false;
 const cx=b.x+b.w/2,B=b.y+b.h;let gy,feet,half,step=0,s=1;
 if(mode==='title'){step=b.w/CHARS.length;s=Math.min(step/42,b.h/72);feet=B-33*lim(s/2,.7,1.4);gy=feet-(pt?36:64)*u;half=Math.min(b.w*(pt?.5:.52),gy*.9,(w-cx)*(pt?.9:.82))}
 else if(pt){feet=B-14*u;gy=feet-34*u;half=Math.min(b.w*.44,gy*.9)}
 else{gy=h*(mode==='new'?.7:.68);feet=gy+(h-gy)*(mode==='new'?.42:mode==='over'?.4:.36);half=Math.min(h*.44,b.w*.44)}
 const o=scn.o={w,h,cx,gy,half,k:pt?Math.max(.6,half/200):u,mood:mode==='over'?'dead':mode==='won'?'born':'dying',side:pt?'down':'left',words:B};
 for(const x of C){x.width=Math.round(w*q);x.height=Math.round(h*q)}c.drawImage(Scene.back(o,q),0,0);c.scale(q,q);
 if(mode==='title'){const X=i=>b.x+(i+.5)*step,S=i=>i===ci?s*1.32:s*.95,y=i=>i===ci?feet+4*s:feet,open=CHARS.map(k=>Ach.heroOpen(k.id));if(open[ci])Scene.glow(c,X(ci),y(ci),S(ci));
  CHARS.forEach((k,i)=>{if(!open[i])Look.oval(c,X(i),y(i)+1,14*S(i),3.6*S(i),'rgba(0,0,0,.45)');else if(i!==ci)Look.oval(c,X(i),y(i)+1,13*S(i),3.4*S(i),'rgba(0,0,0,.4)')});
  CHARS.forEach((k,i)=>{putHero(c,k.id,X(i),y(i),S(i),q,!open[i]);if(!open[i])Scene.lock(c,X(i),y(i)+(i===ci?15:16)*lim(s/2,.7,1.4),lim(s/2.1,.72,1.4))})}
 else if(mode==='new'){s=pt?b.h*.72/52:5.2*u;Scene.glow(c,cx,feet,s*.9);putHero(c,'candle',cx,feet,s,q)}
 else if(mode==='over'){s=pt?b.h/100:3.6*u;if(endBy)foeShape(c,cx,pt?b.y+b.h*.44:h*.42,pt?b.h*.27:99*u,q);scn.ember=[...Scene.melted(c,cx,feet,s),s]}
 else{step=pt?b.w/5.3:Math.min(84*u,b.w/5.4);s=pt?Math.min(step/36,b.h/90):step/37;const L=CHARS.map((k,i)=>i).filter(i=>i!==ci),at=[-1.06,1.06,-2,2],lit=i=>i===ci||Ach.heroOpen(CHARS[i].id); // the one who did it stands in the middle, burning
  const row=[...L.map((i,j)=>[i,cx+at[j]*step,feet-(j>1?4*s:0),s]),[ci,cx,feet+5*s,s*1.45]];for(const [i,x,y,z] of row)if(lit(i))Scene.glow(c,x,y,z*.62);
  for(const [i,x,y,z] of row){Look.oval(c,x,y+1,14*z,3.6*z,'rgba(0,0,0,.45)');putHero(c,CHARS[i].id,x,y,z,q,!lit(i));if(!lit(i))Scene.lock(c,x,y+7*z,lim(z/2.1,.72,1.6))}}
 scn.q=q;sceneFire()}
function sceneFire(){const C=ov.querySelectorAll('.sc canvas')[1],c=C.getContext('2d'),q=scn.q,t=CALM.matches?1:now,F=flameCol();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,C.width,C.height);c.scale(q,q);Scene.flames(c,scn.o,t);
 for(const [x,y,s] of scn.live)Look.flame(c,x,y,s,t+x*.01,F.o,F.i,Math.sin(t*2.6+x)*.09);if(scn.ember)Scene.smoke(c,scn.ember[0],scn.ember[1],scn.ember[2],t);scn.done=true}
// every frame while the picture is up: has anything moved? then the fire, 30 times a second at most. Nothing of this runs during play
function sceneTick(){sceneFit();scn.odd^=1;if(scn.odd&&scn.done||CALM.matches&&scn.done)return;sceneFire()}
/* the names of the relics on the defeat and victory screens: the nearest one to the mouse or the finger */
function nameRelic(el){const r=ov.querySelector('.rl'),t=r&&r.querySelector('.tip');if(!t)return;r.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));t.hidden=!el;if(!el)return;el.classList.add('on');t.innerHTML='<b></b><span></span>';t.firstChild.textContent=el.dataset.n;t.lastChild.textContent=el.dataset.d;
 const m=el.offsetLeft+el.offsetWidth/2;t.style.left=lim(m-t.offsetWidth/2,0,Math.max(0,r.clientWidth-t.offsetWidth))+'px';t.style.top=el.offsetTop-t.offsetHeight-5+'px'}
function relicAt(e){const r=e.target.closest&&e.target.closest('.rl');if(!r){nameRelic(null);return}let n=null,d=1e9;for(const x of r.querySelectorAll('[data-n]')){const b=x.getBoundingClientRect(),q=Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2);if(q<d){d=q;n=x}}nameRelic(d<60?n:null)}
for(const ev of['pointermove','pointerdown'])ov.addEventListener(ev,e=>{if(scn)relicAt(e)});ov.addEventListener('pointerleave',e=>{if(scn&&e.pointerType==='mouse')nameRelic(null)});
function stepRelic(d){if(!scn||ov.hidden||(state!=='over'&&state!=='won'))return;const L=[...ov.querySelectorAll('.rl [data-n]')];if(L.length)nameRelic(L[(L.findIndex(x=>x.classList.contains('on'))+d+L.length+(d<0&&!L.some(x=>x.classList.contains('on'))?1:0))%L.length])}
function drawHero(c,id,dark){if(!c)return;const want=Math.round(72*dpr);if(c.width!==want){c.width=want;c.height=want}
 const g=c.getContext('2d'),old=ctx;ctx=g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,want,want);g.setTransform(dpr*1.35,0,0,dpr*1.35,0,0);
 const x=26.7,y=37,gl=g.createRadialGradient(x,y-12,1,x,y-12,22);gl.addColorStop(0,'rgba(255,190,80,.5)');gl.addColorStop(1,'rgba(255,190,80,0)');g.fillStyle=gl;g.fillRect(0,0,54,54);
 try{drawBody(id,x,y,0,1)}finally{ctx=old}
 if(dark){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(34,20,42,.74)';g.fillRect(0,0,54,54);g.globalCompositeOperation='source-over';ctx=g;try{circ(42,43,9,'rgba(13,8,17,.92)');g.save();g.translate(42,42);g.scale(.62,.62);padlock(0,0,'#cbb6c6');g.restore()}finally{ctx=old}}}
renderPick();
bankDaily();quietRoom();addContinue();dailyTag();newTitle();inappBox();titleScene();
/* phones often close a tab without any warning: save whenever the page goes out of view */
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveRun()});
/* iOS can suspend audio after a call or app switch: wake it on the next tap or key */
for(const ev of['pointerdown','touchend','keydown'])document.addEventListener(ev,()=>{playerBack();Sound.init();if(EMBED)try{window.focus()}catch(e){}},{passive:true});window.addEventListener('pagehide',()=>{saveRun();sendEnd()});
let last=performance.now();
/* while an ad plays: freeze the game, silence everything, then carry on. An ad that opens late, in the middle of play, leaves the pause menu behind.
   A click on the ad takes the focus away from the game: ask for it back, or the player would seem to have left */
Ads.init({onPause(late){if(late&&state==='play')togglePause();adActive=true;Input.reset();Sound.pauseAll()},
 onResume(){adActive=false;if(Sound.away)try{window.focus();if(document.hasFocus())playerBack()}catch(e){}Sound.resumeAll();last=performance.now()},
 onCover(){if(state==='play')togglePause()}});
/* Build 43: without full screen the "turn your phone" screen can come up in the middle of a run (nothing locks the rotation):
   the game waits behind it */
const PORTRAIT=matchMedia('(orientation:portrait)'),turnWait=()=>NOFS&&PORTRAIT.matches&&document.body.classList.contains('fs');
/* Automatic quality: if real frames stay under ~45 per second for 2 seconds of play, draw fewer pixels (2, 1.5, 1, 0.75).
   One step per 2 seconds at most and never back up until the page is reloaded. The first 2 seconds of every stretch of play
   (start, after a pause, after a hidden tab) are not counted. ?quality=full turns it off, only on localhost (video capture). */
const QSTEPS=[1.5,1,0.75],QFPS=45,QMS=2000,QFULL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/[?&]quality=full\b/.test(location.search);
let qWarm=0,qT=0,qN=0;
function quality(ms){if(QFULL)return;if(state!=='play'||adActive||document.hidden||ms>1000){qWarm=qT=qN=0;return}
 if(qWarm<QMS){qWarm+=ms;return}
 qT+=ms;qN++;if(qT<QMS)return;const fps=qN*1000/qT;qT=qN=0;if(fps>=QFPS)return;
 const next=QSTEPS.find(q=>q<dpr);if(next)setQuality(next)}
function setQuality(q){dpr=q;resize()} // the rooms are painted again from the same numbers, so nothing on the floor moves
document.addEventListener('visibilitychange',()=>{qWarm=qT=qN=0});
function loop(t){quality(t-last);const dt=Math.min(0.033,Math.max(0,(t-last)/1000));last=t;now=t/1000;frameK=dt*60;if(state==='play'&&!adActive&&!turnWait())update(dt);
 if(cur&&P){const d=P.hp<=2?1:Math.max(0,1-P.hp/P.maxHp)*0.8;Sound.music.set({on:state==='play'||state==='pause',biome:Math.max(0,BIOMES.indexOf(CB)),combat:cur.en.length>0,boss:cur.type==='boss'&&cur.en.length>0,danger:state==='pause'?0:d})}
 const playing=state==='play'&&!adActive;if(playing!==wasPlaying){wasPlaying=playing;if(playing)Ads.gameplayStart();else Ads.gameplayStop()}
 const aimOn=Input.mouse.on&&state==='play'&&!adActive;if(aimOn!==aimCls){aimCls=aimOn;document.body.classList.toggle('mouseaim',aimOn)}
 if(Input.padSeen&&!padCls){padCls=true;document.body.classList.add('haspad')}
 if(scn&&!ov.hidden)sceneTick();else{draw();if(state==='play'&&!adActive)prepStep()}if(toastOn&&ov.hidden)toastBanner(); // the big picture covers the whole room: no need to paint both
 if(state==='title')dailyTick();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
}
