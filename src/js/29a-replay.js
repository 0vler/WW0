// ---- kill replays: every round is recorded (30 times a second); each kill becomes a short clip.
// Round screen: the round's best kills (max 3) loop behind the stats. Match end: the final kill in slow motion,
// then every kill of the match loops behind the results. Hide results to watch. ----
const RP={t:0,acc:0,frames:[],grids:[],kills:[],lastBver:-1,match:[],on:false,list:[],ci:0,ct:0,clip:null,real:null,cam:null,ghost:null,gsh:new Map(),gi:0,once:null,kind:'',lastFx:-1};
const RP_HZ=30,RP_PRE=2.6,RP_POST=1;
function rpRoundStart(){rpStop();RP.t=0;RP.acc=0;RP.frames=[];RP.grids=[];RP.kills=[];RP.lastBver=-1}
function rpMatchStart(){RP.match=[]}
function rpRec(dt){if(!map||!cfg||RP.on)return;RP.t+=dt;RP.acc+=dt;if(RP.acc<1/RP_HZ)return;RP.acc%=1/RP_HZ;
  if(map.bver!==RP.lastBver){RP.lastBver=map.bver;RP.grids.push({t:RP.t,g:map.grid.slice(),h:map.bhp.slice()})}
  RP.frames.push({t:RP.t,tk:tanks.map(t=>[t.slot,t.x,t.y,t.ang,t.tur,t.alive?1:0,t.hp,t.sinkT||0]),sh:shells.map(s=>[s.id,s.x,s.y,s.vx,s.vy,s.owner.slot,s.k,s.r||5]),mn:mines.length?mines.map(m=>[m.id,m.x,m.y,m.owner.slot,m.armed?1:0,m.age]):null});
  if(RP.frames.length>RP_HZ*150)RP.frames.shift()}
function rpKill(t,by,m,b,cr){if(!cfg||RP.on)return;RP.kills.push({t:RP.t,v:t.slot,k:by&&by!==t?by.slot:-1,m:m|0,b:b|0,cr:cr|0,hum:!!(by&&by.human)})}
/* how exciting a kill is: ricochets and distance count most */
const rpScore=k=>(k.k<0?-20:0)+(k.b>0?18+k.b*12:0)+k.m*.8+(k.hum?4:0);
/* at the end of a round, cut a clip around each kill */
function rpCut(){const F=RP.frames;if(!F.length||!RP.kills.length)return;const last=RP.kills[RP.kills.length-1];
  for(const k of RP.kills){const a=k.t-RP_PRE,b=k.t+RP_POST;const fr=F.filter(f=>f.t>=a&&f.t<=b);if(fr.length<4)continue;
    let g0=null;const gs=[];for(const g of RP.grids){if(g.t<=fr[0].t)g0=g;else if(g.t<=b)gs.push(g)}
    RP.match.push({round,mi:map.idx,vm:cfg.vm||'tanks',g0,gs,fr,k,fin:k===last,score:rpScore(k)+(k===last?6:0),proto:tanks.map(t=>({...t}))})}
  if(RP.match.length>40)RP.match.splice(0,RP.match.length-40)}
/* one line about a kill: "0vler → Turtle, 1 bounce, 41 m" */
function rpLine(c){const k=c.k,nm=s=>{const C=COLORS[s];return `<span style="color:${C?C.c:'#fff'}">${esc(pname(s))}</span>`};
  if(k.k<0)return `${nm(k.v)} ${k.cr===2?'sank in a crash':k.cr?'went up with a crate':'took their own shot'}`;
  return `${nm(k.k)} → ${nm(k.v)}${k.b?`, ${k.b} bounce${k.b>1?'s':''}`:''}${k.m&&!k.cr?`, ${k.m} m`:''}`}
/* play a list of clips. kind: 'round' (loop), 'final' (once, slow motion at the kill), 'match' (loop) */
function rpPlay(list,kind,then){if(!list.length){if(then)then();return}
  if(!RP.on){RP.real={tanks,shells,mines};RP.vm0=cfg&&cfg.vm}RP.on=true;RP.kind=kind;RP.list=list;RP.ci=-1;RP.once=then||null;document.body.classList.add('rpon');rpNext()}
function rpNext(){RP.ci++;if(RP.ci>=RP.list.length){if(RP.kind!=='final'){RP.ci=0}else{const f=RP.once;RP.once=null;rpStop();if(f)f();return}}
  const c=RP.clip=RP.list[RP.ci];RP.ct=Math.max(c.fr[0].t,RP.kind==='final'?c.k.t-1.8:0);RP.gi=0;RP.lastFx=-1;RP.gsh=new Map();
  if(cfg)cfg.vm=c.vm;if(!map||map.idx!==c.mi){buildMap(c.mi);buildStatic(false)}
  if(c.g0){map.grid.set(c.g0.g);map.bhp.set(c.g0.h);map.bver++;syncBlocks();drawBlocks()}
  RP.cam=rpFrame(c);cam.z=RP.cam.z;cam.x=RP.cam.x;cam.y=RP.cam.y;document.body.classList.toggle('rpfinal',RP.kind==='final');RP.fx=RP.kind==='final'||document.body.classList.contains('rphide');
  RP.ghost=c.proto.map(t=>Object.assign({},t,{spawnT:99,cdM:0,away:false,flash:0,aimWant:null,fireT:0,wreckSmoke:0,hurtV:0,pu:null,shieldT:0,dz:0,trail:null}));
  shells=[];mines=[];tanks=RP.ghost;parts.length=0;RP.init=true;rpApply(c.fr.find(f=>f.t>=RP.ct)||c.fr[0]);RP.init=false;rpTag()}
function rpStop(){if(!RP.on)return;RP.on=false;RP.clip=null;RP.cam=null;if(RP.real){tanks=RP.real.tanks;shells=RP.real.shells;mines=RP.real.mines||[];RP.real=null;if(cfg&&RP.vm0)cfg.vm=RP.vm0}parts.length=0;document.body.classList.remove('rpon','rphide','rpfinal');const el=$('rpTag');if(el)el.classList.add('hide');const hb=$('rpHide');if(hb)hb.classList.add('hide')}
function rpApply(f){const c=RP.clip;for(const r of f.tk){const t=RP.ghost.find(x=>x.slot===r[0]);if(!t)continue;t.x=r[1];t.y=r[2];t.ang=r[3];t.tur=r[4];const was=t.alive;t.alive=!!r[5];t.hp=r[6];t.sinkT=r[7];if(was&&!t.alive&&f.t>RP.lastFx){rpBoom(t)}}
  mines=(f.mn||[]).map(r=>({id:r[0],x:r[1],y:r[2],owner:RP.ghost.find(x=>x.slot===r[3])||RP.ghost[0],armed:!!r[4],age:r[5]}));
  const seen=new Set();shells=f.sh.map(r=>{seen.add(r[0]);let s=RP.gsh.get(r[0]);const ow=RP.ghost.find(x=>x.slot===r[5])||RP.ghost[0];
    if(!s){s={id:r[0],x:r[1],y:r[2],vx:r[3],vy:r[4],owner:ow,b:0,age:1,trail:[],k:r[6],r:r[7]};RP.gsh.set(r[0],s);if(!RP.init){if(RP.fx)rpQuiet(()=>SFX.shot(ow.x,r[6]));ow.recoil=1;parts.push({k:'flash',x:r[1],y:r[2],life:.08,age:0,r:40})}}
    else if(RP.fx&&((Math.sign(r[3])!==Math.sign(s.vx)&&Math.abs(s.vx)>5)||(Math.sign(r[4])!==Math.sign(s.vy)&&Math.abs(s.vy)>5))){rpQuiet(()=>SFX.bounce&&SFX.bounce(r[1]));sparkBurst(r[1],r[2],6,'#ffd27a',200)}
    s.trail.push({x:s.x,y:s.y});if(s.trail.length>7)s.trail.shift();s.x=r[1];s.y=r[2];s.vx=r[3];s.vy=r[4];return s});
  for(const [id,s] of RP.gsh)if(!seen.has(id)){sparkBurst(s.x,s.y,8,'#ffd27a',240);RP.gsh.delete(id)}
  while(RP.gi<c.gs.length&&c.gs[RP.gi].t<=f.t){const g=c.gs[RP.gi++];map.grid.set(g.g);map.bhp.set(g.h);map.bver++;syncBlocks();drawBlocks()}
  RP.lastFx=f.t;
}
/* camera: one still frame per clip that fits the shooter, the target and the whole path of the shot */
function rpFrame(c){const k=c.k;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add=(x,y)=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)};
  const from=c.k.t-1.6;for(const f of c.fr){if(f.t<from)continue;for(const r of f.tk)if(r[0]===k.v||r[0]===k.k)add(r[1],r[2]);for(const s of f.sh)if(k.k<0||s[5]===k.k)add(s[1],s[2])}
  if(x0>x1){return {z:ZFULL,x:W/2,y:H/2}}const pad=170;return camClamp((x0+x1)/2,(y0+y1)/2,clamp(Math.min(VW/(x1-x0+pad*2),VH/(y1-y0+pad*2)),isHuge()?ZFULL:1,1.6))}
function rpBoom(t){if(RP.fx&&SFX.boom)rpQuiet(()=>SFX.boom(t.x));parts.push({k:'flash',x:t.x,y:t.y,life:.22,age:0,r:160},{k:'light',x:t.x,y:t.y,life:.8,age:0,r:280},{k:'ring',x:t.x,y:t.y,life:.5,age:0,r:20,R:160});
  for(let i=0;i<20;i++){const a=rnd(0,6.28),s=rnd(30,170);parts.push({k:'fire',x:t.x+rnd(-10,10),y:t.y+rnd(-10,10),vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.35,.9),age:0,r:rnd(14,30)})}
  for(let i=0;i<14;i++){const a=rnd(0,6.28),s=rnd(20,90);parts.push({k:'smoke',x:t.x,y:t.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(1,2),age:0,r:rnd(14,24),g:rnd(20,40),dark:true})}
  sparkBurst(t.x,t.y,28,'#ffe0a0',520)}
/* replay sounds are quieter, and the round screen loop stays almost silent */
function rpQuiet(fn){if(!AU.ac||!AU.sfx){fn();return}const g=AU.sfx.gain,v=g.value;g.value=v*.8;try{fn()}finally{setTimeout(()=>{g.value=v},40)}}
function rpTick(dt){const c=RP.clip;if(!c)return;let sp=1;
  if(RP.kind==='final'){const d=RP.ct-c.k.t,e=x=>x<=0?0:x>=1?1:x*x*(3-2*x);sp=1-.72*(d<-.25?e((d+.4)/.15):e((.55-d)/.2))}
  if(RP.kind==='final'&&rpSkipAsk()){const f=RP.once;RP.once=null;rpStop();if(f)f();return}
  RP.ct+=dt*sp;const F=c.fr;let f=null;for(let i=F.length-1;i>=0;i--)if(F[i].t<=RP.ct){f=F[i];break}
  if(f&&f!==RP.lastF){RP.lastF=f;rpApply(f)}updateParts(dt*sp);
  if(RP.ct>=F[F.length-1].t+(RP.kind==='final'?.6:.35))rpNext()}
function rpTag(){let el=$('rpTag');if(!el){el=document.createElement('div');el.id='rpTag';document.body.appendChild(el)}
  const c=RP.clip,n=RP.list.length,i=RP.ci+1;const lead=RP.kind==='final'?'Final kill':RP.kind==='round'?(RP.ci===0?'★ Play of the round':`Replay ${i} of ${n}`):(c.fin?`Round ${c.round}: winning kill`:`Round ${c.round} replay`)+` <i>${i}/${n}</i>`;
  el.innerHTML=RP.kind==='final'?`<b>▶</b> Final kill<i>${document.body.classList.contains('padmode')?'A':document.body.classList.contains('touch')?'Tap':'Enter'} to skip</i>`:`<b>▶</b> ${lead}<span>${rpLine(c)}</span>`;el.classList.remove('hide');el.classList.toggle('fade',RP.kind!=='final');el.style.animation='none';void el.offsetWidth;el.style.animation='';
  let hb=$('rpHide');if(!hb){hb=document.createElement('button');hb.id='rpHide';hb.className='ghost';hb.addEventListener('click',()=>rpToggleHide());document.body.appendChild(hb)}
  hb.classList.toggle('hide',RP.kind==='final');rpHideLabel()}
function rpHideLabel(){const hb=$('rpHide');if(!hb)return;const hide=document.body.classList.contains('rphide');hb.innerHTML=hide?'<span class="gp" data-k="n"></span>Show results':'<span class="gp" data-k="n"></span>Hide results';rpHidePlace();setTimeout(rpHidePlace,60)}
/* "Hide results" sits in the results' own button row (so it never covers the boxes); "Show results" floats in the corner */
function rpHidePlace(){const hb=$('rpHide');if(!hb)return;const row=!document.body.classList.contains('rphide')&&[$('rrBtns'),$('overBtns')].find(r=>r&&r.offsetParent);
  if(row){if(hb.parentElement!==row)row.appendChild(hb);hb.classList.add('inrow')}else{if(hb.parentElement!==document.body)document.body.appendChild(hb);hb.classList.remove('inrow')}}
function rpToggleHide(){if(!RP.on||RP.kind==='final')return;document.body.classList.toggle('rphide');RP.fx=document.body.classList.contains('rphide');SFX.blip&&SFX.blip(1.2);rpHideLabel()}
/* skipping the final kill (and the champion screen after it): Enter, Space, a tap, a click or A */
let rpSkipReq=false;function rpSkipAsk(){let p=false;try{for(const g of navigator.getGamepads?navigator.getGamepads():[])if(g&&g.buttons[0]&&g.buttons[0].pressed)p=true}catch(_){}if(p&&!RP.padHeld){RP.padHeld=true;rpSkipReq=true}else if(!p)RP.padHeld=false;const r=rpSkipReq;rpSkipReq=false;return r}
addEventListener('keydown',e=>{if((e.code==='Enter'||e.code==='Space'||e.code==='NumpadEnter')&&state==='matchEnd'){rpSkipReq=true;if(!RP.on&&typeof stTimer!=='undefined'&&stTimer>.3&&stTimer<10)stTimer=.3}},true);
addEventListener('pointerdown',e=>{if(state==='matchEnd'){rpSkipReq=true;if(!RP.on&&typeof stTimer!=='undefined'&&stTimer>.3&&stTimer<10)stTimer=.3}},true);
/* the three moments */
function rpRoundScreen(){const L=RP.match.filter(c=>c.round===round).sort((a,b)=>b.score-a.score).slice(0,3);rpPlay(L,'round')}
function rpFinal(then){const c=RP.match.filter(x=>x.round===round&&x.fin).pop();if(!c){then();return}rpPlay([c],'final',then)}
function rpMatchLoop(){const L=RP.match.slice().sort((a,b)=>a.round-b.round||a.k.t-b.k.t);rpPlay(L,'match')}
addEventListener('keydown',e=>{if((e.key==='h'||e.key==='H')&&RP.on&&!e.target.closest('input,textarea'))rpToggleHide()});
