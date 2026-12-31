/* DRAFT for build 53: how the nine new small enemies behave. This is reference, taken out of a prototype; it does not run by itself.
   Names of the game are used as they are (P, cur, eb, tears, shoot, hurt, damage, puff, snd, lim, rnd ...). s = the health step of the floor.
   P.shot = seconds since a spark was thrown, counted down from .12 */
const NEWFOE={rat:'A Tallow Rat',mimic:'A Wax Mimic',draft:'A Draft',glass:'A Glassback',mirror:'Your Reflection',squib:'A Squib',toad:'A Cinder Toad',taper:'A Black Taper',gulper:'An Ember Gulper'};

/* who lives where: the number is how often */
const ROSTER=[
 [['bat',3],['slime',3],['spider',2],['skull',2],['rat',2],['ghost',2,2]],
 [['draft',2.4],['rat',1.4],['charger',2],['spider',2],['ghost',1],['slime',1],['gloom',1],['eye',1,4]],
 [['wisp',2],['glass',2],['eye',2],['mirror',1.4],['ghost',1],['bat',1],['skull',1]],
 [['squib',2],['toad',2],['charger',1.4],['spider',1.4],['gloom',1],['eye',1],['rat',1]],
 [['gulper',2],['taper',1.2],['toad',1],['wisp',1.2],['ghost',1.2],['squib',1],['draft',1],['charger',1]]];
const ONLY={mirror:1,taper:1,wisp:2,draft:2,gulper:2,glass:3,eye:2,gloom:2};
function pickFoe(have){const A=ROSTER[BIOMES.indexOf(CB)].filter(([t,w,f])=>(!f||floorN>=f)&&!(ONLY[t]&&have.filter(h=>h===t).length>=ONLY[t]));let s=A.reduce((a,q)=>a+q[1],0)*rand();for(const q of A){s-=q[1];if(s<=0)return q[0]}return A[0][0]}

/* ---- numbers ---- */
function labMk(e,type,s){const A={rat:{r:10,hp:3.2*s,spd:128+floorN*3},mimic:{r:14,hp:11*s,jt:.2,st:1.2,slp:1,opn:0},draft:{r:13,hp:5*s,st:rnd(1.4,2.6),blow:0},glass:{r:14,hp:7*s,spd:52,ct:rnd(1.6,2.6),shut:0},mirror:{r:12,hp:8*s,sc:0},squib:{r:12,hp:3*s,lit:0,wt:0,wa:rnd(0,6.28)},toad:{r:15,hp:9*s,jt:rnd(.8,1.6),air:0},taper:{r:12,hp:7*s},gulper:{r:15,hp:12*s,spd:46+floorN,fed:0,full:0}}[type];if(A)Object.assign(e,A)}

/* ---- how they move. ux,uy: towards the player, d: distance ---- */
const fires=()=>cur.fire||(cur.fire=[]);
function labAI(e,dt,dx,dy,d,ux,uy){const ty=e.type;
 if(ty==='rat'){const slow=roomLit()?.8:1;if(e.hole){const X=e.hole.x-e.x,Y=e.hole.y-e.y,l=Math.hypot(X,Y)||1;e.ht=(e.ht||0)+dt;if(l<16||e.ht>6){e.vx=e.vy=0;e.dig=(e.dig||0)+dt;if(Math.random()<dt*24)puff(e.x,e.y,'#8a7a6a',1);if(e.dig>.7){e.dead=1;e.hole.gone=1;puff(e.x,e.y,'#cbb594',10);snd(720,.12,'sine',.05);snd(480,.16,'sine',.05)}}else{const w=Math.sin(e.t*9)*.35;e.vx=(X/l-Y/l*w)*132;e.vy=(Y/l+X/l*w)*132}}
  else if(e.fl>0){e.fl-=dt;const a=Math.atan2(-uy,-ux)+Math.sin(e.t*4)*.5;e.vx=Math.cos(a)*170;e.vy=Math.sin(a)*170;if(e.x<T+e.r+3||e.x>W-T-e.r-3)e.vy=(e.y<CY?1:-1)*170;if(e.y<T+e.r+3||e.y>H-T-e.r-3)e.vx=(e.x<CX?1:-1)*170}
  else{const w=Math.sin(e.t*7)*.7;e.vx=(ux-uy*w)*e.spd*slow;e.vy=(uy+ux*w)*e.spd*slow;if(d<e.r+P.r+2&&P.inv<=0){const n=Math.min(P.coins,2);P.coins-=n;if(n){e.got=(e.got||0)+n;let bd=-1;for(const [x,y,a] of[[T+13,CY-82,-1.571],[W-T-13,CY-82,1.571],[CX-150,H-T-13,3.1416],[CX+150,H-T-13,3.1416]]){const q=Math.hypot(x-P.x,y-P.y);if(q>bd){bd=q;e.hole={x,y,a}}}(cur.holes=cur.holes||[]).push(e.hole);snd(900,.1,'square',.03)}else e.fl=1.2}}e.x+=e.vx*dt;e.y+=e.vy*dt;e.face=e.vx<0?-1:1}
 else if(ty==='mimic'&&e.slp){if(d<74||e.hp<e.mhp){e.slp=0;e.opn=1.5;snd(150,.4,'sawtooth',.07)}}
 else if(ty==='mimic'&&e.opn>0){const was=e.opn;e.opn-=dt;if(was>1&&e.opn<=1){snd(210,.25,'sawtooth',.06);puff(e.x,e.y-8,'#f3e6cc',14);shake=Math.max(shake,.15)}}
 else if(ty==='mimic'){e.jt-=dt;e.st-=dt;if(e.jt<=0){const a=Math.atan2(uy,ux);e.vx=Math.cos(a)*290;e.vy=Math.sin(a)*290;e.jt=.85;snd(200,.08,'square',.03)}const f=Math.pow(.02,dt);e.x+=e.vx*dt;e.y+=e.vy*dt;e.vx*=f;e.vy*=f;if(e.st<=0){e.st=2.3;const a=Math.atan2(dy,dx);for(let i=-1;i<=1;i++)shoot(e.x,e.y,a+i*.3,150+floorN*8,'#ffb12e');snd(260,.15,'sawtooth',.04)}}
 else if(ty==='draft'){const want=165,k=d>want+20?1:d<want-30?-1:0;e.x+=(ux*k*46-uy*30*Math.sin(e.t*.7))*dt;e.y+=(uy*k*46+ux*30*Math.sin(e.t*.7))*dt;
  if(e.blow>0){e.blow-=dt;const c=Math.cos(e.ba),s=Math.sin(e.ba),inC=(x,y,m=1)=>{const X=x-e.x,Y=y-e.y,l=X*c+Y*s;return l>0&&l<280&&Math.abs(-X*s+Y*c)<(24+l*.34)*m?1-l/360:0};
   const q=inC(P.x,P.y);if(q&&!P.fly){const nx=P.x+c*190*q*dt,ny=P.y+s*190*q*dt;P.x=lim(nx,T+P.r,W-T-P.r);P.y=lim(ny,T+P.r,H-T-P.r);for(const k2 of cur.rocks)pushOut(P,k2)}for(const b of tears){const g=inC(b.x,b.y);if(g){b.vx+=c*900*g*dt;b.vy+=s*900*g*dt}}
   for(const g of cur.sconces)if(g.lit&&inC(g.x,g.y+12,.8)&&(e.sn=(e.sn||0)+dt)>.5){e.sn=0;if(snuff(g))puff(g.x,g.y-20,'#8a8090',12)}
   if(e.blow<=0)e.st=rnd(2.6,3.6)}else{e.st-=dt;if(e.st<=.6&&!e.ba0){e.ba0=1;snd(300,.5,'sine',.03)}if(e.st>.6||!e.ba0)e.ba=Math.atan2(dy,dx);if(e.st<=0){e.blow=1.15;e.ba0=0;Sound.hiss(.9,.06,900)}}}
 else if(ty==='glass'){e.ct-=dt;if(e.ct<=0){e.shut=e.shut?0:1;e.ct=e.shut?1.5:rnd(2,2.8);snd(e.shut?900:600,.1,'triangle',.03)}if(!e.shut){e.x+=ux*e.spd*dt;e.y+=uy*e.spd*dt;e.face=ux<0?-1:1}}
 else if(ty==='mirror'){const tx=2*CX-P.x,ty2=2*CY-P.y,X=tx-e.x,Y=ty2-e.y,l=Math.hypot(X,Y)||1,v=Math.min(l*6,P.spd*.92);e.x+=X/l*v*dt;e.y+=Y/l*v*dt;e.sc-=dt;if(P.shot>0&&e.sc<=0){e.sc=Math.max(.5,P.rate*1.5);shoot(e.x,e.y-6,Math.atan2(-P.ay,-P.ax),190+floorN*6,'#7fb0ff')}}
 else if(ty==='squib'){if(e.lit>0){e.lit-=dt;const v=132+floorN*3;e.x+=ux*v*dt;e.y+=uy*v*dt;if(e.lit<=0||d<e.r+P.r+4)squibBang(e)}else{e.wt-=dt;if(e.wt<=0){e.wa=rnd(0,6.28);e.wt=rnd(.8,1.8)}e.x+=Math.cos(e.wa)*34*dt;e.y+=Math.sin(e.wa)*34*dt;if(d<96)lightFuse(e)}}
 else if(ty==='toad'){if(e.air>0){e.air-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.air<=0){fires().push({x:e.x,y:e.y+8,r:30,t:3.4});for(let i=0;i<6;i++)shoot(e.x,e.y,i*Math.PI/3+e.t,118+floorN*5,'#ff9a3a');shake=Math.max(shake,.12);snd(90,.25,'square',.05);puff(e.x,e.y+8,'#ff8a3e',12);e.jt=rnd(1.4,2.1)}}else{e.jt-=dt;if(e.jt<=0){const l=Math.min(200,d);e.air=.56;e.vx=ux*l/.56;e.vy=uy*l/.56;snd(330,.15,'triangle',.04)}}}
 else if(ty==='taper'){for(const o of cur.en)if(o!==e&&!o.dead&&o.type!=='taper'&&o.type!=='boss'&&Math.hypot(o.x-e.x,o.y-e.y)<185)o.shield=.12}
 else if(ty==='gulper'){if(e.full>0){e.full-=dt;if(e.full<=0){for(let i=0;i<12;i++)shoot(e.x,e.y,i*Math.PI/6,150+floorN*5,'#ffb12e');snd(180,.4,'sawtooth',.06);puff(e.x,e.y,'#ffb12e',22);e.dz=1.8;e.fed=0}}else if(e.dz>0)e.dz-=dt;else{e.x+=ux*e.spd*dt;e.y+=uy*e.spd*dt}}}
function lightFuse(e){if(e.lit>0||e.dead)return;e.lit=1.5;snd(1400,.5,'sawtooth',.02);puff(e.x,e.y-20,'#ffe38a',8)}
function squibBang(e){if(e.dead)return;e.lit=0;e.dead=1;e.boom=1;RS.kills++;booms.push({x:e.x,y:e.y,l:.35,R:64,warm:1});sparkBurst(e.x,e.y,34,['#ffe38a','#ffb12e','#ff6a3e','#fff2c0']);shake=Math.max(shake,.3);Sound.hiss(.4,.12,1300);snd(120,.35,'sawtooth',.07);if(Math.hypot(P.x-e.x,P.y-e.y)<58+P.r)hitSrc=e,hurt(1);
 for(const o of cur.en)if(o!==e&&!o.dead&&!(o.app>0)&&Math.hypot(o.x-e.x,o.y-e.y)<82+o.r){if(o.type==='squib')o.lit=Math.min(o.lit||9,.18);else damage(o,7*(1+.35*(floorN-1)))}for(const q of cur.sconces)if(Math.hypot(q.x-e.x,q.y-e.y)<90)lightSc(q)}

/* ---- a spark touches an enemy: true = it stops here and does no more ---- */
function labHit(b,e){if(e.type==='glass'&&e.shut){if(!(e.rf>now)){e.rf=now+.22;let X=b.x-e.x,Y=b.y-e.y,l=Math.hypot(X,Y)||1;X/=l;Y/=l;const q=2*(b.vx*X+b.vy*Y);let vx=b.vx,vy=b.vy;if(q<0){vx-=q*X;vy-=q*Y}shoot(e.x+X*(e.r+5),e.y+Y*(e.r+5),Math.atan2(vy,vx),215,'#bff2ff');Object.assign(eb[eb.length-1],{rb:e,dm:b.dmg})}puff(b.x,b.y,'#dff8ff',5);snd(1500,.08,'triangle',.03);return true}
 if(e.type==='squib'){lightFuse(e);puff(b.x,b.y,'#ffe38a',3);return true}
 if(e.type==='gulper'&&!(e.dz>0)){if(e.full>0)return true;e.fed++;damage(e,b.dmg*.35);puff(b.x,b.y,'#ffb12e',3);snd(500+e.fed*60,.06,'sine',.03);if(e.fed>=6&&!e.dead){e.full=.75;snd(240,.7,'sine',.05)}return true}
 return false}
/* before damage is taken off:  if(e.shield>0)n*=.35;  if(e.type==='glass'&&e.shut)n*=.25;
   the shot a Glassback sends back (rb = who sent it, dm = its damage) also hits other enemies, before the player is checked:
   if(b.rb){const o=cur.en.find(o=>o!==b.rb&&!o.dead&&!(o.app>0)&&!(o.wake>0)&&dist(b,o)<b.r+o.r);if(o){b.dead=1;damage(o,b.dm);puff(b.x,b.y,'#dff8ff',6);continue}}
   touching hurts, except: a toad in the air, a Squib (only its bang hurts)
   rocks do not stop: draft, mirror, a toad in the air
   every frame: e.shield-=dt; fires burn out and hurt who stands in them: Math.hypot(P.x-f.x,(P.y-f.y)*1.5)<f.r-6 */

/* ---- when it dies ----
   rat: gives back every ember it holds.  mimic: two pieces of loot, and 35% a "?" item */

/* ---- the Mimic as a chest: 16% of the brown chests from floor 2 on. At 74 units the chest becomes the enemy with slp=0, opn=1.5, wake=0
   banner: 'Wax Mimic' / 'That was no chest' ---- */

/* ---- light over the darkness: mirror, a lit squib and gulper have a hole of 44 (.6), a fire on the floor 54 (.7)
   eyes in the dark: rat #ffce7a, draft #bff5e4, glass #9fe4ff, mirror #8fbcff, toad #ffa04a, taper #b78aff, gulper #ffb12e, squib #ffd27a ---- */

/* ---- drawing ---- */
function labLook(e){const F=Foes.d[e.type];if(!F)return false;const k=e.r/F.r,a=Math.atan2(P.y-e.y,P.x-e.x),o={a};
 if(e.type==='rat'){o.f=e.face||1;o.got=e.got}if(e.type==='mimic')o.atk=e.slp||e.opn>1?0:1;if(e.type==='draft')o.atk=e.blow>0?1:0;if(e.type==='glass')o.f=e.face||1;if(e.type==='squib')o.ch=e.lit>0?1:0;if(e.type==='toad')o.ch=e.air>0?Math.sin(lim(1-e.air/.56,0,1)*Math.PI):0;if(e.type==='gulper')o.atk=e.full>0?1:Math.min(1,e.fed/6)*.6;
 ctx.save();ctx.translate(e.x+(e.opn>1?Math.sin(now*60)*1.6:0),e.y);
 ctx.scale(k,k);if(o.f&&e.type==='glass'){ctx.scale(o.f,1)}Foes.flat=noShadow;F.d(ctx,e.t,o);Foes.flat=0;
 if(e.type==='glass'&&e.shut){ctx.strokeStyle=`rgba(235,253,255,${.6+.3*Math.sin(now*12)})`;ctx.lineWidth=2.4;ctx.beginPath();ctx.ellipse(0,-3,20,17,0,0,7);ctx.stroke()}ctx.restore();
 if(e.dz>0&&e.type==='gulper'&&!noShadow)dizzy(e.x,e.y-e.r-13,Math.min(1,e.dz*3));return true}
/* little stars that go round over a head: now is the time to hit */
function dizzy(x,y,al){for(let i=0;i<4;i++){const a=now*4.4+i*1.571,X=x+Math.cos(a)*15,Y=y+Math.sin(a)*5,r=4.4+Math.sin(a)*1.1;ctx.save();ctx.globalAlpha*=al;ctx.translate(X,Y);ctx.rotate(now*2+i);ctx.beginPath();for(let k=0;k<10;k++){const q=k*.6283-1.571,z=k%2?r*.46:r;ctx[k?'lineTo':'moveTo'](Math.cos(q)*z,Math.sin(q)*z)}ctx.closePath();ctx.lineJoin='round';ctx.strokeStyle='#17101b';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#ffe38a';ctx.fill();ctx.restore()}}
/* on the floor, under everyone: the rat holes, the fires, the threads of the Black Taper */
function labFloor(){for(const h of cur.holes||[]){if(h.gone&&!h.t0)h.t0=now;if(h.t0&&now-h.t0>2)continue;ctx.save();ctx.translate(h.a===3.1416?h.x:h.x<CX?T-1:W-T+1,h.a===3.1416?H-T+1:h.y);ctx.rotate(h.a);ctx.scale(1.15,1.15);for(const [r,c] of[[17,'#17101b'],[14.4,'#8a7c92'],[10.6,'#17101b'],[9.4,'#050308']]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-r,1);ctx.lineTo(-r,-8);ctx.arc(0,-8,r,3.1416,6.2832);ctx.lineTo(r,1);ctx.fill()}ctx.restore()}
 for(const f of fires()){const k=Math.min(1,f.t*2),r=f.r*k;const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,r*1.2);g.addColorStop(0,`rgba(255,190,80,${.7*k})`);g.addColorStop(.6,`rgba(230,80,20,${.45*k})`);g.addColorStop(1,'rgba(120,20,5,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(f.x,f.y,r*1.2,r*.8,0,0,7);ctx.fill();for(let i=0;i<4;i++){const a=i*1.7+f.x;Look.flame(ctx,f.x+Math.cos(a)*r*.5,f.y+Math.sin(a)*r*.3-3,.55*k,now+i,'#ff7a1c','#ffd36a',0)}}
 for(const e of cur.en)if(e.type==='taper'&&!e.dead)for(const o of cur.en)if(o.shield>0){ctx.strokeStyle='rgba(170,110,255,.55)';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(e.x,e.y-10);ctx.quadraticCurveTo((e.x+o.x)/2,(e.y+o.y)/2-26,o.x,o.y);ctx.stroke();ctx.beginPath();ctx.arc(o.x,o.y,o.r+5,0,7);ctx.stroke()}}
/* above the darkness: the wind of the Draft, the circle of a lit Squib */
function tele(){for(const e of cur.en){if(e.dead)continue;
 if(e.type==='draft'&&(e.blow>0||(e.ba0&&e.st<=.6))){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.ba);const on=e.blow>0;const g=ctx.createLinearGradient(8,0,270,0);g.addColorStop(0,`rgba(200,245,230,${on?.2:.1})`);g.addColorStop(1,'rgba(200,245,230,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(8,-10);ctx.lineTo(270,-105);ctx.lineTo(270,105);ctx.lineTo(8,10);ctx.closePath();ctx.fill();if(on){ctx.strokeStyle='rgba(225,255,245,.6)';ctx.lineWidth=2;ctx.lineCap='round';for(let i=0;i<9;i++){const q=((now*1.9+i*.117)%1),x=20+q*240,y=((i*53%11)/11-.5)*(20+x*.62);ctx.globalAlpha=1-q;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+14,y-4,x+30,y);ctx.stroke()}}ctx.restore()}
 if(e.type==='squib'&&e.lit>0){ctx.strokeStyle=`rgba(255,110,50,${.35+.3*Math.sin(now*30)})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,60,0,7);ctx.stroke()}}}
