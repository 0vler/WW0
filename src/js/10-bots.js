// ================= bots =================
function newBrain(level,style){
  const S0=SKILL[level]||SKILL.Normal,S1=aimOn()?S0:aimOffSkill(S0,SKILL[level]?level:'Normal'),S=cfg&&cfg.vm==='boats'?boatSkill(S1,style==='Bob'?'Bob':SKILL[level]?level:'Normal'):S1,St=style==='Bob'?BOB_STYLE:style==='Copycat'?(learnedStyle()||STYLES.Duelist):STYLES[style];
  const j=v=>v*rnd(.85,1.15);// small per-bot variety
  return {level:SKILL[level]?level:'Normal',style,S,St:{pf:St.pf??.8,aggro:j(St.aggro),keep:j(St.keep),cover:St.cover,bankLove:St.bankLove,strafe:St.strafe,patience:St.patience},
    t:rnd(0,.3),I:{mx:0,my:0,aim:null,fire:false,lock:false},mode:'hunt',modeT:0,goal:-1,goalT:0,path:null,target:null,
    idle:0,breach:-1,chip:-1,stuck:0,chipT:0,thruT:0,boom:-1,boomT:0,flee:-1,strafe:Math.random()<.5?1:-1,strafeT:0,aimOff:0,aimOffT:0,dodge:null,dodgeT:0,seen:new WeakMap(),bankT:rnd(0,S.bankEvery),bankAim:null,bankHold:0,hurtT:0,lastSeen:null};
}
const DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
// Danger map: every tank remembers which cells its shells have been flying through lately (fades in a few seconds).
// Bots add their enemies' maps to the path cost, so a choke point that's being spammed gets avoided. Easy bots barely notice.
const HEAT_HALF=5;
function addHeat(s){const c=cellOf(s.x,s.y);if(c===s.hc)return;s.hc=c;const h=s.owner&&s.owner.heat;if(!h)return;h[c]+=1;const x=c%GW,y=(c/GW)|0;
  for(const [dx,dy] of DIRS.slice(0,4)){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<GW&&ny<GH)h[ny*GW+nx]+=.4}}
function coolHeat(dt){const k=Math.exp(-dt*Math.LN2/HEAT_HALF);for(const t of tanks)if(t.heat){const h=t.heat;for(let i=0;i<NC;i++)h[i]*=k}}
function dangerFor(t,foes){const aw=t.bot.S.choke||0;if(aw<=0)return null;const d=new Float32Array(NC);let any=false;
  for(const f of foes){const h=f.heat;if(!h)continue;for(let i=0;i<NC;i++)if(h[i]>.05){d[i]+=h[i];any=true}}
  if(!any)return null;for(let i=0;i<NC;i++)d[i]=Math.min(d[i],5)*aw*1.6;return d}// extra "steps" to cross a cell
// cheapest-path field (in steps) from start; danger (optional) makes hot cells cost more
function bfsField(start,danger){
  const d=new Float32Array(NC).fill(-1),prev=new Int16Array(NC).fill(-1),done=new Uint8Array(NC);d[start]=0;
  const hp=[[0,start]];const push=e=>{hp.push(e);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hp[p][0]<=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}};
  const pop=()=>{const top=hp[0],last=hp.pop();if(hp.length){hp[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hp.length&&hp[l][0]<hp[m][0])m=l;if(r<hp.length&&hp[r][0]<hp[m][0])m=r;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m}}return top};
  while(hp.length){const [c,k]=pop();if(done[k])continue;done[k]=1;const x=k%GW,y=(k/GW)|0;
    for(const [dx,dy] of DIRS){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const nk=ny*GW+nx,v=map.grid[nk];
      // crates can be shot open, so a route through one is allowed, just expensive
      const sh=v===T_SHAPE||map.grid[k]===T_SHAPE;
      if(sh){if(v!==0&&v!==T_SHAPE&&!(v===T_BLOCK&&!(map.bf[nk]&(B_HOLE|B_EXP))))continue;if(v===T_SHAPE&&(!map.wp.has(nk)||(map.shh&&map.shh[nk])))continue;if(!navEdge(k,nk))continue}
      else{if(v!==0&&!(v===T_BLOCK&&!(map.bf[nk]&(B_HOLE|B_EXP))&&!dx!==!dy))continue;if(dx&&dy&&(solidAt(x+dx,y)||solidAt(x,y+dy)))continue}if(done[nk])continue;
      const nc=c+1+(v===T_BLOCK?6:0)+(danger?danger[nk]:0);if(d[nk]<0||nc<d[nk]){d[nk]=nc;prev[nk]=k;push([nc,nk])}}}
  d.prev=prev;return d;
}
function pathTo(field,goal){
  if(goal<0||field[goal]<0)return null;const path=[];let k=goal,n=0;
  while(field[k]>0&&n++<NC){path.push(navPt(k));const pk=field.prev[k];if(pk<0)break;const e=map.edge&&map.edge.get(k<pk?k*NC+pk:pk*NC+k);if(e&&e!==true)path.push(e);/* L-shaped step: add its corner */k=pk}
  return path.reverse();
}
function predict(f,ox,oy,lead){
  let px=f.x,py=f.y;for(let i=0;i<3;i++){const tt=Math.hypot(px-ox,py-oy)/TUNE.shellSpeed;px=f.x+f.vx*tt*lead;py=f.y+f.vy*tt*lead}
  if(hitsWall(px,py,TUNE.radius*.6)){px=f.x;py=f.y}
  return {x:px,y:py};
}
function shotSafe(t,a){// would this shot bounce back into me?
  const ca=Math.cos(a),sa=Math.sin(a);
  if(puOf(t)==='boom'){/* explosive shell: where does it land, and is that inside the blast (3x3 cells) round me or a teammate? */
    const P=tracePath(t.x+ca*34,t.y+sa*34,ca*TUNE.shellSpeed*.5,sa*TUNE.shellSpeed*.5,0,0,3,1/40),e=P[P.length-1];if(e){const R=CELL*1.5+TUNE.radius+6,M=cfg&&cfg.teams&&cfg.ff!==false?tanks.filter(o=>o!==t&&o.alive&&o.team===t.team):[];
      if((!cfg||cfg.self!==false)&&Math.abs(e.x-t.x)<R&&Math.abs(e.y-t.y)<R)return false;for(const m of M)if(Math.abs(e.x-m.x)<R&&Math.abs(e.y-m.y)<R)return false}return true}const pts=tracePath(t.x+ca*34,t.y+sa*34,ca*TUNE.shellSpeed,sa*TUNE.shellSpeed,0,TUNE.bounces,1.4,1/40);
  const self=!cfg||cfg.self!==false,mates=cfg&&cfg.teams&&cfg.ff!==false?tanks.filter(o=>o!==t&&o.alive&&o.team===t.team):[];
  for(const p of pts){if(self&&p.b>0&&p.t<1.1&&(p.x-t.x)**2+(p.y-t.y)**2<(TUNE.radius+26)**2)return false;
    for(const m of mates)if((p.x-m.x)**2+(p.y-m.y)**2<(TUNE.radius+10)**2)return false}
  return true;
}
function findBank(t,f,B,care=true){
  const S=B.S;const n=S.bankN;const base=Math.random()*6.28;let best=null;
  for(let i=0;i<n;i++){const a=base+i*(Math.PI*2/n);const ca=Math.cos(a),sa=Math.sin(a);
    const pts=tracePath(t.x+ca*34,t.y+sa*34,ca*TUNE.shellSpeed,sa*TUNE.shellSpeed,0,TUNE.bounces,1.6,1/40);
    let ok=false,bad=false;
    for(const p of pts){const tt=p.t+.1;const fx=f.x+f.vx*tt*S.lead*.9,fy=f.y+f.vy*tt*S.lead*.9;
      if(care&&(!cfg||cfg.self!==false)&&p.b>0&&p.t<1.2&&(p.x-t.x)**2+(p.y-t.y)**2<(TUNE.radius+18)**2){bad=true;break}
      if((p.x-fx)**2+(p.y-fy)**2<(TUNE.radius*.75)**2){ok=p.b>0;break}
      if(tanks.some(o=>o!==t&&o!==f&&o.alive&&(p.x-o.x)**2+(p.y-o.y)**2<TUNE.radius**2))break}
    if(ok&&!bad){const turn=Math.abs(angDiff(t.tur,a));if(!best||turn<best.turn)best={a,turn}}}
  return best?best.a:null;
}
function chooseTarget(t,B,foes){
  let best=null,bs=1e9;
  for(const f of foes){const d=Math.hypot(f.x-t.x,f.y-t.y);const v=los(t.x,t.y,f.x,f.y,TUNE.shellR);
    let s=d*(v?.7:1)*(f.human?.8:1)+f.hp*40;if(f===B.target)s*=.75;
    if(s<bs){bs=s;best=f}}
  return best;
}
function botDodge(t,B){
  const S=B.S;let threat=null;
  for(const s of shells){
    if(s.owner===t&&s.b===0&&s.age<.3)continue;
    if(!canHurt(s,t))continue;
    // one roll per shell (and per bounce): does this bot notice it?
    const key=s.b;let seen=B.seen.get(s);if(!seen||seen.b!==key){seen={b:key,ok:Math.random()<S.dodge};B.seen.set(s,seen)}
    if(!seen.ok||!s.fut)continue;
    for(const p of s.fut){const tt=p.t-s.age;if(tt<0)continue;if(tt>S.fore)break;const mx=t.x+t.vx*tt,my=t.y+t.vy*tt;if((p.x-mx)**2+(p.y-my)**2<(TUNE.radius+TUNE.shellR+10)**2){if(!threat||tt<threat.tt)threat={s,tt};break}}
  }
  if(!threat)return;
  let best=null,bc=-1;const sp=TUNE.speed*.85;
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const dx=Math.cos(a),dy=Math.sin(a);let clear=1e9;
    if(hitsWall(t.x+dx*sp*.3,t.y+dy*sp*.3,TUNE.radius-4))continue;
    for(const p of threat.s.fut){const tt=p.t-threat.s.age;if(tt<0)continue;if(tt>S.fore+.2)break;const k=Math.min(tt,.6);const mx=t.x+dx*sp*k,my=t.y+dy*sp*k;clear=Math.min(clear,(p.x-mx)**2+(p.y-my)**2)}
    if(clear>bc){bc=clear;best={x:dx,y:dy}}}
  if(best){B.dodge=best;B.dodgeT=Math.min(.45,threat.tt+.12)}
}
// Bob: looks at every shell that could reach him (ricochets too), plays out his own driving for each escape
// (hull turn and momentum included) and takes the move that stays furthest from all of them
const BOBD={dt:1/30,H:1.1};
function bobFut(s){if(s.bobF&&s.bobFT===SIMT)return s.bobF;s.bobFT=SIMT;return s.bobF=tracePath(s.x,s.y,s.vx,s.vy,s.b,s.mb,BOBD.H,BOBD.dt)}
function bobSim(t,mx,my){// where Bob would be every step if he held this input
  const c={x:t.x,y:t.y,vx:t.vx,vy:t.vy,ang:t.ang,tur:t.tur,pu:t.pu,bot:t.bot,human:false,aimWant:null};const I={mx,my,aim:t.bot.I.aim,fire:false,lock:false};
  const out=[];const n=Math.round(BOBD.H/BOBD.dt);for(let i=0;i<n;i++){driveVel(c,I,BOBD.dt);c.x+=c.vx*BOBD.dt;c.y+=c.vy*BOBD.dt;pushOut(c,TUNE.radius);out.push(c.x,c.y)}
  return out}
function bobRisk(path,th){// 0 = safe; bigger = hit sooner / closer
  let risk=0,near=1e9;const R=TUNE.radius+TUNE.shellR+7;
  for(const f of th){for(let i=0;i<f.length;i++){const p=f[i];const k=Math.min(path.length/2-1,Math.round(p.t/BOBD.dt)-1);if(k<0)continue;
    const d=Math.hypot(p.x-path[k*2],p.y-path[k*2+1]);if(d<R){risk+=1000*(1.4-p.t);break}if(d<near)near=d}}
  return risk-Math.min(near,160)*.5}
function botDodgeBob(t,B){
  const th=[];for(const s of shells){if(!canHurt(s,t))continue;if(s.owner===t&&s.b===0&&s.age<.25)continue;
    if(Math.hypot(s.x-t.x,s.y-t.y)>Math.hypot(s.vx,s.vy)*BOBD.H+80)continue;th.push(bobFut(s))}
  if(!th.length){B.dodgeT=0;B.dodge=null;return}
  // what was he going to do anyway? keep doing it if it's safe
  const want=B.I,base=bobRisk(bobSim(t,want.mx||0,want.my||0),th);
  if(base<=-60&&!(B.dodgeT>0)){return}
  let best=null,bc=base+1;
  const cands=[[0,0]];for(let i=0;i<16;i++){const a=i*Math.PI/8;cands.push([Math.cos(a),Math.sin(a)])}
  if(B.dodge)cands.push([B.dodge.x,B.dodge.y]);
  for(const [x,y] of cands){const r=bobRisk(bobSim(t,x,y),th)+(B.dodge&&x===B.dodge.x&&y===B.dodge.y?-8:0);if(r<bc){bc=r;best={x,y}}}
  if(best&&bc<base){B.dodge=best;B.dodgeT=.12}else{B.dodgeT=0;B.dodge=null}
}
// Bob learns how each player reacts when he shoots at them: keeps going, stops, or turns back.
// Every shot he picks one of those guesses (the likely ones more often), so shots in a row close off each escape.
const BOBMEM=(()=>{try{return JSON.parse(localStorage.getItem('ww0.bobmem')||'{}')}catch(e){return {}}})();
function bobKey(f){return f.human?'p:'+String(pname(f.slot)).toLowerCase():'b:'+(f.bot?f.bot.style:'')}
function bobMemOf(f){const k=bobKey(f);return BOBMEM[k]||(BOBMEM[k]={k:1,s:1,r:1,n:0})}
function bobSave(){try{const ks=Object.keys(BOBMEM);if(ks.length>60)delete BOBMEM[ks[0]];localStorage.setItem('ww0.bobmem',JSON.stringify(BOBMEM))}catch(e){}}
function bobPickGuess(f){const m=bobMemOf(f),tot=m.k+m.s+m.r;let r=Math.random()*tot;return r<m.k?'k':(r-=m.k)<m.s?'s':'r'}
function bobPredict(B,f,ox,oy){
  const g=B.guess||'k';let px=f.x,py=f.y;
  for(let i=0;i<3;i++){const tt=Math.hypot(px-ox,py-oy)/TUNE.shellSpeed+.03;
    const dx=f.x-ox,dy=f.y-oy,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;const vr=f.vx*ux+f.vy*uy,lx=f.vx-vr*ux,ly=f.vy-vr*uy;// along / across the shot
    const kl=g==='k'?1:g==='s'?.12:-.75;px=f.x+(vr*ux)*tt+lx*tt*kl;py=f.y+(vr*uy)*tt+ly*tt*kl}
  if(hitsWall(px,py,TUNE.radius*.6)){const q=predict(f,ox,oy,1);px=q.x;py=q.y}
  return {x:px,y:py}}
function bobWatch(t,B){// tag new shots, and see what the target did when each one went past
  const mine=shells.filter(s=>s.owner===t);
  for(const s of mine){if(s.bw)continue;const f=B.target;if(!f||!f.alive){s.bw={f:null};continue}
    const sp=Math.hypot(s.vx,s.vy)||1,ux=s.vx/sp,uy=s.vy/sp;s.bw={f,ux,uy,lat:-f.vx*uy+f.vy*ux,min:1e9,done:false};B.guess=bobPickGuess(f)}
  for(const s of mine){const w=s.bw;if(!w||!w.f||w.done)continue;const f=w.f;if(!f.alive){w.done=true;continue}
    const d=Math.hypot(s.x-f.x,s.y-f.y);if(d<w.min){w.min=d;continue}
    if(w.min<170&&d>w.min+8){w.done=true;const lat=-f.vx*w.uy+f.vy*w.ux,m=bobMemOf(f);
      const kind=Math.abs(lat)<45?'s':Math.abs(w.lat)<45?'k':Math.sign(lat)===Math.sign(w.lat)?'k':'r';
      for(const q of 'ksr')m[q]=1+(m[q]-1)*.9;m[kind]+=1;m.n++;if(m.n%3===0)bobSave();
      if(f.human&&!BOBT.learned&&m.n>=5){const top='ksr'.split('').sort((a,b)=>m[b]-m[a])[0];if(m[top]/(m.k+m.s+m.r)>.5){BOBT.learned=1;bobChat('learn',{k:'you keep moving when I shoot. noted.',s:'you stop when I shoot. noted.',r:'you turn back when I shoot. noted.'}[top])}}}}
}
const NOHEAT=null;
function botThink(t){if(!cfg||!cfg.blind)return botThink0(t,null);
  const B=t.bot,now=SIMT;B.seen=B.seen||new Map();
  // a bot sees no farther than a player's Blind camera shows round their own tank (that view is zoomed in on you)
  const z=VW>1600?1.32:1.14,hw=VW/2/z-20,hh=VH/2/z-20;
  /* what a player would know (tuned against a recording of 5 people in Dark/Blind): what's in view, plus rough clues from shots and explosions they hear */
  const clue=(x,y,r)=>{if(!B.clue||now-B.clue.t>.5||r<B.clue.r)B.clue={x,y,r,t:now}};
  let viewNow=null;
  for(const o of tanks){if(!o.alive||!isFoe(t,o))continue;const d=Math.hypot(o.x-t.x,o.y-t.y),onScr=Math.abs(o.x-t.x)<hw&&Math.abs(o.y-t.y)<hh;
    let see=d<BLIND.near+20;
    if(!see&&onScr&&Math.abs(angDiff(t.tur,Math.atan2(o.y-t.y,o.x-t.x)))<BLIND.half&&los(t.x,t.y,o.x,o.y,0)){
      /* a clear view = seen. Only a sliver through a narrow gap = a chance to notice, much better for harder bots */
      if(los(t.x,t.y,o.x,o.y,7)||Math.random()<DT*.35/Math.max(.02,B.S.react))see=true}
    if(see){B.seen.set(o,now);viewNow=viewNow||o;B.trail={o,x:o.x,y:o.y,vx:o.vx,vy:o.vy,t:now};B.clue=null}
    else if(now-(o.firedT||-9)<DT*1.5&&d<900&&Math.random()<.07+.13*(1-B.S.react)){/* heard a shot: roughly where it came from, rougher when far away. People only went after about 1 in 8 shots they could hear */const e=d*.3;clue(o.x+rnd(-e,e),o.y+rnd(-e,e),40+d*.2)}}
  for(const e of BOOMS){if(now-e.t>DT*1.5||e.t<=(B.boomHeard||-9))continue;B.boomHeard=e.t;const d=Math.hypot(e.x-t.x,e.y-t.y);if(d>120&&d<1100&&Math.random()<.3+.4*(1-B.S.react))clue(e.x,e.y,90)}
  const known=tanks.filter(o=>o.alive&&isFoe(t,o)&&now-(B.seen.get(o)||-99)<2.5);
  if(known.length&&viewNow){B.srchT=0;B.lostT=null;return botThink0(t,known)}
  /* just lost sight of someone: people keep firing where they went for about a second (half their shots in the recording, 10-18 degrees off) */
  const T=B.trail;
  if(T&&T.o.alive&&now-T.t<1.9){if(B.lostT==null){B.lostT=now;B.trailOn=Math.random()<.5+.45*B.St.pf}
    const I=botThink0(t,known.length?known:[T.o]);if(!B.trailOn)return I;
    const g=now-T.t,px=T.x+T.vx*g*.6,py=T.y+T.vy*g*.6;if(!B.trailErr||now-B.trailErr.t>.6)B.trailErr={a:rnd(-.45,.45)*(.5+B.S.aimErr*4),t:now};
    I.aim=Math.atan2(py-t.y,px-t.x)+B.trailErr.a;I.fire=t.cd<=0&&Math.abs(angDiff(t.tur,I.aim))<.15&&!(B.care&&!shotSafe(t,t.tur));return I}
  if(T&&now-T.t<12)clue(T.x+T.vx*.8,T.y+T.vy*.8,70);B.trail=null;
  B.srchT=(B.srchT||0)+DT;
  // nobody in sight: drive toward a guess (a clue if there is one, otherwise somewhere new), and look around on the way
  const real=tanks.filter(o=>o.alive&&isFoe(t,o));if(!real.length)return botThink0(t,null);
  const mk=c=>({x:(c%GW)*CELL+25,y:((c/GW)|0)*CELL+25,vx:0,vy:0,hp:1,alive:true,human:false,team:-1,decoy:true}),free=c=>map.grid[c]===0||(map.grid[c]===T_BLOCK&&!(map.bf[c]&(B_HOLE|B_EXP)));
  const C=B.clue&&now-B.clue.t<14?B.clue:null;
  if(C&&C.t>(B.clueUsed||-9)){B.clueUsed=C.t;B.decoyT=0}/* a new clue: go and look there */
  if(!B.decoy||now>B.decoyT||Math.hypot(B.decoy.x-t.x,B.decoy.y-t.y)<90||(Math.hypot(B.decoy.x-t.x,B.decoy.y-t.y)<300&&los(t.x,t.y,B.decoy.x,B.decoy.y,0))){/* got there, or can see the spot and nobody's there: guess again */
    let cx,cy,rr,far=false;
    if(C){cx=(C.x/CELL)|0;cy=(C.y/CELL)|0;rr=Math.min(8,Math.round((C.r+(now-C.t)*35)/CELL))}
    else if(B.srchT>35){/* a very long search: a vague sense of where someone is, so a round can't stall forever */if(!B.dfoe||!real.includes(B.dfoe))B.dfoe=pick(real);cx=(B.dfoe.x/CELL)|0;cy=(B.dfoe.y/CELL)|0;rr=7}
    else{cx=(t.x/CELL)|0;cy=(t.y/CELL)|0;rr=Math.max(GW,GH);far=true}/* no idea: go somewhere new, roughly the way I was going */
    const opts=[],fwd=[];
    for(let y=cy-rr;y<=cy+rr;y++)for(let x=cx-rr;x<=cx+rr;x++){if(x<1||y<1||x>=GW-1||y>=GH-1)continue;const c=y*GW+x;if(!free(c))continue;const dd=Math.hypot(x*CELL+25-t.x,y*CELL+25-t.y);if(far&&(dd<350||dd>1100))continue;opts.push(c);
      if(B.dir!=null&&dd>150&&Math.cos(angDiff(Math.atan2(y*CELL+25-t.y,x*CELL+25-t.x),B.dir))>.3)fwd.push(c)}
    const c=fwd.length&&!C?pick(fwd):opts.length?pick(opts):cellOf(t.x,t.y);B.decoy=mk(c);B.decoyT=now+rnd(7,11);B.dir=Math.atan2(B.decoy.y-t.y,B.decoy.x-t.x)}
  B.hear=C?{x:C.x,y:C.y}:B.srchT>35&&B.dfoe?B.dfoe:B.decoy;/* where to break crates toward */
  const I=botThink0(t,[B.decoy]);B.hear=null;
  if((B.breach>=0&&map.grid[B.breach]===T_BLOCK)||(B.chip>=0&&map.grid[B.chip]===T_BLOCK)){B.decoyT=Math.max(B.decoyT,now+1.5);return I}/* a crate is in the way of the search: shoot it open (keep this route until it's gone) */
  /* look around while driving: people's guns pointed 40-75 degrees away from where they drove, swinging about 100 degrees a second */
  B.scanP=B.scanP??rnd(0,6.28);const mv=Math.atan2(I.my||Math.sin(t.ang),I.mx||Math.cos(t.ang));
  I.fire=false;I.aim=mv+1.25*Math.sin(now*2.1+B.scanP)+(C?.5*angDiff(mv,Math.atan2(C.y-t.y,C.x-t.x)):0);return I}
// a crate worth breaking: close, in clear view, roughly toward the enemy, not explosive right next to us
function chipPick(t,f){const cx=(t.x/CELL)|0,cy=(t.y/CELL)|0,fa=Math.atan2(f.y-t.y,f.x-t.x);let best=-1,bs=1e9;
  for(let y=cy-8;y<=cy+8;y++)for(let x=cx-8;x<=cx+8;x++){if(x<0||y<0||x>=GW||y>=GH)continue;const c=y*GW+x;if(map.grid[c]!==T_BLOCK)continue;
    const bx=x*CELL+25,by=y*CELL+25,d=Math.hypot(bx-t.x,by-t.y);if(d<CELL*.9)continue;if((map.bf[c]&B_EXP)&&d<CELL*2.6)continue;if(map.bf[c]&B_HOLE)continue;
    const k=Math.cos(angDiff(Math.atan2(by-t.y,bx-t.x),fa));if(k<.2)continue;
    if(!losWalls(t.x,t.y,bx,by)||map.brects.some((r,i)=>map.blocks[i]!==c&&segRect(t.x,t.y,bx,by,r,TUNE.shellR)))continue;
    const s=d-k*120;if(s<bs){bs=s;best=c}}return best}
function botThink0(t,FO){
  const B=t.bot,S=B.S,St=B.St,dt=DT;
  B.t-=dt;B.dodgeT-=dt;B.bankT-=dt;B.hurtT-=dt;B.modeT-=dt;B.goalT-=dt;B.bankHold-=dt;
  const foes=FO||tanks.filter(o=>o.alive&&isFoe(t,o)&&!o.away);
  const I=B.I;
  if(!foes.length){I.fire=false;I.mx=I.my=0;return I}
  if(t.bob){bobWatch(t,B);botDodgeBob(t,B)}else if(B.dodgeT<=0)botDodge(t,B);
  if(B.t>0){
    if(B.dodgeT>0&&B.dodge){I.mx=B.dodge.x;I.my=B.dodge.y}
    I.fire=false;
    if(B.target&&B.target.alive&&B.mode==='fight'){const p=t.bob?bobPredict(B,B.target,t.x,t.y):predict(B.target,t.x,t.y,S.lead);I.aim=Math.atan2(p.y-t.y,p.x-t.x)+B.aimOff*S.aimErr*(puOf(t)==='laser'?.7:1)}
    return I}
  B.t=S.react*rnd(.8,1.25);
  I.fire=false;I.lock=false;
  const f=B.target=chooseTarget(t,B,foes);
  const dist=Math.hypot(f.x-t.x,f.y-t.y);
  const vis=los(t.x,t.y,f.x,f.y,TUNE.shellR);
  const myShells=shells.filter(s=>s.owner===t).length;
  const ready=myShells<maxSh(t)&&t.cd<.15;
  const myCell=cellOf(t.x,t.y);
  const danger=dangerFor(t,foes);const field=bfsField(myCell,danger);
  // a power up nearby? go and grab it (better bots go further for one)
  let pg=-1;{let bc=1e9;for(const p of pickups){if(p.k==='repair'&&t.hp>=maxHp()&&!cfg.mys)continue;if(t.bob&&!cfg.mys&&(p.k==='laser'||(p.k==='shield'&&t.hp>=maxHp()&&maxHp()>1&&vis)))continue;if(p.k==='dizzy'&&!cfg.mys)continue;const c=cellOf(p.x,p.y),fc=field[c];if(fc<0)continue;const lim=(vis?3:10)*(.45+S.choke*.55);if(fc<lim&&fc<bc){bc=fc;pg=c}}}
  const exposed=foes.filter(o=>map.vis[myCell*NC+cellOf(o.x,o.y)]).length;
  const low=maxHp()>1&&t.hp<=Math.ceil(maxHp()/3);
  B.aimOffT-=S.react;if(B.aimOffT<0){B.aimOffT=rnd(.3,.8);B.aimOff=rnd(-1,1)}
  if(vis){B.lastSeen={x:f.x,y:f.y,vx:f.vx,vy:f.vy,f};B.lastSeenT=SIMT}
  // people forget that their own shot can bounce back at them: some stretches of play this bot doesn't check
  B.careT=(B.careT||0)-S.react;if(B.careT<=0){B.careT=rnd(1.5,3);B.care=S.safe&&Math.random()<(S.selfCare??1)}
  const safeShot=a=>!B.care||shotSafe(t,a);
  B.badT=(B.badT||0)-S.react;
  if(!vis&&B.mode==='hunt'&&myCell===B.goal){B.stuckT=(B.stuckT||0)+S.react;if(B.stuckT>1.2){B.bad=myCell;B.badT=4;B.stuckT=0;B.goal=-1}}else B.stuckT=0;
  // ---- pick a mode ----
  // restlessness: the longer nothing happens, the more the bot pushes in (no more stand-offs)
  if(vis&&ready)B.idle=Math.max(0,B.idle-S.react*2);else B.idle+=S.react;
  const bored=clamp((B.idle-2-St.patience*3)/3,0,1);
  const wantsCover=St.cover*S.cover*(1-bored);
  if(vis){
    if((!ready&&Math.random()<wantsCover)||(low&&Math.random()<wantsCover)||(exposed>=2&&Math.random()<wantsCover*.8)||(B.hurtT>0&&Math.random()<wantsCover*.5)){if(B.mode!=='cover'){B.mode='cover';B.goal=-1;B.modeT=.7}}
    else if(B.mode!=='cover'||B.modeT<=0)B.mode='fight';
  }else if(!(B.mode==='cover'&&!ready&&B.modeT>-2&&bored<.5))B.mode='hunt';
  if(pg>=0&&(!vis||field[pg]<3)){B.mode='hunt';if(B.goal!==pg||!B.path){B.goal=pg;B.path=pathTo(field,pg);B.goalT=1.2}}
  // ---- ricochet shots when there's no direct line ----
  if(!vis&&ready&&S.bank>0&&B.bankT<=0&&dist<1100){
    B.bankT=S.bankEvery*rnd(.7,1.3)/(.4+St.bankLove);
    if(Math.random()<S.bank){const a=findBank(t,f,B,B.care);if(a!=null){B.bankAim=a;B.bankHold=.6}}
  }
  // ---- pre-fire: shoot into the corner or lane where the target was last seen, the way people do ----
  B.preT=(B.preT||0)-S.react;B.preHold=(B.preHold||0)-S.react;
  if(!vis&&ready&&B.bankHold<=0&&B.preHold<=0&&B.preT<=0&&S.pre>0&&B.lastSeen&&B.lastSeen.f===f&&SIMT-(B.lastSeenT||-9)<4.5){
    B.preT=rnd(.25,.6)/(.5+St.pf*.5);
    if(Math.random()<S.pre*St.pf){const L=B.lastSeen,gone=SIMT-B.lastSeenT;
      for(const k of [1,.5,.25,0]){const px=L.x+L.vx*Math.min(gone,1)*k,py=L.y+L.vy*Math.min(gone,1)*k;const d=Math.hypot(px-t.x,py-t.y);
        if(d>90&&d<850&&los(t.x,t.y,px,py,TUNE.shellR)&&!hitsWall(px,py,TUNE.radius*.5)){B.preAim=Math.atan2(py-t.y,px-t.x);B.preHold=.7;break}}}}
  // ---- movement ----
  let mx=0,my=0;
  if(B.mode==='fight'){
    const ux=(f.x-t.x)/dist,uy=(f.y-t.y)/dist;const keep=St.keep;
    const rad=dist>keep+70?1:dist<keep-70?-1:0;
    B.strafeT-=S.react;if(B.strafeT<0){B.strafeT=rnd(.5,1.6)*(1.6-St.strafe);B.strafe=-B.strafe}
    if(hitsWall(t.x-uy*B.strafe*40,t.y+ux*B.strafe*40,TUNE.radius-4))B.strafe=-B.strafe;
    mx=ux*rad*(.5+St.aggro*.5)+(-uy)*B.strafe*St.strafe;my=uy*rad*(.5+St.aggro*.5)+ux*B.strafe*St.strafe;
    if(hitsWall(t.x+mx*40,t.y+my*40,TUNE.radius-4)){mx=-mx*.3+ux*.5;my=-my*.3+uy*.5}
    B.path=null;B.goal=-1;
  }else{
    if(B.goal<0||B.goalT<=0||field[B.goal]<0||!B.path){
      B.goalT=rnd(.6,1.1);const fc=cellOf(f.x,f.y);const fcx=fc%GW,fcy=(fc/GW)|0;let best=-1,bs=1e9;
      const others=foes.filter(o=>o!==f).map(o=>cellOf(o.x,o.y));
      for(let c=0;c<NC;c++){if(field[c]<0)continue;
        const cx=c%GW,cy=(c/GW)|0;const ed=Math.hypot(cx-fcx,cy-fcy)*CELL;
        let s=field[c];
        if(B.mode==='cover'){
          if(field[c]>8||map.vis[c*NC+fc])continue;// must be hidden from target
          if(others.some(o=>map.vis[c*NC+o]))s+=4;
          let peek=false;for(const [dx,dy] of DIRS.slice(0,4)){if(!solidAt(cx+dx,cy+dy)&&map.vis[((cy+dy)*GW+cx+dx)*NC+fc]){peek=true;break}}
          if(!peek)s+=3;s+=Math.abs(ed-St.keep)/CELL*.25;
        }else{
          // hunting: reach a spot that sees the target at our favourite range, avoiding other enemies
          const keep=lerp(St.keep,130,bored),ag=lerp(St.aggro,1,bored);
          s*=.35;// travel is cheap when hunting: a good spot matters more than a short drive
          s+=map.vis[c*NC+fc]?(los(cx*CELL+CELL/2,cy*CELL+CELL/2,f.x,f.y,TUNE.shellR)?0:3):6;s+=Math.abs(ed-keep)/CELL*(1.2-ag*.6);
          if(c===B.bad&&B.badT>0)s+=12;// spot that didn't work: try somewhere else
          s+=others.filter(o=>map.vis[c*NC+o]).length*2*(1-ag*.5);
        }
        if(danger)s+=danger[c]*.5;// don't park in a firing lane either
        s+=Math.random()*.8;
        if(s<bs){bs=s;best=c}}
      if(f.decoy&&field[fc]>=0&&Math.hypot(f.x-t.x,f.y-t.y)>CELL*3)best=fc;/* searching (Dark/Blind): go to the guessed spot itself, breaking crates on the way, instead of the nicest spot near me (in a crate maze that meant never leaving) */
      B.goal=best;B.path=pathTo(field,best);
    }
    if(B.path&&B.path.length){
      while(B.path.length>1&&los(t.x,t.y,B.path[1].x,B.path[1].y,TUNE.radius-2))B.path.shift();
      const wp=B.path[0];const dx=wp.x-t.x,dy=wp.y-t.y,d=Math.hypot(dx,dy);if(d<18&&B.path.length>1)B.path.shift();
      if(d>8){mx=dx/d;my=dy/d}
      const wc=cellOf(wp.x,wp.y);B.breach=map.grid[wc]===T_BLOCK?wc:-1;
      if(B.breach<0&&d<90){/* a crate my body would scrape on the way (two crates side by side, a gap that sits on the line between them): break that one too */let bd=1e9;
        map.brects.forEach((r,i)=>{if(!segRect(t.x,t.y,wp.x,wp.y,r,TUNE.radius-3))return;const c=map.blocks[i];if(map.bf[c]&(B_HOLE|B_EXP))return;const e=Math.hypot(r.x+25-t.x,r.y+25-t.y);if(e<bd){bd=e;B.breach=c}})}
      if(B.breach>=0&&d<64){mx*=.1;my*=.1}// wait in front of the crate and shoot it open
    }
    if(B.mode==='cover'&&ready&&B.modeT<=0){B.mode='hunt';B.goal=-1}// reloaded: peek out again
  }
  // ---- aiming & firing ----
  if(B.mode==='fight')B.breach=-1;
  // nothing to shoot and going nowhere: pick a crate toward the enemy and break it (stops bots sitting still forever)
  {const sp=Math.hypot(t.vx,t.vy),rv=vis&&!(f&&f.decoy);B.stuck=rv?0:sp<25?(B.stuck||0)+dt:Math.max(0,(B.stuck||0)-dt*2);B.chipT=(B.chipT||0)-dt;
   if(B.chip>=0&&(map.grid[B.chip]!==T_BLOCK||SIMT>B.chipEnd)){if(map.grid[B.chip]===T_BLOCK)B.chipT=3;B.chip=-1}/* give up on a crate after 4 s */if(rv||(B.mode==='fight'&&!(f&&f.decoy)))B.chip=-1;
   else if(B.chipT<=0){B.chipT=rnd(.8,1.3);if(B.chip<0&&(bored>.25||B.stuck>2.5||(B.srchT||0)>8)&&f){B.chip=chipPick(t,B.hear||f);B.chipEnd=SIMT+4}}}
  // no clear shot, but only breakable blocks in the way: shoot through them (better bots do this more)
  B.thruT=(B.thruT||0)-S.react;B.thruOn=(B.thruOn||0)-S.react;
  const thru=!vis&&dist<750&&B.bankHold<=0&&losWalls(t.x,t.y,f.x,f.y,TUNE.shellR);
  if(thru&&B.thruOn<=0&&B.thruT<=0){if(Math.random()<S.choke*.6+.15)B.thruOn=1.4;else B.thruT=1.5}
  // explosive block next to an enemy (and not next to me or a teammate)? set it off
  B.boomT=(B.boomT||0)-S.react;if(B.boom>=0&&map.grid[B.boom]!==T_BLOCK)B.boom=-1;
  if(B.boomT<=0){B.boomT=rnd(.5,.9);B.boom=-1;
    if(Math.random()<S.choke*.8+.1){const near=(o,bx,by,m)=>Math.abs(o.x-bx)<CELL*1.5+m&&Math.abs(o.y-by)<CELL*1.5+m;
      for(const c of map.blocks){if(!(map.bf[c]&B_EXP))continue;const bx=(c%GW)*CELL+25,by=((c/GW)|0)*CELL+25,bd=Math.hypot(bx-t.x,by-t.y);if(bd<160||bd>800)continue;
        if(!foes.some(o=>near(o,bx,by,4)))continue;if(tanks.some(o=>o!==t&&o.alive&&!isFoe(t,o)&&near(o,bx,by,40)))continue;
        if(!losWalls(t.x,t.y,bx,by)||map.brects.some((r,i)=>map.blocks[i]!==c&&segRect(t.x,t.y,bx,by,r,TUNE.shellR)))continue;B.boom=c;break}}}
  if(B.boom>=0){const bx=(B.boom%GW)*CELL+25,by=((B.boom/GW)|0)*CELL+25;I.aim=Math.atan2(by-t.y,bx-t.x);
    if(ready&&Math.abs(angDiff(t.tur,I.aim))<.06)I.fire=true;
  }else if(B.breach>=0&&!vis&&B.bankHold<=0&&map.grid[B.breach]===T_BLOCK){
    const bx=(B.breach%GW)*CELL+25,by=((B.breach/GW)|0)*CELL+25;I.aim=Math.atan2(by-t.y,bx-t.x);
    if(ready&&Math.abs(angDiff(t.tur,I.aim))<.12&&losWalls(t.x,t.y,bx,by,0))I.fire=true;
  }else if(thru&&B.thruOn>0){const p=predict(f,t.x,t.y,S.lead*.5);I.aim=Math.atan2(p.y-t.y,p.x-t.x)+B.aimOff*S.aimErr*(puOf(t)==='laser'?.7:1);
    if(ready&&Math.abs(angDiff(t.tur,I.aim))<S.fireTol*1.5&&safeShot(t.tur))I.fire=true;
  }else if(B.bankHold>0&&B.bankAim!=null&&!vis){
    I.aim=B.bankAim+B.aimOff*S.aimErr*(puOf(t)==='laser'?.7:1)*.25;mx*=.5;my*=.5;
    if(Math.abs(angDiff(t.tur,B.bankAim))<.04&&ready){I.fire=true;B.bankHold=0;B.bankAim=null}
  }else if(B.preHold>0&&B.preAim!=null&&!vis){
    I.aim=B.preAim+B.aimOff*S.aimErr*.6;
    if(ready&&Math.abs(angDiff(t.tur,I.aim))<.09&&safeShot(t.tur)){I.fire=true;B.preHold=0;B.preAim=null}
  }else if(vis&&!(f.decoy&&B.chip>=0&&map.grid[B.chip]===T_BLOCK)){
    const p=t.bob?bobPredict(B,f,t.x,t.y):predict(f,t.x,t.y,S.lead);
    I.aim=Math.atan2(p.y-t.y,p.x-t.x)+B.aimOff*S.aimErr*(puOf(t)==='laser'?.7:1);
    /* rapid fire: the point is to swamp them, not to land every shot (and these shells never bounce back): keep shooting, harder bots more so */
    const rap=puOf(t)==='rapid'&&Math.random()<.55+S.fore*.5;
    const tol=S.fireTol*(1.3-St.patience*.6)*(rap?2.4:1)+Math.atan2(TUNE.radius*.6,Math.max(dist,60));
    const clearMuzzle=hitsShell(t.x+Math.cos(t.tur)*40,t.y+Math.sin(t.tur)*40,TUNE.shellR+2)===-1;
    if(ready&&clearMuzzle&&Math.abs(angDiff(t.tur,I.aim))<tol&&(rap&&!(cfg&&cfg.teams)||safeShot(t.tur))){
      if(rap||dist<St.keep*1.6||Math.random()>St.patience*.5)I.fire=true;
    }
  }else if(B.chip>=0&&!(vis&&!f.decoy)&&map.grid[B.chip]===T_BLOCK){// bored or stuck: shoot a crate open toward the enemy, so there's a new way through
    const bx=(B.chip%GW)*CELL+25,by=((B.chip/GW)|0)*CELL+25;I.aim=Math.atan2(by-t.y,bx-t.x);
    if(ready&&Math.abs(angDiff(t.tur,I.aim))<.1&&safeShot(t.tur))I.fire=true;
  }else if(S.preaim&&B.lastSeen){I.aim=Math.atan2(f.y-t.y,f.x-t.x)}// aim where the target will come from
  else I.aim=null;
  if(B.dodgeT>0&&B.dodge){mx=B.dodge.x;my=B.dodge.y}
  // a lit explosive nearby: get away (if this bot noticed)
  for(const c of map.blocks){if(!(map.fuse[c]>0))continue;const dx=t.x-((c%GW)*CELL+25),dy=t.y-(((c/GW)|0)*CELL+25),d=Math.hypot(dx,dy)||1;if(d<140&&(B.flee===c||Math.random()<S.dodge)){B.flee=c;mx=dx/d;my=dy/d;break}}
  I.mx=mx;I.my=my;
  return I;
}

