// ---- touch controls drawing ----
// while the game is paused, aim markers stay where they were (moving the stick or finger does nothing until you resume)
const isPausedNow=()=>state==='paused'||state==='resuming'||(state==='net'&&NET.prev&&'zu'.includes(NET.prev.st));
function frozenAim(t,a){if(isPausedNow())return t._fa!==undefined?t._fa:a;t._fa=a;return a}
function drawTouchPtr(g,t,aa){const a=frozenAim(t,aa!=null?aa:NET.mode==='guest'&&NET.myAim!=null?NET.myAim:vk(t).gate&&t.aimWant!=null?t.aimWant:t.tur),d=100,x=t.x+Math.cos(a)*d,y=t.y+Math.sin(a)*d;
  g.save();g.translate(x,y);g.lineCap='round';for(const [w,c] of [[5,'rgba(0,0,0,.45)'],[2.2,t.col.l]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,8,0,7);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(dx*12,dy*12);g.lineTo(dx*16,dy*16)}g.stroke()}
  g.fillStyle=t.col.l;g.beginPath();g.arc(0,0,1.8,0,7);g.fill();g.restore()}
const AIM_GUIDE=false;// kept for a future power-up: shows where your shot will bounce
function drawAimGuide(t){// while the aim stick is held: where the shot will go (first bounce included)
  const G=touchGeo(),v=stick(TS.R,G.A,G.R);if(!v||!t||!t.alive)return;const ok=v.m>=.3;
  const a=ok?Math.atan2(v.y,v.x):t.tur,ca=Math.cos(a),sa=Math.sin(a);
  const pts=tracePath(t.x+ca*34,t.y+sa*34,ca*TUNE.shellSpeed,sa*TUNE.shellSpeed,0,TUNE.bounces,.9,1/60);
  ctx.save();ctx.strokeStyle=t.col.c;ctx.globalAlpha=ok?.55:.18;ctx.lineWidth=3;ctx.setLineDash([10,9]);ctx.beginPath();ctx.moveTo(t.x+ca*34,t.y+sa*34);for(const p of pts)ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore()}
function drawDpad(g,G,col){const D=G.D,d=dpad(TS.L,G),r=D.r;
  g.globalAlpha=TS.L?1:.8;g.fillStyle='rgba(10,12,8,.42)';g.beginPath();g.arc(D.x,D.y,r,0,7);g.fill();
  g.lineWidth=2;g.strokeStyle=TS.L?col.c:'rgba(255,255,255,.2)';g.stroke();
  // faint dividers between the four arrows
  g.strokeStyle='rgba(255,255,255,.08)';g.beginPath();for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2;g.moveTo(D.x+Math.cos(a)*r*.22,D.y+Math.sin(a)*r*.22);g.lineTo(D.x+Math.cos(a)*r*.96,D.y+Math.sin(a)*r*.96)}g.stroke();
  const arrow=(cx,cy,on,ghost)=>{const a0=Math.atan2(cy,cx),diag=cx&&cy;
    if(on){g.fillStyle=col.c;g.globalAlpha=.55;g.beginPath();g.moveTo(D.x,D.y);g.arc(D.x,D.y,r-3,a0-(diag?Math.PI/8:Math.PI/4),a0+(diag?Math.PI/8:Math.PI/4));g.closePath();g.fill()}
    g.globalAlpha=ghost?.6:1;const dist=r*(diag?.66:.62),x=D.x+Math.cos(a0)*dist,y=D.y+Math.sin(a0)*dist,a=r*(diag?.16:.21);
    g.save();g.translate(x,y);g.rotate(a0);g.fillStyle=on?'#fff6dc':'rgba(239,233,214,.9)';g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=2;g.lineJoin='round';
    g.beginPath();g.moveTo(a*1.1,0);g.lineTo(-a*.55,-a*.8);g.lineTo(-a*.55,a*.8);g.closePath();g.stroke();g.fill();g.restore();g.globalAlpha=1};
  const act=(cx,cy)=>!!d&&d.mx===cx&&d.my===cy;
  for(const [cx,cy] of [[0,-1],[0,1],[-1,0],[1,0]])arrow(cx,cy,act(cx,cy));
  if(d&&d.fb)for(const cx of [-1,1])arrow(cx,d.fb,act(cx,d.fb),!act(cx,d.fb));
  g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(D.x,D.y,r*.13,0,7);g.fill();
  g.font=`700 ${Math.round(clamp(G.R*.24,10,13))}px "Chakra Petch",sans-serif`;g.textAlign='center';g.fillStyle='rgba(239,233,214,.7)';if(innerHeight>480)g.fillText('DRIVE',D.x,D.y-r-10)}
function drawSticks(col,tank){
  const g=ctx,G=floatG(touchGeo()),R=G.R;
  const base=(s,b,label)=>{const v=stick(s,b,R);
    g.globalAlpha=s?1:.7;
    g.fillStyle='rgba(10,12,8,.38)';g.beginPath();g.arc(b.x,b.y,R+10,0,7);g.fill();
    g.lineWidth=2;g.strokeStyle=s?col.c:'rgba(255,255,255,.18)';g.stroke();
    g.setLineDash([3,6]);g.strokeStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(b.x,b.y,R*.8,0,7);g.stroke();g.setLineDash([]);
    const kr=R*.46,kx=b.x+(v?v.x*R*.8:0),ky=b.y+(v?v.y*R*.8:0);
    g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(kx+2,ky+4,kr,0,7);g.fill();
    const gr=g.createRadialGradient(kx-kr*.3,ky-kr*.35,2,kx,ky,kr);gr.addColorStop(0,col.l);gr.addColorStop(1,col.d);g.fillStyle=gr;g.beginPath();g.arc(kx,ky,kr,0,7);g.fill();
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=2;g.stroke();
    g.font=`700 ${Math.round(clamp(R*.24,10,13))}px "Chakra Petch",sans-serif`;g.textAlign='center';g.fillStyle='rgba(239,233,214,.7)';if(innerHeight>480||label==='DRIVE')g.fillText(label,b.x,b.y-R-16);
    g.globalAlpha=1};
  if(aimOn())base(TS.L,G.L,'DRIVE');else drawDpad(g,G,col);if(G.A&&!TTAP)base(TS.R,G.A,'AIM');
  if(G.A&&TTAP){const s=TS.R&&TS.R.tap?TS.R:TS.tf;if(s){g.strokeStyle=col.c;g.lineWidth=3;g.globalAlpha=.85;g.beginPath();g.arc(s.x,s.y,22,0,7);g.stroke();g.beginPath();g.moveTo(s.x-30,s.y);g.lineTo(s.x-12,s.y);g.moveTo(s.x+12,s.y);g.lineTo(s.x+30,s.y);g.moveTo(s.x,s.y-30);g.lineTo(s.x,s.y-12);g.moveTo(s.x,s.y+12);g.lineTo(s.x,s.y+30);g.stroke();g.globalAlpha=1}
    else if(innerHeight>480){g.font=`700 ${Math.round(clamp(R*.24,10,13))}px "Chakra Petch",sans-serif`;g.textAlign='center';g.fillStyle='rgba(239,233,214,.55)';g.fillText('TAP TO AIM',G.A.x,G.A.y)}}
  // fire button: a shell icon, with the reload shown around the rim
  const F0=G.F,down=!!TS.F,cd=tank&&tank.cd>0?clamp(tank.cd/TUNE.cooldown,0,1):0;const fv0=fireStick(G),fv=fv0&&fv0.m>.45?fv0:null;
  if(down){g.globalAlpha=.6;g.fillStyle='rgba(10,12,8,.38)';g.beginPath();g.arc(F0.x,F0.y,F0.r*1.5+6,0,7);g.fill();g.strokeStyle=col.c;g.lineWidth=2;g.stroke();g.globalAlpha=1}
  const F={x:F0.x+(fv&&aimOn()?fv.x*F0.r*1.2:0),y:F0.y+(fv&&aimOn()?fv.y*F0.r*1.2:0),r:F0.r};
  g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(F.x+2,F.y+(down?2:5),F.r,0,7);g.fill();
  const fy=F.y+(down?2:0);const gr=g.createRadialGradient(F.x-F.r*.3,fy-F.r*.4,2,F.x,fy,F.r);gr.addColorStop(0,down?col.c:col.l);gr.addColorStop(1,col.d);
  g.fillStyle=gr;g.beginPath();g.arc(F.x,fy,F.r,0,7);g.fill();g.lineWidth=2;g.strokeStyle='rgba(0,0,0,.5)';g.stroke();
  if(cd>0){g.lineWidth=4;g.strokeStyle='rgba(10,12,8,.75)';g.beginPath();g.arc(F.x,fy,F.r+5,-Math.PI/2,-Math.PI/2+cd*Math.PI*2);g.stroke()}
  g.save();g.translate(F.x,fy);g.rotate(-Math.PI/4);const u=F.r/26;g.fillStyle='rgba(20,16,8,.8)';
  g.beginPath();g.moveTo(-11*u,-5*u);g.lineTo(5*u,-5*u);g.quadraticCurveTo(13*u,-5*u,15*u,0);g.quadraticCurveTo(13*u,5*u,5*u,5*u);g.lineTo(-11*u,5*u);g.closePath();g.fill();
  g.fillRect(-15*u,-5*u,3*u,10*u);g.restore();
  g.font=`700 ${Math.round(clamp(R*.24,10,13))}px "Chakra Petch",sans-serif`;g.textAlign='center';g.fillStyle='rgba(239,233,214,.7)';if(innerHeight>480)g.fillText(aimOn()?'FIRE · DRAG TO AIM':'FIRE',F0.x,F0.y-F0.r*(down?1.5:1)-10);
}

