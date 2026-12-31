# Test-only hook. It is injected into js/game.js by the tests; NEVER put it in the game itself.
HOOK=r"""
const _hurt=hurt;hurt=function(n){if(window.__force)_hurt(n)};tip=function(){return false};roomTips=function(){};
window.__k={get s(){return{P,cur,rooms,state,floorN}},setP:o=>Object.assign(P,o),
 give:n=>{const it=ALLITEMS.find(i=>i.n===n);it.f(P);taken.push(n)},
 hero:i=>{window.__sm=null;ci=i;P=newPlayer(CHARS[i])},
 setFloor:n=>{floorN=n;taken=[];genFloor();P.x=CX;P.y=CY;tears=[];eb=[];parts=[];booms=[];banner=null;fade=0},
 setCur:r=>{window.__sm=null;cur=r;r.visited=true;tears=[];eb=[];parts=[];if(!r.spawned){r.spawned=true;if(r.type==='normal')spawnRoom(r);if(r.type==='boss')spawnBoss(r)}},
 step:dt=>{now+=dt;if(state==='play')update(dt);draw()},
 placeItem,flare:()=>{P.flareCd=0;placeBomb()},spawn:(t,x,y)=>{const e=mk(t,x,y);e.wake=0.3;cur.en.push(e)},
 keep:(n,types)=>{if(cur.en.filter(e=>!e.dead).length>=n)return;let x,y,t=0;do{x=rnd(T+40,W-T-40);y=rnd(T+40,H-T-40)}while(t++<60&&(Math.hypot(x-P.x,y-P.y)<210||cur.rocks.some(k=>x>k.x-22&&x<k.x+T+22&&y>k.y-22&&y<k.y+T+22)));const e=mk(pick(types),x,y);e.wake=0.45;cur.en.push(e)},
 light:q=>lightSc(q),hit:()=>{P.inv=0;window.__force=1;hurt(1);window.__force=0},
 noBanner:()=>{banner=null},start};
window.__bot=(o)=>{o=o||{};const P=__k.s.P,cur=__k.s.cur,S=Input.sticks;
 const es=cur.en.filter(e=>!e.dead&&!(e.app>0)&&!(e.wake>0));let t=null,bd=1e9;
 for(const e of es){const d=Math.hypot(e.x-P.x,e.y-P.y)||.01;if(d<bd){bd=d;t=e}}
 let ax=0,ay=0,mx=0,my=0;
 if(o.aim){const dx=o.aim[0]-P.x,dy=o.aim[1]-P.y,d=Math.hypot(dx,dy)||1;ax=dx/d;ay=dy/d}
 else if(t){ax=(t.x-P.x)/bd;ay=(t.y-P.y)/bd}
 let go=o.go;if(o.chase&&t&&bd>48)go=[t.x,t.y];if(!go&&!t)go=[CX+170*Math.cos(now*0.9),CY+70*Math.sin(now*1.3)];
 if(go){const dx=go[0]-P.x,dy=go[1]-P.y,d=Math.hypot(dx,dy)||1;if(d>6){mx=dx/d;my=dy/d}}
 else{const want=o.dist||150,rad=bd>want+35?0.55:bd<want-35?-0.7:0,tg=o.dir||1;const tx=(t.x-P.x)/bd,ty=(t.y-P.y)/bd;mx=tx*rad-ty*tg*0.8;my=ty*rad+tx*tg*0.8}
 if(!o.go){if(P.x<130)mx+=0.7;if(P.x>590)mx-=0.7;if(P.y<120)my+=0.7;if(P.y>320)my-=0.7}
 const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
 /* smooth like a real thumb: no instant reversals */
 const B=window.__sm||(window.__sm={x:0,y:0,ax:0,ay:1});const k=o.go?0.3:0.14;B.x+=(mx-B.x)*k;B.y+=(my-B.y)*k;
 if(ax||ay){B.ax+=(ax-B.ax)*0.35;B.ay+=(ay-B.ay)*0.35}
 S.L.x=B.x;S.L.y=B.y;S.R.x=(ax||ay)?B.ax:0;S.R.y=(ax||ay)?B.ay:0};
"""

# Since build 44 a player who has never finished a run gets a shorter title and a dark first room. The older tests are about
# the game after that, so every page they open starts with a save that has one finished run (unless it already has a save).
# A test about new players sets CC_NEW=1 before importing this file.
import os
if not os.environ.get('CC_NEW'):
    from playwright.sync_api import Browser
    # __fresh(): for tests that wipe the storage themselves
    RETURNING="window.__fresh=()=>{localStorage.clear();__ret()};window.__ret=()=>localStorage.setItem('candlecrypt.save.v1',JSON.stringify({bestFloor:1,wins:0,bestTime:0,charIndex:0,settings:{muted:false},ach:{got:{},stats:{floorMax:1},sets:{},seen:[]}}));try{if(!localStorage.getItem('candlecrypt.save.v1'))__ret()}catch(e){}"
    def _wrap(name):
        orig=getattr(Browser,name)
        def f(self,*a,**k):
            r=orig(self,*a,**k);r.add_init_script(RETURNING);return r
        setattr(Browser,name,f)
    _wrap('new_context');_wrap('new_page')

# Since build 45 a real mouse click hides the touch controls. On a page that emulates a phone, the tests' click() therefore taps.
# CC_MOUSE[0]=True makes it a mouse click again (a laptop with a touch screen).
from playwright.sync_api import Page as _Pg, Frame as _Fr
CC_MOUSE=[False]
def _tapping(cls):
    click=cls.click
    def f(self,sel,**k):
        if not CC_MOUSE[0] and self.evaluate("matchMedia('(pointer:coarse)').matches"):return self.tap(sel,**k)
        return click(self,sel,**k)
    cls.click=f
_tapping(_Pg);_tapping(_Fr)
