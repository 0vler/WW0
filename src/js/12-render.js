// ================= render =================
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function drawTank(g,t){if(t.away&&t.alive){const a=g.globalAlpha,f=g.filter;g.globalAlpha=a*.42;g.filter='grayscale(1)';vk(t).draw(g,t);g.globalAlpha=a;g.filter=f||'none'}else vk(t).draw(g,t)}
/* a friend whose connection dropped: grey tank with a Reconnecting label until they are back */
function drawRecon(g,t){if(!t.away||!t.alive)return;const n=(performance.now()/400|0)%4;g.save();g.font='700 18px "Chakra Petch",sans-serif';g.textAlign='center';const s='Reconnecting'+'.'.repeat(n);const w=g.measureText('Reconnecting...').width+14;g.fillStyle='rgba(0,0,0,.6)';rr(g,t.x-w/2,t.y+30,w,26,8);g.fill();g.fillStyle='#ffcf6a';g.textAlign='left';g.fillText(s,t.x-w/2+7,t.y+49);g.restore()}
/* chat bubble above the tank of whoever wrote it */
const BUB={};
function drawBubble(g,t){const b=BUB[t.slot];if(!b||!t.alive)return;const age=(performance.now()-b.t)/1000;if(age>5){delete BUB[t.slot];return}
  const a=clamp(Math.min(age/.15,(5-age)/.5),0,1);g.save();g.globalAlpha=a;g.font='600 20px "Chakra Petch",sans-serif';g.textAlign='center';const txt=b.s.length>34?b.s.slice(0,33)+'…':b.s;const w=Math.min(420,g.measureText(txt).width+24),x=clamp(t.x,w/2+4,W-w/2-4),y=t.y-80-(1-a)*6;
  g.fillStyle='rgba(250,250,240,.95)';rr(g,x-w/2,y-19,w,33,11);g.fill();g.beginPath();g.moveTo(t.x-8,y+13);g.lineTo(t.x+8,y+13);g.lineTo(t.x,y+22);g.closePath();g.fill();
  g.fillStyle=t.col.c;rr(g,x-w/2+6,y-11,4,17,2);g.fill();g.fillStyle='#1a1c16';g.fillText(txt,x+3,y+4);g.restore()}
function drawTankBody(g,t){
  if(t.bob&&t.alive)return drawBob(g,t);
  const C=t.col;
  g.save();g.translate(t.x,t.y);
  if(!t.alive){g.rotate(t.ang);g.fillStyle='rgba(0,0,0,.35)';rr(g,-22+4,-19+6,44,38,7);g.fill();g.fillStyle='#24231f';rr(g,-22,-19,44,38,7);g.fill();g.fillStyle='#34322b';rr(g,-16,-12,32,24,5);g.fill();g.rotate(t.tur-t.ang+.4);g.fillStyle='#1c1b18';g.fillRect(4,-3,20,6);g.beginPath();g.arc(0,0,9,0,7);g.fillStyle='#2b2a25';g.fill();g.restore();return}
  if(t.hurtV>0)g.translate(rnd(-1,1)*t.hurtV*3,rnd(-1,1)*t.hurtV*3);
  g.save();g.rotate(t.ang);g.fillStyle='rgba(0,0,0,.4)';rr(g,-23+5,-20+7,46,40,9);g.fill();g.restore();
  g.save();g.rotate(t.ang);
  for(const side of [-1,1]){
    const y0=side<0?-20:11;
    g.fillStyle='#1d1e1a';rr(g,-24,y0,48,9,3.5);g.fill();
    g.save();rr(g,-24,y0,48,9,3.5);g.clip();g.fillStyle='#3a3b34';const off=t.tread%6;for(let x=-30+off;x<26;x+=6)g.fillRect(x,y0+1,2.6,7);g.restore();
  }
  const hg=g.createLinearGradient(-18,-14,14,16);hg.addColorStop(0,C.l);hg.addColorStop(.45,C.c);hg.addColorStop(1,C.d);
  g.fillStyle=hg;rr(g,-21,-13,42,26,6);g.fill();
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.5;g.stroke();
  g.fillStyle='rgba(255,255,255,.18)';rr(g,12,-10,7,20,3);g.fill();
  g.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<4;i++)g.fillRect(-18+i*3.6,-8,2,16);
  g.restore();
  g.rotate(t.tur);
  const rc=t.recoil*t.recoil*7;
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(2-rc+3,-3.5+5,30,7);
  g.fillStyle='#2b2c27';g.fillRect(4-rc,-3.8,29,7.6);g.fillStyle='#4a4b43';g.fillRect(4-rc,-3.8,29,2.4);
  g.fillStyle='#1b1c18';g.fillRect(29-rc,-4.8,6,9.6);
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(3,5,12.5,0,7);g.fill();
  const tg=g.createRadialGradient(-4,-4,2,0,0,13);tg.addColorStop(0,C.l);tg.addColorStop(1,C.c);
  g.fillStyle=tg;g.beginPath();g.arc(-rc*.3,0,12,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1.5;g.stroke();
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(-4-rc*.3,0,4,0,7);g.fill();
  g.restore();
  if(t.flash>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=t.flash;g.drawImage(SPR.glow,t.x-40,t.y-40,80,80);g.globalAlpha=t.flash*.6;g.drawImage(SPR.glow,t.x-40,t.y-40,80,80);g.restore()}
}
// boats: a pointed hull in the player's color, small cabin at the stern, a long slow gun on a low turret
function boatHull(g,o){g.beginPath();g.moveTo(31+o,0);g.quadraticCurveTo(24+o,-14,4+o,-14);g.lineTo(-23+o,-13);g.quadraticCurveTo(-28+o,-13,-28+o,-8);g.lineTo(-28+o,8);g.quadraticCurveTo(-28+o,13,-23+o,13);g.lineTo(4+o,14);g.quadraticCurveTo(24+o,14,31+o,0);g.closePath()}
function drawBoatBody(g,t){const C=t.col;
  g.save();g.translate(t.x,t.y);
  if(!t.alive){// blown up, then it slowly sinks: darkens, shrinks a little, tilts and fades away with bubbles
    const now=performance.now();if(!t.sinkT)t.sinkT=now;const k=Math.min(1,(now-t.sinkT)/4200);if(k>=1){g.restore();return}
    g.rotate(t.ang+k*.35);const sc=1-k*.22;g.scale(sc,sc*(1-k*.15));g.globalAlpha=.7*(1-k)*(1-k*.3);
    g.fillStyle='#1c2a2e';boatHull(g,0);g.fill();g.fillStyle='#2a3336';rr(g,-20,-7,12,14,3);g.fill();g.fillStyle=t.col.d;g.globalAlpha*=.5;boatHull(g,0);g.fill();
    g.globalAlpha=.45*(1-k);g.strokeStyle='#dff8fc';g.lineWidth=1.2;for(let i=0;i<5;i++){const ph=(now/700+i*.37)%1,bx=-22+((i*37)%44),by=((i*23)%20)-10-ph*6;g.beginPath();g.arc(bx,by,1.5+ph*2.5,0,7);g.stroke()}
    g.restore();return}
  t.sinkT=0;
  if(t.hurtV>0)g.translate(rnd(-1,1)*t.hurtV*3,rnd(-1,1)*t.hurtV*3);
  const rock=Math.sin(SIMT*2.3+t.slot*1.7)*.03;// a gentle roll on the water
  g.save();g.rotate(t.ang+rock);
  g.save();g.translate(4,6);g.fillStyle='rgba(0,20,30,.35)';boatHull(g,0);g.fill();g.restore();
  const fw=t.vx*Math.cos(t.ang)+t.vy*Math.sin(t.ang),fo=Math.min(1,fw/TUNE.speed);// only going forward: two thin curls of spray peel off the bow

  const hg=g.createLinearGradient(0,-14,0,14);hg.addColorStop(0,C.l);hg.addColorStop(.5,C.c);hg.addColorStop(1,C.d);
  g.fillStyle=hg;boatHull(g,0);g.fill();g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.6;g.stroke();
  g.fillStyle='rgba(255,255,255,.14)';g.beginPath();g.moveTo(25,0);g.quadraticCurveTo(19,-9,4,-9);g.lineTo(-18,-8.5);g.lineTo(-18,8.5);g.lineTo(4,9);g.quadraticCurveTo(19,9,25,0);g.fill();
  g.fillStyle='rgba(0,0,0,.28)';for(let i=0;i<3;i++)g.fillRect(-4+i*7,-6,1.6,12);
  g.fillStyle=C.d;rr(g,-25,-8,11,16,3);g.fill();g.fillStyle='rgba(180,230,255,.5)';g.fillRect(-16,-6,2,12);
  g.restore();
  g.rotate(t.tur);
  const rc=t.recoil*t.recoil*7;
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(3-rc+3,-2.8+5,34,5.6);
  g.fillStyle='#2b2c27';g.fillRect(4-rc,-3,34,6);g.fillStyle='#4a4b43';g.fillRect(4-rc,-3,34,1.8);
  g.fillStyle='#1b1c18';g.fillRect(35-rc,-4,5,8);
  const tg=g.createRadialGradient(-3,-3,1,0,0,10);tg.addColorStop(0,C.l);tg.addColorStop(1,C.c);
  g.fillStyle=tg;g.beginPath();g.arc(-rc*.3,0,9.5,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.4;g.stroke();
  g.restore();
  if(t.flash>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=t.flash;g.drawImage(SPR.glow,t.x-40,t.y-40,80,80);g.restore()}
}
// Bob: a black tank with glowing red seams
function drawBob(g,t){g.save();g.translate(t.x,t.y);if(t.hurtV>0)g.translate(rnd(-1,1)*t.hurtV*3,rnd(-1,1)*t.hurtV*3);const pul=.65+.35*Math.sin(SIMT*3.2);
  g.save();g.rotate(t.ang);g.fillStyle='rgba(0,0,0,.5)';rr(g,-23+5,-20+7,46,40,9);g.fill();
  for(const side of [-1,1]){const y0=side<0?-20:11;g.fillStyle='#0c0c0e';rr(g,-24,y0,48,9,3.5);g.fill();g.save();rr(g,-24,y0,48,9,3.5);g.clip();g.fillStyle='#2a1012';const off=t.tread%6;for(let x=-30+off;x<26;x+=6)g.fillRect(x,y0+1,2.6,7);g.restore()}
  const hg=g.createLinearGradient(-18,-14,14,16);hg.addColorStop(0,'#3a3a40');hg.addColorStop(.5,'#16161a');hg.addColorStop(1,'#060607');g.fillStyle=hg;rr(g,-21,-13,42,26,6);g.fill();
  g.shadowColor='#ff2a1a';g.shadowBlur=8*pul;g.strokeStyle=`rgba(255,59,48,${.55+.45*pul})`;g.lineWidth=1.4;rr(g,-19,-11,38,22,5);g.stroke();g.beginPath();g.moveTo(-19,0);g.lineTo(-8,0);g.moveTo(8,0);g.lineTo(19,0);g.stroke();g.shadowBlur=0;
  g.fillStyle=`rgba(255,80,70,${.5+.4*pul})`;g.font='bold 7px sans-serif';g.textAlign='center';g.textBaseline='middle';g.save();g.rotate(Math.PI/2);g.fillText('BOB',0,14);g.restore();
  g.restore();g.rotate(t.tur);const rc=t.recoil*t.recoil*7;
  g.fillStyle='#0a0a0c';g.fillRect(4-rc,-3.8,29,7.6);g.fillStyle='#2a2a30';g.fillRect(4-rc,-3.8,29,2);g.fillStyle='#ff3b30';g.globalAlpha=pul;g.fillRect(30-rc,-4.8,3,9.6);g.globalAlpha=1;
  const tg=g.createRadialGradient(-4,-4,2,0,0,13);tg.addColorStop(0,'#44444c');tg.addColorStop(1,'#0b0b0d');g.fillStyle=tg;g.beginPath();g.arc(-rc*.3,0,12,0,7);g.fill();
  g.shadowColor='#ff2a1a';g.shadowBlur=10*pul;g.strokeStyle='#ff3b30';g.lineWidth=1.6;g.stroke();g.shadowBlur=0;
  g.fillStyle=`rgba(255,59,48,${.7+.3*pul})`;g.beginPath();g.arc(-rc*.3+3,0,2.6,0,7);g.fill();
  g.restore();if(t.flash>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=t.flash;g.drawImage(BOB_COL.glow,t.x-40,t.y-40,80,80);g.restore()}}
function tagOf(t){return t.bot?t.label:pname(t.slot)}
function drawSpawn(g,t){// a beam of light drops the tank in, and a ring closes on it
  const p=clamp(t.spawnT/1.1,0,1),e=1-Math.pow(1-p,3),a=1-p;
  const bw=46*(1-e*.7),top=t.y-320*(1-e*.4);
  const gr=g.createLinearGradient(0,top,0,t.y);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,t.col.c);
  g.globalAlpha=a*.55;g.fillStyle=gr;g.fillRect(t.x-bw/2,top,bw,t.y-top);
  g.globalAlpha=a*.9;g.strokeStyle=t.col.l;g.lineWidth=3+5*a;g.beginPath();g.arc(t.x,t.y,26+120*(1-e),0,7);g.stroke();
  g.globalAlpha=a*.7;g.drawImage(t.col.glow,t.x-60,t.y-60,120,120);g.globalAlpha=1}
const BADGE_T=3.6;
function badgeOf(t){const d=descOf(t);const on=/^Online/.test(d);const c=d.replace(/^Online( · )?/,'');
  const ic=/^(Easy|Normal|Hard|Insane|Brutal)/.test(c)?'🤖':/Gamepad/.test(c)?'🎮':/mouse/.test(c)?'🖱':/keys/.test(c)?'⌨':/Touch/.test(c)?'👆':'';
  return (on?'🌐 ':'')+(ic?ic+' ':'')+(/^(Easy|Normal|Hard|Insane|Brutal)/.test(c)?'AI '+c:c||'Online')}
const isMine=t=>NET.mode==='guest'?t.slot===NET.mySlot:!!(t.human&&t.ctrl!=='Online');
/* the first 2 seconds of every round: a bouncing arrow over your own tank */
function drawYou(g,t){if(!t.alive||!isMine(t)||!(t.spawnT<2.6))return;const a=clamp((2.6-t.spawnT)/.4,0,1)*clamp((t.spawnT-.2)/.3,0,1);if(a<=0)return;
  const mine=tanks.filter(isMine).length,txt=mine>1?pname(t.slot):'You',bob=Math.sin(performance.now()/130)*4,below=t.y<170,y=below?t.y+78+bob:t.y-104+bob;
  g.save();g.globalAlpha=a;g.font='800 15px "Chakra Petch",sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(txt).width+18;
  g.fillStyle=t.col.c;rr(g,t.x-w/2,y-12,w,24,12);g.fill();g.beginPath();if(below){g.moveTo(t.x-7,y-12);g.lineTo(t.x+7,y-12);g.lineTo(t.x,y-21)}else{g.moveTo(t.x-7,y+12);g.lineTo(t.x+7,y+12);g.lineTo(t.x,y+21)}g.closePath();g.fill();
  g.fillStyle='#111';g.fillText(txt,t.x,y+1);g.restore()}
/* a thin bar under your own tank while the gun reloads */
function reloadFrac(t){if(NET.mode==='guest'){const k=puOf(t),T=TUNE.cooldown*1000*(vk(t).reload||1)*(k==='rapid'?.5:1)*((rldN(NET.prev&&NET.prev.vm===1?'boats':'tanks')[NET.hostRl|0]||{v:1}).v);return clamp((performance.now()-(NET.shotT||0))/T,0,1)}
  return t.cdM>0?clamp(1-t.cd/t.cdM,0,1):1}
function drawReload(g,t){if(!t.alive||!isMine(t)||isAir(t))return;const f=reloadFrac(t),now=performance.now();
  if(f<1)t.rlDone=0;else if(!t.rlDone)t.rlDone=now;const a=f<1?1:1-clamp((now-t.rlDone-350)/300,0,1);if(a<=0)return;
  const n=maxHp(),w=n>3?9:12,tot=n*w+(n-1)*3,y=t.y-38+10;/* right under the health pips */
  g.save();g.globalAlpha=a;g.fillStyle='rgba(0,0,0,.55)';rr(g,t.x-tot/2-4,y,tot+8,5,2.5);g.fill();g.fillStyle=f<1?'rgba(255,255,255,.75)':t.col.c;rr(g,t.x-tot/2,y+1.25,tot*f,2.5,1.25);g.fill();g.restore()}
function drawBadge(g,t){if(!t.alive||t.spawnT>BADGE_T)return;const a=clamp((BADGE_T-t.spawnT)/.4,0,1)*clamp(t.spawnT/.3,0,1);
  const txt=badgeOf(t);g.save();g.globalAlpha=a;g.font='700 13px "Chakra Petch",sans-serif';const w=g.measureText(txt).width+16,below=t.y<150,y=below?t.y+46:t.y-72;
  g.fillStyle='rgba(10,12,8,.82)';rr(g,t.x-w/2,y-11,w,22,11);g.fill();g.strokeStyle=t.col.c;g.lineWidth=1.5;g.stroke();
  g.fillStyle=t.col.l;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,t.x,y+1);
  g.beginPath();if(below){g.moveTo(t.x-5,y-11);g.lineTo(t.x+5,y-11);g.lineTo(t.x,y-17)}else{g.moveTo(t.x-5,y+11);g.lineTo(t.x+5,y+11);g.lineTo(t.x,y+17)}g.closePath();g.fillStyle=t.col.c;g.fill();g.restore()}
const TAG_MAXW=5*9+4*3+8;// a name is never wider than the biggest health bar
const fitCache=new Map();
function fitText(g,str,w){str=String(str||'');const k=str+'|'+w;let r=fitCache.get(k);if(r!=null)return r;r=str;
  if(g.measureText(r).width>w){while(r.length>1&&g.measureText(r+'…').width>w)r=r.slice(0,-1);r+='…'}
  if(fitCache.size>200)fitCache.clear();fitCache.set(k,r);return r}
// a real tank shell seen from above: brass casing, painted band in the shooter's color, pointed nose
function drawShell(g,s){const C=s.owner.col,r=s.r||5,a=Math.atan2(s.vy||0,s.vx||1),L=r*3.2,h=r*.95;
  g.save();g.translate(s.x,s.y);g.rotate(a);
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(2,4,L*.55,h,0,0,7);g.fill();
  const boom=s.k==='boom';
  const body=g.createLinearGradient(0,-h,0,h);body.addColorStop(0,boom?'#ff9a7a':'#fff1c2');body.addColorStop(.45,boom?'#d8322a':'#d9a640');body.addColorStop(1,boom?'#5a120c':'#6e4a14');
  g.fillStyle=body;g.beginPath();g.moveTo(-L*.5,-h);g.lineTo(L*.12,-h);g.quadraticCurveTo(L*.42,-h*.9,L*.55,0);g.quadraticCurveTo(L*.42,h*.9,L*.12,h);g.lineTo(-L*.5,h);g.closePath();g.fill();
  g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=1;g.stroke();
  g.fillStyle=boom?'#1a1a16':C.c;g.fillRect(-L*.22,-h,L*.18,h*2);// color band
  g.fillStyle='rgba(0,0,0,.45)';g.fillRect(-L*.5,-h,L*.08,h*2);// base rim
  g.fillStyle='rgba(255,255,255,.55)';g.fillRect(-L*.4,-h*.62,L*.6,h*.28);// shine
  if(boom&&(performance.now()/120|0)%2){g.fillStyle='#ffe066';g.beginPath();g.arc(L*.3,0,r*.3,0,7);g.fill()}
  g.restore()}
// power up icons, drawn with shapes so they look the same everywhere
function drawPuIcon(g,k,x,y,r,bare){const D=k==='mystery'?MYS:PU[k];if(!D)return;g.save();g.translate(x,y);
  if(!bare){g.fillStyle='rgba(12,14,10,.85)';g.beginPath();g.arc(0,0,r,0,7);g.fill();g.lineWidth=r*.16;g.strokeStyle=D.c;g.stroke()}
  const u=r/10;g.fillStyle=D.c;g.strokeStyle=D.c;g.lineWidth=u*1.8;g.lineCap='round';g.lineJoin='round';
  const P=(pts,fill)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0]*u,p[1]*u):g.moveTo(p[0]*u,p[1]*u));if(fill){g.closePath();g.fill()}else g.stroke()};
  if(k==='speed'){P([[-6,-5],[-1,0],[-6,5]]);P([[0,-5],[5,0],[0,5]])}
  else if(k==='big'){g.beginPath();g.ellipse(0,0,6.5*u,4.2*u,0,0,7);g.fill();g.fillStyle='#14170f';g.fillRect(-4*u,-4.2*u,1.6*u,8.4*u)}
  else if(k==='rapid'){for(const y of [-4,0,4]){g.beginPath();g.ellipse(1*u,y*u,4*u,1.4*u,0,0,7);g.fill()}}
  else if(k==='repair'){g.fillRect(-1.8*u,-6*u,3.6*u,12*u);g.fillRect(-6*u,-1.8*u,12*u,3.6*u)}
  else if(k==='boom'){g.beginPath();g.arc(-1*u,1.5*u,5*u,0,7);g.fill();P([[2.5,-2.5],[5,-5.5]]);g.fillStyle='#ffe066';g.beginPath();g.arc(5.6*u,-6*u,1.6*u,0,7);g.fill()}
  else if(k==='laser'){g.setLineDash([2.2*u,2*u]);P([[-6,5],[1,-4],[6,1]]);g.setLineDash([]);g.beginPath();g.arc(-6*u,5*u,1.8*u,0,7);g.fill()}
  else if(k==='shield'){P([[0,-6.5],[5.5,-4],[5,1.5],[0,6.5],[-5,1.5],[-5.5,-4]],true)}
  else if(k==='triple'){P([[-6,0],[6,0]]);P([[-6,0],[5,-5]]);P([[-6,0],[5,5]])}
  else if(k==='mine'){g.beginPath();g.arc(0,1*u,4.6*u,0,7);g.fill();for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/2;g.beginPath();g.moveTo(Math.cos(a)*4*u,1*u+Math.sin(a)*4*u);g.lineTo(Math.cos(a)*6.6*u,1*u+Math.sin(a)*6.6*u);g.stroke()}g.fillStyle='#14170f';g.beginPath();g.arc(0,1*u,1.6*u,0,7);g.fill()}
  else if(k==='dizzy'){g.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*3.6,rr=(1+i/40*5.6)*u;i?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.stroke()}
  else if(k==='mystery'){g.font=`700 ${13*u}px "Chakra Petch",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('?',0,u*.8)}
  g.restore()}
const PU_IMG={};function puImg(k){if(PU_IMG[k])return PU_IMG[k];const c=document.createElement('canvas');c.width=c.height=48;drawPuIcon(c.getContext('2d'),k,24,24,22);return PU_IMG[k]=c.toDataURL()}
function drawPickups(g){const now=performance.now()/1000;
  for(const p of pickups){const mys=p.k==='mystery'||(cfg&&cfg.mys&&NET.mode!=='guest'),D=mys?MYS:PU[p.k];if(!D)continue;const pop=clamp(p.age/.35,0,1),e=1-Math.pow(1-pop,3);
    if(p.age>18&&(now*8|0)%2)continue;// blinks before it goes away
    const bob=Math.sin(now*3+p.id)*2.5,r=15*e;
    g.globalCompositeOperation='lighter';g.globalAlpha=.35+.15*Math.sin(now*4+p.id);g.drawImage(SPR.glow,p.x-34,p.y-34+bob,68,68);g.globalCompositeOperation='source-over';
    g.globalAlpha=.3;g.fillStyle='#000';g.beginPath();g.ellipse(p.x+3,p.y+7,r,r*.6,0,0,7);g.fill();g.globalAlpha=1;
    g.save();g.translate(p.x,p.y+bob);g.rotate(Math.sin(now*1.5+p.id)*.12);drawPuIcon(g,mys?'mystery':p.k,0,0,r);g.restore();
    g.strokeStyle=D.c;g.globalAlpha=.6*(1-((now*.8+p.id*.3)%1));g.lineWidth=2;g.beginPath();g.arc(p.x,p.y+bob,r+4+10*((now*.8+p.id*.3)%1),0,7);g.stroke();g.globalAlpha=1}}
// aim laser: the shot's path with its bounces, in the tank's color
function drawLasers(g){for(const t of tanks){if(!t.alive||puOf(t)!=='laser')continue;const ca=Math.cos(t.tur),sa=Math.sin(t.tur);
  const pts=tracePath(t.x+ca*34,t.y+sa*34,ca*TUNE.shellSpeed,sa*TUNE.shellSpeed,0,TUNE.bounces,1.3,1/60);
  g.save();g.globalAlpha=.6;g.strokeStyle=t.col.l;g.lineWidth=2.5;g.setLineDash([12,8]);g.lineDashOffset=-performance.now()/30;g.beginPath();g.moveTo(t.x+ca*34,t.y+sa*34);for(const p of pts)g.lineTo(p.x,p.y);g.stroke();
  const e=pts[pts.length-1];if(e){g.setLineDash([]);g.globalAlpha=.8;g.fillStyle=t.col.l;g.beginPath();g.arc(e.x,e.y,4,0,7);g.fill()}g.restore()}}
function drawShieldFx(g,t){if(!t.alive||puOf(t)!=='shield')return;const now=performance.now()/1000,f=t.pu.t!=null?clamp(t.pu.t/t.pu.T,0,1):1,blink=f<.25&&(now*8|0)%2;if(blink)return;
  g.save();g.globalAlpha=.16;g.fillStyle=PU.shield.c;g.beginPath();g.arc(t.x,t.y,33,0,7);g.fill();g.globalAlpha=.75;g.strokeStyle=PU.shield.c;g.lineWidth=2.5;g.stroke();
  g.globalAlpha=.5;g.lineWidth=2;g.beginPath();g.arc(t.x,t.y,33,now*2,now*2+1.2);g.stroke();g.beginPath();g.arc(t.x,t.y,33,now*2+Math.PI,now*2+Math.PI+1.2);g.stroke();g.restore()}
function drawTags(g,t){// health and name, drawn above the walls so they never hide
  if(!t.alive)return;const C=t.col;
  g.save();g.translate(t.x,t.y-38);
  const PK=isAir(t)&&maxHp()>1?PLANE.hpK:1,n=maxHp()/PK,w=n>3?9:12,gap=3,tot=n*w+(n-1)*gap;/* planes: each pip holds 4 bullets and empties a quarter at a time */
  g.fillStyle='rgba(0,0,0,.55)';rr(g,-tot/2-4,-4,tot+8,12,5);g.fill();
  for(let i=0;i<n;i++){g.fillStyle='rgba(255,255,255,.12)';rr(g,-tot/2+i*(w+gap),-1,w,6,2);g.fill();const f=clamp(t.hp/PK-i,0,1);if(f>0){g.fillStyle=C.c;rr(g,-tot/2+i*(w+gap),-1,w*f,6,2);g.fill()}}
  if(PK===1&&t.hurtV>.3&&t.hp<n){g.globalAlpha=(t.hurtV-.3)/.7;g.fillStyle='#fff';rr(g,-tot/2+t.hp*(w+gap)-2,-3,w+4,10,3);g.fill();g.globalAlpha=1}
  if(SYM_ON){g.font='700 14px sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText(SYMS[t.slot]||'',-tot/2-14,6)}
  if(t.pu&&PU[t.pu.k]){const D=PU[t.pu.k],ix=tot/2+15;
    if(t.pu.k==='repair'&&t.hp<n){const f=1-clamp(t.pu.t/t.pu.T,0,1);g.fillStyle=D.c;g.globalAlpha=.5+.5*Math.sin(performance.now()/90);rr(g,-tot/2+t.hp*(w+gap),-1,w*f,6,2);g.fill();g.globalAlpha=1}
    drawPuIcon(g,t.pu.k,ix,2,9);
    if(t.pu.n!=null){g.font='700 10px "Chakra Petch",sans-serif';g.textAlign='left';g.fillStyle='#fff';g.fillText('×'+t.pu.n,ix+10,7)}
    else if(t.pu.t!=null){g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2;g.beginPath();g.arc(ix,2,11.5,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(t.pu.t/t.pu.T,0,1));g.stroke()}}
  if(NET.bad&&NET.bad.has(t.slot)){const ix=tot/2+(t.pu?32:14);g.fillStyle='#ff5a4a';for(let i=0;i<3;i++){g.globalAlpha=i<1?1:.3;g.fillRect(ix+i*4,6-i*3-3,3,3+i*3)}g.globalAlpha=1}// laggy connection
  if(t.dz>0){const ix=-tot/2-(SYM_ON?30:15);g.save();g.translate(ix,2);g.rotate(performance.now()/160);drawPuIcon(g,'dizzy',0,0,9);g.restore()}
  g.font='700 11px "Chakra Petch",sans-serif';g.textAlign='center';g.fillStyle=C.l;g.globalAlpha=.85;
  g.fillText(fitText(g,t.tag!=null?t.tag:tagOf(t),TAG_MAXW),0,-8);
  g.restore();
}
function render(){
  const v=view;ctx.setTransform(v.dpr,0,0,v.dpr,0,0);
  ctx.fillStyle='#0d0f0a';ctx.fillRect(0,0,innerWidth,innerHeight);
  if(!map)return;
  // shake is capped in screen pixels: a bit less on small screens
  const cap=clamp(Math.min(innerWidth,innerHeight)*.016,4,13)*SHAKE_LV,sh=Math.min(shake*shake*16*v.s*cam.z,cap)/(v.s*cam.z);const sx=rnd(-1,1)*sh,sy=rnd(-1,1)*sh;
  const z=1+punch;
  const SV=splitViews(),VIEWS=SV||[{r:null,z:cam.z,cx:cam.x,cy:cam.y,scx:v.x+vW()*v.s/2,scy:v.y+vH()*v.s/2}];
  for(const VW of VIEWS){
  ctx.save();if(VW.r||cam.z>1.001||Math.abs(cam.x-W/2)>.5||Math.abs(cam.y-H/2)>.5||vW()<W){ctx.beginPath();if(VW.r)ctx.rect(VW.r[0],VW.r[1],VW.r[2],VW.r[3]);else ctx.rect(v.x,v.y,vW()*v.s,vH()*v.s);ctx.clip()}
  {const S=v.s*VW.z,ox=VW.scx-VW.cx*S,oy=VW.scy-VW.cy*S;ctx.setTransform(v.dpr*S,0,0,v.dpr*S,v.dpr*(ox+sx),v.dpr*(oy+sy))}
  ctx.translate(punchX,punchY);ctx.scale(z,z);ctx.translate(-punchX,-punchY);
  syncGround();ctx.drawImage(groundL,0,0,W,H);
  drawRipples(ctx);
  ctx.drawImage(decalL,0,0,W,H);
  ctx.drawImage(blkL,0,0,W,H);drawFloaters(ctx);
  if(map.fuse)for(const c of map.blocks)if(map.fuse[c]>0){const R=flRect(c),x=R.x+2,y=R.y+2,k=.5+.5*Math.sin(performance.now()/40);ctx.globalAlpha=.25+.45*k;ctx.fillStyle='#ff5a2a';ctx.fillRect(x,y,CELL-4,CELL-11);ctx.globalAlpha=1}
  drawMines(ctx);
  tanks.forEach(t=>{if(!t.alive)drawTank(ctx,t)});
  for(const p of parts)if(p.dust){const a=1-p.age/p.life;ctx.globalAlpha=a*.35;const r=p.r+p.g*p.age;ctx.drawImage(SPR.smoke,p.x-r,p.y-r,r*2,r*2)}
  for(const p of parts)if(p.k==='wake'){const a=1-p.age/p.life,r=p.r+p.g*p.age;ctx.globalAlpha=a*a*.22;ctx.fillStyle='#e8fbff';ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.55,p.a||0,0,7);ctx.fill()}
    else if(p.k==='bow'){const a=1-p.age/p.life,r=p.r+p.g*p.age;ctx.globalAlpha=a*a*.3;ctx.fillStyle='#f2fdff';ctx.beginPath();ctx.ellipse(p.x,p.y,r*2.4,r*.6,p.a,0,7);ctx.fill()}
  ctx.globalAlpha=1;
  if(cfg&&cfg.teams)tanks.forEach(t=>{if(t.alive&&TEAM_C[t.team]){ctx.globalAlpha=.85;ctx.strokeStyle=TEAM_C[t.team].c;ctx.lineWidth=4;ctx.beginPath();ctx.arc(t.x,t.y,31,0,7);ctx.stroke();ctx.globalAlpha=.18;ctx.fillStyle=TEAM_C[t.team].c;ctx.fill();ctx.globalAlpha=1}});
  drawPickups(ctx);
  tanks.forEach(t=>{if(t.alive){if(isAir(t))drawPlaneShadow(ctx,t);else drawTank(ctx,t)}});
  tanks.forEach(t=>drawShieldFx(ctx,t));drawMineRings(ctx);
  if(cfg&&cfg.vm==='boats')for(const t of tanks){const g=NET.mode==='guest';if(g?t.slot!==NET.mySlot:!(t.human&&t.ctrl!=='Online'))continue;const aim=frozenAim(t,g?NET.myAim:t.aimWant);drawGunLag(ctx,t,aim);
    if(t.alive&&aim!=null&&gunOff(t,aim)&&(g?GUEST_CTL[NET.ctlIdx]:t.ctrl)==='Gamepad')drawTouchPtr(ctx,t,aim)}// gamepad players also see where they are trying to aim while the gun catches up
  ctx.globalCompositeOperation='lighter';tanks.forEach(t=>{if(t.alive&&t.spawnT<1.1)drawSpawn(ctx,t)});ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  drawFindMe(ctx);
  {const BS0=cfg&&cfg.blind?blindState():null;if(BS0&&BS0.full)for(const t of tanks){if(!t.alive||blindSees(BS0.v,t))continue;/* a hidden tank's gun must not poke out over a crate that your view lights up */ctx.save();ctx.beginPath();ctx.arc(t.x,t.y,48,0,7);ctx.clip();ctx.drawImage(blkL,0,0,W,H);ctx.restore()}}
  ctx.drawImage(wallL,0,0,W,H);
  tanks.forEach(t=>{if(t.alive&&isAir(t))drawTank(ctx,t)});/* planes fly above the walls */
  for(const p of parts){if(p.k!=='smoke'||p.dust)continue;const a=1-p.age/p.life;ctx.globalAlpha=a*(p.dark?.75:.6);const r=p.r+p.g*p.age;ctx.drawImage(p.dark?SPR.dark:SPR.smoke,p.x-r,p.y-r,r*2,r*2)}
  for(const p of parts){if(p.k!=='debris')continue;ctx.globalAlpha=1;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.restore()}
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='lighter';
  for(const s of shells){// tracer streak + a soft glow so shells stay easy to see
    const C=s.owner.col,R=(s.r||5)/5,boom=s.k==='boom';
    if(s.trail.length>1){ctx.lineCap='round';for(let i=1;i<s.trail.length;i++){const p=s.trail[i-1],q=s.trail[i],a=i/s.trail.length;ctx.globalAlpha=a*.5;ctx.strokeStyle=boom?'#ff6a3a':C.l;ctx.lineWidth=(1.5+a*3.5)*R;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()}
      const q=s.trail[s.trail.length-1];ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(s.x,s.y);ctx.stroke()}
    ctx.globalAlpha=.55;const gr=18*R;ctx.drawImage(boom?SPR.fire:C.glow,s.x-gr,s.y-gr,gr*2,gr*2);
  }
  for(const p of parts){
    const a=1-p.age/p.life;
    if(p.k==='spark'){ctx.globalAlpha=a;ctx.strokeStyle=p.c;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.03,p.y-p.vy*.03);ctx.stroke()}
    else if(p.k==='fire'){ctx.globalAlpha=a*.9;const r=p.r*(1+p.age*1.5);ctx.drawImage(SPR.fire,p.x-r,p.y-r,r*2,r*2)}
    else if(p.k==='flash'){ctx.globalAlpha=FLASH_LOW?a*.35:a;const r=p.r;ctx.drawImage(SPR.fire,p.x-r,p.y-r,r*2,r*2)}
    else if(p.k==='light'){ctx.globalAlpha=a*a;const r=p.r;ctx.drawImage(SPR.light,p.x-r,p.y-r,r*2,r*2)}
    else if(p.k==='ring'){ctx.globalAlpha=a*.7;ctx.strokeStyle='#ffe3b0';ctx.lineWidth=7*a+1;ctx.beginPath();ctx.arc(p.x,p.y,lerp(p.r,p.R,1-a*a),0,7);ctx.stroke()}
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  for(const s of shells)drawShell(ctx,s);
  drawLasers(ctx);
  const BS=blindState();if(BS){drawBlind(ctx,BS);if(BS.full)drawBooms(ctx)}const bv=BS&&BS.full?BS.v:null;
  if(state==='edit')drawEdOverlay(ctx);
  if(cfg){tanks.forEach(t=>{if(!bv||blindSees(bv,t)){drawTags(ctx,t);drawRecon(ctx,t);drawBubble(ctx,t)}});tanks.forEach(t=>{if(!bv||blindSees(bv,t))drawBadge(ctx,t)});tanks.forEach(t=>{drawReload(ctx,t);drawYou(ctx,t)})}
  for(const p of parts){if(p.k!=='text')continue;if(bv&&!blindSeesPt(bv,p.x,p.y+30,20))continue;const a=1-p.age/p.life;ctx.globalAlpha=a;ctx.font='700 20px "Chakra Petch",sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(p.s,p.x,p.y);ctx.fillStyle=p.c;ctx.fillText(p.s,p.x,p.y)}
  ctx.globalAlpha=1;
  const mt=!aimOn()?null:NET.mode==='guest'?(isKeysOnly(GUEST_CTL[NET.ctlIdx])?tanks.find(t=>t.slot===NET.mySlot&&t.alive):null):tanks.find(t=>isKeysOnly(t.ctrl)&&t.alive);
  if(mt&&(state==='play'||state==='net')){ctx.strokeStyle=mt.col.c;ctx.globalAlpha=.8;ctx.lineWidth=2;ctx.beginPath();ctx.arc(mouse.x,mouse.y,9,0,7);ctx.moveTo(mouse.x-14,mouse.y);ctx.lineTo(mouse.x-5,mouse.y);ctx.moveTo(mouse.x+5,mouse.y);ctx.lineTo(mouse.x+14,mouse.y);ctx.moveTo(mouse.x,mouse.y-14);ctx.lineTo(mouse.x,mouse.y-5);ctx.moveTo(mouse.x,mouse.y+5);ctx.lineTo(mouse.x,mouse.y+14);ctx.stroke();ctx.globalAlpha=1}
  if(PTR_ON&&touchLayout&&cfg&&(['play','countdown','slowmo','paused','resuming'].includes(state)||(state==='net'&&NET.prev&&'pcsuz'.includes(NET.prev.st)))){// touch players get a pointer like the mouse one, 2 blocks ahead of the turret
    const me=NET.mode==='guest'?tanks.find(t=>t.slot===NET.mySlot):tanks.find(t=>t.ctrl==='Touch');if(me&&me.alive)drawTouchPtr(ctx,me)}
  if(AIM_GUIDE&&touchLayout&&TS.R){const me=NET.mode==='guest'?tanks.find(t=>t.slot===NET.mySlot):tanks.find(t=>t.ctrl==='Touch');if(me){if(NET.mode==='guest'&&NET.myAim!=null)me.tur=NET.myAim;drawAimGuide(me)}}
  ctx.drawImage(vigL,0,0,W,H);
  ctx.restore();}
  ctx.setTransform(v.dpr,0,0,v.dpr,0,0);if(SV)drawSplitLines(SV);else drawEdgeArrows();
  if(screenFlash>0&&!FLASH_LOW){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=screenFlash*.5;ctx.fillStyle='#ffd9a0';ctx.fillRect(0,0,innerWidth,innerHeight);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1}
  const locals=tanks.filter(t=>NET.mode==='guest'?t.slot===NET.mySlot:t.human&&t.ctrl!=='Online');
  const allOut=locals.length>0&&locals.every(t=>!t.alive)&&['play','slowmo','net'].includes(state);
  const hurt=Math.max(allOut?.32:0,locals.reduce((m,t)=>Math.max(m,t.hurtV*(t.alive||allOut?1:.6)),0));
  const tt=NET.mode==='guest'?(GUEST_CTL[NET.ctlIdx]==='Touch'?(tanks.find(t=>t.slot===NET.mySlot)||{col:COLORS[Math.max(0,NET.mySlot)]}):null):tanks.find(t=>t.ctrl==='Touch'&&t.alive);
  if(TS.edit){drawSticks(tt?tt.col:COLORS[Math.max(0,NET.mySlot|0)],null);const G=touchGeo();ctx.setLineDash([6,6]);ctx.lineWidth=2;for(const [k,c,r] of tControls(G)){ctx.strokeStyle=TS.drag&&TS.drag.k===k?'#ffb020':'rgba(255,255,255,.5)';ctx.beginPath();ctx.arc(c.x,c.y,r+18,0,7);ctx.stroke()}ctx.setLineDash([])}
  else if(tt&&INGAME.includes(state)&&touchLayout)drawSticks(tt.col,tt.slot!=null?tt:null);
  if(hurt>0){const g=ctx.createRadialGradient(innerWidth/2,innerHeight/2,Math.min(innerWidth,innerHeight)*.35,innerWidth/2,innerHeight/2,Math.max(innerWidth,innerHeight)*.7);g.addColorStop(0,'rgba(255,30,20,0)');g.addColorStop(1,`rgba(255,30,20,${hurt*.45})`);ctx.fillStyle=g;ctx.fillRect(0,0,innerWidth,innerHeight)}
}


// huge arenas: a small arrow in their color at the screen edge for every tank the camera can't show (none in Dark/Blind, except teammates)
function drawEdgeArrows(){if(!isHuge()||!cfg||!map||RP.on||!['play','countdown','slowmo','roundEnd','matchEnd','paused','resuming','net'].includes(state))return;
  const v=view,S=v.s*cam.z,ox=v.x+VW*v.s/2-cam.x*S,oy=v.y+VH*v.s/2-cam.y*S,m=Math.max(18,22*v.s*1.4);
  const L=v.x+m,T=v.y+m,R=v.x+VW*v.s-m,B=v.y+VH*v.s-m,cx=(L+R)/2,cy=(T+B)/2;const me=camLocals();
  ctx.save();ctx.lineJoin='round';
  for(const t of tanks){if(!t.alive)continue;const sx=ox+t.x*S,sy=oy+t.y*S;if(sx>v.x-8&&sx<v.x+VW*v.s+8&&sy>v.y-8&&sy<v.y+VH*v.s+8)continue;
    if(cfg.blind&&!me.includes(t)&&!(cfg.teams&&me.some(o=>o.team===t.team)))continue;
    const dx=sx-cx,dy=sy-cy,k=Math.min(Math.abs(dx)>1e-6?((dx>0?R:L)-cx)/dx:1e9,Math.abs(dy)>1e-6?((dy>0?B:T)-cy)/dy:1e9),px=cx+dx*k,py=cy+dy*k,a=Math.atan2(dy,dx);
    const far=Math.hypot(dx,dy)/S,al=clamp(1.15-far/2600,.5,1),sz=(me.includes(t)?13:10)*clamp(v.s*1.5,.85,1.4);
    ctx.globalAlpha=al;ctx.translate(px,py);ctx.rotate(a);
    ctx.beginPath();ctx.moveTo(sz,0);ctx.lineTo(-sz*.75,-sz*.8);ctx.lineTo(-sz*.35,0);ctx.lineTo(-sz*.75,sz*.8);ctx.closePath();
    ctx.lineWidth=4;ctx.strokeStyle='rgba(5,6,4,.75)';ctx.stroke();ctx.fillStyle=t.col.c;ctx.fill();
    ctx.setTransform(v.dpr,0,0,v.dpr,0,0)}
  ctx.restore()}
