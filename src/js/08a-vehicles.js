// ================= vehicles =================
// Every player drives a vehicle. Today that is always a tank; boats and planes get their own entry here later.
// A vehicle kind says how big it is, how fast it moves and turns, which level it is on, how it drives and how it looks.
// Game code asks vk(t) instead of reading the tank numbers in TUNE directly, so a new kind only needs a new entry.
const VEHICLES={
  tank:{n:'Tank',
    radius:()=>TUNE.radius,// collision circle
    speed:()=>TUNE.speed,turn:()=>TUNE.turn,accel:()=>TUNE.accel,turret:()=>TUNE.turretTurn,
    layer:0,// 0 = low (ground and water), 1 = high (the air). Only things on the same level touch each other.
    drive(t,I,dt){if(!aimOn())tankDrive(t,I,dt);else freeDrive(t,I,dt)},
    draw(g,t){drawTankBody(g,t)}},
  // boats: glide and drift, only steer well while moving, slow gun that must line up before it fires, more health
  boat:{n:'Boat',
    radius:()=>13,cap:[-16,18],reach:29,// hitbox: a capsule (rounded stick) along the hull, 13 wide each side, nose to stern ~60 long
    speed:()=>TUNE.speed*.72,turn:()=>TUNE.turn,accel:()=>2.1,turret:()=>TUNE.turretTurn*(cfg&&cfg.gun||.24),
    layer:0,reload:1.45,gate:.1,crash:true,knock:.6,// gate: the gun only fires when it points within this many radians of where you aim
    wake:true,
    drive(t,I,dt){boatDrive(t,I,dt)},
    draw(g,t){drawBoatBody(g,t)}}
};
const vk=t=>VEHICLES[t&&t.vk]||VEHICLES.tank;
// which vehicle everyone drives in this match ('tanks' or 'boats'; planes later). Chosen on the menu, kept per device.
const VMODES={tanks:{n:'Tanks',vk:'tank'},boats:{n:'Boats',vk:'boat'},planes:{n:'Planes',vk:'plane'}};
/* modes as numbers for the network: 0 tanks, 1 boats, 2 planes */
const VM_OF=['tanks','boats','planes'],VM_I=m=>Math.max(0,VM_OF.indexOf(m));
let VMODE=VMODES[store.get('vmode','tanks')]?store.get('vmode','tanks'):'tanks';
// Random: a mix of modes; every round rolls one of them (with that mode's own rules and arena). Off when fewer than 2 are picked
let VMIX=(store.get('vmix',[])||[]).filter(m=>VMODES[m]);if(VMIX.length<2)VMIX=[];
const vmRandom=()=>VMIX.length>1;
let VMIXR=store.get('vmixr','same')==='sep'?'sep':'same';/* Random: one set of rules for every vehicle (plus vehicle-only extras), or each vehicle's own */
const vmSame=()=>vmRandom()&&VMIXR==='same';
const vmOf=()=>cfg&&VMODES[cfg.vm]?cfg.vm:'tanks';
// boats: the engine pushes along the hull; sideways speed fades slowly (that's the drift). The rudder needs water flowing past it.
function boatDrive(t,I,dt){const V=vk(t),sp=V.speed()*spdK(t),ca=Math.cos(t.ang),sa=Math.sin(t.ang);
  let f=t.vx*ca+t.vy*sa,l=-t.vx*sa+t.vy*ca,thr=0,steer=0;
  if(aimOn()||t.bot){// push the way you want to go: the boat swings round to face it
    let mx=I.mx,my=I.my;const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}const mag=Math.min(1,ml);
    if(mag>.1){const want=Math.atan2(my,mx),d=angDiff(t.ang,want);steer=clamp(d*2.2,-1,1);thr=mag*Math.max(.3,Math.cos(d));if(I.aim==null&&!I.lock&&t.human)t.aimWant=want;
      if(!t.bot&&Math.abs(d)>2.45){// pulling (nearly) straight back brakes, then reverses; it only steers a little, so the stern swings toward the stick
        const e=angDiff(t.ang+Math.PI,want);thr=-mag;steer=clamp(e*1.6,-.6,.6)*(f<-8?-1:1)}}
  }else{thr=clamp(-I.my,-1,1);steer=clamp(I.mx,-1,1)}
  if(t.bot)thr=boatSkipper(t,thr,f,sp,steer);
  const rud=.3+.7*Math.min(1,Math.abs(f)/(sp*.55));
  t.ang+=steer*V.turn()*.3*rud*(f<-8?-1:1)*dt;if(t.ang>Math.PI)t.ang-=2*Math.PI;else if(t.ang<-Math.PI)t.ang+=2*Math.PI;
  const want=thr>=0?thr*sp:thr*sp*.4,k=1-Math.exp(-V.accel()*(puOf(t)==='speed'?1.9:1)*dt);// the speed power up also gives boats a much quicker pickup
  f+=(want-f)*k;l*=Math.exp(-1.7*dt);
  t.vx=ca*f-sa*l;t.vy=sa*f+ca*l;
  if(!aimOn()&&!t.bot){if(!I.lock)t.aimWant=t.ang;I.aim=null}
}
// hitbox helpers: tanks are circles; boats are capsules (a line from stern to bow, with a radius)
function capEnds(t,c=vk(t).cap,a=vk(t).capA||0){const ca=Math.cos(t.ang+a),sa=Math.sin(t.ang+a);return [t.x+ca*c[0],t.y+sa*c[0],t.x+ca*c[1],t.y+sa*c[1]]}
/* every stick of a body: boats have one, planes two (wings across, body along) */
function capSegs(t){const V=vk(t);if(!V.cap)return [[t.x,t.y,t.x,t.y]];const L=[capEnds(t)];if(V.cap2)L.push(capEnds(t,V.cap2,0));return L}
function segPt(ax,ay,bx,by,x,y){const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy,k=L?clamp(((x-ax)*dx+(y-ay)*dy)/L,0,1):0;return [ax+dx*k,ay+dy*k]}
function bodyD2(t,x,y){if(!vk(t).cap){const dx=t.x-x,dy=t.y-y;return dx*dx+dy*dy}let b=1e12;for(const e of capSegs(t)){const q=segPt(e[0],e[1],e[2],e[3],x,y),d=(q[0]-x)**2+(q[1]-y)**2;if(d<b)b=d}return b}
// push a body out of walls; a capsule is pushed at its stern, middle and bow
function pushBody(t,r){const V=vk(t),c=V.cap;PUSH_AIR=!!V.air;/* planes fly over holes */if(!c){try{pushOut(t,r)}finally{PUSH_AIR=false}return}FL_PUSH=flOn()?t:null;/* boats nudge floating crates */
  try{for(const [cc,a] of V.cap2?[[c,V.capA||0],[V.cap2,0]]:[[c,V.capA||0]]){const ca=Math.cos(t.ang+a),sa=Math.sin(t.ang+a);for(const k of [cc[1],cc[1]/2,0,cc[0]/2,cc[0]]){const p={x:t.x+ca*k,y:t.y+sa*k,vx:t.vx,vy:t.vy};pushOut(p,r);t.x+=p.x-(t.x+ca*k);t.y+=p.y-(t.y+sa*k);t.vx=p.vx;t.vy=p.vy}}}finally{FL_PUSH=null;PUSH_AIR=false}}
// closest points of two bodies: gap (negative = overlap), normal from o to t, contact point
function bodyGap(t,o){const rt=vk(t).radius(),ro=vk(o).radius();
  const A=vk(t).cap?capEnds(t):[t.x,t.y,t.x,t.y],B=vk(o).cap?capEnds(o):[o.x,o.y,o.x,o.y];let best=null;
  const tryP=(px,py,sx0,sy0,sx1,sy1,flip)=>{const q=segPt(sx0,sy0,sx1,sy1,px,py),d=Math.hypot(px-q[0],py-q[1]);if(!best||d<best.d)best=flip?{d,ax:q[0],ay:q[1],bx:px,by:py}:{d,ax:px,ay:py,bx:q[0],by:q[1]}};
  tryP(A[0],A[1],B[0],B[1],B[2],B[3],0);tryP(A[2],A[3],B[0],B[1],B[2],B[3],0);tryP(B[0],B[1],A[0],A[1],A[2],A[3],1);tryP(B[2],B[3],A[0],A[1],A[2],A[3],1);
  let nx=best.ax-best.bx,ny=best.ay-best.by,d=best.d;if(d<.01){nx=t.x-o.x;ny=t.y-o.y;const m=Math.hypot(nx,ny)||1;nx/=m;ny/=m}else{nx/=d;ny/=d}
  return {gap:d-rt-ro,nx,ny,cx:best.bx+nx*ro,cy:best.by+ny*ro}}
// slow guns: true when this vehicle's gun is still swinging round to where its driver aims
const gunOff=(t,aim)=>{const V=vk(t);return !!V.gate&&aim!=null&&Math.abs(angDiff(t.tur,aim))>V.gate};
// the gap between where you aim and where the gun points: a short red dotted line out of the barrel until they line up
function drawGunLag(g,t,aim){if(!t.alive||!gunOff(t,aim))return;const ca=Math.cos(t.tur),sa=Math.sin(t.tur);
  g.save();g.strokeStyle='rgba(255,70,60,.85)';g.lineWidth=2.5;g.setLineDash([5,6]);g.lineCap='round';g.beginPath();g.moveTo(t.x+ca*36,t.y+sa*36);g.lineTo(t.x+ca*96,t.y+sa*96);g.stroke();g.restore()}
// boats leave a wake instead of tread marks: two lines of foam spreading out behind the stern
// bow wave: spray thrown out to both sides of the nose, peeling back as the boat cuts through
function bowFx(t,moved){const ca=Math.cos(t.ang),sa=Math.sin(t.ang),fw=t.vx*ca+t.vy*sa,k=fw/TUNE.speed;t.bowM=(t.bowM||0)+moved;if(k<.2||t.bowM<3)return;t.bowM=0;
  // the foam is left behind in the water and drifts outward, so it draws a V of wisps spreading from the nose
  for(const s of [-1,1]){const out=30+k*45+rnd(-8,8);parts.push({k:'bow',a:t.ang-s*.42,x:t.x+ca*25-sa*s*(6+rnd(0,2)),y:t.y+sa*25+ca*s*(6+rnd(0,2)),vx:-sa*s*out,vy:ca*s*out,life:.6+k*.5,age:0,r:1.3+k*1.3,g:4.5})}}
function wakeFx(t,moved){bowFx(t,moved);t.lastMark+=moved;const v=Math.hypot(t.vx,t.vy);if(t.lastMark<4.5||v<25)return;t.lastMark=0;
  const ca=Math.cos(t.ang),sa=Math.sin(t.ang),k=Math.min(1,v/TUNE.speed),bk=t.vx*ca+t.vy*sa<0?-1:1,e=bk>0?24:30;// reversing: the wake trails from the bow
  for(const s of [-1,1])parts.push({k:'wake',a:t.ang-bk*s*.5,x:t.x-ca*e*bk-sa*s*8,y:t.y-sa*e*bk+ca*s*8,vx:-sa*s*40*k-ca*12*bk,vy:ca*s*40*k-sa*12*bk,life:1.1+k*.6,age:0,r:4+k*4,g:9})}
// full health: boats get half as much again (the "One shot" rule stays one shot)
const maxHp=()=>!cfg?3:cfg.vm==='boats'&&cfg.hp>1?Math.ceil(cfg.hp*1.5):cfg.vm==='planes'&&cfg.hp>1?cfg.hp*4:cfg.hp;/* planes: 4 bullets per hit point */
// ---- boats: crashes, ramming and wake ----
// hitting a wall or rock fast costs 1 health (a light bump is free); boats bounce off a little
function boatCrash(t,dx,dy,vx0,vy0){const d=Math.hypot(dx,dy);if(d<.01)return;const nx=dx/d,ny=dy/d,vn=vx0*nx+vy0*ny;if(vn>=0)return;
  const imp=-vn,sp=vk(t).speed()*spdK(t),vn1=t.vx*nx+t.vy*ny;t.vx+=(-.35*vn-vn1)*nx;t.vy+=(-.35*vn-vn1)*ny;// bounce back at a third of the speed it hit with
  if(imp>40)for(let i=0;i<Math.min(10,imp/14);i++)parts.push({k:'wake',a:rnd(0,3),x:t.x-nx*22+rnd(-8,8),y:t.y-ny*22+rnd(-8,8),vx:nx*rnd(20,70)+rnd(-30,30),vy:ny*rnd(20,70)+rnd(-30,30),life:rnd(.5,.9),age:0,r:rnd(3,6),g:12});
  if(imp>sp*.3&&!(t.crashT>SIMT)){sfxNet('bump',t.x,Math.min(1,imp/sp))}if(imp>sp*.55&&state==='play'&&!(t.crashT>SIMT)){t.crashT=SIMT+.7;addShake(.12)}}// hitting walls and rocks never hurts a boat, it just bounces
// boats bumping boats: they trade momentum. Only a bow (front) hurts: front into a side hurts the one hit, front into front hurts both
const bowHit=(t,cx,cy)=>{const dx=cx-t.x,dy=cy-t.y,d=Math.hypot(dx,dy)||1;return (Math.cos(t.ang)*dx+Math.sin(t.ang)*dy)/d>.72};// is the contact point (cx,cy) at this boat's bow?
function boatBump(t,o,nx,ny,cx,cy){// n points from o to t, (cx,cy) = where they touch
  const cl=(t.vx-o.vx)*-nx+(t.vy-o.vy)*-ny;if(cl<=0)return;const j=cl*.65;t.vx+=nx*j;t.vy+=ny*j;o.vx-=nx*j;o.vy-=ny*j;
  const sp=Math.max(vk(t).speed()*spdK(t),vk(o).speed()*spdK(o));if(cl<sp*.5||state!=='play'||t.ramT>SIMT||o.ramT>SIMT)return;
  const tb=bowHit(t,cx,cy),ob=bowHit(o,cx,cy);t.ramT=o.ramT=SIMT+.8;addShake(.25);sfxNet('ram',(t.x+o.x)/2,1);if(!tb&&!ob||cfg&&cfg.ram===0)return;// side scrapes do nothing (and the Ramming rule can turn damage off)
  const xr=cfg&&cfg.ram===2?1:0;// Strong ramming: one extra hit
  const shellOf=(by,tg)=>({x:(t.x+o.x)/2,y:(t.y+o.y)/2,vx:tg===o?-nx:nx,vy:tg===o?-ny:ny,owner:by,b:0,age:0,ram:1});
  const hurt=(by,tg,n)=>{if(tg.alive&&canHurt({owner:by},tg))damage(tg,shellOf(by,tg),by,n)};
  if(tb&&ob){hurt(t,o,1+xr);hurt(o,t,1+xr)}// head on: both take a hit
  else if(tb)hurt(t,o,(cl>sp*.85?2:1)+xr);else hurt(o,t,(cl>sp*.85?2:1)+xr)}
// a fast boat's wake pushes nearby boats away a little
function boatWake(t,dt){const v=Math.hypot(t.vx,t.vy),sp=vk(t).speed()*spdK(t),k=(v/sp-.45)/.55;if(k<=0)return;
  for(const o of tanks){if(o===t||!o.alive||!vk(o).wake)continue;const dx=o.x-t.x,dy=o.y-t.y,d=Math.hypot(dx,dy);if(d>95||d<1)continue;const f=170*k*(1-d/95)*dt*(cfg&&cfg.wave!=null?cfg.wave:1);o.vx+=dx/d*f;o.vy+=dy/d*f}}
// AI boats drive like a careful skipper: ease off for sharp turns, brake when a wall or rock is coming up
function boatSkipper(t,thr,f,sp,steer){const v=Math.hypot(t.vx,t.vy),R=vk(t).radius();if(thr>0&&t.bot&&t.bot.S&&t.bot.S.bthr)thr*=t.bot.S.bthr;
  if(Math.abs(steer)>.6&&f>sp*.45)thr=Math.min(thr,.25);
  if(v>25){const ux=t.vx/v,uy=t.vy/v,look=Math.min(150,v*.9);
    for(const k of [.35,.7,1]){if(hitsWall(t.x+ux*look*k,t.y+uy*look*k,R*.85)){thr=Math.min(thr,k<.5?-1:-.45);break}}}
  return thr}
