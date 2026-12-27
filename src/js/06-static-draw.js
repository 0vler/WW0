// ================= static drawing =================
function buildStatic(keepDecals){
  let saved=null;if(keepDecals&&decalL.width>1){saved=document.createElement('canvas');saved.width=decalL.width;saved.height=decalL.height;saved.getContext('2d').drawImage(decalL,0,0)}
  [groundL,decalL,wallL,vigL,blkL].forEach(c=>{c.width=W*RS;c.height=H*RS});
  dctx.setTransform(RS,0,0,RS,0,0);
  if(saved)dctx.drawImage(saved,0,0,W,H);
  if(!map)return;
  drawGround();drawWalls();drawVig();drawBlocks();
}
// crates, pit blocks and holes change during a round, so they get their own layer
function drawBlocks(){
  const g=bctx;g.setTransform(RS,0,0,RS,0,0);g.clearRect(0,0,W,H);if(!map)return;
  const at=(cx,cy)=>cx<0||cy<0||cx>=GW||cy>=GH?T_WALL:map.grid[cy*GW+cx];
  // holes: four round pits per square, cut into the ground. The camera looks a little from the south (like the block sides),
  // so you see the north inner wall of each pit as a crescent of earth fading into black.
  for(let c=0;c<NC;c++)if(map.grid[c]===T_HOLE||(map.shh&&map.shh[c])){const x0=(c%GW)*CELL,y0=((c/GW)|0)*CELL;
    g.fillStyle='rgba(20,18,12,.35)';rr(g,x0+3,y0+3,CELL-6,CELL-6,10);g.fill();
    for(const [hx,hy] of [[.26,.26],[.74,.26],[.26,.74],[.74,.74]])drawPit(g,x0+CELL*hx,y0+CELL*hy,11)}
  const fl=map.flo&&map.flo.size?map.flo:null;/* floating (moving) blocks are drawn each frame instead */
  g.fillStyle='rgba(0,0,0,.38)';for(const c of map.blocks){if(fl&&fl.has(c))continue;const x=(c%GW)*CELL,y=((c/GW)|0)*CELL;g.fillRect(x+6,y+9,CELL-4,CELL-4)}
  for(const c of map.blocks)if(!(fl&&fl.has(c)))drawBlock(g,c,map.bf[c],map.bhp[c],map.bhp0[c]);
}
function drawPit(g,x,y,R){
  // a round hole: darkest under the north rim (its own shadow), the bottom of the pit faintly visible, sunlit lip on the south edge
  const gr=g.createRadialGradient(x,y+R*.45,0,x,y+R*.2,R*1.05);gr.addColorStop(0,'#2b251c');gr.addColorStop(.55,'#120f0b');gr.addColorStop(1,'#040403');
  g.fillStyle=gr;g.beginPath();g.arc(x,y,R,0,7);g.fill();
  g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();g.strokeStyle='rgba(0,0,0,.7)';g.lineWidth=4;g.beginPath();g.arc(x,y+1.5,R,Math.PI*1.05,Math.PI*1.95);g.stroke();g.restore();
  g.lineWidth=1.4;g.strokeStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x,y,R+.7,Math.PI*1.05,Math.PI*1.95);g.stroke();
  g.strokeStyle='rgba(235,220,170,.42)';g.beginPath();g.arc(x,y,R+.6,Math.PI*.12,Math.PI*.88);g.stroke();
}
function drawBlock(g,c,f,hp,hp0=BLOCK_HP,ox,oy){
  const x=ox!=null?ox:(c%GW)*CELL+2,y=oy!=null?oy:((c/GW)|0)*CELL+2,w=CELL-4,LIFT=7,th=w-LIFT;seed=c*31+7;
  if(!(f&B_CORK)){
    g.fillStyle='#4e3218';g.fillRect(x,y+th,w,LIFT);g.fillStyle='rgba(0,0,0,.25)';for(let i=1;i<4;i++)g.fillRect(x+i*w/4,y+th,1.5,LIFT);
    g.fillStyle='#a8733a';g.fillRect(x,y,w,th);
    g.fillStyle='rgba(0,0,0,.18)';for(let i=1;i<4;i++)g.fillRect(x+3,y+i*th/4,w-6,1.5);
    for(let i=0;i<40;i++){g.fillStyle=srnd()<.5?'rgba(60,35,10,.25)':'rgba(255,220,160,.12)';g.fillRect(x+srnd()*w,y+srnd()*th,srnd()*6+1,1)}
    g.strokeStyle='#6b4420';g.lineWidth=5;g.strokeRect(x+2.5,y+2.5,w-5,th-5);
    if(!(f&B_EXP)){g.lineWidth=5;g.beginPath();g.moveTo(x+5,y+th-5);g.lineTo(x+w-5,y+5);g.stroke()}
    g.strokeStyle='rgba(255,220,160,.25)';g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1,th-1);
    g.fillStyle='#3a2a18';[[4,4],[w-5,4],[4,th-5],[w-5,th-5]].forEach(p=>{g.beginPath();g.arc(x+p[0],y+p[1],1.4,0,7);g.fill()});
  }else{
    // cork: a clean cork panel set in a varnished wooden frame
    const fg=g.createLinearGradient(0,y+th,0,y+w);fg.addColorStop(0,'#7a5531');fg.addColorStop(1,'#4c3219');g.fillStyle=fg;g.fillRect(x,y+th,w,LIFT);
    g.fillStyle='rgba(255,220,170,.22)';g.fillRect(x,y+th,w,1);g.fillStyle='rgba(0,0,0,.18)';for(let i=1;i<3;i++)g.fillRect(x+i*w/3,y+th+1,1,LIFT-1);
    const fr=g.createLinearGradient(x,y,x+w,y+th);fr.addColorStop(0,'#94683c');fr.addColorStop(1,'#6e4a27');g.fillStyle=fr;g.fillRect(x,y,w,th);
    const ck=g.createLinearGradient(x,y,x+w*.6,y+th);ck.addColorStop(0,'#d7ad74');ck.addColorStop(1,'#c2935a');g.fillStyle=ck;g.fillRect(x+4,y+4,w-8,th-8);
    for(let i=0;i<70;i++){const r=srnd();g.fillStyle=r<.6?'rgba(130,85,40,.35)':r<.85?'rgba(100,62,28,.3)':'rgba(255,235,200,.35)';const sz=srnd()*1.3+.6;g.fillRect(x+5+srnd()*(w-11),y+5+srnd()*(th-11),sz,sz)}
    g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x+4,y+4,w-8,1.5);g.fillRect(x+4,y+4,1.5,th-8);
    g.fillStyle='rgba(255,230,190,.28)';g.fillRect(x,y,w,1.2);g.fillRect(x,y,1.2,th);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+w-1.2,y,1.2,th);
  }
  if(f&B_EXP){// explosive: thin red strip round the edge and a red chalk X
    g.strokeStyle='#d8322a';g.lineWidth=2.5;g.strokeRect(x+1.25,y+1.25,w-2.5,th-2.5);
    g.lineCap='round';const m=13;for(let pass=0;pass<3;pass++){g.strokeStyle=`rgba(236,${60+pass*20},${50+pass*10},${.75-pass*.18})`;g.lineWidth=3-pass*.8;
      const j=()=>(srnd()-.5)*1.8;g.beginPath();g.moveTo(x+m+j(),y+m-2+j());g.lineTo(x+w-m+j(),y+th-m+2+j());g.moveTo(x+w-m+j(),y+m-2+j());g.lineTo(x+m+j(),y+th-m+2+j());g.stroke()}
    g.lineCap='butt'}
  if(f&B_HOLE){g.fillStyle='#e8b02a';[[0,0,1,1],[w,0,-1,1],[0,th,1,-1],[w,th,-1,-1]].forEach(([ox,oy,sx,sy])=>{g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+sx*9,y+oy);g.lineTo(x+ox,y+oy+sy*9);g.fill()})}
  // damage: cracks and darkening as it wears down
  const dmg=f&B_ONE?2:Math.min(2,hp0-hp);if(dmg>0){// 1-hit explosives come pre-cracked
    g.fillStyle=`rgba(0,0,0,${f&B_ONE?.08:.12*dmg})`;g.fillRect(x,y,w,th);
    g.strokeStyle=f&B_ONE?'rgba(35,18,6,.6)':f&B_CORK?'rgba(40,22,8,.85)':'rgba(30,15,5,.85)';g.lineWidth=f&B_ONE?1.1:1.6;g.lineJoin='round';
    for(let k=0;k<dmg*2;k++){let px=x+w*(.2+srnd()*.6),py=y+th*(.2+srnd()*.6),a=srnd()*6.28;g.beginPath();g.moveTo(px,py);for(let n=0;n<4;n++){a+=srnd()-.5;px=clamp(px+Math.cos(a)*(5+srnd()*7),x+2,x+w-2);py=clamp(py+Math.sin(a)*(5+srnd()*7),y+2,y+th-2);g.lineTo(px,py)}g.stroke()}}
}
// the arena floor follows the vehicles: dirt for tanks, water for boats
const groundMode=()=>state==='edit'?(ED.vm||VMODE):state==='menu'?VMODE:vmOf();
function drawWaterBase(g){
  g.fillStyle='#17434f';g.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){const x=srnd()*W,y=srnd()*H,r=60+srnd()*200;const gr=g.createRadialGradient(x,y,0,x,y,r);const lt=srnd()<.5;gr.addColorStop(0,lt?'rgba(60,140,150,.22)':'rgba(5,25,35,.28)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  g.lineCap='round';
  for(let i=0;i<420;i++){srnd();srnd();srnd();srnd();srnd();srnd();srnd()}// (the ripples used to be painted here; now they move, see drawRipples)
  for(let i=0;i<1600;i++){const x=srnd()*W,y=srnd()*H;g.fillStyle=`rgba(200,245,250,${.02+srnd()*.05})`;g.fillRect(x,y,1.5,1.5)}
  // foam where water meets walls and shapes
  g.strokeStyle='rgba(225,248,250,.22)';g.lineWidth=7;g.lineJoin='round';
  map.walls.forEach(w=>{if(w.border)return;g.strokeRect(w.x-2,w.y-2,w.w+4,w.h+4)});
  if(map.shapes)for(const q of map.shapes){g.beginPath();q.pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.stroke()}
  g.strokeStyle='rgba(225,248,250,.16)';g.lineWidth=10;g.strokeRect(CELL-3,CELL-3,W-CELL*2+6,H-CELL*2+6);
}
// moving water: two tiling ripple layers drift past each other, clipped to open water so walls and islands stay clean
const RIP={tex:null,clip:null,key:''};
function rippleTex(){const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.lineCap='round';let sd=7;const r=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646};
  for(let i=0;i<34;i++){const x=r()*N,y=r()*N,w=10+r()*24,lt=r()<.6,a=lt?.07+r()*.11:.12+r()*.14,lw=1+r()*1.4,bend=3+r()*3;
    for(const ox of [-N,0,N])for(const oy of [-N,0,N]){g.strokeStyle=lt?`rgba(190,240,245,${a})`:`rgba(0,20,30,${a})`;g.lineWidth=lw;g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+w/2,y+oy-bend,x+ox+w,y+oy);g.stroke()}}
  return c}
function rippleClip(){const P=new Path2D();const inWall=(x,y)=>map.walls.some(w=>x>w.x&&x<w.x+w.w&&y>w.y&&y<w.y+w.h);
  for(let cy=0;cy<GH;cy++){let run=-1;for(let cx=0;cx<=GW;cx++){const ok=cx<GW&&map.grid[cy*GW+cx]===0&&!inWall(cx*CELL+CELL/2,cy*CELL+CELL/2);if(ok&&run<0)run=cx;else if(!ok&&run>=0){P.rect(run*CELL,cy*CELL,(cx-run)*CELL,CELL);run=-1}}}
  return P}
// the ground must always match the mode on screen (switching Tanks/Boats in the menu or editor repaints it); ripples only on water
function syncGround(){if(map&&G_MODE&&G_MODE!==groundMode()){const sd=seed;drawGround();seed=sd}}
function drawRipples(g){if(G_MODE!=='boats')return;
  const key=W+'x'+H+':'+(map.bver||0)+':'+map.grid.length+':'+(map.n||'');if(RIP.key!==key||RIP.map!==map){RIP.key=key;RIP.map=map;RIP.clip=rippleClip();RIP.cells=[];for(let i=0;i<map.grid.length;i++)if(map.grid[i]===0)RIP.cells.push(i);RIP.rings=[]}
  if(!RIP.cells.length)return;const now=performance.now()/1000,R=RIP.rings,want=Math.round(RIP.cells.length/14);
  // little rings spread out across the water and fade, like a breeze or drops on the surface
  while(R.length<want){const c=RIP.cells[(Math.random()*RIP.cells.length)|0];R.push({x:(c%GW+Math.random())*CELL,y:(((c/GW)|0)+Math.random())*CELL,t0:now+Math.random()*(R.length?3:0),d:2.4+Math.random()*2,r:18+Math.random()*34})}
  g.save();g.clip(RIP.clip);g.lineWidth=1.4;
  for(let i=R.length-1;i>=0;i--){const q=R[i],k=(now-q.t0)/q.d;if(k<0)continue;if(k>=1){R.splice(i,1);continue}
    const e=1-(1-k)*(1-k),fade=Math.sin(k*Math.PI)*(1-k*.4);
    g.strokeStyle=`rgba(200,245,250,${.16*fade})`;g.beginPath();g.ellipse(q.x,q.y,q.r*e,q.r*e*.82,0,0,7);g.stroke();
    if(k>.18){const e2=1-(1-(k-.18)/.82)**2;g.strokeStyle=`rgba(200,245,250,${.1*fade})`;g.beginPath();g.ellipse(q.x,q.y,q.r*.62*e2,q.r*.62*e2*.82,0,0,7);g.stroke()}
    g.strokeStyle=`rgba(0,25,35,${.12*fade})`;g.beginPath();g.ellipse(q.x+1.5,q.y+2,q.r*e,q.r*e*.82,0,0,7);g.stroke()}
  g.restore()}
let G_MODE='';// which ground (tanks/boats) the ground layer was last painted with
function drawGround(){
  const g=gctx;g.setTransform(RS,0,0,RS,0,0);seed=7+(map.idx<0?99:map.idx)*13;G_MODE=groundMode();
  if(G_MODE==='boats')drawWaterBase(g);else{
  g.fillStyle='#2d3326';g.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){const x=srnd()*W,y=srnd()*H,r=40+srnd()*160;const gr=g.createRadialGradient(x,y,0,x,y,r);const lt=srnd()<.5;gr.addColorStop(0,lt?'rgba(80,90,60,.18)':'rgba(15,18,10,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1.5;
  for(let x=0;x<=W;x+=CELL*2){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
  for(let y=0;y<=H;y+=CELL*2){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
  g.strokeStyle='rgba(255,255,230,.035)';g.lineWidth=1;
  for(let x=1;x<=W;x+=CELL*2){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
  for(let y=1;y<=H;y+=CELL*2){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
  for(let i=0;i<5000;i++){const x=srnd()*W,y=srnd()*H,s=srnd()*2.2+.4;g.fillStyle=srnd()<.5?`rgba(0,0,0,${.1+srnd()*.2})`:`rgba(220,220,180,${.03+srnd()*.07})`;g.fillRect(x,y,s,s)}
  for(let i=0;i<140;i++){const x=srnd()*W,y=srnd()*H,r=1.5+srnd()*3.5;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x+1.5,y+2,r,r*.8,0,0,7);g.fill();g.fillStyle=`rgba(${120+srnd()*40|0},${120+srnd()*30|0},${100+srnd()*20|0},.6)`;g.beginPath();g.ellipse(x,y,r,r*.8,srnd()*3,0,7);g.fill()}
  g.strokeStyle='rgba(10,12,6,.35)';g.lineWidth=1.2;
  for(let i=0;i<26;i++){let x=srnd()*W,y=srnd()*H,a=srnd()*6.28;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){a+=srnd()-.5;x+=Math.cos(a)*(8+srnd()*14);y+=Math.sin(a)*(8+srnd()*14);g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<60;i++){const x=srnd()*W,y=srnd()*H;g.strokeStyle=`rgba(${110+srnd()*40|0},${140+srnd()*40|0},70,.35)`;g.lineWidth=1.2;for(let k=0;k<5;k++){const a=-Math.PI/2+(srnd()-.5)*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(4+srnd()*5),y+Math.sin(a)*(4+srnd()*5));g.stroke()}}
  }
  map.spawns.forEach(s=>{if(s.extra)return;g.save();g.translate(s.x,s.y);g.strokeStyle='rgba(255,255,230,.12)';g.lineWidth=2;g.setLineDash([6,6]);g.beginPath();g.arc(0,0,34,0,7);g.stroke();g.restore()});
  g.fillStyle='rgba(0,0,0,.42)';
  map.walls.forEach(w=>{g.save();g.filter='blur(6px)';g.fillRect(w.x+10,w.y+14,w.w,w.h);g.restore()});
  g.filter='none';
  g.fillStyle='rgba(0,0,0,.25)';map.walls.forEach(w=>g.fillRect(w.x+4,w.y+6,w.w,w.h));
  if(map.shapes)for(const q of map.shapes){for(const [o,a] of [[[10,14],.42],[[4,6],.25]]){g.fillStyle=`rgba(0,0,0,${a})`;g.beginPath();q.pts.forEach(([x,y],i)=>i?g.lineTo(x+o[0],y+o[1]):g.moveTo(x+o[0],y+o[1]));g.fill()}}
}
function drawWalls(){
  const g=wctx;g.setTransform(RS,0,0,RS,0,0);g.clearRect(0,0,W,H);seed=99+map.idx;
  const LIFT=8;
  map.walls.filter(w=>w.border).forEach(w=>{
    g.fillStyle=w.border?'#2a2c25':'#4a4639';g.fillRect(w.x,w.y,w.w,w.h);
    const gr=g.createLinearGradient(0,w.y+w.h-LIFT,0,w.y+w.h);gr.addColorStop(0,w.border?'#34362d':'#5e5848');gr.addColorStop(1,w.border?'#1c1e18':'#3a3629');
    g.fillStyle=gr;g.fillRect(w.x,w.y+w.h-LIFT,w.w,LIFT);
    const tx=w.x,ty=w.y,th=w.h-LIFT;
    const tg=g.createLinearGradient(tx,ty,tx+w.w*.3,ty+th);
    if(w.border){tg.addColorStop(0,'#4b4e42');tg.addColorStop(1,'#3a3d33')}else{tg.addColorStop(0,'#b7ab8c');tg.addColorStop(1,'#998d70')}
    g.fillStyle=tg;g.fillRect(tx,ty,w.w,th);
    g.strokeStyle=w.border?'rgba(0,0,0,.25)':'rgba(60,50,30,.35)';g.lineWidth=1.5;
    for(let x=tx+CELL;x<tx+w.w-1;x+=CELL){g.beginPath();g.moveTo(x,ty+2);g.lineTo(x,ty+th-2);g.stroke()}
    for(let y=ty+CELL;y<ty+th-1;y+=CELL){g.beginPath();g.moveTo(tx+2,y);g.lineTo(tx+w.w-2,y);g.stroke()}
    for(let i=0;i<w.w*w.h/90;i++){g.fillStyle=srnd()<.5?'rgba(0,0,0,.12)':'rgba(255,255,240,.1)';g.fillRect(tx+srnd()*w.w,ty+srnd()*th,1.5,1.5)}
    g.fillStyle='rgba(255,255,240,.22)';g.fillRect(tx,ty,w.w,2);g.fillRect(tx,ty,2,th);
    g.fillStyle='rgba(0,0,0,.25)';g.fillRect(tx+w.w-2,ty,2,th);
    if(!w.border&&srnd()<.5&&w.w>CELL){g.save();g.beginPath();g.rect(tx+6,ty+th-12,w.w-12,6);g.clip();g.fillStyle='#e8b02a';g.fillRect(tx,ty,w.w,th);g.fillStyle='#22201a';for(let x=tx-20;x<tx+w.w;x+=14){g.beginPath();g.moveTo(x,ty+th);g.lineTo(x+7,ty+th);g.lineTo(x+15,ty+th-14);g.lineTo(x+8,ty+th-14);g.fill()}g.restore()}
    if(!w.border){g.fillStyle='rgba(50,40,25,.5)';[[6,6],[w.w-8,6],[6,th-8],[w.w-8,th-8]].forEach(p=>{g.beginPath();g.arc(tx+p[0]+1,ty+p[1]+1,2,0,7);g.fill()})}
  });
  drawSolid(g,LIFT);
}
// inner walls, half walls and slants drawn as one piece: dark sides only where the outline faces south, one top face, edges lit/shaded as a whole
const SOLID_C=document.createElement('canvas');
function drawSolid(g,LIFT){const polys=[];
  for(const w of map.walls)if(!w.border)polys.push([[w.x,w.y],[w.x+w.w,w.y],[w.x+w.w,w.y+w.h],[w.x,w.y+w.h]]);
  if(map.shapes)for(const q of map.shapes)polys.push(q.pts);
  if(!polys.length)return;
  const path=(c,dx=0,dy=0)=>{c.beginPath();for(const P of polys){P.forEach(([x,y],i)=>i?c.lineTo(x+dx,y+dy):c.moveTo(x+dx,y+dy));c.closePath()}};
  g.save();path(g);g.clip();g.fillStyle='#4a4639';g.fillRect(0,0,W,H);
  const sg=g.createLinearGradient(0,0,0,LIFT);// side band: darker toward the ground
  g.fillStyle='#4f4a3c';path(g);g.fill();
  g.save();path(g,0,-LIFT);g.clip();
  const tg=g.createLinearGradient(0,0,W*.3,H);tg.addColorStop(0,'#b7ab8c');tg.addColorStop(1,'#a89c7e');g.fillStyle=tg;g.fillRect(0,0,W,H);
  // speckles and cell seams (between full wall cells only, so shapes blend into the wall they touch)
  const solid=c=>map.grid[c]===T_WALL||map.grid[c]===T_SHAPE;
  for(let c=0;c<NC;c++){if(!solid(c))continue;const x=(c%GW)*CELL,y=((c/GW)|0)*CELL-LIFT;
    for(let i=0;i<28;i++){g.fillStyle=srnd()<.5?'rgba(0,0,0,.12)':'rgba(255,255,240,.1)';g.fillRect(x+srnd()*CELL,y+srnd()*CELL,1.5,1.5)}
    if(map.grid[c]!==T_WALL)continue;const cx=c%GW,cy=(c/GW)|0;g.strokeStyle='rgba(60,50,30,.35)';g.lineWidth=1.5;
    if(cx<GW-1&&map.grid[c+1]===T_WALL){g.beginPath();g.moveTo(x+CELL,y+2);g.lineTo(x+CELL,y+CELL-2);g.stroke()}
    if(cy<GH-1&&map.grid[c+GW]===T_WALL){g.beginPath();g.moveTo(x+2,y+CELL);g.lineTo(x+CELL-2,y+CELL);g.stroke()}}
  // bolts and the odd hazard stripe on wall runs
  for(const w of map.walls){if(w.border)continue;const tx=w.x,ty=w.y-LIFT,th=w.h;
    if(srnd()<.5&&w.w>CELL){g.save();g.beginPath();g.rect(tx+6,ty+th-12,w.w-12,6);g.clip();g.fillStyle='#e8b02a';g.fillRect(tx,ty,w.w,th);g.fillStyle='#22201a';for(let x=tx-20;x<tx+w.w;x+=14){g.beginPath();g.moveTo(x,ty+th);g.lineTo(x+7,ty+th);g.lineTo(x+15,ty+th-14);g.lineTo(x+8,ty+th-14);g.fill()}g.restore()}
    g.fillStyle='rgba(50,40,25,.5)';[[6,6],[w.w-8,6],[6,th-8],[w.w-8,th-8]].forEach(p=>{g.beginPath();g.arc(tx+p[0]+1,ty+p[1]+1,2,0,7);g.fill()})}
  g.restore();
  // lit top/left edges and shaded right edges of the whole outline: the face minus itself shifted
  const m=SOLID_C;m.width=W*RS;m.height=H*RS;const c=m.getContext('2d');
  for(const [dx,dy,col] of [[2,2,'rgba(255,255,240,.24)'],[-2,0,'rgba(0,0,0,.25)']]){c.setTransform(RS,0,0,RS,0,0);c.clearRect(0,0,W,H);c.globalCompositeOperation='source-over';c.fillStyle='#fff';path(c,0,-LIFT);c.fill();
    c.globalCompositeOperation='destination-out';path(c,dx,dy-LIFT);c.fill();c.globalCompositeOperation='source-in';c.fillStyle=col;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';
    g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(m,0,0);g.restore()}
  g.restore()}
// a half or slanted wall: dark sides, then the light top face lifted up and clipped to the shape
function drawShape(g,k,X,Y){const P=shapePts(k,X,Y),LIFT=8,path=(dy=0)=>{g.beginPath();P.forEach(([x,y],i)=>i?g.lineTo(x,y+dy):g.moveTo(x,y+dy));g.closePath()};
  g.save();path();g.fillStyle='#3a3629';g.fill();g.clip();
  const tg=g.createLinearGradient(X,Y,X+CELL*.3,Y+CELL);tg.addColorStop(0,'#b7ab8c');tg.addColorStop(1,'#a89c7e');path(-LIFT);g.fillStyle=tg;g.fill();
  g.strokeStyle='rgba(255,255,240,.28)';g.lineWidth=2;path(-LIFT);g.stroke();g.restore();
  g.save();path();g.strokeStyle='rgba(30,25,15,.45)';g.lineWidth=1.2;g.stroke();g.restore()}
function drawVig(){
  const g=vigL.getContext('2d');g.setTransform(RS,0,0,RS,0,0);g.clearRect(0,0,W,H);
  const gr=g.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.62);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=gr;g.fillRect(0,0,W,H);
  const lg=g.createRadialGradient(W*.3,H*.2,0,W*.3,H*.2,W*.6);lg.addColorStop(0,'rgba(255,220,160,.07)');lg.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=lg;g.fillRect(0,0,W,H);
}

