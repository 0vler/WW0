// ================= planes =================
// Planes never stop: they always fly forward, throttle between slow and fast, and turn tighter when slow.
// For now there is one height: walls and crates bounce a plane off (no damage yet), holes are flown over, planes pass over each other.
// Guns: small fast bullets from the wings, left and right in turn, while fire is held. Bullets vanish on anything they hit.
const PLANE={max:1.6,min:.5,cruise:.72,// speeds as parts of the tank speed (max) and of the plane's own top speed (min, cruise)
  turnSlow:3.3,turnFast:2.1,thrK:1.7,// rad/s at min and max speed; how fast the throttle catches up
  gunCd:.095,bulV:900,bulLife:.85,bulR:2.2,wing:20,// one bullet every ~0.1 s, alternating wings 20 px out
  hpK:4};// health: 4 bullets for every hit point a tank would have
VEHICLES.plane={n:'Plane',
  radius:()=>8,cap:[-27,27],capA:Math.PI/2,cap2:[-24,22],reach:34,// two sticks: the wings (across) and the body (along)
  speed:()=>TUNE.speed*PLANE.max,turn:()=>PLANE.turnSlow,accel:()=>PLANE.thrK,turret:()=>99,
  layer:1,air:true,knock:.08,
  drive(t,I,dt){planeDrive(t,I,dt)},
  draw(g,t){drawPlaneBody(g,t)}};
const isAir=t=>!!vk(t).air;
const planePlaying=()=>NET.mode==='guest'?!!(NET.prev&&NET.prev.st==='p'):state==='play';
function planeDrive(t,I,dt){const V=vk(t),top=V.speed()*spdK(t),lo=top*PLANE.min,cr=top*PLANE.cruise;
  if(t.spd==null)t.spd=Math.hypot(t.vx,t.vy)||cr;
  t.tur=t.ang;t.aimWant=t.ang;I.aim=null;
  if(!planePlaying()){t.vx=t.vy=0;t.spd=cr;t.bank=(t.bank||0)*.9;return}// waiting for Go!: parked in the air
  let steer=0,thr=PLANE.cruise;const ml=Math.min(1,Math.hypot(I.mx,I.my));
  if(I.kb){// keyboard: W faster, S slower, A/D turn. With Aiming on, the plane also turns toward the mouse while A/D are let go
    steer=clamp(I.mx,-1,1);thr=I.my<-.2?1:I.my>.2?PLANE.min:PLANE.cruise;
    if(Math.abs(I.mx)<.1&&I.mouse!=null){const d=angDiff(t.ang,I.mouse);steer=clamp(d*2.4,-1,1)}}
  else if(aimOn()||t.bot){// stick or touch: point where you want to go; a full push is full speed, a small push is slow
    if(ml>.1){const d=angDiff(t.ang,Math.atan2(I.my,I.mx));steer=clamp(d*2.4,-1,1);thr=I.thr!=null?I.thr:PLANE.min+(1-PLANE.min)*ml}}
  else{steer=clamp(I.mx,-1,1);thr=I.my<-.2?1:I.my>.2?PLANE.min:PLANE.cruise}// Aiming off: up/down throttle, left/right turn
  t.spd+=(clamp(thr,PLANE.min,1)*top-t.spd)*(1-Math.exp(-V.accel()*dt));t.spd=clamp(t.spd,lo,top);
  const f=clamp((t.spd-lo)/(top-lo||1),0,1),w=lerp(PLANE.turnSlow,PLANE.turnFast,f);
  t.ang+=steer*w*dt;if(t.ang>Math.PI)t.ang-=2*Math.PI;else if(t.ang<-Math.PI)t.ang+=2*Math.PI;
  t.bank=(t.bank||0)+(steer-(t.bank||0))*Math.min(1,dt*6);
  t.vx=Math.cos(t.ang)*t.spd;t.vy=Math.sin(t.ang)*t.spd;t.tur=t.ang;t.aimWant=t.ang}
// bounced off a wall: the nose is turned away along the wall and the plane loses some speed
function planeWall(t,dx,dy){const d=Math.hypot(dx,dy);if(d<.05)return;const nx=dx/d,ny=dy/d,ca=Math.cos(t.ang),sa=Math.sin(t.ang),dn=ca*nx+sa*ny;if(dn>=0)return;
  const rx=ca-1.7*dn*nx,ry=sa-1.7*dn*ny;t.ang=Math.atan2(ry,rx);t.spd=Math.max(vk(t).speed()*PLANE.min*spdK(t),(t.spd||0)*(1-.35*-dn));
  if(SIMT-(t.wallT||0)>.25){t.wallT=SIMT;sparkBurst(t.x-nx*14,t.y-ny*14,8,'#ffe3b0',260);SFX.bounce&&SFX.bounce(t.x)}}
// wing guns
function planeFire(t){if(t.cd>0||!t.alive)return false;t.firedT=SIMT;
  t.cd=PLANE.gunCd*((rldN('tanks')[cfg&&cfg.rld|0]||{v:1}).v);t.cdM=t.cd;if(t.st)t.st.shots++;if(t.pf)pfAdd(t.pf,{shots:1});
  t.gw=t.gw===1?-1:1;const ca=Math.cos(t.ang),sa=Math.sin(t.ang),x=t.x+ca*8-sa*PLANE.wing*t.gw,y=t.y+sa*8+ca*PLANE.wing*t.gw;
  planeMuzzle(t,x,y);
  if(!los(t.x,t.y,x,y)){sparkBurst(x,y,3,'#ffd27a',200);return true}
  const v=PLANE.bulV+(t.spd||0);
  const s={id:++shellId,x,y,vx:ca*v,vy:sa*v,owner:t,b:0,age:0,trail:[],k:'bul',r:PLANE.bulR,mb:0,dmg:1,vol:'p'+t.slot,life:PLANE.bulLife};
  s.fut=tracePath(s.x,s.y,s.vx,s.vy,0,0,1);shells.push(s);recEv('F',t.slot,s.id,r1(x),r1(y),r1(s.vx),r1(s.vy),'bul',0,r2(t.ang));
  return true}
function planeMuzzle(t,x,y){const ca=Math.cos(t.ang),sa=Math.sin(t.ang);parts.push({k:'flash',x:x+ca*6,y:y+sa*6,life:.05,age:0,r:12});
  if(Math.random()<.5)parts.push({k:'spark',x,y,vx:ca*rnd(300,500)+t.vx,vy:sa*rnd(300,500)+t.vy,life:.06,age:0,c:'#ffd27a'});SFX.mg(x)}
// bullet hits: small and quick, so there's no big shake or freeze for every one
function bulHitFx(t,s,lethal){t.flash=Math.max(t.flash,.6);t.hurtV=1;sparkBurst(s.x,s.y,lethal?22:6,t.col.l,lethal?460:300);
  if(lethal){fxHit(t,s.x,s.y,s.vx,s.vy,true,1);return}
  if(SIMT-(t.bulSfx||0)>.07){t.bulSfx=SIMT;SFX.tick2&&SFX.tick2(t.x)}if(t.human)addShake(.08)}
// ---- simple plane bots: chase the nearest foe, lead the shot, keep clear of walls, fire when lined up ----
function planeBot(t){const B=t.bot,S=B.S,I={mx:0,my:0,aim:null,fire:false,lock:false};
  let best=null,bd=1e9;for(const o of tanks){if(o===t||!o.alive||!isFoe(t,o))continue;const d=Math.hypot(o.x-t.x,o.y-t.y)+(los(t.x,t.y,o.x,o.y)?0:400);if(d<bd){bd=d;best=o}}
  B.pe=(B.pe||0)*.97+rnd(-1,1)*(S.aimErr||.1)*.25;// slowly wandering aim error
  let want=t.ang,seen=false,dist=0;
  if(best){dist=Math.hypot(best.x-t.x,best.y-t.y);const tl=dist/(PLANE.bulV+(t.spd||0))*(S.lead!=null?S.lead:.7);const lx=best.x+best.vx*tl,ly=best.y+best.vy*tl;
    want=Math.atan2(ly-t.y,lx-t.x)+B.pe;seen=los(t.x,t.y,best.x,best.y)}
  else{B.wan=(B.wan||t.ang)+rnd(-.05,.05);want=B.wan}
  // look ahead for walls: try the wanted way first, then swing further and further out
  const look=90+(t.spd||200)*.45,free=a=>{const ca=Math.cos(a),sa=Math.sin(a);return los(t.x,t.y,t.x+ca*look,t.y+sa*look,12)&&los(t.x,t.y,t.x+ca*look*.6-sa*24,t.y+sa*look*.6+ca*24,4)&&los(t.x,t.y,t.x+ca*look*.6+sa*24,t.y+sa*look*.6-ca*24,4)};
  let go=want;const fw=free(t.ang),wf=free(want);
  if(!wf||!fw){const dir=angDiff(t.ang,want)>=0?1:-1;let ok=null;for(const k of [.35,.7,1.05,1.4,1.8,2.3,2.8]){for(const s of [dir,-dir]){const a=t.ang+s*k;if(free(a)){ok=a;break}}if(ok!=null)break}if(ok!=null)go=ok;else go=t.ang+Math.PI*.9}
  const d=angDiff(t.ang,go);let thr=1;if(!fw)thr=PLANE.min;else if(best&&seen&&dist<260&&Math.abs(angDiff(t.ang,want))<.5)thr=PLANE.min+.15;
  I.mx=Math.cos(t.ang+d);I.my=Math.sin(t.ang+d);I.thr=thr;
  const react=(B.seenT=seen?(B.seenT||0)+DT:0)>(S.react||.3);
  if(best&&seen&&react&&dist<720&&Math.abs(angDiff(t.ang,want))<.09+(S.fireTol||.08)*1.5)I.fire=true;
  return I}
// ---- look ----
function planePath(g,s){// the plane seen from above, nose to +x: slim body, round (elliptical) wings, small tail wings
  g.beginPath();g.ellipse(1,0,10,34*s,0,0,7);g.moveTo(-18,0);g.ellipse(-22,0,4.5,12*s,0,0,7);g.moveTo(27,0);g.ellipse(0,0,27,5.3,0,0,7)}
function drawPlaneShadow(g,t){if(!t.alive)return;const b=t.bank||0;g.save();g.translate(t.x+12,t.y+18);g.rotate(t.ang);g.fillStyle='rgba(0,0,0,.26)';planePath(g,1-Math.abs(b)*.2);g.fill();g.restore()}
function drawPlaneBody(g,t){const C=t.col,b=t.bank||0,s=1-Math.abs(b)*.2;
  g.save();g.translate(t.x,t.y);g.rotate(t.ang);
  if(!t.alive){// crashed: a burnt wreck on the ground, one wing snapped
    g.fillStyle='#2b2822';g.strokeStyle='#14120e';g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,24,5,0,0,7);g.moveTo(10,0);g.ellipse(1,-14,9,20,.2,0,7);g.moveTo(-6,12);g.ellipse(4,18,7,9,.8,0,7);g.fill();g.stroke();g.restore();return}
  // wings (one darker when banking, so you can see the plane lean into the turn)
  const wg=g.createLinearGradient(0,-34,0,34);wg.addColorStop(0,b<0?C.c:C.l);wg.addColorStop(.5,C.c);wg.addColorStop(1,b>0?C.d:C.c);
  g.fillStyle=wg;g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=1.6;g.beginPath();g.ellipse(1,0,10,34*s,0,0,7);g.fill();g.stroke();
  g.fillStyle=C.d;for(const k of [-1,1]){g.beginPath();g.ellipse(2,k*27*s,4,2.4,0,0,7);g.fill()}// wing tip marks
  g.fillStyle=C.c;g.beginPath();g.ellipse(-22,0,4.5,12*s,0,0,7);g.fill();g.stroke();// tail wings
  const fg=g.createLinearGradient(0,-5,0,5);fg.addColorStop(0,C.l);fg.addColorStop(.55,C.c);fg.addColorStop(1,C.d);
  g.fillStyle=fg;g.beginPath();g.moveTo(27,0);g.ellipse(0,0,27,5.3,0,0,7);g.fill();g.stroke();// body
  g.strokeStyle=C.d;g.lineWidth=2;g.beginPath();g.moveTo(-21,0);g.lineTo(-28,0);g.stroke();// fin
  g.fillStyle='#1d2a33';g.beginPath();g.ellipse(4,0,5.5,2.7,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(5.5,-1,2.2,.9,0,0,7);g.fill();// cockpit
  // spinner and propeller (a faint disc plus a blade that flickers round)
  g.fillStyle='#d8d2c0';g.beginPath();g.arc(27,0,2.8,0,7);g.fill();
  const ph=(performance.now()/16+t.slot)%6.283;g.globalAlpha=.18;g.fillStyle='#eee';g.beginPath();g.ellipse(28.5,0,1.6,13,0,0,7);g.fill();
  g.globalAlpha=.7;g.strokeStyle='#2a2a26';g.lineWidth=1.8;g.beginPath();g.moveTo(28.5,-13*Math.cos(ph));g.lineTo(28.5,13*Math.cos(ph));g.stroke();g.globalAlpha=1;
  if(t.flash>0){g.globalAlpha=t.flash*.7;g.fillStyle='#fff';planePath(g,s);g.fill();g.globalAlpha=1}
  g.restore()}
