// ================= update =================
let DT=1/60;
function updateTank(t,dt){
  t.spawnT=(t.spawnT||0)+dt;
  if(!t.alive){t.hurtV=Math.max(0,t.hurtV-dt*2.2);
    if(t.fireT>0){t.fireT-=dt;if(Math.random()<.5)parts.push({k:'fire',x:t.x+rnd(-12,12),y:t.y+rnd(-12,12),vx:rnd(-10,10),vy:rnd(-30,-10),life:rnd(.25,.5),age:0,r:rnd(8,14)})}
    if(t.wreckSmoke>0){t.wreckSmoke-=dt;t.smokeT-=dt;if(t.smokeT<0){t.smokeT=.09;parts.push({k:'smoke',x:t.x+rnd(-8,8),y:t.y+rnd(-8,8),vx:rnd(-10,10)+12,vy:rnd(-25,-10),life:rnd(1,1.8),age:0,r:rnd(8,14),g:26,dark:true})}}return}
  if(state!=='play')drainFire(t);
  let I=(state==='play')?readInput(t):{mx:0,my:0,aim:null,fire:false};
  if(state==='countdown'&&t.human){const R=readInput(t);I={mx:0,my:0,aim:R.aim,fire:false,lock:R.lock}}// before Go! players can already turn their turret, but not drive or shoot
  if(t.dz>0&&state==='play')I=dizzyIn(t,I,dt);
  if(t.bot&&t.bot.S.smooth){const k=Math.min(1,dt*t.bot.S.smooth);t.smx=(t.smx||0)+(I.mx-(t.smx||0))*k;t.smy=(t.smy||0)+(I.my-(t.smy||0))*k;I={...I,mx:t.smx,my:t.smy}}
  driveVel(t,I,dt);afterMove(t,I,dt);
}
function driveVel(t,I,dt){vk(t).drive(t,I,dt)}
// Aiming on: drive in the direction you push; the hull turns to face it (forwards or backwards, whichever is closer)
function freeDrive(t,I,dt){const V=vk(t);
  let mx=I.mx,my=I.my;const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
  const mag=Math.min(1,ml);
  let tvx=0,tvy=0;
  if(mag>.1){
    const want=Math.atan2(my,mx);
    const d1=Math.abs(angDiff(t.ang,want)),d2=Math.abs(angDiff(t.ang,want+Math.PI));
    const face=d1<=d2?want:want+Math.PI;
    t.ang=rotTo(t.ang,face,V.turn()*dt);
    const align=Math.max(0,Math.cos(angDiff(t.ang,face)));
    const sp=V.speed()*spdK(t)*mag*align*align;
    tvx=Math.cos(want)*sp;tvy=Math.sin(want)*sp;
    if(I.aim==null&&!I.lock&&t.human)t.aimWant=want;
  }
  const k=1-Math.exp(-V.accel()*dt);
  t.vx+=(tvx-t.vx)*k;t.vy+=(tvy-t.vy)*k;
}
// Aiming off: classic tank controls. Up/down drive forward and back, left/right turn on the spot; the gun faces forward.
function tankDrive(t,I,dt){const V=vk(t);
  let thr,turn;
  if(t.bot){// bots think in directions, so turn that into throttle and steering; to shoot they swing the whole tank
    const mv=Math.min(1,Math.hypot(I.mx,I.my)),md=Math.atan2(I.my,I.mx);
    const shoot=I.aim!=null&&(t.bot.mode==='fight'||t.bot.bankHold>0||mv<.3);
    let face=shoot?I.aim:mv>.1?md:t.ang;
    if(!shoot&&mv>.1&&Math.abs(angDiff(t.ang,md))>2.2)face=md+Math.PI;// back up instead of turning all the way round
    const d=angDiff(t.ang,face);turn=clamp(d*4,-1,1)*(t.bot.S.turnK||1);
    thr=mv>.1?mv*Math.cos(angDiff(t.ang,md)):0;if(!shoot)thr*=Math.max(0,Math.cos(d));
  }else{thr=clamp(-I.my,-1,1);turn=clamp(I.mx,-1,1)}
  t.ang+=turn*V.turn()*.42*dt;
  const sp=V.speed()*spdK(t)*thr*(thr<0?.75:1),k=1-Math.exp(-V.accel()*dt);
  t.vx+=(Math.cos(t.ang)*sp-t.vx)*k;t.vy+=(Math.sin(t.ang)*sp-t.vy)*k;
  if(!I.lock)t.aimWant=t.ang;
  I.aim=null;
}
function afterMove(t,I,dt){
  const ox=t.x,oy=t.y;
  t.x+=t.vx*dt;t.y+=t.vy*dt;
  const px=t.x,py=t.y,pvx=t.vx,pvy=t.vy,V=vk(t);
  pushBody(t,V.radius());if(V.crash)boatCrash(t,t.x-px,t.y-py,pvx,pvy);if(V.air)planeWall(t,t.x-px,t.y-py);
  for(const o of tanks){if(o===t||!o.alive||vk(o).layer!==V.layer||(V.air&&vk(o).air))continue;if(V.cap||vk(o).cap){const G=bodyGap(t,o);if(G.gap<0){const p=-G.gap/2;t.x+=G.nx*p;t.y+=G.ny*p;o.x-=G.nx*p;o.y-=G.ny*p;if(V.crash&&vk(o).crash)boatBump(t,o,G.nx,G.ny,G.cx,G.cy)}continue}const dx=t.x-o.x,dy=t.y-o.y,d=Math.hypot(dx,dy),m=V.radius()+vk(o).radius();if(d<m&&d>0){const p=(m-d)/2;t.x+=dx/d*p;t.y+=dy/d*p;o.x-=dx/d*p;o.y-=dy/d*p;if(V.crash&&vk(o).crash)boatBump(t,o,dx/d,dy/d)}}
  if(V.wake&&t.alive)boatWake(t,dt);
  const moved=Math.hypot(t.x-ox,t.y-oy);t.tread+=moved;
  if(I.aim!=null)t.aimWant=I.aim;
  else if(t.bot&&aimOn()&&Math.hypot(I.mx,I.my)>.1)t.aimWant=Math.atan2(I.my,I.mx);
  if(t.aimWant!=null){if(t.bot&&t.bot.S.aimV){const d=angDiff(t.tur,t.aimWant),av=vk(t).gate?Math.min(t.bot.S.aimV,vk(t).turret()):t.bot.S.aimV,v=clamp(d*9,-av,av);t.tur+=Math.abs(v*dt)>Math.abs(d)?d:v*dt}// bots ease into their aim instead of snapping
    else t.tur=rotTo(t.tur,t.aimWant,vk(t).turret()*dt)}
  t.lastI=I;
  if(I.fire&&fire(t)&&t.human&&state==='play'){learnShot(t)}
  t.cd-=dt;t.flash=Math.max(0,t.flash-dt*4);t.recoil=Math.max(0,t.recoil-dt*6);t.hurtV=Math.max(0,t.hurtV-dt*2.2);
  if(t.pu&&t.pu.t!=null&&state==='play'){t.pu.t-=dt;if(t.pu.t<=0){if(t.pu.k==='repair'&&t.hp<maxHp()){t.hp++;parts.push({k:'text',x:t.x,y:t.y-50,vx:0,vy:-60,life:.9,age:0,s:'+1',c:PU.repair.c});SFX.pick(t.x,1.3);sparkBurst(t.x,t.y,14,PU.repair.c,260);hud()}t.pu=null}}
  if(puOf(t)==='speed'&&Math.hypot(t.vx,t.vy)>120&&Math.random()<.5)parts.push({k:'spark',x:t.x-t.vx*.08+rnd(-8,8),y:t.y-t.vy*.08+rnd(-8,8),vx:-t.vx*.6,vy:-t.vy*.6,life:.15,age:0,c:PU.speed.c});
  treadFx(t,moved);
  if(t.hp===1&&maxHp()>1){t.smokeT-=dt;if(t.smokeT<0){t.smokeT=.1;parts.push({k:'smoke',x:t.x+rnd(-6,6),y:t.y+rnd(-6,6),vx:rnd(-10,10),vy:rnd(-30,-10),life:rnd(.6,1),age:0,r:rnd(5,9),g:18,dark:true});if(Math.random()<.3)parts.push({k:'fire',x:t.x+rnd(-6,6),y:t.y+rnd(-6,6),vx:0,vy:-20,life:.25,age:0,r:7})}}
}
function treadFx(t,moved){if(vk(t).wake){wakeFx(t,moved);return}if(vk(t).air)return;
  t.trk=(t.trk||0)+moved;if(vk(t).wake){if(t.trk>85){t.trk=0;SFX.slap(t.x,clamp(Math.hypot(t.vx,t.vy)/TUNE.speed,0,1))}}else if(t.trk>30){t.trk=0;SFX.tread(t.x,clamp(Math.hypot(t.vx,t.vy)/TUNE.speed,0,1))}
  t.tread+=0;t.lastMark+=moved;
  if(t.lastMark>7){t.lastMark=0;const ca=Math.cos(t.ang),sa=Math.sin(t.ang);dctx.fillStyle='rgba(10,12,6,.16)';for(const side of [-1,1]){const px=t.x-sa*side*14,py=t.y+ca*side*14;dctx.save();dctx.translate(px,py);dctx.rotate(t.ang);dctx.fillRect(-4,-3.5,8,7);dctx.restore()}}
  if(moved>2&&Math.random()<.25){const ca=Math.cos(t.ang),sa=Math.sin(t.ang);const sg=Math.sign(t.vx*ca+t.vy*sa||1);parts.push({k:'smoke',x:t.x-ca*20*sg,y:t.y-sa*20*sg,vx:rnd(-15,15),vy:rnd(-15,15),life:rnd(.4,.7),age:0,r:rnd(4,7),g:14,dust:true})}
}
// a shell meets a block: true = the shell is used up (cork, or a point-blank shot), false = it ricochets
function shellBlock(s,c){if(s.k==='bul'){/* bullets: every third one chips the crate */map.bulN=(map.bulN||0)+1;if(map.bulN%3===0)hitBlock(c,s);else sparkBurst(s.x,s.y,3,'#e0c08a',200);return true}const used=!!(map.bf[c]&B_CORK)||(s.b===0&&s.age*Math.hypot(s.vx,s.vy)<30);
  if(s.hitC!==c||s.age-s.hitAge>.06){s.hitC=c;s.hitAge=s.age;hitBlock(c,s)}return used}
function updateShells(dt){
  const SUB=3,sd=dt/SUB;coolHeat(dt);updateFuses(dt);updateFloat(dt);updateMines(dt);
  for(const s of shells){
    let dead=false;s.age+=dt;addHeat(s);
    s.trail.push({x:s.x,y:s.y});if(s.trail.length>7)s.trail.shift();
    for(let k=0;k<SUB&&!dead;k++){
      const nx=s.x+s.vx*sd;let bx=false,by=false;const boom=s.k==='boom';
      let hb=hitsShell(nx,s.y,s.r);if(hb>=0){if(boom){s.x=nx;dead=true;s.how='block';break}if(shellBlock(s,hb)){s.x=nx;dead=true;s.how='block';break}hb=-2}
      if(hb===-2){s.vx=-s.vx;bx=true}else s.x=nx;
      const ny=s.y+s.vy*sd;
      hb=hitsShell(s.x,ny,s.r);if(hb>=0){if(boom){s.y=ny;dead=true;s.how='block';break}if(shellBlock(s,hb)){s.y=ny;dead=true;s.how='block';break}hb=-2}
      if(hb===-2){s.vy=-s.vy;by=true}else s.y=ny;
      if(map.nsh&&shapeBounce(s,s.r))bx=true;
      if(bx||by){s.b++;recEv('B',s.id,r1(s.x),r1(s.y),r1(s.vx),r1(s.vy));if(s.b>s.mb){dead=true;s.how='bounces';if(s.k==='bul')sparkBurst(s.x,s.y,3,'#ffd27a',200);else if(!boom){sparkBurst(s.x,s.y,10,'#ffd27a');SFX.pop(s.x)}break}SFX.bounce(s.x);sparkBurst(s.x,s.y,7,s.owner.col.l,240);s.fut=tracePath(s.x,s.y,s.vx,s.vy,s.b,s.mb,1);s.fut.forEach(p=>p.t+=s.age)}
      for(const t of tanks){if(!t.alive)continue;if(t===s.owner&&s.b===0&&s.age<.3)continue;if(bodyD2(t,s.x,s.y)<(vk(t).radius()+s.r-2)**2){s.how=t===s.owner?'self':canHurt(s,t)?'tank':'team';s.hit=t.slot;if(boom){}else if(canHurt(s,t))damage(t,s);else{sparkBurst(s.x,s.y,9,t.col.l,220);SFX.pop(s.x)}dead=true;break}}
    }
    if(!dead&&s.age>(s.life||TUNE.shellLife*(s.k==='boom'?1.6:1))){dead=true;s.how='expire';if(cfg&&cfg.vm==='boats')SFX.plop(s.x);if(s.k!=='boom'&&s.k!=='bul')parts.push({k:'flash',x:s.x,y:s.y,life:.1,age:0,r:16})}
    s.dead=dead;if(dead&&s.k==='boom')s.pop=true;
  }
  for(let i=0;i<shells.length;i++){const s=shells[i];if(s.dead)continue;for(let j=i+1;j<shells.length;j++){const o=shells[j];if(o.dead||(s.vol&&s.vol===o.vol))continue;if((o.x-s.x)**2+(o.y-s.y)**2<(s.r+o.r+1)**2){
    const sb=s.k==='big'&&o.k!=='big'&&o.k!=='boom',ob=o.k==='big'&&s.k!=='big'&&s.k!=='boom';// a big shell swats a normal one and keeps going
    if(!sb){s.dead=true;s.how='shell'}if(!ob){o.dead=true;o.how='shell'}if(s.k==='boom')s.pop=true;if(o.k==='boom')o.pop=true;
    sparkBurst((o.x+s.x)/2,(o.y+s.y)/2,14,'#fff2c0');SFX.pop(s.x);if(s.dead)break}}}
  for(const s of shells)if(s.pop){s.pop=false;s.dead=true;shellBoom(s)}
  if(REC.on)for(const s of shells)if(s.dead)recEv('E',s.id,s.how||'?',s.hit==null?-1:s.hit,s.b,r1(s.x),r1(s.y));
  shells=shells.filter(s=>!s.dead);
}
function updateParts(dt){
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.age+=dt;if(p.age>=p.life){parts.splice(i,1);continue}
    if(p.vx!=null){const f=p.k==='spark'?Math.exp(-4*dt):p.k==='debris'?Math.exp(-3*dt):p.k==='text'?1:Math.exp(-2.5*dt);p.vx*=f;p.vy*=f;p.x+=p.vx*dt;p.y+=p.vy*dt}
    if(p.k==='debris'){p.rot+=p.vr*dt;p.vr*=Math.exp(-2*dt);if(p.age>=p.life-dt*1.5){dctx.save();dctx.translate(p.x,p.y);dctx.rotate(p.rot);dctx.fillStyle='rgba(20,20,16,.55)';dctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);dctx.restore()}}
  }
  if(parts.length>2500)parts.splice(0,parts.length-2500);
}

