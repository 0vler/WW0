// ================= collision =================
function circleRect(x,y,r,w){const cx=clamp(x,w.x,w.x+w.w),cy=clamp(y,w.y,w.y+w.h);const dx=x-cx,dy=y-cy;return dx*dx+dy*dy<r*r}
function pushRect(o,r,w){
    const cx=clamp(o.x,w.x,w.x+w.w),cy=clamp(o.y,w.y,w.y+w.h);let dx=o.x-cx,dy=o.y-cy;const d2=dx*dx+dy*dy;
    if(d2>=r*r)return;
    if(d2>1e-6){const d=Math.sqrt(d2);const p=r-d;dx/=d;dy/=d;o.x+=dx*p;o.y+=dy*p;const vn=o.vx*dx+o.vy*dy;if(vn<0){o.vx-=vn*dx;o.vy-=vn*dy}}
    else{const l=o.x-w.x,ri=w.x+w.w-o.x,t=o.y-w.y,b=w.y+w.h-o.y;const m=Math.min(l,ri,t,b);if(m===l)o.x=w.x-r;else if(m===ri)o.x=w.x+w.w+r;else if(m===t)o.y=w.y-r;else o.y=w.y+w.h+r}
}
let PUSH_AIR=false;/* true while pushing a plane: holes don't stop it */
const HOLE_CUT=12;// hole squares have slightly rounded corners, so you can slide round them
function pushRound(o,r,x0,y0){const k=HOLE_CUT,cx=clamp(o.x,x0+k,x0+CELL-k),cy=clamp(o.y,y0+k,y0+CELL-k);pushCircle(o,r,cx,cy,k)}
function pushCircle(o,r,hx,hy,R){let dx=o.x-hx,dy=o.y-hy;const d=Math.hypot(dx,dy),m=r+R;if(d>=m)return;if(d<1e-6){dx=1;dy=0}else{dx/=d;dy/=d}
  o.x=hx+dx*m;o.y=hy+dy*m;const vn=o.vx*dx+o.vy*dy;if(vn<0){o.vx-=vn*dx;o.vy-=vn*dy}}
function pushOut(o,r){
  for(const w of map.walls)pushRect(o,r,w);
  // blocks and holes, cell by cell
  const fl=map.flo&&map.flo.size?FL_MAX:0;/* floating blocks can sit a few pixels off their square */
  const x0=Math.floor((o.x-r-fl)/CELL),x1=Math.floor((o.x+r+fl)/CELL),y0=Math.floor((o.y-r-fl)/CELL),y1=Math.floor((o.y+r+fl)/CELL);
  for(let cy=Math.max(0,y0);cy<=Math.min(GH-1,y1);cy++)for(let cx=Math.max(0,x0);cx<=Math.min(GW-1,x1);cx++){const v=map.grid[cy*GW+cx];if(v===T_BLOCK){const c=cy*GW+cx;if(FL_PUSH){const vx=o.vx,vy=o.vy;pushRect(o,r,flRect(c));if(vx!==o.vx||vy!==o.vy)flKick(c,vx-o.vx,vy-o.vy)}else pushRect(o,r,fl?flRect(c):{x:cx*CELL,y:cy*CELL,w:CELL,h:CELL})}else if(v===T_HOLE){if(!PUSH_AIR)pushRound(o,r,cx*CELL,cy*CELL)}
    else if(v===T_SHAPE&&map.shh&&map.shh[cy*GW+cx]&&!PUSH_AIR)pushRound(o,r,cx*CELL,cy*CELL);/* half/slant wall over a hole: tanks can't go anywhere in that square */
    else if(v===T_SHAPE){const h=polyHit(o.x,o.y,r,shapePts(map.shp[cy*GW+cx],cx*CELL,cy*CELL));if(h){o.x+=h.nx*h.pen;o.y+=h.ny*h.pen;const vn=o.vx*h.nx+o.vy*h.ny;if(vn<0){o.vx-=vn*h.nx;o.vy-=vn*h.ny}}}}
}
function segRect(x1,y1,x2,y2,w,pad=0){
  const dx=x2-x1,dy=y2-y1;let t0=0,t1=1;
  const p=[-dx,dx,-dy,dy],q=[x1-(w.x-pad),(w.x+w.w+pad)-x1,y1-(w.y-pad),(w.y+w.h+pad)-y1];
  for(let i=0;i<4;i++){if(Math.abs(p[i])<1e-9){if(q[i]<0)return false}else{const r=q[i]/p[i];if(p[i]<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}
  return true;
}
function losWalls(x1,y1,x2,y2,pad=0){for(const w of map.walls)if(segRect(x1,y1,x2,y2,w,pad))return false;if(map.shapes)for(const q of map.shapes)if(segRect(x1,y1,x2,y2,q.bb,pad)&&segPoly(x1,y1,x2,y2,q.pts,pad))return false;return true}
function los(x1,y1,x2,y2,pad=0){if(!losWalls(x1,y1,x2,y2,pad))return false;for(const w of map.brects)if(segRect(x1,y1,x2,y2,w,pad))return false;return true}
// shell path prediction, shared by bot dodging and bank shots
function tracePath(x,y,vx,vy,b,maxB,T,dt=1/30){
  const pts=[];const sub=4,sd=dt/sub;let t=0;
  while(t<T){for(let k=0;k<sub;k++){const nx=x+vx*sd;let h=hitsShell(nx,y,TUNE.shellR);if(h>=0){if(map.bf[h]&B_CORK)return pts;h=-2}if(h===-2){vx=-vx;b++}else x=nx;const ny=y+vy*sd;h=hitsShell(x,ny,TUNE.shellR);if(h>=0){if(map.bf[h]&B_CORK)return pts;h=-2}if(h===-2){vy=-vy;b++}else y=ny;if(map.nsh){const o={x,y,vx,vy};if(shapeBounce(o,TUNE.shellR))b++;x=o.x;y=o.y;vx=o.vx;vy=o.vy}if(b>maxB)return pts}t+=dt;pts.push({x,y,t,b})}
  return pts;
}

