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
    radius:()=>TUNE.radius,
    speed:()=>TUNE.speed*.72,turn:()=>TUNE.turn,accel:()=>2.1,turret:()=>TUNE.turretTurn*.24,
    layer:0,reload:1.45,gate:.1,crash:true,knock:.6,// gate: the gun only fires when it points within this many radians of where you aim
    wake:true,
    drive(t,I,dt){boatDrive(t,I,dt)},
    draw(g,t){drawBoatBody(g,t)}}
};
const vk=t=>VEHICLES[t&&t.vk]||VEHICLES.tank;
// which vehicle everyone drives in this match ('tanks' or 'boats'; planes later). Chosen on the menu, kept per device.
const VMODES={tanks:{n:'Tanks',vk:'tank'},boats:{n:'Boats',vk:'boat'}};
let VMODE=VMODES[store.get('vmode','tanks')]?store.get('vmode','tanks'):'tanks';
const vmOf=()=>cfg&&VMODES[cfg.vm]?cfg.vm:'tanks';
// boats: the engine pushes along the hull; sideways speed fades slowly (that's the drift). The rudder needs water flowing past it.
function boatDrive(t,I,dt){const V=vk(t),sp=V.speed()*spdK(t),ca=Math.cos(t.ang),sa=Math.sin(t.ang);
  let f=t.vx*ca+t.vy*sa,l=-t.vx*sa+t.vy*ca,thr=0,steer=0;
  if(aimOn()||t.bot){// push the way you want to go: the boat swings round to face it
    let mx=I.mx,my=I.my;const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}const mag=Math.min(1,ml);
    if(mag>.1){const want=Math.atan2(my,mx),d=angDiff(t.ang,want);steer=clamp(d*2.2,-1,1);thr=mag*Math.max(.3,Math.cos(d));if(I.aim==null&&!I.lock&&t.human)t.aimWant=want}
  }else{thr=clamp(-I.my,-1,1);steer=clamp(I.mx,-1,1)}
  if(t.bot)thr=boatSkipper(t,thr,f,sp,steer);
  const rud=.3+.7*Math.min(1,Math.abs(f)/(sp*.55));
  t.ang+=steer*V.turn()*.3*rud*(f<-8?-1:1)*dt;
  const want=thr>=0?thr*sp:thr*sp*.4,k=1-Math.exp(-V.accel()*dt);
  f+=(want-f)*k;l*=Math.exp(-1.7*dt);
  t.vx=ca*f-sa*l;t.vy=sa*f+ca*l;
  if(!aimOn()&&!t.bot){if(!I.lock)t.aimWant=t.ang;I.aim=null}
}
// slow guns: true when this vehicle's gun is still swinging round to where its driver aims
const gunOff=(t,aim)=>{const V=vk(t);return !!V.gate&&aim!=null&&Math.abs(angDiff(t.tur,aim))>V.gate};
// the gap between where you aim and where the gun points: a short red dotted line out of the barrel until they line up
function drawGunLag(g,t,aim){if(!t.alive||!gunOff(t,aim))return;const ca=Math.cos(t.tur),sa=Math.sin(t.tur);
  g.save();g.strokeStyle='rgba(255,70,60,.85)';g.lineWidth=2.5;g.setLineDash([5,6]);g.lineCap='round';g.beginPath();g.moveTo(t.x+ca*36,t.y+sa*36);g.lineTo(t.x+ca*96,t.y+sa*96);g.stroke();g.restore()}
// boats leave a wake instead of tread marks: two lines of foam spreading out behind the stern
function wakeFx(t,moved){t.lastMark+=moved;const v=Math.hypot(t.vx,t.vy);if(t.lastMark<9||v<25)return;t.lastMark=0;
  const ca=Math.cos(t.ang),sa=Math.sin(t.ang),k=Math.min(1,v/TUNE.speed);
  for(const s of [-1,1])parts.push({k:'wake',a:t.ang+s*.5,x:t.x-ca*24-sa*s*8,y:t.y-sa*24+ca*s*8,vx:-sa*s*40*k-ca*12,vy:ca*s*40*k-sa*12,life:1.1+k*.6,age:0,r:4+k*4,g:9})}
// full health: boats get half as much again (the "One shot" rule stays one shot)
const maxHp=()=>!cfg?3:cfg.vm==='boats'&&cfg.hp>1?Math.ceil(cfg.hp*1.5):cfg.hp;
// ---- boats: crashes, ramming and wake ----
// hitting a wall or rock fast costs 1 health (a light bump is free); boats bounce off a little
function boatCrash(t,dx,dy,vx0,vy0){const d=Math.hypot(dx,dy);if(d<.01)return;const nx=dx/d,ny=dy/d,vn=vx0*nx+vy0*ny;if(vn>=0)return;
  const imp=-vn,sp=vk(t).speed()*spdK(t),vn1=t.vx*nx+t.vy*ny;t.vx+=(-.35*vn-vn1)*nx;t.vy+=(-.35*vn-vn1)*ny;// bounce back at a third of the speed it hit with
  if(imp>40)for(let i=0;i<Math.min(10,imp/14);i++)parts.push({k:'wake',a:rnd(0,3),x:t.x-nx*22+rnd(-8,8),y:t.y-ny*22+rnd(-8,8),vx:nx*rnd(20,70)+rnd(-30,30),vy:ny*rnd(20,70)+rnd(-30,30),life:rnd(.5,.9),age:0,r:rnd(3,6),g:12});
  if(imp>sp*.55&&state==='play'&&!(t.crashT>SIMT)){t.crashT=SIMT+.7;addShake(.12)}}// hitting walls and rocks never hurts a boat, it just bounces
// boats bumping boats: they trade momentum. Only a bow (front) hurts: front into a side hurts the one hit, front into front hurts both
const bowHit=(t,dx,dy)=>Math.cos(t.ang)*dx+Math.sin(t.ang)*dy>.72;// is the other boat (direction dx,dy) in front of this one's bow?
function boatBump(t,o,nx,ny){// n points from o to t
  const cl=(t.vx-o.vx)*-nx+(t.vy-o.vy)*-ny;if(cl<=0)return;const j=cl*.65;t.vx+=nx*j;t.vy+=ny*j;o.vx-=nx*j;o.vy-=ny*j;
  const sp=Math.max(vk(t).speed()*spdK(t),vk(o).speed()*spdK(o));if(cl<sp*.5||state!=='play'||t.ramT>SIMT||o.ramT>SIMT)return;
  const tb=bowHit(t,-nx,-ny),ob=bowHit(o,nx,ny);t.ramT=o.ramT=SIMT+.8;addShake(.25);if(!tb&&!ob)return;// side scrapes do nothing
  const shellOf=(by,tg)=>({x:(t.x+o.x)/2,y:(t.y+o.y)/2,vx:tg===o?-nx:nx,vy:tg===o?-ny:ny,owner:by,b:0,age:0,ram:1});
  const hurt=(by,tg,n)=>{if(tg.alive&&canHurt({owner:by},tg))damage(tg,shellOf(by,tg),by,n)};
  if(tb&&ob){hurt(t,o,1);hurt(o,t,1)}// head on: both take a hit
  else if(tb)hurt(t,o,cl>sp*.85?2:1);else hurt(o,t,cl>sp*.85?2:1)}
// a fast boat's wake pushes nearby boats away a little
function boatWake(t,dt){const v=Math.hypot(t.vx,t.vy),sp=vk(t).speed()*spdK(t),k=(v/sp-.45)/.55;if(k<=0)return;
  for(const o of tanks){if(o===t||!o.alive||!vk(o).wake)continue;const dx=o.x-t.x,dy=o.y-t.y,d=Math.hypot(dx,dy);if(d>95||d<1)continue;const f=170*k*(1-d/95)*dt;o.vx+=dx/d*f;o.vy+=dy/d*f}}
// AI boats drive like a careful skipper: ease off for sharp turns, brake when a wall or rock is coming up
function boatSkipper(t,thr,f,sp,steer){const v=Math.hypot(t.vx,t.vy),R=vk(t).radius();
  if(Math.abs(steer)>.6&&f>sp*.45)thr=Math.min(thr,.25);
  if(v>25){const ux=t.vx/v,uy=t.vy/v,look=Math.min(150,v*.9);
    for(const k of [.35,.7,1]){if(hitsWall(t.x+ux*look*k,t.y+uy*look*k,R*.85)){thr=Math.min(thr,k<.5?-1:-.45);break}}}
  return thr}
