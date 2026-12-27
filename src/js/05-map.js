// ================= map =================
let map=null;
function buildMap(idx,lvl,noVis){
  const m=lvl||allMaps()[idx]||MAPS[0];const full=levelRows(m);const key=full.join('');const dimCh=setDims(full[0].length,full.length);
  if(map&&map.key===key&&(map.vis||noVis)){map.idx=idx;map.n=m.n;map.user=!!(m.user||lvl);map.grid.set(map.grid0);map.bhp.set(map.bhp0);map.fuse.fill(0);map.fuseD={};map.fuseBy={};map.bver=0;map.flo=new Map();map.flSpr=null;syncBlocks();return}
  const grid=new Uint8Array(NC),bf=new Uint8Array(NC),bhp0=new Uint8Array(NC),shp=new Uint8Array(NC),shh=new Uint8Array(NC);const spawns=[];let nsh=0;
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const ch=full[y][x],c=y*GW+x;
    if(ch==='#')grid[c]=T_WALL;else if(ch in SHAPE_CH){grid[c]=T_SHAPE;shp[c]=SHAPE_CH[ch];nsh++}else if(ch in HSH_CH){grid[c]=T_SHAPE;shp[c]=SHAPE_CH[HSH_CH[ch]];shh[c]=1;nsh++}else if(ch==='o')grid[c]=T_HOLE;else if(ch in BLK_CH){grid[c]=T_BLOCK;bf[c]=BLK_CH[ch];bhp0[c]=bf[c]&B_ONE?1:BLOCK_HP}
    if(ch in SP_CH)spawns.push({x:x*CELL+CELL/2,y:y*CELL+CELL/2,tm:SP_CH[ch]})}
  spawns.sort((a,b)=>(a.y-b.y)||(a.x-b.x));
  // first two spawns are the farthest apart, so a 1v1 starts across the arena
  const sp=spawns.slice(0,1);if(spawns.length>1){const rest=spawns.slice(1).sort((a,b)=>Math.hypot(b.x-sp[0].x,b.y-sp[0].y)-Math.hypot(a.x-sp[0].x,a.y-sp[0].y));sp.push(rest.shift());rest.sort((a,b)=>(a.y-b.y)||(a.x-b.x));sp.push(...rest)}
  const spD=sp.length;// designed spawns; extra ones (up to 8) are picked far from everything so more tanks fit
  const runs=[];for(let y=0;y<GH;y++){let x=0;while(x<GW){if(grid[y*GW+x]===T_WALL){let x2=x;while(x2<GW&&grid[y*GW+x2]===T_WALL)x2++;runs.push({x,y,w:x2-x,h:1});x=x2}else x++}}
  const rects=[];runs.forEach(r=>{const up=rects.find(q=>q.x===r.x&&q.w===r.w&&q.y+q.h===r.y);if(up)up.h++;else rects.push({...r})});
  const walls=rects.map(r=>({x:r.x*CELL,y:r.y*CELL,w:r.w*CELL,h:r.h*CELL,border:r.x===0||r.y===0||r.x+r.w===GW||r.y+r.h===GH}));
  if(dimCh)setTimeout(resize,0);
  map={idx,n:m.n,key,big:GW>32,teamLv:spawns.some(p=>p.tm>=0),user:!!(m.user||lvl),grid,shh,grid0:grid.slice(),bf,bhp0,bhp:bhp0.slice(),fuse:new Float32Array(NC),flo:new Map(),bver:0,walls,spawns:sp,spD,vis:null,shp,nsh,shapes:[]};
  extraSpawns();
  for(let c=0;c<NC;c++)if(shp[c]){const x=(c%GW)*CELL,y=((c/GW)|0)*CELL;map.shapes.push({c,k:shp[c],pts:shapePts(shp[c],x,y),bb:{x,y,w:CELL,h:CELL}})}
  syncBlocks();shapeNav();
  if(noVis)return;
  // cell-to-cell line of sight table (for bot cover and flanking). Only real walls count: crates break, and shells fly over holes.
  const vis=new Uint8Array(NC*NC);
  for(let a=0;a<NC;a++){if(grid[a]===T_WALL)continue;vis[a*NC+a]=1;const ax=(a%GW)*CELL+25,ay=((a/GW)|0)*CELL+25;
    for(let b=a+1;b<NC;b++){if(grid[b]===T_WALL)continue;const bx=(b%GW)*CELL+25,by=((b/GW)|0)*CELL+25;if(losWalls(ax,ay,bx,by,TUNE.shellR)){vis[a*NC+b]=vis[b*NC+a]=1}}}
  map.vis=vis;
}
// breakable blocks currently standing, as rectangles for line-of-sight checks
function extraSpawns(){const sp=map.spawns;if(sp.length>=MAXP)return;const g=map.grid,seen=new Uint8Array(NC),q=sp.map(p=>cellOf(p.x,p.y));q.forEach(c=>seen[c]=1);
  while(q.length){const k=q.pop(),x=k%GW,y=(k/GW)|0;for(const [dx,dy] of DIRS.slice(0,4)){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const nk=ny*GW+nx;if(seen[nk]||g[nk]!==0)continue;seen[nk]=1;q.push(nk)}}
  const cand=[];for(let c=0;c<NC;c++){if(!seen[c]||g[c]!==0)continue;const x=c%GW,y=(c/GW)|0;let open=0;for(const [dx,dy] of DIRS){const n=(y+dy)*GW+x+dx;if(g[n]===0)open++}if(open>=6)cand.push(c)}
  if(!cand.length&&sp.length)cand.push(cellOf(sp[0].x,sp[0].y));
  while(sp.length<MAXP&&cand.length){let best=cand[0],bd=-1;for(const c of cand){const x=(c%GW)*CELL+25,y=((c/GW)|0)*CELL+25;let d=1e9;for(const p of sp)d=Math.min(d,Math.hypot(p.x-x,p.y-y));if(d>bd){bd=d;best=c}}
    sp.push({x:(best%GW)*CELL+25,y:((best/GW)|0)*CELL+25,extra:true})}
  if(map.teamLv)for(const p of sp)if(p.extra){let bd=1e9;for(const q of sp)if(!q.extra){const d=Math.hypot(p.x-q.x,p.y-q.y);if(d<bd){bd=d;p.tm=q.tm}}}}
function staticFree(x,y,r){const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL);
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){if(cx<0||cy<0||cx>=GW||cy>=GH)return false;const c=cy*GW+cx,v=map.grid0?map.grid0[c]:map.grid[c];
    if(v===T_WALL){if(circleRect(x,y,r,{x:cx*CELL,y:cy*CELL,w:CELL,h:CELL}))return false}else if(v===T_SHAPE&&polyHit(x,y,r,shapePts(map.shp[c],cx*CELL,cy*CELL)))return false}
  return true}
// half/slant cells: the open spot a tank can drive through (or none), and which neighbours it connects to
function shapeNav(){map.wp=new Map();map.edge=new Map();if(!map.nsh)return;const R=TUNE.radius-1;
  for(const q of map.shapes){const X=q.bb.x,Y=q.bb.y;let best=null,bd=1e9;
    for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const x=X+CELL*i/8,y=Y+CELL*j/8;if(!staticFree(x,y,R))continue;const d=Math.hypot(x-X-25,y-Y-25);if(d<bd){bd=d;best={x,y}}}
    if(best)map.wp.set(q.c,best)}}
function navPt(c){return map.wp&&map.wp.get(c)||{x:(c%GW)*CELL+25,y:((c/GW)|0)*CELL+25}}
function navEdge(a,b){const k=a<b?a*NC+b:b*NC+a;let v=map.edge.get(k);if(v!==undefined)return v;const p=navPt(a),q=navPt(b),R=TUNE.radius*.8;/* close to the real tank size: a gap the tank can't fit through isn't a route */v=true;
  const seg=(a,b)=>{for(let i=0;i<=8;i++){const t=i/8;if(!staticFree(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,R))return false}return true};
  v=seg(p,q);/* no straight line (e.g. a gap between two half blocks that's off the cell's middle): drive straight out of the gap first, then turn (an L) */
  if(!v)for(const m of [{x:q.x,y:p.y},{x:p.x,y:q.y}])if(seg(p,m)&&seg(m,q)){v=m;break}
  map.edge.set(k,v);return v}
function syncBlocks(){const b=[],r=[];for(let c=0;c<NC;c++){const v=map.grid[c];if(v===T_BLOCK){b.push(c);r.push(map.flo&&map.flo.size?flRect(c):{x:(c%GW)*CELL,y:((c/GW)|0)*CELL,w:CELL,h:CELL})}}map.blocks=b;map.brects=r}
const cellOf=(x,y)=>clamp((y/CELL)|0,0,GH-1)*GW+clamp((x/CELL)|0,0,GW-1);
// tanks can't enter walls, blocks or holes
function solidAt(cx,cy){return cx<0||cy<0||cx>=GW||cy>=GH||map.grid[cy*GW+cx]!==0}
// shells: -1 = free, -2 = wall (bounce), or the cell index of a breakable block they hit (holes don't stop shells)
function hitsShell(x,y,r){
  const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL);let res=-1;
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const out=cx<0||cy<0||cx>=GW||cy>=GH;const v=out?T_WALL:map.grid[cy*GW+cx];if(v===0||v===T_HOLE||v===T_SHAPE)continue;
    const nx=clamp(x,cx*CELL,cx*CELL+CELL),ny=clamp(y,cy*CELL,cy*CELL+CELL);if((x-nx)**2+(y-ny)**2<r*r){if(v===T_WALL)return -2;res=cy*GW+cx}}
  return res;
}
function hitsWall(x,y,r){
  const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL);
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){if(solidAt(cx,cy)){const nx=clamp(x,cx*CELL,cx*CELL+CELL),ny=clamp(y,cy*CELL,cy*CELL+CELL);if((x-nx)**2+(y-ny)**2<r*r)return true}}
  return false;
}

