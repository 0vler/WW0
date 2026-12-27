// ================= entities =================
let shellId=0,tanks=[],shells=[],parts=[],state='menu',round=0,scores=[],cfg=null,stTimer=0,timeScale=1,hitStop=0,shake=0,punch=0,punchX=W/2,punchY=H/2,screenFlash=0;
function makeTank(slot,sc,sp){
  const a=Math.atan2(H/2-sp.y,W/2-sp.x);
  const t={slot,ctrl:sc.c,col:COLORS[slot],x:sp.x,y:sp.y,vx:0,vy:0,ang:a,tur:a,hp:maxHp(),alive:true,cd:.5,flash:0,recoil:0,tread:0,lastMark:0,smokeT:0,hurtV:0,human:!sc.c.startsWith('Bot'),kills:0,st:{shots:0,hits:0,kills:0,best:0,rico:0,taken:0},pf:sc.c!=='Online'&&!sc.c.startsWith('Bot')&&sc.pf?sc.pf:null,vk:VMODES[cfg.vm]?VMODES[cfg.vm].vk:'tank',spawnT:0,team:cfg.teams?(sc.team??slot%2):-1,gctl:sc.ctl||'',pad:sc.c==='Gamepad'?sc.pad:null,keys:sc.c==='Custom keys'?keysOf('Custom keys',sc.keys):null};
  t.heat=new Float32Array(NC);
  if(!t.human){const lvl=sc.c.slice(5);const style=sc.style==='Random'||!(STYLES[sc.style]||sc.style==='Copycat')?pick(stylePool()):sc.style;t.bot=newBrain(lvl,style);t.label=style;if(lvl==='Bob'){t.bot=newBrain('Bob','Bob');t.label='BOB';t.bob=true;t.col=BOB_COL;t.desc='Bob'}}
  return t;
}
function fire(t){if(vk(t).air)return planeFire(t);
  if(t.cd>0||!t.alive)return false;if(puOf(t)==='mine')return dropMine(t);if(gunOff(t,t.aimWant))return false;t.firedT=SIMT;
  const P=puOf(t);
  if(shells.filter(s=>s.owner===t).length>=maxSh(t))return false;
  const kind=P==='big'||P==='boom'||P==='triple'||P==='rapid'?P:'n';
  t.cd=TUNE.cooldown*(vk(t).reload||1)*((rldN(t.vk==='boat'?'boats':'tanks')[cfg&&cfg.rld|0]||{v:1}).v)*(kind==='rapid'?.5:kind==='boom'?1.5:1);t.cdM=t.cd;if(t.st)t.st.shots++;if(t.pf)pfAdd(t.pf,{shots:1});
  if(t.pu&&t.pu.n!=null){t.pu.n--;if(t.pu.n<=0)t.pu=null}
  const ca=Math.cos(t.tur),sa=Math.sin(t.tur);
  const rk=kind==='big'?1.6:kind==='boom'?1.4:kind==='rapid'?(vk(t).wake?.35:.6):1;/* rapid fire kicks less, boats (which glide) much less */t.vx-=ca*TUNE.recoil*rk;t.vy-=sa*TUNE.recoil*rk;
  fxShot(t,kind);rumble(t,.06,.25,.5);
  const vol=++shellId;for(const a of kind==='triple'?[t.tur,t.tur-.17,t.tur+.17]:[t.tur])launch(t,a,kind,vol);
  return true;
}
function launch(t,a,kind,vol){
  const ca=Math.cos(a),sa=Math.sin(a),L=34,sp=shellSpec(kind);
  const x=t.x+ca*L,y=t.y+sa*L;
  const mh=hitsShell(x,y,sp.r);
  if(kind==='boom'&&(mh!==-1||!los(t.x,t.y,x,y))){shellBoom({x,y,vx:ca,vy:sa,owner:t,b:0,age:0});return}
  if(mh>=0){hitBlock(mh,{x,y,vx:ca,vy:sa});return}
  if(mh===-2||!los(t.x,t.y,x,y)){const bc=map.blocks.find(c=>segRect(t.x,t.y,x,y,{x:(c%GW)*CELL,y:((c/GW)|0)*CELL,w:CELL,h:CELL}));if(bc!=null&&losWalls(t.x,t.y,x,y)){hitBlock(bc,{x,y,vx:ca,vy:sa});return}sparkBurst(x,y,6,'#ffd27a');SFX.fizz(x);return}
  const s={id:++shellId,x,y,vx:ca*sp.v,vy:sa*sp.v,owner:t,b:0,age:0,trail:[],k:kind,r:sp.r,mb:sp.mb,dmg:sp.dmg,vol};
  s.fut=tracePath(s.x,s.y,s.vx,s.vy,0,s.mb,1);
  shells.push(s);recEv('F',t.slot,s.id,r1(x),r1(y),r1(s.vx),r1(s.vy),kind,s.mb,r2(a));
}
// explosive shell: a 3x3 blast where it lands (blocks too), hurts everyone in it, the shooter included unless Self-hits is off
function shellBoom(s){
  const x=s.x,y=s.y,by=s.owner,area={x:x-CELL*1.5,y:y-CELL*1.5,w:CELL*3,h:CELL*3};
  for(const t of tanks){if(!t.alive||!circleRect(t.x,t.y,(vk(t).reach||vk(t).radius())-2,area))continue;if(!canHurt(s,t))continue;
    const dx=t.x-x,dy=t.y-y,d=Math.hypot(dx,dy)||1;
    damage(t,{x:t.x-dx/d*vk(t).radius(),y:t.y-dy/d*vk(t).radius(),vx:dx/d*400,vy:dy/d*400,owner:by,b:s.b||0,age:s.age||0},by,1);t.vx+=dx/d*380;t.vy+=dy/d*380}
  const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL);
  batched(()=>{for(let ny=cy-1;ny<=cy+1;ny++)for(let nx=cx-1;nx<=cx+1;nx++){if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const k=ny*GW+nx;if(map.grid[k]!==T_BLOCK)continue;
    if(map.bf[k]&B_EXP){if(!(map.fuse[k]>0)){map.fuse[k]=BLAST_GAP*.5;map.fuseBy=map.fuseBy||{};map.fuseBy[k]=by;map.fuseD=map.fuseD||{};map.fuseD[k]=1}}
    else hitBlock(k,{x:nx*CELL+25,y:ny*CELL+25,vx:(nx-cx)*300,vy:(ny-cy)*300,owner:by})}});
  mineChain(area);blastFx(x,y,0,.8);
}
function fxShot(t,kind){if(kind==='bul'){planeMuzzle(t,t.x+Math.cos(t.ang)*8,t.y+Math.sin(t.ang)*8);return}
  const ca=Math.cos(t.tur),sa=Math.sin(t.tur),x=t.x+ca*34,y=t.y+sa*34;
  t.recoil=1;SFX.shot(t.x,kind);addShake(kind==='big'||kind==='boom'?.3:.14);
  for(let i=0;i<7;i++)parts.push({k:'smoke',x,y,vx:ca*rnd(40,120)+rnd(-30,30),vy:sa*rnd(40,120)+rnd(-30,30),life:rnd(.4,.8),age:0,r:rnd(6,12),g:rnd(18,30)});
  parts.push({k:'flash',x:x+ca*4,y:y+sa*4,life:.08,age:0,r:36});
  for(let i=0;i<5;i++){const a=t.tur+rnd(-.5,.5),s=rnd(200,420);parts.push({k:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.08,.18),age:0,c:'#ffd27a'})}
}
function hitBlock(c,s){
  if(map.grid[c]!==T_BLOCK||map.bhp[c]===0)return;
  const f=map.bf[c];map.bhp[c]=Math.max(0,map.bhp[c]-(s.k==='big'?2:1));/* big shells hit crates twice as hard */
  if(map.bhp[c]===0&&f&B_EXP){blast(c,s.owner||s.by,s.vx,s.vy);return}
  blockFx(c,f,map.bhp[c],s.x,s.y,s.vx,s.vy);
  if(map.bhp[c]===0){map.grid[c]=f&B_HOLE?T_HOLE:0;if(!BATCH)syncBlocks()}
  map.bver++;if(BATCH)BATCH.n++;else drawBlocks();
}
/* one blast hitting many crates: redraw the crate layer once (not once per crate) and play a couple of crate sounds, not eight on top of each other */
let BATCH=null;function batched(fn){const was=BATCH;BATCH=was||{n:0,snd:0};try{fn()}finally{if(!was){BATCH=null;syncBlocks();drawBlocks()}}}
// explosive blocks: the blast covers the 8 cells around, hurts tanks, chips other blocks and lights other explosives (one link every BLAST_GAP seconds)
const BLAST_GAP=.34,BLAST_MIN=.07;// chain: .34s, then half, a third, a quarter...
function blast(c,by,vx=0,vy=0,depth=0){
  const f=map.bf[c],cx=c%GW,cy=(c/GW)|0,x=cx*CELL+CELL/2,y=cy*CELL+CELL/2;
  map.bhp[c]=0;map.fuse[c]=0;map.grid[c]=f&B_HOLE?T_HOLE:0;syncBlocks();
  blockFx(c,f,0,x,y,vx,vy,depth);
  const R=blastR(),area={x:(cx-R)*CELL,y:(cy-R)*CELL,w:CELL*(2*R+1),h:CELL*(2*R+1)};
  for(const t of tanks){if(!t.alive||!circleRect(t.x,t.y,(vk(t).reach||vk(t).radius())-2,area))continue;
    if(by&&by!==t&&cfg&&cfg.teams&&cfg.ff===false&&by.team===t.team)continue;
    const dx=t.x-x,dy=t.y-y,d=Math.hypot(dx,dy)||1;
    const fake={x:t.x-dx/d*vk(t).radius(),y:t.y-dy/d*vk(t).radius(),vx:dx/d*TUNE.shellSpeed,vy:dy/d*TUNE.shellSpeed,owner:by||t,b:0,age:0,crate:1};
    damage(t,fake,by||t);t.vx+=dx/d*420;t.vy+=dy/d*420}
  const C=chainR(),M=Math.max(R,C);
  batched(()=>{for(let ny=cy-M;ny<=cy+M;ny++)for(let nx=cx-M;nx<=cx+M;nx++){if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const k=ny*GW+nx;if(k===c||map.grid[k]!==T_BLOCK)continue;
    const dd=Math.max(Math.abs(nx-cx),Math.abs(ny-cy)),ex=map.bf[k]&B_EXP;if(ex?dd>C:dd>R)continue;
    if(ex){if(!(map.fuse[k]>0)){map.fuse[k]=Math.max(BLAST_MIN,BLAST_GAP/(1+depth));map.fuseBy=map.fuseBy||{};map.fuseBy[k]=by;map.fuseD=map.fuseD||{};map.fuseD[k]=depth+1}}
    else hitBlock(k,{x:nx*CELL+25,y:ny*CELL+25,vx:(nx-cx)*300,vy:(ny-cy)*300,owner:by})}});
  mineChain(area);map.bver++;
}
const blastR=()=>cfg&&cfg.blastR>1?Math.min(3,cfg.blastR|0):1,chainR=()=>cfg&&cfg.chainR>1?Math.min(3,cfg.chainR|0):1;
function updateFuses(dt){if(!map||!map.fuse)return;for(const c of map.blocks){if(map.fuse[c]>0){map.fuse[c]-=dt;if(map.fuse[c]<=0){map.fuse[c]=0;blast(c,map.fuseBy&&map.fuseBy[c],0,0,map.fuseD&&map.fuseD[c]||0)}}}}
const BLOCK_COL={0:['#a8733a','#7a4f25','#d9a565'],1:['#b98a55','#8a5f33','#d9b07a','#6b4a2a']};
function blockFx(c,f,hp,hx,hy,vx=0,vy=0,depth=0){
  const loud=!BATCH||BATCH.snd++<2,few=BATCH&&BATCH.n>2;/* in a big blast: only a couple of sounds, and less debris per crate */
  const x=(c%GW)*CELL+CELL/2,y=((c/GW)|0)*CELL+CELL/2,cork=f&B_CORK,C=BLOCK_COL[cork?1:0],sp=Math.hypot(vx,vy)||1;
  if(hp>0){sparkBurst(hx,hy,cork?4:8,cork?'#e8c48c':'#ffd9a0',cork?160:260);
    for(let i=0;i<(cork?9:6)/(few?2:1);i++)parts.push({k:'debris',x:hx,y:hy,vx:rnd(-160,160)-vx/sp*80,vy:rnd(-160,160)-vy/sp*80,life:rnd(.3,.6),age:0,rot:rnd(0,6),vr:rnd(-14,14),w:rnd(2,cork?4:7),h:rnd(2,4),c:pick(C)});
    for(let i=0;i<3;i++)parts.push({k:'smoke',x:hx,y:hy,vx:rnd(-30,30),vy:rnd(-30,30),life:rnd(.4,.7),age:0,r:rnd(5,9),g:20});
    addShake(.12);if(loud)SFX.crate(x,!cork,false)}
  else{for(let i=0;i<(few?10:20);i++){const a=rnd(0,6.28),v=rnd(80,380);parts.push({k:'debris',x:x+rnd(-15,15),y:y+rnd(-15,15),vx:Math.cos(a)*v+vx/sp*120,vy:Math.sin(a)*v+vy/sp*120,life:rnd(.5,1.1),age:0,rot:rnd(0,6),vr:rnd(-16,16),w:rnd(5,14),h:rnd(3,6),c:pick(C)})}
    for(let i=0;i<(few?4:10);i++)parts.push({k:'smoke',x:x+rnd(-18,18),y:y+rnd(-18,18),vx:rnd(-50,50),vy:rnd(-50,50),life:rnd(.7,1.3),age:0,r:rnd(10,18),g:26,dark:!!(f&B_HOLE)});
    parts.push({k:'ring',x,y,r:10,R:60,life:.3,age:0});
    addShake(.35);if(loud)SFX.crate(x,!cork,true);
    if(f&B_EXP)blastFx(x,y,depth)}
}
const BOOMS=[];
function blastFx(x,y,depth=0,sc){
  const K=sc||(.45+.55*blastR());// bigger blast setting = bigger fireball
  BOOMS.push({x,y,t:SIMT});if(BOOMS.length>8)BOOMS.shift();/* bots in Dark/Blind hear these */
  SFX.blast(x);addShake(1);hitStop=Math.max(hitStop,depth?.025:.07);punch=Math.max(punch,.07);punchX=x;punchY=y;screenFlash=Math.max(screenFlash,.45);
  dctx.globalAlpha=1;dctx.drawImage(SPR.scorch,x-95*K,y-95*K,190*K,190*K);
  parts.push({k:'light',x,y,life:.5,age:0,r:260*K});
  parts.push({k:'ring',x,y,r:20,R:130*K,life:.42,age:0});parts.push({k:'flash',x,y,life:.14,age:0,r:120*K});
  for(let i=0;i<30*K;i++){const a=rnd(0,6.28),v=rnd(40,300)*K;parts.push({k:'fire',x:x+Math.cos(a)*rnd(0,30),y:y+Math.sin(a)*rnd(0,30),vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.25,.6),age:0,r:rnd(12,26)})}
  for(let i=0;i<16;i++){const a=rnd(0,6.28),v=rnd(30,160);parts.push({k:'smoke',x:x+rnd(-30,30),y:y+rnd(-30,30),vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(1.2,2.2),age:0,r:rnd(16,30),g:30,dark:true})}
  sparkBurst(x,y,26,'#ffd27a',620);sparkBurst(x,y,12,'#fff',420);
}
function sparkBurst(x,y,n,c,sp=300){for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(sp*.3,sp);parts.push({k:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.12,.3),age:0,c})}}
let SHAKE_LV=localStorage.getItem('ww0.shake')==='0'?0:localStorage.getItem('ww0.shake')==='low'?.5:1,SHAKE_ON=SHAKE_LV>0,FLASH_LOW=localStorage.getItem('ww0.flash')==='1',SYM_ON=localStorage.getItem('ww0.sym')==='1',PTR_ON=localStorage.getItem('ww0.tptr')!=='0';
const SYMS=['●','▲','■','◆','★','✚','♥','✖'];
function addShake(v){if(SHAKE_ON)shake=Math.min(1,shake+v*(1-shake*.75))}// each extra boom adds less, so big chains don't go crazy
function rumble(t,dur,weak,strong){if(t.ctrl!=='Gamepad'||t.pad==null)return;const gp=pads()[t.pad];try{gp&&gp.vibrationActuator&&gp.vibrationActuator.playEffect('dual-rumble',{duration:dur*1000,weakMagnitude:weak,strongMagnitude:strong})}catch(e){}}
function chipFx(slot,cls){const el=document.querySelector(`#hud .chip[data-s="${slot}"]`);if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
function damage(t,s,by,n){if(t.away)return;/* held for a friend who lost connection: can't be hurt (and can't shoot) until they're back */
  {const B=by||s.owner;recEv('H',t.slot,B?B.slot:-1,s.id==null?-1:s.id,puOf(t)==='shield'?'shield':t.hp-(n||s.dmg||1)<=0?'kill':'hit',s.b|0,s.k||'blast')}
  if(puOf(t)==='shield'){t.pu=null;fxShield(t,s);return}
  if(puOf(t)==='repair')t.pu=null;
  n=n||s.dmg||1;t.hp-=n;if(t.st)t.st.taken=(t.st.taken||0)+1;if(t.pf)pfAdd(t.pf,{taken:1});const lethal=t.hp<=0;{const B=by||s.owner;if(B&&B!==t&&B.st){B.st.hits++;if(B.pf)pfAdd(B.pf,{hits:1})}}
  const sp=Math.hypot(s.vx,s.vy)||1,kn=TUNE.knock*(vk(t).knock||1);t.vx+=s.vx/sp*kn;t.vy+=s.vy/sp*kn;if(vk(t).crash)t.crashT=SIMT+.8;// being knocked into a wall doesn't count as a crash
  if(s.k==='bul')bulHitFx(t,s,lethal);else fxHit(t,s.x,s.y,s.vx,s.vy,lethal,n);rumble(t,.25,.8,1);
  if(t.bot)t.bot.hurtT=1.5;
  if(t.bob&&!lethal&&(by||s.owner)&&(by||s.owner).human)bobChat('hit');
  if(lethal)kill(t,by||s.owner,s);
  else if(s.k!=='bul'){const B=by||s.owner,m=s.crate||s.ram?0:s.age!=null?Math.max(1,Math.round((s.age*TUNE.shellSpeed+34)/10)):0;feed(B,t,m,s.b|0,1,s.ram?2:s.crate);NET.kf.push([++NET.kfSeq,B?B.slot:-1,t.slot,m,s.b|0,1,s.ram?2:s.crate?1:0]);if(NET.kf.length>6)NET.kf.shift()}
}
function fxShield(t,s){SFX.shield(t.x);sparkBurst(s.x,s.y,18,PU.shield.c,420);parts.push({k:'ring',x:t.x,y:t.y,life:.4,age:0,r:30,R:80});parts.push({k:'text',x:t.x,y:t.y-50,vx:0,vy:-60,life:.8,age:0,s:'Blocked!',c:PU.shield.c});addShake(.2)}
function fxHit(t,sx,sy,svx,svy,lethal,n){
  const s={x:sx,y:sy,vx:svx,vy:svy};
  t.flash=1;t.hurtV=1;
  SFX.hit(t.x,t.human);addShake(t.human?.55:.4);hitStop=Math.max(hitStop,t.human?.075:.05);
  punch=Math.max(punch,.025);punchX=t.x;punchY=t.y;
  sparkBurst(s.x,s.y,22,t.col.l,460);sparkBurst(s.x,s.y,10,'#fff',300);
  parts.push({k:'ring',x:s.x,y:s.y,life:.3,age:0,r:6,R:60});
  parts.push({k:'flash',x:s.x,y:s.y,life:.12,age:0,r:60});
  for(let i=0;i<6;i++)parts.push({k:'debris',x:s.x,y:s.y,vx:rnd(-220,220)+s.vx*.2,vy:rnd(-220,220)+s.vy*.2,life:rnd(.4,.8),age:0,rot:rnd(0,6),vr:rnd(-14,14),w:rnd(3,6),h:rnd(2,4),c:t.col.d});
  for(let i=0;i<5;i++)parts.push({k:'smoke',x:s.x,y:s.y,vx:rnd(-40,40),vy:rnd(-40,40),life:rnd(.5,.9),age:0,r:rnd(6,10),g:22});
  if(!lethal)parts.push({k:'text',x:t.x,y:t.y-50,vx:0,vy:-60,life:.8,age:0,s:'-'+(n||1),c:t.col.l});
  chipFx(t.slot,'hurt');
}
function kill(t,by,s){
  t.alive=false;fxKill(t);if(by&&by.bob&&t.human)bobChat('kill');if(t.bob&&by&&by!==t&&by.human)bobChat('dead');if(t.bob&&by&&by!==t){const fair=bobFair();setTimeout(()=>banner('<span style="color:#ff3b30">BOB WAS DEFEATED?!</span>',2600),250);if(by.pf&&fair)pfAdd(by.pf,{bob:1})}
  rumble(t,.6,1,1);if(by&&by!==t){by.kills++;rumble(by,.15,.6,.2)}
  const cr=s&&s.ram?2:!!(s&&s.crate),m=s&&!cr?Math.max(1,Math.round((s.age*TUNE.shellSpeed+34)/10)):0,b=s?s.b:0;// 10 px = 1 m (a tank is about 4.5 m long)
  if(by&&by!==t&&by.st){by.st.kills++;by.st.best=Math.max(by.st.best,m);if(b>0)by.st.rico++;if(by.pf)pfAdd(by.pf,{kills:1,best:m})}
  if(t.pf)pfAdd(t.pf,{deaths:1});
  rpKill(t,by,m,b,cr===2?2:cr?1:0);feed(by,t,m,b,0,cr);NET.kf.push([++NET.kfSeq,by?by.slot:-1,t.slot,m,b,0,cr===2?2:cr?1:0]);if(NET.kf.length>6)NET.kf.shift();hud();
}
function fxKill(t){
  SFX.boom(t.x);addShake(.9);hitStop=.13;punch=.06;punchX=t.x;punchY=t.y;screenFlash=.35;
  if(vk(t).wake){SFX.sink(t.x);for(let i=0;i<26;i++){const a=i/26*Math.PI*2,s=rnd(60,150);parts.push({k:'wake',a,x:t.x+Math.cos(a)*14,y:t.y+Math.sin(a)*14,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(1,1.6),age:0,r:rnd(5,9),g:14})}}// boats: a ring of splash instead of a scorch mark on the water
  else{dctx.globalAlpha=1;dctx.drawImage(SPR.scorch,t.x-80,t.y-80,160,160)}
  parts.push({k:'flash',x:t.x,y:t.y,life:.22,age:0,r:180});
  parts.push({k:'light',x:t.x,y:t.y,life:.9,age:0,r:320});
  parts.push({k:'ring',x:t.x,y:t.y,life:.5,age:0,r:20,R:170});
  for(let i=0;i<26;i++){const a=rnd(0,6.28),s=rnd(30,170);parts.push({k:'fire',x:t.x+rnd(-10,10),y:t.y+rnd(-10,10),vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.35,.9),age:0,r:rnd(14,32)})}
  for(let i=0;i<20;i++){const a=rnd(0,6.28),s=rnd(20,90);parts.push({k:'smoke',x:t.x,y:t.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(1,2.2),age:0,r:rnd(14,24),g:rnd(20,40),dark:true})}
  for(let i=0;i<18;i++){const a=rnd(0,6.28),s=rnd(150,460);parts.push({k:'debris',x:t.x,y:t.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.6,1.2),age:0,rot:rnd(0,6),vr:rnd(-14,14),w:rnd(4,10),h:rnd(3,6),c:Math.random()<.5?t.col.d:'#3a3a35'})}
  sparkBurst(t.x,t.y,36,'#ffe0a0',560);
  t.wreckSmoke=5;t.fireT=2.5;
}
const SKULL='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.9 2 3 5.7 3 10.4c0 2.7 1.3 5 3.4 6.4V20c0 1.1.9 2 2 2h1v-2.4h1.6V22h2V19.6H14.6V22h1c1.1 0 2-.9 2-2v-3.2c2.1-1.4 3.4-3.7 3.4-6.4C21 5.7 17.1 2 12 2zM8.5 14.2a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6zm7 0a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6zM12 15.2l-1.3 2h2.6z"/></svg>';
const SHELL_IC='<svg viewBox="0 0 30 14" aria-hidden="true"><path fill="currentColor" d="M2 4h14c5 0 9 1.5 12 3-3 1.5-7 3-12 3H2z"/><rect x="0" y="3.5" width="3" height="7" rx="1" fill="currentColor"/></svg>';
const RAM_IC='<svg viewBox="0 0 26 22" aria-hidden="true"><path d="M2 7h10l6 4-6 4H2z" fill="currentColor"/><path d="M19 4l2 3M22 11h3M19 18l2-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
const CRATE_IC='<svg viewBox="0 0 28 22" aria-hidden="true"><rect x="1.5" y="7.5" width="13" height="13" rx="1.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M3 9l10 10M13 9L3 19" stroke="currentColor" stroke-width="1.8" opacity=".75"/><path d="M20 .5l1.3 3.6 3.8-1.6-1.9 3.5 4 1.2-3.9 1.3 1.9 3.4-3.7-1.6-1.2 3.7-1.3-3.6-3.4 1.9 1.6-3.6-3.8-1 3.7-1.4-1.9-3.4 3.6 1.5z" fill="#ffc23a" stroke="#ff5a1f" stroke-width=".9" stroke-linejoin="round"/><circle cx="20" cy="7.4" r="1.9" fill="#fff3c4"/></svg>';
const BOUNCE_IC='<svg viewBox="0 0 26 22" aria-hidden="true"><rect x="0" y="18" width="26" height="4" fill="currentColor" opacity=".5"/><path d="M2 2 L13 16 L24 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3 2.5"/><circle cx="24" cy="2.5" r="2.4" fill="currentColor"/></svg>';
function feed(by,t,m,b,hit,cr){
  const el=document.createElement('div');el.className=hit?'kf hit':'kf kill';if(!hit)el.style.setProperty('--gc',t.col.c);
  const nm=x=>`<b style="color:${x.col.c}">${esc(pname(x.slot))}</b>`;
  const sk=`<span class="sk" style="color:${t.col.c}">${SKULL}</span>`;
  if(by&&by!==t)chipFx(by.slot,'bump');
  const how=cr===2?`<span class="ic" title="Rammed" style="color:${(by||t).col.l}">${RAM_IC}</span>`:cr?`<span class="ic cr" title="Crate blast" style="color:${by&&by!==t?by.col.l:'var(--ink)'}">${CRATE_IC}</span>`:`${b>0?`<span class="ic bo" title="Ricochet">${BOUNCE_IC}${b>1?`<i>×${b}</i>`:''}</span>`:`<span class="ic" style="color:${(by||t).col.l}">${SHELL_IC}</span>`}${m?`<small>${m} m</small>`:''}`;
  if(hit){el.innerHTML=by&&by!==t?`${nm(by)}${how}${nm(t)}<small>hit</small>`:cr?`${nm(t)}${how}<small class="own">hit</small>`:`${nm(t)}<small class="own">hit by own shell</small>`;$('feed').appendChild(el);setTimeout(()=>el.classList.add('old'),2200);setTimeout(()=>el.remove(),2700);while($('feed').children.length>6)$('feed').firstChild.remove();return}
  if(by&&by.bob&&by!==t){el.innerHTML=`${sk}${nm(t)}<small class="own" style="color:#ff3b30;font-weight:800;opacity:1">Bob.</small>`}else el.innerHTML=(!by||by===t)&&cr?`${sk}${nm(t)}${how}`:!by||by===t?`${sk}${nm(t)}<small class="own">own shell</small>${b>0?`<span class="ic bo">${BOUNCE_IC}</span>`:''}`:`${nm(by)}${how}${sk}${nm(t)}`;
  $('feed').appendChild(el);SFX.feed();
  setTimeout(()=>el.classList.add('old'),9000);setTimeout(()=>el.remove(),9500);
  while($('feed').children.length>6)$('feed').firstChild.remove();
}

