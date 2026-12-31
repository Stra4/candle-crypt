/* DRAFT for build 52 */ /* the look of the ten small enemies, and the Candle that melts. Foes.d[name].d(ctx, t, o) paints at 0,0 in game units.
   Foes.flat = 1 leaves the shadow out. name r = the size it was drawn for */
const Foes=(()=>{
/* the drawing kit of the new look (same rules as js/bosses.js): dark line around every shape, light from the top left */
const K='#17101b',S=Math.sin,C=Math.cos,PI=Math.PI,TAU=PI*2;let c;
const pth=(p,close=true)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath()};
const poly=(p,f)=>{pth(p);c.fillStyle=f;c.fill()};
const out=(p,w=5)=>{pth(p);c.strokeStyle=K;c.lineWidth=w;c.lineJoin='round';c.stroke()};
const stone=(p,f,w=4)=>{out(p,w);poly(p,f)};
const shape=(fn,f,w=4)=>{c.lineJoin='round';c.lineCap='round';c.beginPath();fn();if(w){c.strokeStyle=K;c.lineWidth=w;c.stroke()}if(f){c.fillStyle=f;c.fill()}};
const el=(x,y,a,b,f,w=0,r=0)=>shape(()=>c.ellipse(x,y,Math.max(.01,a),Math.max(.01,b),r,0,TAU),f,w);
const line=(p,col,w)=>{pth(p,false);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()};
const curve=(a,b,d,col,w)=>{c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...b,...d);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()};
const glow=(x,y,r,rgb,a=.6)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(.4,`rgba(${rgb},${a*.36})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const lg=(x0,y0,x1,y1,...s)=>{const g=c.createLinearGradient(x0,y0,x1,y1);s.forEach((v,i)=>g.addColorStop(i/(s.length-1),v));return g};
const rg=(x,y,r0,r1,...s)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);s.forEach((v,i)=>g.addColorStop(i/(s.length-1),v));return g};
const tear=(x,y,w,h,l=0)=>{c.moveTo(x+l*w,y-h);c.bezierCurveTo(x+w*.5+l*w*.5,y-h*.5,x+w,y-h*.2,x+w*.86,y+h*.16);c.bezierCurveTo(x+w*.6,y+h*.42,x-w*.6,y+h*.42,x-w*.86,y+h*.16);c.bezierCurveTo(x-w,y-h*.2,x-w*.5+l*w*.5,y-h*.5,x+l*w,y-h)};
const fire=(x,y,s,t,a='#ff8a1e',b='#ffb12e',d='#fff3c0')=>{const l=S(t*6+x)*.22;for(const [f,q] of [[a,1],[b,.68],[d,.38]])shape(()=>tear(x,y+(1-q)*4*s,7*s*q,(16+S(t*11+x)*1.4)*s*q,l),f,0)};
const on=(x,y,fn,s=1,r=0)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,Math.abs(s));fn();c.restore()};
const smoke=(x,y,h,t,a=.4,w=7,col='196,184,214')=>{for(const [q,o] of [[1,.3],[.55,.6]]){c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+10*S(t*1.6),y-h*.3,x-12*S(t*1.3+1),y-h*.62,x+8*S(t*1.1+2),y-h);c.strokeStyle=`rgba(${col},${a*o})`;c.lineWidth=w*q;c.lineCap='round';c.stroke()}};
let flat=0;const shad=(y,rx,a=.38)=>{if(flat)return;c.fillStyle=`rgba(0,0,0,${a})`;c.beginPath();c.ellipse(0,y,rx,rx*.34,0,0,TAU);c.fill()};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// eyes that glow and blink now and then
const eye=(x,y,rx,ry,col,rgb,t=0,g=.7)=>{const b=((t*.37+x*.01)%1)>.965?.15:1;if(rgb)glow(x,y,Math.max(rx,ry)*3.2,rgb,g*b);el(x,y,rx,ry*b,col)};
const FOE={};
/* ---- the ten small enemies of today, in the new look ---- */
FOE.moth={n:'Ash Moth',old:'bat',r:11,d(cx,t,o={}){c=cx;shad(18,9);const f=Math.abs(S(t*15)),y=S(t*7)*1.6;on(0,y,()=>{
 for(const s of[-1,1]){on(s*2,0,()=>{c.scale(s*(.42+.62*f),1);
  shape(()=>{c.moveTo(0,1);c.bezierCurveTo(5,4,13,4,13,10);c.bezierCurveTo(11,15,3,11,0,5);c.closePath()},lg(0,2,13,12,'#8d7c60','#5b4d40'),3);
  shape(()=>{c.moveTo(0,-2);c.bezierCurveTo(4,-12,14,-15,18,-11);c.bezierCurveTo(19,-3,10,5,0,3);c.closePath()},lg(0,-12,16,4,'#dccba2','#9c8764'),3);
  el(11.6,-7,3.6,3.2,'#5d4a3a');el(11.6,-7,1.7,1.5,'#ffb35a');curve([1,-1],[8,-6],[15,-9],'rgba(80,60,44,.45)',.9)})}
 shape(()=>c.ellipse(0,2,4,8.6,0,0,TAU),lg(-4,0,4,0,'#a08a68','#5d4c3a'),3);for(const q of[1,4.4,7.4])line([[-2.8,q],[2.8,q]],'rgba(40,26,20,.5)',1);
 el(0,-6.4,4.6,4,'#c3b08a',2.6);for(const s of[-1,1]){curve([s*1.4,-9.4],[s*4,-15],[s*8,-15.4],K,2.6);curve([s*1.4,-9.4],[s*4,-15],[s*8,-15.4],'#dccba2',1.1);eye(s*2.1,-6.6,1.5,1.7,'#ff5a4a','255,90,60',t,.5)}
 });for(let i=0;i<3;i++){const q=(t*.6+i/3)%1;el(S(i*9+t)*9,8+q*14,1.1*(1-q),1.1*(1-q),`rgba(200,186,160,${.5*(1-q)})`)}}};
FOE.blob={n:'Wax Blob',old:'slime',r:15,d(cx,t,o={}){c=cx;const h=Math.max(0,S(t*3.2)),sq=1+.1*S(t*6.4)-(h>.2?.05:0),y=-h*5;shad(13,14-h*3);on(0,y,()=>{c.scale(sq,2-sq);
 shape(()=>{c.moveTo(-15,10);c.bezierCurveTo(-16,2,-11,1,-10,-5);c.bezierCurveTo(-9,-12,-5,-14,0,-14);c.bezierCurveTo(5,-14,9,-12,10,-5);c.bezierCurveTo(11,1,16,2,15,10);c.quadraticCurveTo(14.6,14.4,9,14.4);c.lineTo(-9,14.4);c.quadraticCurveTo(-14.6,14.4,-15,10)},rg(-5,-7,1,26,'#fff3cf','#e8c27a','#a06f36'),3.4);
 // wax that ran down and set
 for(const [x,y0,h1] of[[-8.6,-5,9+S(t*1.4)*1.4],[-3,-12,6],[4.4,-10,11+S(t*1.1+2)*1.6],[9.4,-1,6]])shape(()=>{c.moveTo(x-2,y0);c.lineTo(x+2,y0);c.lineTo(x+2,y0+h1);c.quadraticCurveTo(x,y0+h1+4,x-2,y0+h1);c.closePath()},'#fbe7b8',0);
 for(const [x,y0] of[[-11.6,9],[-5,12.4],[6,12.6],[12,9.6]])el(x,y0,3.2,2,'rgba(255,240,200,.45)');
 line([[1,-13],[2,-18],[4,-20]],K,3.8);line([[1,-13],[2,-18],[4,-20]],'#4b362c',1.6);
 for(const s of[-1,1]){el(s*4.8,1,3.3,3.6,'#2b1408');eye(s*4.8,1.4,1.7,1.9,'#ff6a3a','255,100,40',t,.6);line([[s*8.6,-4.6],[s*2.2,-2.2]],'#7a4e22',2.6)}
 shape(()=>{c.moveTo(-4.4,8.6);c.quadraticCurveTo(0,6.4,4.4,8.6);c.quadraticCurveTo(0,11,-4.4,8.6)},'#2b1408',0)});smoke(4,-20+y,13,t,.5,3)}};
FOE.soot={n:'Soot Crawler',old:'spider',r:10,d(cx,t,o={}){c=cx;shad(12,11);const j=S(t*20);for(const s of[-1,1])for(let i=0;i<3;i++){const q=S(t*20+i*2.1+s)*2.4,p=[[s*4,1],[s*(11+i),-3+i*3+q],[s*(13+i*.6),7+i*2.4-Math.max(0,q)]];line(p,K,4);line(p,'#6b5a78',1.7)}
 const P=[];for(let i=0;i<22;i++){const a=i/22*TAU,q=(i%2?8:12.4)+S(t*9+i*2)*.9;P.push([C(a)*q,S(a)*q*.96])}stone(P,rg(-3,-4,1,14,'#584868','#2c2136','#1d1424'),2.6);
 for(const s of[-1,1]){el(s*3.9,-1,3.5,3.9,'#f6f0ff');const lx=C(o.a??.4)*1.1,ly=S(o.a??.4)*1.1;el(s*3.9+lx,-.8+ly,1.6,1.9,'#e2203a')}
 for(const x of[-2.2,0,2.2])poly([[x-1.1,4.6],[x+1.1,4.6],[x,7]],'#fff')}};
FOE.puffer={n:'Smoke Puffer',old:'skull',r:14,d(cx,t,o={}){c=cx;const k=o.atk||0,b=1+.05*S(t*4)+k*.14;shad(17,12);on(0,S(t*2.4)*1.6,()=>{c.scale(b,b);
 const L=[[-9,-3,8],[8,-6,8.6],[0,-9,8],[-8,5,7],[9,4,7.4],[0,4,10]];for(const [x,y,r] of L)el(x,y,r,r,K,4.4);for(const [x,y,r] of L)el(x,y+.4,r,r,'#4a4157');for(const [x,y,r] of L)el(x-1,y-1,r*.86,r*.84,'#716681');el(-4,-8,6,4.6,'#978ba8');el(-8,-3.6,3.4,2.6,'#a79cb6');
 for(const s of[-1,1]){el(s*4.6,-2,2.9,3.2,'#140b1c');eye(s*4.6,-1.8,1.1,1.3,'#d9b3ff','190,120,255',t,.6)}
 el(0,6,2.6+k*2.6,2.4+k*2.8,'#140b1c');if(k>.05){glow(0,6,15*k,'196,125,255',.9);el(0,6,2.9*k,2.9*k,'#e9ccff')}});
 for(let i=0;i<3;i++){const q=(t*.5+i/3)%1;el(S(i*7+t)*8,-12-q*14,3.4*(1-q),3*(1-q),`rgba(150,138,168,${.34*(1-q)})`)}}};
FOE.shade={n:'Shade',old:'ghost',r:13,d(cx,t,o={}){c=cx;const lit=o.lit??1,y=S(t*3)*2.6;c.save();c.globalAlpha*=lit?1:.34;on(0,y,()=>{if(lit)glow(0,-2,30,'160,120,240',.28);
 shape(()=>{c.moveTo(0,-20);c.bezierCurveTo(13,-19,16,-8,14,6);for(let i=0;i<5;i++){const x0=14-i*5.6,x1=x0-5.6;c.quadraticCurveTo(x0-1,15+(i%2?1:6)+S(t*5+i)*2,(x0+x1)/2,12+S(t*4+i)*1.6);c.quadraticCurveTo(x1+1,8,x1,8+S(t*5+i))}c.bezierCurveTo(-16,-8,-13,-19,0,-20)},lg(-13,-18,12,14,lit?'#7a64a8':'#2a2038',lit?'#4b3a72':'#1c1428',lit?'#2a1e46':'#120b1c'),3.4);
 if(lit){curve([-9,-9],[-6,-16],[0,-17.4],'rgba(220,204,255,.7)',1.6);curve([-7,2],[-9,8],[-7,13],'rgba(200,180,250,.35)',1.4)}
 el(0,-6,8,8.4,'#0f0818');for(const s of[-1,1])eye(s*3.1,-6.4,1.7,2.3,'#f0e8ff','200,170,255',t,.8);for(const s of[-1,1]){const w=S(t*3+s)*2;curve([s*12,0],[s*19,-2+w],[s*18,6+w],K,5.6);curve([s*12,0],[s*19,-2+w],[s*18,6+w],lit?'#5a4688':'#221830',2.8)}});c.restore()}};
FOE.beetle={n:'Snuff Beetle',old:'charger',r:13,d(cx,t,o={}){c=cx;shad(14,14);const k=o.ch||0;on(0,0,()=>{for(const s of[-1,1])for(let i=-1;i<=1;i++){const q=S(t*(k?34:16)+i*2+s)*2,p=[[i*5,s*7],[i*6.4-1,s*13],[i*6.4+q+2,s*16.4]];line(p,K,4.2);line(p,'#8a6a4c',1.8)}
 shape(()=>c.ellipse(-2,0,14.4,11.6,0,0,TAU),lg(-8,-12,4,12,'#a87a54','#6e4a34','#3e281f'),3.4);line([[-15,0],[9,0]],K,1.6);curve([-12,-6],[-4,-11],[6,-7.6],'rgba(255,226,180,.6)',1.8);for(const [x,y] of[[-8,-5],[-3,5.6],[-9,4.4],[1,-5.4]])el(x,y,1.8,1.5,'rgba(40,22,16,.5)');
 shape(()=>c.ellipse(11,0,6.6,7.6,0,0,TAU),'#53392b',3);for(const s of[-1,1])eye(12,s*4.7,1.8,1.6,'#ff5a4a','255,80,50',t,.6);
 shape(()=>{c.moveTo(15,-6.6);c.lineTo(29,-3.2);c.lineTo(29,3.2);c.lineTo(15,6.6);c.closePath()},lg(0,-7,0,7,'#ffe08a','#d6a23c','#8a5f1e'),3);line([[29,-4.6],[29,4.6]],K,5);line([[29,-4.2],[29,4.2]],'#e9bd58',2.4);if(k)for(let i=0;i<3;i++)line([[-20-i*4,-8+i*8],[-30-i*4,-8+i*8]],'rgba(255,220,160,.4)',2)},1,o.a??.15)}};
FOE.gloom={n:'Gloom',old:'gloom',r:15,d(cx,t,o={}){c=cx;for(let i=0;i<9;i++){const a=t*.9+i/9*TAU,q=11+S(t*3+i*2)*3;el(C(a)*q,S(a)*q*.86,8.4,7.6,'rgba(12,6,20,.6)')}for(let i=0;i<6;i++){const a=i/6*TAU+S(t+i)*.3,q=19+S(t*2.4+i*1.7)*4;c.beginPath();c.moveTo(C(a)*8,S(a)*7);c.quadraticCurveTo(C(a+.5)*q*.8,S(a+.5)*q*.7,C(a+.2)*q,S(a+.2)*q*.84);c.strokeStyle='rgba(12,6,20,.8)';c.lineWidth=4.4;c.lineCap='round';c.stroke()}
 el(0,0,14.4,13.4,rg(-4,-5,1,17,'#34264a','#170d24','#08040e'));c.strokeStyle='rgba(150,120,210,.32)';c.lineWidth=1.4;c.beginPath();c.arc(0,0,13.4,PI*1.05,PI*1.6);c.stroke();
 for(const s of[-1,1]){eye(s*4.9,-2.6,2.7,3.4,'#fff','210,190,255',t,.5);el(s*4.9+(C(o.a??1))*.9,-2.2+S(o.a??1)*.9,1.1,1.5,'#1a0e28')}
 shape(()=>{c.moveTo(-6,4.6);c.quadraticCurveTo(0,10+S(t*3)*1.4,6,4.6);c.quadraticCurveTo(0,6.6,-6,4.6)},'#8a2c50',0);for(const x of[-3.4,-1.1,1.2,3.4])poly([[x-.9,5.6],[x+.9,5.6],[x,7.6]],'#fff')}};
FOE.snuffer={n:'Snuffer',old:'snuffer',r:13,d(cx,t,o={}){c=cx;shad(16,12);const b=S(t*7)*1.3,a=o.a??-.5;on(0,b,()=>{const px=C(a)*7,py=-3,ex=px+C(a)*22,ey=py+S(a)*20-9;
 const rob=()=>{shape(()=>{c.moveTo(-13,15);c.bezierCurveTo(-15,0,-9,-17,0,-19);c.bezierCurveTo(9,-17,15,0,13,15);c.quadraticCurveTo(9,12.6,6.4,15.6);c.quadraticCurveTo(3,12.8,0,15.8);c.quadraticCurveTo(-3,12.8,-6.4,15.6);c.quadraticCurveTo(-9,12.6,-13,15)},lg(-13,-10,13,12,'#7a6578','#4a3b50','#281e30'),3.4);
 curve([-9,3],[-8,-9],[-2,-15],'rgba(230,210,226,.4)',1.7);line([[-11.4,8],[11.4,8]],'rgba(20,12,24,.6)',2.2);el(0,8,2.2,2.2,'#d6a23c',2);
 el(0,-6,7,6.8,'#0d0712');for(const s of[-1,1])eye(s*2.7,-6,1.6,1.9,'#ffd34a','255,200,60',t,.7)};
 const pole=()=>{line([[px,py+9],[ex,ey]],K,5.4);line([[px,py+9],[ex,ey]],'#a87444',2.6);on(ex,ey,()=>{shape(()=>{c.moveTo(-3,-2.4);c.lineTo(10,-7.4);c.lineTo(10,7.4);c.lineTo(-3,2.4);c.closePath()},lg(0,-7,0,7,'#ffe08a','#d6a23c','#8a5f1e'),3);line([[10,-8],[10,8]],K,4.6);line([[10,-7.4],[10,7.4]],'#e9bd58',2)},1,a);el(px,py+6,3.2,3,'#d8c0a8',2.6)};
 if(S(a)<0){pole();rob()}else{rob();pole()}})}};
FOE.watcher={n:'Watcher',old:'eye',r:13,d(cx,t,o={}){c=cx;shad(19,11);const k=o.atk||0,a=o.a??.6;on(0,S(t*2)*2.4,()=>{c.lineWidth=5.6;c.strokeStyle=K;c.beginPath();c.arc(0,-17,5.4,PI,0);c.stroke();c.lineWidth=2.4;c.strokeStyle='#a99cb4';c.stroke();
 shape(()=>{c.moveTo(-13,-13);c.lineTo(-7,-18);c.lineTo(7,-18);c.lineTo(13,-13);c.closePath()},lg(-12,0,12,0,'#a89bb4','#5b4f68'),3);
 shape(()=>c.roundRect(-13,-12,26,25,3),'#241b2c',3.4);glow(0,0,20,k>.1?'255,70,50':'255,190,90',.5+k*.4);
 el(0,0,9.6,9.8,'#f4e8d0',2);const x=C(a)*3.2,y=S(a)*3;el(x,y,5.4,5.6,k>.1?'#ff4a34':'#e0962a');el(x,y,2.2,3.8,'#170a0a');el(x-1.8,y-2.2,1.3,1.3,'#fff');for(const [q,w] of[[-.9,6],[2.4,5],[3.8,7]])curve([C(q)*9,S(q)*9],[C(q+.2)*7.4,S(q+.2)*7.4],[C(q+.05)*5.4,S(q+.05)*5.4],'rgba(210,60,50,.55)',.9);
 for(const X of[-11.4,11.4]){line([[X,-12],[X,12]],K,5);line([[X,-12],[X,12]],'#8a7d98',2.4)}for(const X of[0]){line([[X,-12],[X,-9]],'#8a7d98',2);line([[X,10],[X,12]],'#8a7d98',2)}
 shape(()=>c.roundRect(-15,11,30,5,2),lg(-15,0,15,0,'#a89bb4','#5b4f68'),3);shape(()=>c.roundRect(-15,-15,30,4,2),lg(-15,0,15,0,'#b9adc4','#675a76'),3)})}};
FOE.wisp={n:'Cold Wisp',old:'wisp',r:11,d(cx,t,o={}){c=cx;const l=S(t*5)*.2;glow(0,-2,34,'110,215,255',.5);shad(17,8,.22);on(0,S(t*3)*2,()=>{
 shape(()=>tear(0,1,12.6,21+S(t*10)*1.6,l),lg(0,-18,0,11,'#7fe3ff','#2c93cf','#1a5a96'),3.2);shape(()=>tear(0,3.4,8.6,14+S(t*12)*1.2,l),'#a6efff',0);shape(()=>tear(0,5,5.2,8,l),'#f2fdff',0);
 for(const s of[-1,1]){el(s*3.4,1.4,1.8,2.7,'#0c3558');el(s*3.4-.5,.4,.6,.8,'#fff')}el(0,5.6,1.5,1+Math.max(0,S(t*2)),'#0c3558')});
 for(let i=0;i<4;i++){const a=t*1.4+i*1.57,x=C(a)*18,y=S(a)*7+3;poly([[x,y-3],[x+1.8,y],[x,y+3],[x-1.8,y]],`rgba(210,245,255,${.55+.3*S(a)})`)}}};
/* ---- heroes ---- */
const eyes=(y,sp=4,r=2.4)=>{for(const s of[-1,1])el(s*sp,y,r,r,'#2a1520')};
const wick=(y,h=5)=>{line([[0,y],[0,y-h]],K,3.4);line([[0,y],[0,y-h]],'#4b362c',1.5)};
// today's candle, but it melts for real: w = how much wax is left, 1..0
FOE.candle={n:'Candle',r:12,d(cx,t,o={}){c=cx;const w=o.w??1,h=8+14*w,y=14-h,q=1-w;shad(14.6,12+q*4);if(!o.out)glow(0,y-14,40+20*w,'255,180,75',.5);
 if(q>.05)shape(()=>{const r=10+q*7;c.moveTo(-r,14);c.quadraticCurveTo(-r,10-q*2,-9,10);c.lineTo(9,10);c.quadraticCurveTo(r,10-q*2,r,14);c.quadraticCurveTo(r*.5,16.4,0,15.4);c.quadraticCurveTo(-r*.5,17,-r,14)},'#e8d6b2',3.2);
 shape(()=>c.roundRect(-10,y,20,h,Math.min(5,h*.4)),lg(-10,0,10,0,'#fffaf0','#f3e6cc','#cdb78e'),3.2);if(q>.05){shape(()=>{const r=10+q*7;c.moveTo(-r+1,13.8);c.quadraticCurveTo(-r+1,11-q*2,-8,11);c.lineTo(8,11);c.quadraticCurveTo(r-1,11-q*2,r-1,13.8);c.quadraticCurveTo(0,16,-r+1,13.8)},'#f0e0bf',0)}
 for(const [x,l] of[[-6.4,.34],[-1.6,.2],[5.6,.44]])if(q>.1||x>0)shape(()=>{c.moveTo(x-1.7,y+1);c.lineTo(x+1.7,y+1);c.lineTo(x+1.7,y+h*l*(.6+q));c.quadraticCurveTo(x,y+h*l*(.6+q)+2.6,x-1.7,y+h*l*(.6+q));c.closePath()},'#fffaf0',0);
 eyes(y+h*.52+1,4,Math.min(2.5,h*.2));if(w<.3)curve([-3,y+h*.8],[0,y+h*.68],[3,y+h*.8],'#2a1520',1.3);const X=0,Y=y;wick(y);if(o.out){smoke(X,Y-6,24,t,.8,5);el(X,Y-5.4,1.6,1.6,'#ff6a3a');glow(X,Y-5.4,9,'255,110,50',.9)}else fire(X,Y-8,.72+.42*w,t,o.fo,o.fi)}};

return {d:FOE,set flat(v){flat=v},get flat(){return flat}}})();
