// ================= mines (power up) =================
// Fire drops a mine instead of shooting: under a tank, off the stern of a boat. It arms about 1 s later, once nothing sits on it,
// then any tank that drives over it sets it off (its owner too). Shots and nearby blasts set it off early.
const MINE={arm:1,r:11,max:3,trig:5};
let mines=[],mineId=0;
function dropMine(t){
  if(t.cd>0||!t.alive)return false;
  /* too many of yours on the field: the oldest one goes off */{const own=mines.filter(m=>m.owner===t&&!m.dead);if(own.length>=MINE.max*2)mineBoom(own[0])}
  const v=vk(t);let x=t.x,y=t.y;
  if(v.cap){const back=-(Math.abs(v.cap[0])+v.radius()+MINE.r+3);const ca=Math.cos(t.ang),sa=Math.sin(t.ang),bx=t.x+ca*back,by=t.y+sa*back;if(!hitsWall(bx,by,MINE.r)&&los(t.x,t.y,bx,by)){x=bx;y=by}}
  x=clamp(x,CELL+MINE.r,W-CELL-MINE.r);y=clamp(y,CELL+MINE.r,H-CELL-MINE.r);
  const m={id:++mineId,x,y,owner:t,age:0,armed:false,fuse:0};mines.push(m);
  t.cd=.45;t.cdM=t.cd;if(t.pu&&t.pu.n!=null){t.pu.n--;if(t.pu.n<=0)t.pu=null}
  SFX.mine(x);recEv('M',t.slot,m.id,r1(x),r1(y));window.__mstat=window.__mstat||{d:0,b:0};window.__mstat.d++;
  return true}
function mineOn(m){return tanks.some(t=>t.alive&&bodyD2(t,m.x,m.y)<(vk(t).radius()+MINE.r)**2)}
function updateMines(dt){if(!mines.length)return;
  for(const m of mines){if(m.dead)continue;m.age+=dt;
    if(!m.armed&&m.age>=MINE.arm&&!mineOn(m)){m.armed=true;m.armT=0}
    if(m.armed)m.armT+=dt;
    if(m.fuse>0){m.fuse-=dt;if(m.fuse<=0){mineBoom(m);continue}}
    if(m.armed)for(const t of tanks){if(t.alive&&!t.away&&bodyD2(t,m.x,m.y)<(vk(t).radius()+MINE.r-MINE.trig)**2){mineBoom(m);break}}
    if(m.dead)continue;
    for(const s of shells){if(s.dead)continue;if((s.x-m.x)**2+(s.y-m.y)**2<(s.r+MINE.r)**2){s.dead=true;s.how='mine';if(s.k==='boom')s.pop=false;mineBoom(m,s.owner);break}}}
  mines=mines.filter(m=>!m.dead)}
function mineBoom(m,by){if(m.dead)return;m.dead=true;if(window.__mstat)window.__mstat.b++;recEv('X',m.id);shellBoom({x:m.x,y:m.y,vx:0,vy:0,owner:m.owner,b:0,age:1,mine:1})}
// a blast sets off the mines inside it, a beat later (so a row of mines goes off one after another)
function mineChain(area){for(const m of mines){if(m.dead||m.fuse>0)continue;if(m.x>area.x&&m.x<area.x+area.w&&m.y>area.y&&m.y<area.y+area.h)m.fuse=.14}}
function clearMines(){mines=[]}
const mAge=m=>m.g?(performance.now()-m.t0)/1000:m.age;
// look: a two-tier disc in the owner's color, four little boxes on its sides, and a small red light that softly pulses once armed
function drawMines(g){if(!mines.length)return;const now=performance.now()/1000;
  for(const m of mines){m.age=mAge(m);const C=m.owner&&m.owner.col?m.owner.col:COLORS[0],pop=clamp(m.age/.18,0,1),r=MINE.r*(.6+.4*pop),x=m.x,y=m.y;
    g.globalAlpha=.35;g.fillStyle='#000';g.beginPath();g.ellipse(x+1.5,y+2.5,r+1,r*.8,0,0,7);g.fill();g.globalAlpha=1;
    /* four little boxes, top, right, bottom, left */g.fillStyle='#3a3e33';g.strokeStyle='#14170f';g.lineWidth=1;
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const bx=x+dx*r*.95,by=y+dy*r*.95,w=dx?4.2:5.2,h=dx?5.2:4.2;g.fillRect(bx-w/2,by-h/2,w,h);g.strokeRect(bx-w/2,by-h/2,w,h)}
    /* lower tier, darker, then the raised top tier with a light edge */
    g.fillStyle=C.d||'#333';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#14170f';g.lineWidth=1.2;g.stroke();
    g.fillStyle=C.c;g.beginPath();g.arc(x-.4,y-.6,r*.64,0,7);g.fill();
    g.globalAlpha=.45;g.strokeStyle=C.l||'#fff';g.lineWidth=1;g.beginPath();g.arc(x-.4,y-.6,r*.64,Math.PI*1.05,Math.PI*1.75);g.stroke();g.globalAlpha=1;
    g.fillStyle='#1b1d16';g.beginPath();g.arc(x-.4,y-.6,2.6,0,7);g.fill();
    const lit=m.armed?.55+.4*Math.sin(now*2.4+m.id):.18;g.globalAlpha=lit;g.fillStyle='#ff3a2a';g.beginPath();g.arc(x-.4,y-.6,1.7,0,7);g.fill();
    if(m.armed){g.globalAlpha=lit*.25;g.beginPath();g.arc(x-.4,y-.6,3.6,0,7);g.fill()}}
  g.globalAlpha=1}
// placing one: a thin ring in your color closes in on the mine, drawn over your tank. No flash, so it doesn't give you away in the dark
function drawMineRings(g){for(const m of mines){const A=mAge(m);if(A>.5)continue;const q=A/.5,e=1-Math.pow(1-q,3),C=m.owner&&m.owner.col?m.owner.col:COLORS[0];
    g.globalAlpha=(1-q)*.85;g.strokeStyle=C.l||C.c;g.lineWidth=2.5;g.beginPath();g.arc(m.x,m.y,lerp(46,MINE.r+2,e),0,7);g.stroke()}g.globalAlpha=1}
// AI: drops mines when chased or at a chokepoint, and steers around mines it has seen
function botMineAdj(t,I){if(!I||!t.bot)return I;const B=t.bot;
  if(puOf(t)==='mine'){I.fire=false;B.mineT=(B.mineT||0)+DT;
    const own=mines.some(m=>m.owner===t&&Math.hypot(m.x-t.x,m.y-t.y)<130),sp=Math.hypot(t.vx,t.vy);
    if(!own&&t.cd<=0&&B.mineT>.8&&sp>30){
      const foes=tanks.filter(o=>o.alive&&o!==t&&isFoe(t,o));
      const chased=foes.some(o=>{const dx=o.x-t.x,dy=o.y-t.y,d=Math.hypot(dx,dy);return d<420&&(dx*t.vx+dy*t.vy)<0&&los(t.x,t.y,o.x,o.y)});
      const cx=Math.floor(t.x/CELL),cy=Math.floor(t.y/CELL);let n=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(solidAt(cx+dx,cy+dy))n++;
      const choke=n>=2&&foes.some(o=>Math.hypot(o.x-t.x,o.y-t.y)<900);
      if(chased||choke||B.mineT>4){I.fire=true;B.mineT=rnd(-1,0)}}}
  // remember mines it saw arm (and its own), then steer around them
  B.km=B.km||new Set();const bv=cfg&&cfg.blind;
  for(const m of mines){if(!m.armed||B.km.has(m.id))continue;const d=Math.hypot(m.x-t.x,m.y-t.y);if(m.owner===t||(d<300&&(bv?blindSeesPt(t,m.x,m.y,4):los(t.x,t.y,m.x,m.y,0))))B.km.add(m.id)}
  if(I.mx||I.my){let ax=0,ay=0;for(const m of mines){if(!m.armed||!B.km.has(m.id))continue;const dx=t.x-m.x,dy=t.y-m.y,d=Math.hypot(dx,dy)||1;if(d>120)continue;
      if(-(dx*I.mx+dy*I.my)/d<-.2)continue;/* only mines ahead */const k=(120-d)/120;ax+=dx/d*k*1.6;ay+=dy/d*k*1.6}
    if(ax||ay){I.mx+=ax;I.my+=ay;const L=Math.hypot(I.mx,I.my);if(L>1){I.mx/=L;I.my/=L}}}
  /* a seen mine in the way, nothing better to shoot: shoot it from a safe distance to clear the path */
  if(puOf(t)!=='mine'&&!I.fire&&(I.mx||I.my)){let best=null,bd=1e9;for(const m of mines){if(!m.armed||!B.km.has(m.id))continue;const dx=m.x-t.x,dy=m.y-t.y,d=Math.hypot(dx,dy);if(d<95||d>260)continue;if((dx*I.mx+dy*I.my)/d<.6)continue;if(!los(t.x,t.y,m.x,m.y,0))continue;if(d<bd){bd=d;best=m}}
    if(best&&!tanks.some(o=>o.alive&&o!==t&&isFoe(t,o)&&(bv?blindSeesPt(t,o.x,o.y,10):los(t.x,t.y,o.x,o.y,0)))){const a=Math.atan2(best.y-t.y,best.x-t.x);I.aim=a;if(t.cd<=0&&Math.abs(angDiff(t.tur,a))<.08)I.fire=true}}
  return I}
