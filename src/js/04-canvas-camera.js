// ================= canvas / layers =================
const cv=$('c'),ctx=cv.getContext('2d');
let view={s:1,x:0,y:0,dpr:1,side:0},touchLayout=false;
const cam={z:1,x:800,y:450,on:localStorage.getItem('ww0.cam')!=='0'};let lastPtr=null;
// blind vision: you see a cone in front of your turret (walls and crates block it) and a small circle round your tank, with soft edges
const BLIND={half:.62,near:105,rays:56,mask:document.createElement('canvas'),poly:null,vis:null,lt:0,soft:null};
// who you see as: your own tank while it lives (everything outside its view is black), otherwise every living tank (the rest only dimmed)
// explosions (crates, tanks) stay visible in the dark
for(const nm of ['fxKill','blastFx']){/* only explosions show through the dark (crate splinters don't) */const o=eval(nm);const w=function(...a){const n0=parts.length,r=o.apply(this,a);for(let i=n0;i<parts.length;i++)parts[i].boom=1;return r};eval(nm+'=w')}
function drawBooms(g){for(const p of parts){if(!p.boom)continue;const a=1-p.age/p.life;
    if(p.k==='smoke'){g.globalAlpha=a*(p.dark?.75:.6);const r=p.r+p.g*p.age;g.drawImage(p.dark?SPR.dark:SPR.smoke,p.x-r,p.y-r,r*2,r*2)}
    else if(p.k==='debris'){g.globalAlpha=1;g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillStyle=p.c;g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.restore()}}
  g.globalCompositeOperation='lighter';
  for(const p of parts){if(!p.boom)continue;const a=1-p.age/p.life;
    if(p.k==='spark'){g.globalAlpha=a;g.strokeStyle=p.c;g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.03,p.y-p.vy*.03);g.stroke()}
    else if(p.k==='fire'){g.globalAlpha=a*.9;const r=p.r*(1+p.age*1.5);g.drawImage(SPR.fire,p.x-r,p.y-r,r*2,r*2)}
    else if(p.k==='flash'){g.globalAlpha=FLASH_LOW?a*.35:a;g.drawImage(SPR.fire,p.x-p.r,p.y-p.r,p.r*2,p.r*2)}
    else if(p.k==='light'){g.globalAlpha=a*a;g.drawImage(SPR.light,p.x-p.r,p.y-p.r,p.r*2,p.r*2)}
    else if(p.k==='ring'){g.globalAlpha=a*.7;g.strokeStyle='#ffe3b0';g.lineWidth=7*a+1;g.beginPath();g.arc(p.x,p.y,lerp(p.r,p.R,1-a*a),0,7);g.stroke()}}
  g.globalCompositeOperation='source-over';g.globalAlpha=1}
function blindState(){if(RP.on||!cfg||!cfg.blind||!(INGAME.includes(state)||state==='paused'))return null;
  const mine=NET.mode==='guest'?tanks.filter(t=>t.slot===NET.mySlot):tanks.filter(t=>t.human&&t.ctrl!=='Online');const me=mine.find(t=>t.alive);
  if(me)return {v:me,eyes:[me],full:true};return {v:null,eyes:tanks.filter(t=>t.alive),full:false}}
function blindViewer(){const b=blindState();return b&&b.full?b.v:null}
function blindRay(x,y,a,max=2400){const ca=Math.cos(a),sa=Math.sin(a);let d=0,hit=-1;for(;d<max;d+=5){const px=x+ca*d,py=y+sa*d,cx=(px/CELL)|0,cy=(py/CELL)|0;if(cx<0||cy<0||cx>=GW||cy>=GH)break;const c=cy*GW+cx,v=map.grid[c];
    if(v===T_WALL||v===T_BLOCK){hit=c;break}if(v===T_SHAPE&&polyHit(px,py,.5,shapePts(map.shp[c],cx*CELL,cy*CELL))){hit=c;break}}return [x+ca*d,y+sa*d,hit]}
function blindSeesPt(v,x,y,r=0){const d=Math.hypot(x-v.x,y-v.y);if(d<BLIND.near+r)return d<14||los(v.x,v.y,x,y,0);/* close up still needs a clear line: a player on the far side of a thin wall stays hidden */return Math.abs(angDiff(v.tur,Math.atan2(y-v.y,x-v.x)))<BLIND.half*.85&&los(v.x,v.y,x,y,0)}
function blindSees(v,o){if(o===v||(cfg.teams&&o.team===v.team))return true;return blindSeesPt(v,o.x,o.y,10)}
// a sharp-edged mask with no blur (blur looks different on every browser): the cone fades out at its sides in steps
function drawBlind(g,B){const m=BLIND.mask,Q=2;if(m.width!==Math.ceil(W/Q)||m.height!==Math.ceil(H/Q)){m.width=Math.ceil(W/Q);m.height=Math.ceil(H/Q)}const c=m.getContext('2d');
  c.setTransform(1/Q,0,0,1/Q,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,W,H);
  c.fillStyle=B.full?'#050604':'rgba(5,6,4,.5)';c.fillRect(0,0,W,H);
  if(B.full&&!cfg.dark){c.globalCompositeOperation='source-atop';c.globalAlpha=.085;c.drawImage(wallL,0,0,W,H);c.globalAlpha=.06;c.drawImage(blkL,0,0,W,H);c.globalAlpha=1}// faint outline of the arena, never tanks
  c.globalCompositeOperation='destination-out';BLIND.hit=BLIND.hit||new Set();
  for(const v of B.eyes){const N=BLIND.rays,pts=[];for(let i=0;i<=N;i++){const a=v.tur-BLIND.half+2*BLIND.half*i/N;pts.push(blindRay(v.x,v.y,a))}
    c.fillStyle='#000';const L=B.full?[1,.9,.8,.7,.6]:[1];for(const k of L){const lo=Math.round(N/2*(1-k)),hi=N-lo;c.globalAlpha=B.full?.22:1;c.beginPath();c.moveTo(v.x,v.y);for(let i=lo;i<=hi;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fill()}
    // the circle round your tank stops at walls too (no seeing over them)
    c.globalAlpha=1;const R=BLIND.near*1.2,rg=c.createRadialGradient(v.x,v.y,BLIND.near*.55,v.x,v.y,R);rg.addColorStop(0,'rgba(0,0,0,1)');rg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=rg;
    const NR=64,np=[];for(let i=0;i<NR;i++)np.push(blindRay(v.x,v.y,i/NR*Math.PI*2,R));c.beginPath();np.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();
    // blocks and walls your view lands on are lit up, so you can tell what is there
    for(const p of pts)if(p[2]>=0)BLIND.hit.add(p[2]);for(const p of np)if(p[2]>=0&&Math.hypot(p[0]-v.x,p[1]-v.y)<R-4)BLIND.hit.add(p[2])}
  // blocks your view lands on fade in (and back out) smoothly, with soft edges
  {const now=performance.now(),dt=Math.min(.1,(now-(BLIND.lt||now))/1000);BLIND.lt=now;if(!BLIND.vis||BLIND.vis.length!==map.grid.length)BLIND.vis=new Float32Array(map.grid.length);
   if(!BLIND.soft){const k=document.createElement('canvas');k.width=k.height=96;const x=k.getContext('2d');x.shadowColor='#000';x.shadowBlur=14;x.fillStyle='#000';x.fillRect(22,22,52,52);BLIND.soft=k}
   const V=BLIND.vis,top=B.full?.7:1;c.fillStyle='#000';
   for(let i=0;i<V.length;i++){const on=BLIND.hit.has(i);if(!on&&V[i]<=0)continue;V[i]=on?Math.min(1,V[i]+dt*3.2):Math.max(0,V[i]-dt*1.6);if(V[i]<=0)continue;
     const hx=(i%GW)*CELL,hy=((i/GW)|0)*CELL,e=V[i]*V[i]*(3-2*V[i]);c.globalAlpha=top*e;/* light up exactly the block's own shape: no glow spilling past it (that showed tanks behind walls) */
     if(map.grid[i]===T_SHAPE){c.beginPath();shapePts(map.shp[i],hx,hy).forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}else c.fillRect(hx,hy,CELL,CELL)}
   c.globalAlpha=1;BLIND.hit.clear()}
  c.globalCompositeOperation='source-over';g.drawImage(m,0,0,W,H)}
// several players on one device: at the start of a round the screen splits, one section zoomed on each tank, then they zoom out and merge
function splitViews(){if(NET.mode==='guest'||state!=='countdown'||!cam.on||!map)return null;const L=tanks.filter(t=>t.human&&t.ctrl!=='Online'&&t.alive);if(L.length<2||L.length>4)return null;
  const el=CD_LEN-stTimer,HOLD=.6,MERGE=.85;if(el>HOLD+MERGE)return null;const q=el<HOLD?0:(el-HOLD)/MERGE,p=q*q*(3-2*q);
  const v=view,AX=v.x,AY=v.y,AW=VW*v.s,AH=VH*v.s;let R;
  if(L.length===2){L.sort((a,b)=>a.x-b.x);R=[[AX,AY,AW/2,AH],[AX+AW/2,AY,AW/2,AH]]}
  else if(L.length===3){L.sort((a,b)=>a.x-b.x);// the one on their own side gets a tall half, the other two share the other half
    if(L[1].x-L[0].x>L[2].x-L[1].x){const pr=L.slice(1).sort((a,b)=>a.y-b.y);L.splice(1,2,...pr);R=[[AX,AY,AW/2,AH],[AX+AW/2,AY,AW/2,AH/2],[AX+AW/2,AY+AH/2,AW/2,AH/2]]}
    else{const pr=L.slice(0,2).sort((a,b)=>a.y-b.y);L.splice(0,2,...pr);R=[[AX,AY,AW/2,AH/2],[AX,AY+AH/2,AW/2,AH/2],[AX+AW/2,AY,AW/2,AH]]}}
  else{L.sort((a,b)=>a.y-b.y);const top=L.slice(0,2).sort((a,b)=>a.x-b.x),bot=L.slice(2).sort((a,b)=>a.x-b.x);L.splice(0,4,...top,...bot);R=[[AX,AY,AW/2,AH/2],[AX+AW/2,AY,AW/2,AH/2],[AX,AY+AH/2,AW/2,AH/2],[AX+AW/2,AY+AH/2,AW/2,AH/2]]}
  const z0=2.2;
  return L.map((t,i)=>{const r=R[i],z=Math.exp(lerp(Math.log(z0),Math.log(cam.z),p)),S=v.s*z;
    const hw=r[2]/2/S,hh=r[3]/2/S;let cx=clamp(t.x,Math.min(hw,W/2),Math.max(W-hw,W/2)),cy=clamp(t.y,Math.min(hh,H/2),Math.max(H-hh,H/2));
    return {r,z,cx:lerp(cx,cam.x,p),cy:lerp(cy,cam.y,p),scx:lerp(r[0]+r[2]/2,AX+AW/2,p),scy:lerp(r[1]+r[3]/2,AY+AH/2,p),col:t.col,a:1-p}})}
function drawSplitLines(SV){const a=SV[0].a;if(a<=.01)return;ctx.save();
  for(const V of SV){const [x,y,w,h]=V.r;ctx.globalAlpha=a;ctx.strokeStyle='#050604';ctx.lineWidth=6;ctx.strokeRect(x,y,w,h);ctx.globalAlpha=a*.95;ctx.strokeStyle=V.col.c;ctx.lineWidth=3;ctx.shadowColor=V.col.c;ctx.shadowBlur=12;ctx.strokeRect(x+4,y+4,w-8,h-8);ctx.shadowBlur=0}
  ctx.restore()}
// more than 4 players on one device: a big ring in each player's color shrinks onto their tank, with their name
function drawFindMe(g){if(NET.mode==='guest'||state!=='countdown')return;const L=tanks.filter(t=>t.human&&t.ctrl!=='Online'&&t.alive);if(L.length<=4)return;
  const el=CD_LEN-stTimer,D=1.5;if(el>D)return;const q=el/D,e=1-Math.pow(1-q,3),a=q<.75?1:1-(q-.75)/.25;
  g.save();for(const t of L){const r=lerp(230,30,e);g.globalAlpha=a*.9;g.strokeStyle=t.col.c;g.lineWidth=lerp(10,4,e);g.shadowColor=t.col.c;g.shadowBlur=18;g.beginPath();g.arc(t.x,t.y,r,0,7);g.stroke();
    g.shadowBlur=0;g.globalAlpha=a*.12;g.fillStyle=t.col.c;g.fill();g.globalAlpha=a;g.font='800 22px "Chakra Petch",sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.7)';const ny=t.y-r-12;g.strokeText(pname(t.slot),t.x,ny);g.fillStyle=t.col.l;g.fillText(pname(t.slot),t.x,ny)}
  g.restore()}
function introTank(){if(NET.mode==='guest'){if(state!=='net'||!NET.introT||performance.now()-NET.introT>550)return null;const me=tanks.find(t=>t.slot===NET.mySlot);return me&&me.alive?me:null}
  if(state!=='countdown'||stTimer<CD_LEN-.55)return null;const mine=tanks.filter(t=>t.human&&t.ctrl!=='Online');return mine.length===1&&mine[0].alive?mine[0]:null}
// keeps a camera centre inside the arena (an arena smaller than the window just stays centred)
function camClamp(x,y,z){const hw=VW/2/z,hh=VH/2/z;return {z,x:hw*2>=W?W/2:clamp(x,hw,W-hw),y:hh*2>=H?H/2:clamp(y,hh,H-hh)}}
function camLocals(){if(NET.mode==='guest')return tanks.filter(t=>t.slot===NET.mySlot&&t.alive);return tanks.filter(t=>t.alive&&t.human&&t.ctrl!=='Online')}
function camTarget(){if(RP.on&&RP.cam)return RP.cam;const live=tanks.filter(t=>t.alive);
  {const it=introTank();if(it)return {...camClamp(it.x,it.y,2.4),intro:1}}
  {const bv=cam.on&&blindViewer();if(bv)return camClamp(bv.x,bv.y,VW>1600?1.32:1.14)}
  if(!cam.on||state==='edit'||state==='menu'||live.length<1||!['play','countdown','slowmo','roundEnd','matchEnd','paused','net'].includes(state))return {z:isHuge()&&state!=='edit'?ZFULL:1,x:W/2,y:H/2};
  const pad=260,zmax=VW>1600?1.32:1.14;
  const box=L=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const t of L){x0=Math.min(x0,t.x);y0=Math.min(y0,t.y);x1=Math.max(x1,t.x);y1=Math.max(y1,t.y)}return {x0,y0,x1,y1,z:Math.min(VW/(x1-x0+pad*2),VH/(y1-y0+pad*2))}};
  if(!isHuge()){const b=box(live);return camClamp((b.x0+b.x1)/2,(b.y0+b.y1)/2,clamp(b.z,1,zmax))}
  /* huge arenas: follow this device's players and the fights near them. The camera never zooms out past a big arena's view,
     except to keep this device's own players on screen. Tanks further off get arrows at the screen edge */
  const me=camLocals(),F=me.length?me:live,near=live.filter(t=>F.includes(t)||F.some(f=>Math.hypot(f.x-t.x,f.y-t.y)<CAM_NEAR));
  const bf=box(F),ba=box(near),zlo=clamp(bf.z,ZFULL,1);
  if(ba.z>=zlo)return camClamp((ba.x0+ba.x1)/2,(ba.y0+ba.y1)/2,clamp(ba.z,zlo,zmax));
  return camClamp((bf.x0+bf.x1)/2,(bf.y0+bf.y1)/2,clamp(bf.z,ZFULL,zmax))}
const CAM_NEAR=820;
function updateCam(dt){const T=camTarget();if(cam.W!==W||cam.snap){cam.W=W;cam.snap=false;const h=isHuge()&&!T.intro&&state!=='edit'&&state!=='menu';cam.z=T.intro||h?T.z:1;cam.x=T.intro||h?T.x:W/2;cam.y=T.intro||h?T.y:H/2}const k=state==='edit'||state==='menu'?1:Math.min(1,dt*(T.z<cam.z?(cam.z>1.6?4.6:6.5):1.2));cam.z+=(T.z-cam.z)*k;
  const c=camClamp(cam.x+(T.x-cam.x)*k,cam.y+(T.y-cam.y)*k,cam.z);cam.x=c.x;cam.y=c.y;
  if(lastPtr&&state!=='edit'){const p=scr2w(lastPtr.x,lastPtr.y);mouse.x=p.x;mouse.y=p.y}}
// screen point -> arena point (with the camera)
function scr2w(x,y){const S=view.s*cam.z,cx=view.x+vW()*view.s/2,cy=view.y+vH()*view.s/2;return {x:(x-cx)/S+cam.x,y:(y-cy)/S+cam.y}}
function wantTouchLayout(){return isTouchDev&&(!!TS.edit||INGAME.includes(state))&&(NET.mode==='guest'?GUEST_CTL[NET.ctlIdx]==='Touch':tanks.some(t=>t.ctrl==='Touch'))}
const groundL=document.createElement('canvas'),decalL=document.createElement('canvas'),wallL=document.createElement('canvas'),vigL=document.createElement('canvas'),blkL=document.createElement('canvas');
const gctx=groundL.getContext('2d'),dctx=decalL.getContext('2d'),wctx=wallL.getContext('2d'),bctx=blkL.getContext('2d');
let RS=0,SI={t:0,r:0,b:0,l:0};
// phones: the notch / Dynamic Island and rounded corners eat the screen edges
function safeIns(){const d=document.createElement('div');d.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.appendChild(d);const c=getComputedStyle(d),r={t:parseFloat(c.paddingTop)||0,r:parseFloat(c.paddingRight)||0,b:parseFloat(c.paddingBottom)||0,l:parseFloat(c.paddingLeft)||0};d.remove();return r}
function resize(){
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(innerWidth*dpr);cv.height=Math.round(innerHeight*dpr);
  const tl=wantTouchLayout();touchLayout=tl;
  // touch: the controls get their own space, beside the arena (phones) or under it (tablets), whichever leaves the arena bigger
  SI=safeIns();const sideW=Math.round(Math.max(clamp(innerWidth*.14,96,180),Math.max(SI.l,SI.r)*.8+84)),band=Math.round(clamp(innerHeight*.2,120,190));
  const sSide=Math.min((innerWidth-2*sideW)/VW,innerHeight/VH),sBot=Math.min(innerWidth/VW,(innerHeight-band)/VH);
  const mode=!tl?'':sBot>sSide*1.08?'bottom':'side';
  document.body.classList.toggle('tl',mode==='side');document.body.classList.toggle('tlb',mode==='bottom');document.body.classList.toggle('hudb',!mode&&!isTouchDev);/* computers: names and scores along the bottom, like on tablets */
  let s,side=0,bh=0;
  if(mode==='side'){side=sideW;s=sSide}else if(mode==='bottom'){bh=band;s=sBot}else s=Math.min(innerWidth/VW,innerHeight/VH);
  view={s,x:(innerWidth-VW*s)/2,y:(innerHeight-bh-VH*s)/2,dpr,side,band:bh,mode};
  if(state==='edit'){const top=($('editor').offsetHeight||0)+6,ah=innerHeight-top-6;const s0=Math.min((innerWidth-12)/W,ah/H);ED.z=clamp(ED.z||1,1,5);s=s0*ED.z;
    if(ED.z<=1.001){ED.cx=W/2;ED.cy=H/2}
    const hw=innerWidth/2/s,hh=ah/2/s;ED.cx=W>hw*2?clamp(ED.cx,hw-CELL,W-hw+CELL):W/2;ED.cy=H>hh*2?clamp(ED.cy,hh-CELL,H-hh+CELL):H/2;
    view={s,x:innerWidth/2-ED.cx*s,y:ED.z<=1.001?top:top+ah/2-ED.cy*s,dpr,side:0,band:0,mode:''}}
  const k=tl?1:clamp(s/.8,.8,2.2),mz=clamp(Math.min(innerWidth/1180,innerHeight/860),1,1.8);
  const rs=document.documentElement.style;rs.setProperty('--k',k.toFixed(3));rs.setProperty('--mz',mz.toFixed(3));rs.setProperty('--vx',view.x.toFixed(1)+'px');rs.setProperty('--vy',view.y.toFixed(1)+'px');rs.setProperty('--side',side+'px');rs.setProperty('--sl',(SI.l*.8).toFixed(0)+'px');rs.setProperty('--sr',(SI.r*.8).toFixed(0)+'px');rs.setProperty('--band',bh+'px');
  const nrs=clamp(Math.ceil(s*dpr*2)/2,1,Math.max(1,Math.floor(Math.sqrt((isTouchDev?9.5e6:14e6)/(W*H))*2)/2));/* huge arenas: phones can't hold several giant layers, so they get a lower layer resolution */
  if(nrs!==RS){RS=nrs;buildStatic(true)}
}
function sprite(r,stops){const c=document.createElement('canvas');c.width=c.height=r*2;const x=c.getContext('2d');const g=x.createRadialGradient(r,r,0,r,r,r);stops.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,r*2,r*2);return c}
const SPR={
  smoke:sprite(64,[[0,'rgba(190,190,180,.55)'],[.5,'rgba(150,150,140,.25)'],[1,'rgba(120,120,110,0)']]),
  dark:sprite(64,[[0,'rgba(30,30,28,.7)'],[.6,'rgba(30,30,28,.25)'],[1,'rgba(30,30,28,0)']]),
  fire:sprite(64,[[0,'rgba(255,240,200,1)'],[.25,'rgba(255,180,60,.9)'],[.6,'rgba(255,80,20,.35)'],[1,'rgba(255,40,0,0)']]),
  glow:sprite(64,[[0,'rgba(255,255,255,1)'],[.2,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']]),
  light:sprite(128,[[0,'rgba(255,190,110,.55)'],[.4,'rgba(255,140,60,.2)'],[1,'rgba(255,120,40,0)']]),
  scorch:sprite(64,[[0,'rgba(8,8,6,.75)'],[.55,'rgba(10,10,8,.45)'],[1,'rgba(10,10,8,0)']])
};
COLORS.concat([BOB_COL]).forEach(c=>{c.glow=sprite(32,[[0,'#fff'],[.18,c.l],[.45,c.c+'88'],[1,c.c+'00']])});

