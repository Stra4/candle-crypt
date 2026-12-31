/* DRAFT for build 53: how the nine new small enemies look. FOE.name.d(ctx, t, o) paints at 0,0 in game units; r = the size it was drawn for.
   Same helpers as foes.js in this branch */
const NewFoes=(()=>{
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
/* ---- ten new small enemies, two for each area ---- */
const chest=(open,t)=>{const g=lg(-15,0,15,0,'#a9713c','#7c4c26','#4d2d18');
 shape(()=>c.roundRect(-15,-2,30,16,3),g,3.4);for(const x of[-10,10]){line([[x,-1],[x,13]],K,5);line([[x,-1],[x,13]],'#c9a046',2.6)}
};
FOE.rat={n:'Tallow Rat',area:'crypt',r:10,d(cx,t,o={}){c=cx;shad(9,14);const f=o.f||1,r=S(t*18);on(0,-Math.abs(S(t*9))*1.6,()=>{c.scale(f,1);
 for(const [col,w] of[[K,4.6],['#d98d8a',2.2]]){c.beginPath();c.moveTo(-11,3);c.bezierCurveTo(-20,4+r*2,-19,-9,-27,-6+r*3);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()}
 for(const x of[-7,5])for(const s of[0,1]){const q=S(t*18+x+s*2.6)*3.4;line([[x+s*2,5],[x+s*2+q,9.6]],K,4.4);line([[x+s*2,5],[x+s*2+q,9.6]],'#d98d8a',2)}
 shape(()=>{c.moveTo(-13,5);c.bezierCurveTo(-15,-6,-4,-10,4,-7);c.bezierCurveTo(9,-9,16,-2,19,3);c.quadraticCurveTo(17,7,10,7);c.lineTo(-9,7);c.quadraticCurveTo(-13,7,-13,5)},lg(0,-9,2,8,'#a89a94','#776a68','#4b4046'),3.4);
 curve([-9,-3],[-3,-7.6],[4,-5],'rgba(255,245,235,.4)',1.6);el(6,-8,4,4.4,'#d9a09a',2.8);el(6,-7.6,2,2.4,'#a9615f');
 eye(12,-1.4,1.7,1.9,'#ff5a4a','255,80,60',t,.6);el(18.6,2.6,1.7,1.5,'#f0a7a0',2);poly([[14.4,5.4],[17,5.4],[15.9,9.4]],'#fff8e8');for(const q of[-2,1.4])line([[15.6,3.4],[22,3+q*2]],'rgba(255,255,255,.5)',.7);
 // it carries what it bit off: a piece of candle
 if(o.got){on(18,-1,()=>{shape(()=>c.roundRect(-2.4,-6,7,8,2),'#f3e6cc',2.6);glow(1,-9,9,'255,170,70',.8);fire(1,-8,.45,t)})}})}};
FOE.mimic={n:'Wax Mimic',area:'crypt',r:14,o2:{atk:1},d(cx,t,o={}){c=cx;const k=o.atk||0,j=k?S(t*14)*.08:0;shad(14,16);on(0,-k*2,()=>{
 if(k){// the lid is open: teeth of set wax, a tongue of flame
  shape(()=>c.roundRect(-14,-9,28,15,3),'#2a0e0c',3.4);glow(0,2,22,'255,120,40',.8);on(0,-8,()=>{shape(()=>{c.moveTo(-15,0);c.lineTo(-15,-7);c.quadraticCurveTo(0,-19,15,-7);c.lineTo(15,0);c.closePath()},lg(-15,-12,15,0,'#c78a4a','#8a5429','#512f1a'),3.4);line([[-15,-1],[15,-1]],'#c9a046',2.4);for(const x of[-10,10]){line([[x,-1.4],[x*.96,-9]],K,4.6);line([[x,-1.4],[x*.96,-9]],'#e0b85a',2.4)}for(let i=0;i<6;i++){const x=-12.6+i*5,h=6+(i%2)*2;shape(()=>{c.moveTo(x-2,0);c.lineTo(x+2,0);c.lineTo(x,h)},'#fbeccb',1.8)}},1,-.1+j);
  shape(()=>{c.moveTo(-5,4);c.bezierCurveTo(-8,12,4,13,2,21+S(t*9)*2);c.bezierCurveTo(9,15,6,10,6,4)},lg(0,3,0,20,'#ff9a3a','#e0420f'),2.6)}
 else{shape(()=>{c.moveTo(-15,0);c.lineTo(-15,-5);c.quadraticCurveTo(0,-15,15,-5);c.lineTo(15,0);c.closePath()},lg(-15,-12,15,0,'#c78a4a','#8a5429','#512f1a'),3.4);for(const x of[-10,10]){line([[x,-1],[x*.96,-8]],K,4.6);line([[x,-1],[x*.96,-8]],'#e0b85a',2.4)}}
 on(0,k?4:0,()=>{chest(k,t);if(k)for(let i=0;i<5;i++){const x=-10+i*5,h=5+(i%2)*2;shape(()=>{c.moveTo(x-2,-1);c.lineTo(x+2,-1);c.lineTo(x,-1-h)},'#fbeccb',1.8)}
  if(!k){for(const s of[-1,1])eye(s*4,-1.6,1.5,1.1,'#ff8a3a','255,130,40',t,.5);shape(()=>{c.moveTo(-3,1);c.lineTo(3,1);c.lineTo(2.4,7);c.quadraticCurveTo(0,9.4,-2.4,7);c.closePath()},'#e0b85a',2.4)}});
 if(k)for(const s of[-1,1]){el(s*5.6,-13.4,3,3.2,'#fff6e2',2.4);el(s*5.6+S(t*3)*.6,-13,1.4,1.7,'#c2201a')}
 // one drop of wax gives it away
 if(!k){shape(()=>{c.moveTo(9,1);c.quadraticCurveTo(12.4,6+S(t*2),10,9+S(t*2)*1.4);c.quadraticCurveTo(7.4,7,9,1)},'#f6e4bd',1.6)}})}};
FOE.draft={n:'Draft',area:'caverns',r:13,o2:{atk:1},d(cx,t,o={}){c=cx;const k=o.atk||0;shad(18,9,.2);on(0,S(t*2.6)*3,()=>{glow(0,0,30,'170,230,205',.22);
 for(let i=0;i<7;i++){const y=13-i*4.6,w=3+i*2.35+(k?2:0),x=S(t*4+i*.8)*2.6,a=t*9+i;for(const [col,lw] of [[K,5.6],[i%2?'#9ed8c6':'#d9f7ea',3]]){c.beginPath();c.ellipse(x,y,w,w*.34,0,a,a+4.6);c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.stroke()}}
 for(const s of[-1,1]){shape(()=>{c.moveTo(s*2.4,-9);c.quadraticCurveTo(s*6,-14,s*9.6,-11.6);c.quadraticCurveTo(s*7,-6.6,s*2.4,-9)},'#10312e',0);eye(s*5.6,-10,1.5,1.7,'#eafff6','160,255,220',t,.7)}
 if(k){el(0,-2.6,3.4,3,'#10312e');for(let i=0;i<4;i++){const q=(t*1.6+i/4)%1;curve([6+q*18,-8+i*5],[14+q*20,-10+i*5+S(t*6+i)*3],[22+q*22,-7+i*5],`rgba(220,255,240,${.75*(1-q)})`,2.2)}}else el(0,-3,1.8,1.4,'#10312e');
 for(let i=0;i<4;i++){const a=t*3+i*1.6,x=C(a)*(15-i),y=S(a)*5-2-i*3;on(x,y,()=>shape(()=>{c.moveTo(-3.4,0);c.quadraticCurveTo(0,-3,3.4,0);c.quadraticCurveTo(0,3,-3.4,0)},i%2?'#a9743a':'#7c9a3e',1.6),1,a*2)}})}};
FOE.glass={n:'Glassback',area:'crystal',r:14,o2:{hit:1},d(cx,t,o={}){c=cx;shad(12,16);for(const x of[-9,-2,6]){const q=S(t*8+x)*1.8;line([[x,7],[x+q,12]],K,5);line([[x,7],[x+q,12]],'#58718a',2.4)}
 if(!o.shut){shape(()=>{c.moveTo(11,1);c.quadraticCurveTo(20,-1,20,5);c.quadraticCurveTo(18,9.6,10,8);c.closePath()},'#6f8ba6',3);eye(16.4,3,1.6,1.8,'#ffd86a','255,210,90',t,.6);}
 const P=[[-16,8],[-14,-3],[-7,-13],[2,-17],[9,-11],[14,-1],[13,8]];out(P,3.8);poly(P,lg(-14,-14,14,8,'#d9fbff','#6cc7e4','#2f7fae'));
 poly([[-16,8],[-14,-3],[-7,-13],[-5,0],[-8,8]],'rgba(255,255,255,.38)');poly([[-7,-13],[2,-17],[3,-3],[-5,0]],'rgba(255,255,255,.18)');poly([[2,-17],[9,-11],[14,-1],[3,-3]],'rgba(20,80,130,.22)');poly([[3,-3],[14,-1],[13,8],[1,8]],'rgba(16,60,110,.4)');
 for(const L of[[[-7,-13],[-5,0],[-8,8]],[[2,-17],[3,-3],[1,8]],[[-5,0],[3,-3],[14,-1]],[[-14,-3],[-5,0]]])line(L,'rgba(235,253,255,.75)',1);
 {const q=(t*(o.shut?1.6:.6))%1.6;if(q<1)line([[-13+q*22,-2-S(q*PI)*11],[-10+q*22,3-S(q*PI)*9]],'rgba(255,255,255,.9)',2)}
 if(o.hit){glow(-10,-8,16,'255,230,160',1);line([[-26,-2],[-10,-8]],'#ffcf5a',3);line([[-10,-8],[-22,-20]],'#ffcf5a',3);el(-22,-20,2.6,2.6,'#fff3c0')}}};
FOE.mirror={n:'Reflection',area:'crystal',r:12,d(cx,t,o={}){c=cx;shad(15,11,.3);glow(0,-6,30,'90,150,255',.34);on(0,0,()=>{c.scale(-1,1);
 shape(()=>c.roundRect(-11,-8,22,23,5),lg(-11,-8,11,14,'#8fc3f2','#2d5488','#101f45'),3.4);poly([[-8,-5],[-4,-5],[-9,11],[-10,11],[-10,-1]],'rgba(255,255,255,.5)');poly([[1,-6],[4,-6],[-3,13],[-6,13]],'rgba(255,255,255,.16)');
 for(const s of[-1,1]){el(s*4,3,2.6,3,'#e8f6ff');el(s*4,3.2,1.2,1.6,'#0b1738')}line([[0,-8],[0,-13]],K,3.6);line([[0,-8],[0,-13]],'#33466e',1.6);
 const l=S(t*6)*.2;shape(()=>tear(0,-19,7.4,16+S(t*11)*1.4,l),'#0d1430',2.4);shape(()=>tear(0,-17.6,5.2,11,l),'#3a62d8',0);shape(()=>tear(0,-16.6,2.9,6.6,l),'#bcd8ff',0);
 line([[11,2],[5,5],[7,9],[2,14]],'rgba(230,246,255,.9)',1.2);line([[5,5],[1,3]],'rgba(230,246,255,.8)',1)});
 for(let i=0;i<4;i++){const a=t*.8+i*1.57,x=C(a)*19,y=S(a*1.3)*13;poly([[x-2,y],[x,y-4],[x+2.4,y+1]],`rgba(190,225,255,${.5+.3*S(t*3+i)})`)}}};
FOE.squib={n:'Squib',area:'magma',r:12,o2:{ch:1},d(cx,t,o={}){c=cx;const k=o.ch||0,b=1+(k?.05*S(t*26):.015*S(t*4)),w=k?S(t*24)*.1:S(t*2)*.03;shad(16,11);for(const s of[-1,1]){const q=k?S(t*26+s*1.6)*4:0;line([[s*4,10],[s*5.6,16-Math.max(0,q)]],K,4.6);line([[s*4,10],[s*5.6,16-Math.max(0,q)]],'#c9a26a',2)}
 if(k)glow(0,-2,32,'255,90,30',.6);on(0,0,()=>{c.scale(b,b);
 shape(()=>c.roundRect(-8.4,-13,16.8,25,2.4),k?lg(-9,0,9,0,'#ff8a5a','#d8321c','#7c140f'):lg(-9,0,9,0,'#a86a5c','#7c3f3c','#472227'),3.4);
 for(const y of[-11.6,8.4]){c.fillStyle=lg(-8,0,8,0,'#ffe08a','#d6a23c','#8a5f1e');c.fillRect(-8.4,y,16.8,3)}
 // a paper label, torn at one corner
 poly([[-6.4,-5.6],[6.4,-5.6],[6.4,4.4],[4,6.4],[-6.4,6.4]],k?'#ffe9c0':'#d8c4a4');poly([[4,6.4],[6.4,4.4],[4,4.4]],'rgba(90,50,30,.5)');
 for(const s of[-1,1]){el(s*3,-1.6,1.5,k?2.4:1.9,'#2a1210');if(k)line([[s*5.2,-5.2],[s*1.4,-3.4]],'#2a1210',1.5)}if(k)shape(()=>{c.moveTo(-3,2.6);c.lineTo(3,2.6);c.lineTo(1.8,5);c.lineTo(-1.8,5);c.closePath()},'#2a1210',0);else line([[-2,3.8],[0,3],[2,3.8]],'#2a1210',1.3);
 shape(()=>c.ellipse(0,-13,8.4,2.6,0,0,TAU),k?'#b52a18':'#69383a',2.4);
 const L=k?.45:1,x1=8*L,y1=-15-13*L;for(const [col,q] of[[K,4],['#e8d8b0',1.8]]){c.beginPath();c.moveTo(0,-13);c.quadraticCurveTo(-3,-22*L-6,x1,y1);c.strokeStyle=col;c.lineWidth=q;c.lineCap='round';c.stroke()}
 if(k){glow(x1,y1,18,'255,210,110',1);for(let i=0;i<8;i++){const a=t*20+i*.8,q=4+((i*37+t*60)%8);line([[x1+C(a)*2,y1+S(a)*2],[x1+C(a)*q,y1+S(a)*q]],i%2?'#fff3c0':'#ffb12e',1.5)}}},1,w)}};
FOE.toad={n:'Cinder Toad',area:'magma',r:15,o2:{ch:1},d(cx,t,o={}){c=cx;const k=o.ch||0;shad(14+k*8,15-k*4,.4-k*.12);on(0,-k*10,()=>{c.scale(1-(k?.06:-.02*S(t*3)),1+(k?.1:-.03*S(t*3)));
 for(const s of[-1,1]){const p=k?[[s*9,6],[s*17,12],[s*13,21]]:[[s*9,4],[s*18,2],[s*16,12]];line(p,K,9);line(p,'#5b3230',5);el(p[2][0]+s*1.4,p[2][1],5,2.4,'#5b3230',2.4)}
 shape(()=>{c.moveTo(-15,6);c.bezierCurveTo(-17,-5,-9,-11,0,-11);c.bezierCurveTo(9,-11,17,-5,15,6);c.quadraticCurveTo(12,13,0,13);c.quadraticCurveTo(-12,13,-15,6)},lg(-10,-11,8,13,'#8d5148','#5d3032','#33191f'),3.4);
 const g=.6+.4*S(t*4);for(const p of[[[-11,-1],[-7,-5],[-3,-3],[0,-8]],[[11,0],[7,-4],[3,-5]],[[-4,-9],[-6,-5]]]){line(p,'#c4360a',3);line(p,`rgba(255,${170+50*g},80,1)`,1.4)}
 for(const s of[-1,1]){el(s*8,-10,5.2,5,'#7b433d',3);el(s*8,-10.4,3.4,3.3,'#ffc24a');el(s*8,-10.4,3,1.1,'#1a0a0a')}
 shape(()=>{c.moveTo(-11.6,3);c.quadraticCurveTo(0,k?13:7.6,11.6,3);c.quadraticCurveTo(0,k?17:11,-11.6,3)},'#1a0808',0);glow(0,7,13,'255,120,40',.7+.2*g);curve([-10,4],[0,k?14:8.6],[10,4],'#ff9a3a',1.8)});
 if(k)for(let i=0;i<5;i++){const q=(t*1.4+i/5)%1;el(S(i*9)*11,8+q*14,2.4*(1-q),2.4*(1-q),i%2?'#ffb12e':'#ff6a1c')}}};
FOE.taper={n:'Black Taper',area:'core',r:12,d(cx,t,o={}){c=cx;c.save();c.setLineDash([3,6]);c.lineDashOffset=-t*14;c.strokeStyle='rgba(180,120,255,.5)';c.lineWidth=1.6;c.beginPath();c.ellipse(0,8,27,17,0,0,TAU);c.stroke();c.restore();const g=c.createRadialGradient(0,-12,2,0,-12,32);g.addColorStop(0,'rgba(20,4,40,.85)');g.addColorStop(1,'rgba(20,4,40,0)');c.fillStyle=g;c.beginPath();c.arc(0,-12,32,0,TAU);c.fill();shad(15,14);
 shape(()=>{c.moveTo(-15,14);c.quadraticCurveTo(-13,8,-8,9);c.lineTo(-7.6,-12);c.quadraticCurveTo(0,-16,7.6,-12);c.lineTo(8,9);c.quadraticCurveTo(13,8,15,14);c.quadraticCurveTo(0,18.6,-15,14)},lg(-9,0,9,0,'#6a5478','#332641','#150d1f'),3.4);
 for(const [x,h] of[[-5.4,9],[-1.6,5],[4.6,12]])shape(()=>{c.moveTo(x-1.7,-12);c.lineTo(x+1.7,-12);c.lineTo(x+1.7,-12+h);c.quadraticCurveTo(x,-9+h,x-1.7,-12+h);c.closePath()},'#86709a',0);line([[-5.6,-4],[-5.8,8]],'rgba(230,210,255,.45)',1.6);
 for(const s of[-1,1]){shape(()=>{c.moveTo(s*1.4,1.6);c.quadraticCurveTo(s*4,-1.6,s*6.2,.6);c.quadraticCurveTo(s*4.4,3.6,s*1.4,1.6)},'#0c0514',0);eye(s*3.8,1,1.1,1.2,'#d9a8ff','190,110,255',t,.8)}line([[-2.4,6.6],[0,5.6],[2.4,6.6]],'#0c0514',1.4);
 line([[0,-13],[0,-18]],K,3.4);const l=S(t*5)*.22;glow(0,-23,18,'160,90,255',.6);shape(()=>tear(0,-24,7.6,17+S(t*9)*1.6,l),'#a56cff',0);shape(()=>tear(0,-23,6,13.4,l),'#0a0410',0);shape(()=>tear(0,-21.4,2.8,6,l),'#6a35c8',0)}};
FOE.gulper={n:'Ember Gulper',area:'core',r:15,o2:{atk:1},d(cx,t,o={}){c=cx;const k=o.atk||0,f=1+k*.24+.02*S(t*4);shad(15,14*f);on(0,0,()=>{c.scale(f,f);if(k)glow(0,3,34,'255,140,40',.6);
 for(const s of[-1,1]){const q=S(t*7+s)*1.6;shape(()=>{c.moveTo(s*9,-9);c.quadraticCurveTo(s*13,-20+q,s*18,-18+q);c.quadraticCurveTo(s*17,-9,s*13,-4)},'#4a3444',3)}
 el(0,0,15,14,rg(-5,-6,1,22,'#8a6878','#4d3546','#20131f'),3.4);
 el(0,5,9.6,7.4,k?'#ffb84a':'#c85a1c');el(0,5,7,5.4,k?'#ffe9a0':'#ff9a3a');for(let i=0;i<(k?6:2);i++){const a=t*2+i*1.05;el(C(a)*4.6,5+S(a*1.3)*3,1.3,1.3,k?'#fff':'#ffe38a')}
 for(const x of[-8,-4,0,4,8])shape(()=>{c.moveTo(x-2,-1.4+Math.abs(x)*.1);c.lineTo(x+2,-1.4+Math.abs(x)*.1);c.lineTo(x,2.6)},'#fff6e2',1.2);for(const x of[-6,-2,2,6])shape(()=>{c.moveTo(x-2,11.4-Math.abs(x)*.14);c.lineTo(x+2,11.4-Math.abs(x)*.14);c.lineTo(x,8)},'#fff6e2',1.2);
 for(const s of[-1,1])eye(s*6,-6.4,2,2.4,'#ffd34a','255,200,60',t,.7)});
 if(!k)for(let i=0;i<3;i++){const q=(t*.7+i/3)%1,a=i*2.2+1;el(C(a)*26*(1-q),5+S(a)*22*(1-q),2,2,`rgba(255,200,90,${q})`)}}};

return {d:FOE,set flat(v){flat=v},get flat(){return flat}}})();
