// ================= floating crates (boat arenas) =================
/* In boat arenas crates and cork float: ramming one nudges it a little, then it bobs back to its spot.
   It can move only a few pixels (FL_MAX), never into a wall or a half block, and it shoves the block next to it
   instead of overlapping, so every map still plays the way it was built. Shells still hit the block's own square. */
const FL_MAX=9,FL_K=24,FL_C=5,FL_KICK=.45,FL_VMAX=150;
let FL_PUSH=null,flDirty=false;
const flOn=()=>!!(map&&map.flo&&cfg&&cfg.vm==='boats');
function flRect(c){const x=(c%GW)*CELL,y=((c/GW)|0)*CELL,f=map.flo&&map.flo.get(c);return f?{x:x+f.x,y:y+f.y,w:CELL,h:CELL}:{x,y,w:CELL,h:CELL}}
function flGet(c){let f=map.flo.get(c);if(!f){f={x:0,y:0,vx:0,vy:0};map.flo.set(c,f);flDirty=true}return f}
function flKick(c,ivx,ivy){if(!flOn()||map.grid[c]!==T_BLOCK||(map.bf[c]&B_HOLE))return;const f=flGet(c);f.vx=clamp(f.vx+ivx*FL_KICK,-FL_VMAX,FL_VMAX);f.vy=clamp(f.vy+ivy*FL_KICK,-FL_VMAX,FL_VMAX)}
function updateFloat(dt){if(!map||!map.flo||!map.flo.size)return;
  const solid=(x,y)=>x<0||y<0||x>=GW||y>=GH||map.grid[y*GW+x]===T_WALL||map.grid[y*GW+x]===T_SHAPE;
  for(const [c,f] of [...map.flo]){if(map.grid[c]!==T_BLOCK){map.flo.delete(c);flDirty=true;continue}
    f.vx+=(-FL_K*f.x-FL_C*f.vx)*dt;f.vy+=(-FL_K*f.y-FL_C*f.vy)*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;
    const cx=c%GW,cy=(c/GW)|0;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const o=dx?f.x*dx:f.y*dy;if(o<=0)continue;const nx=cx+dx,ny=cy+dy;
      if(solid(nx,ny)){/* a wall: stop at it and bounce back a little */if(dx){f.x=0;if(f.vx*dx>0)f.vx*=-.3}else{f.y=0;if(f.vy*dy>0)f.vy*=-.3}continue}
      const n=ny*GW+nx;if(map.grid[n]!==T_BLOCK||(map.bf[n]&B_HOLE))continue;const g=flGet(n),ov=dx?(f.x-g.x)*dx:(f.y-g.y)*dy;if(ov<=0)continue;
      /* bumping the next crate: share the overlap and trade speed along that line */
      if(dx){f.x-=ov/2*dx;g.x+=ov/2*dx;const t=f.vx;f.vx=g.vx;g.vx=t}else{f.y-=ov/2*dy;g.y+=ov/2*dy;const t=f.vy;f.vy=g.vy;g.vy=t}}
    f.x=clamp(f.x,-FL_MAX,FL_MAX);f.y=clamp(f.y,-FL_MAX,FL_MAX);
    if(Math.abs(f.x)<.08&&Math.abs(f.y)<.08&&Math.abs(f.vx)<1&&Math.abs(f.vy)<1){map.flo.delete(c);flDirty=true}}
  flSync()}
/* rects that bots and line-of-sight checks use follow the floating blocks; the block layer is redrawn only when a block starts or stops moving */
function flSync(){if(flDirty){flDirty=false;syncBlocks();drawBlocks()}else if(map.flo.size)map.blocks.forEach((c,i)=>{const f=map.flo.get(c);if(f){const r=map.brects[i];r.x=(c%GW)*CELL+f.x;r.y=((c/GW)|0)*CELL+f.y}})}
function drawFloaters(g){if(!map||!map.flo||!map.flo.size)return;map.flSpr=map.flSpr||new Map();
  for(const [c,f] of map.flo){if(map.grid[c]!==T_BLOCK)continue;const k=map.bhp[c]+':'+map.bf[c];let s=map.flSpr.get(c);
    if(!s||s.k!==k){const cv=document.createElement('canvas');cv.width=(CELL+12)*RS;cv.height=(CELL+12)*RS;const x=cv.getContext('2d');x.setTransform(RS,0,0,RS,0,0);
      x.fillStyle='rgba(0,0,0,.3)';x.fillRect(6,9,CELL-4,CELL-4);drawBlock(x,c,map.bf[c],map.bhp[c],map.bhp0[c],2,2);s={k,cv};map.flSpr.set(c,s)}
    g.drawImage(s.cv,(c%GW)*CELL+f.x,((c/GW)|0)*CELL+f.y,CELL+12,CELL+12)}}
/* guests: the host sends where moving blocks are, in tenths of a pixel */
function flPack(){if(!map||!map.flo||!map.flo.size)return undefined;const o=[];for(const [c,f] of map.flo)o.push([c,Math.round(f.x*10),Math.round(f.y*10)]);return o}
function flApply(a){if(!map)return;map.flo=map.flo||new Map();const seen=new Set();
  if(Array.isArray(a))for(const e of a){if(!Array.isArray(e))continue;const c=e[0]|0;if(c<0||c>=NC||map.grid[c]!==T_BLOCK)continue;seen.add(c);
    const f=flGet(c);f.x=clamp((+e[1]||0)/10,-FL_MAX,FL_MAX);f.y=clamp((+e[2]||0)/10,-FL_MAX,FL_MAX)}
  for(const c of [...map.flo.keys()])if(!seen.has(c)){map.flo.delete(c);flDirty=true}
  flSync()}
