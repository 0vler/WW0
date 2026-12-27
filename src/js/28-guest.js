// ---- guest side: send controls, show the host's game ----
function guestInputTick(){
  const me=tanks.find(t=>t.slot===NET.mySlot);
  if(NET.gpad==null||!pads()[NET.gpad]){const k=pads().findIndex(g=>g);NET.gpad=k>=0?k:null}
  const I=readInput({ctrl:GUEST_CTL[NET.ctlIdx],pad:NET.gpad,x:me?me.x:W/2,y:me?me.y:H/2,tur:me?me.tur:undefined});
  if(I.fire&&!NET.lastFire){NET.fc++;const now=performance.now(),k=puOf(me);if(me&&me.alive&&!isAir(me)&&NET.prev&&NET.prev.st==='p'&&!gunOff(me,I.aim!=null?I.aim:NET.myAim)&&now-(NET.shotT||0)>TUNE.cooldown*1000*(vk(me).reload||1)*(k==='rapid'?.5:1)*((rldN(NET.prev&&NET.prev.vm===1?'boats':'tanks')[NET.hostRl|0]||{v:1}).v)){NET.shotT=now;{const gp=store.get('gPf','');if(gp)pfAdd(gp,{shots:1})}fxShot(me,k==='big'||k==='boom'||k==='triple'||k==='rapid'?k:'n')}}NET.lastFire=I.fire;
  NET.in=I;NET.myAim=I.aim!=null?I.aim:(I.lock?NET.myAim:null);
}
function guestSend(now){
  if(NET.mode!=='guest'||!NET.room||now-NET.sendT<33||!NET.in)return;NET.sendT=now;const I=NET.in;
  NET.room.presence({role:'guest',in:[Math.round(I.mx*100)/100,Math.round(I.my*100)/100,I.aim==null?null:Math.round(I.aim*1000)/1000,I.fire?1:0,I.lock?1:0,NET.fc,I.kb?1:0],ctl:GUEST_CTL[NET.ctlIdx],nm:myName(),rq:NET.rq||null,gid:NET.gid,tid:NET.tid||(NET.tid=(()=>{let v='';try{v=sessionStorage.getItem('ww0.tid')||''}catch(_){}if(!/^[a-z0-9]{8}$/.test(v)){v=Math.random().toString(36).slice(2,10).padEnd(8,'0');try{sessionStorage.setItem('ww0.tid',v)}catch(_){}}return v})()),ch:NET.chOut,pr:NET.pReq,ur:NET.uReq||0,qv:NET.qp?[QPV.p,QPV.a]:null,qi:NET.qp?idleSec():null,qc:NET.qp&&QPV.ask?QPV.ask:null,qy:NET.qp?QPV.ans:null,cq:NET.cq||null,cy:NET.cy||null,rd:NET.ready?1:0,rr:NET.qp?NET.rrReady|0:0,qg:NET.qp&&QP.myPings?QP.myPings:null,lv:NET.lvOut?[NET.lvOut.id,NET.lvOut.n,NET.lvOut.p]:null,pt:Math.round(performance.now()),rt:Math.round(NET.rtt)}).catch(()=>{});
}
let INTERP=110;// grows when snapshots arrive unevenly (bad connection), shrinks back when they're smooth
function netJitter(){const S=NET.snaps,n=S.length;if(n<2)return;const d=S[n-1].t-S[n-2].t;NET.gapAvg=NET.gapAvg?NET.gapAvg*.9+d*.1:d;NET.gapDev=NET.gapDev!=null?NET.gapDev*.9+Math.abs(d-NET.gapAvg)*.1:0;
  const want=clamp(NET.gapAvg*1.6+NET.gapDev*3+20,80,320);INTERP+=(want-INTERP)*(want>INTERP?.3:.03)}
// your own tank moves on your screen right away (prediction); when the host's view disagrees it is nudged back smoothly
function predStep(dt,me){const st=NET.prev&&NET.prev.st;
  if(!me||!me.alive||st!=='p'||!NET.in){NET.pred=null;return}
  let P=NET.pred;if(!P)P=NET.pred={vk:me.vk,x:me.x,y:me.y,vx:me.vx,vy:me.vy,ang:me.ang,tur:me.tur,human:true,hist:[],cx:0,cy:0};
  P.pu=me.pu;const I={...NET.in};if(me.dz>0){I.mx=-I.mx;I.my=-I.my}driveVel(P,I,dt);
  const ox=P.x,oy=P.y;P.x+=P.vx*dt;P.y+=P.vy*dt;pushBody(P,vk(me).radius());
  for(const o of tanks){if(o===me||!o.alive||vk(o).layer!==vk(me).layer||(isAir(me)&&isAir(o)))continue;const dx=P.x-o.x,dy=P.y-o.y,d=Math.hypot(dx,dy),m=vk(me).radius()+vk(o).radius();if(d<m&&d>0){P.x+=dx/d*(m-d);P.y+=dy/d*(m-d)}}
  const k=Math.min(1,dt*7),ax=P.cx*k,ay=P.cy*k,aa=(P.ca||0)*k;P.cx-=ax;P.cy-=ay;P.x+=ax;P.y+=ay;P.ca=(P.ca||0)-aa;P.ang+=aa;for(const h of P.hist){h.x+=ax;h.y+=ay;h.a+=aa}pushBody(P,vk(me).radius());
  const now=performance.now();P.hist.push({t:now,x:P.x,y:P.y,a:P.ang});while(P.hist.length&&P.hist[0].t<now-1500)P.hist.shift();
  const last=NET.snaps[NET.snaps.length-1];
  if(last&&last!==NET.predSnap){NET.predSnap=last;const e=last.g.tk.find(x=>Array.isArray(x)&&x[0]===NET.mySlot);
    if(e){const tt=last.t-clamp(NET.rtt||100,20,900)-20;let h=null;for(const q of P.hist){if(q.t<=tt)h=q;else break}
      if(h){const ex=num(e[1],0,W)-h.x,ey=num(e[2],0,H)-h.y,d=Math.hypot(ex,ey);
        if(window.__predLog)__predLog.push([Math.round(performance.now()),Math.round(ex),Math.round(ey),Math.round(P.x),Math.round(h.x)]);if(d>140){P.x+=ex;P.y+=ey;P.cx=P.cy=0;for(const q of P.hist){q.x+=ex;q.y+=ey}}else if(d>1.5){P.cx=ex;P.cy=ey}const ea=angDiff(h.a,num(e[3],-2e3,2e3)/100);P.ca=Math.abs(ea)>.03?ea:0;/* heading drifts too: nudge it back like the position */}}}
  const moved=Math.hypot(P.x-me.x,P.y-me.y);me.x=P.x;me.y=P.y;me.vx=P.vx;me.vy=P.vy;me.ang=P.ang;return moved}
function applySnap(g){
  const P=NET.prev;
  const lz=typeof g.lv==='string'?SIZES.find(z=>g.lv.length===z.w*z.h):null;const lvl=lz&&LV_RE.test(g.lv)&&spOk(spN(g.lv))?{n:'Custom',rows:Array.from({length:lz.h},(_,y)=>g.lv.slice(y*lz.w,y*lz.w+lz.w))}:null;
  const mi=lvl?(g.m|0):MAPS[g.m|0]?g.m|0:0;
  const newRound=!P||P.r!==g.r||P.m!==g.m;
  cfg={vm:VM_OF[g.vm]||'tanks',hp:clamp(g.hp|0,1,9),wins:clamp(g.w|0,1,10),teams:g.tms===1,blastR:clamp(g.br|0,1,3),blind:g.bl>=1,dark:g.bl===2};
  if(Array.isArray(g.nm))for(let i=0;i<MAXP;i++)NAMES[i]=cleanName(g.nm[i]);scores=Array.isArray(g.sc)?g.sc.slice(0,MAXP).map(v=>v|0):Array(MAXP).fill(0);
  if(newRound){cam.snap=true;NET.introT=performance.now();
    buildMap(mi,lvl);buildStatic(false);parts=[];$('feed').innerHTML='';NET.shellObjs=new Map();
    tanks=g.tk.filter(x=>Array.isArray(x)&&COLORS[x[0]]).map(x=>({slot:x[0],col:COLORS[x[0]],x:num(x[1],0,W),y:num(x[2],0,H),ang:num(x[3],-2e3,2e3)/100,tur:num(x[4],-2e3,2e3)/100,vk:VEHICLES[x[16]]?x[16]:'tank',hp:x[5]|0,alive:!!x[6],vx:0,vy:0,flash:0,recoil:0,tread:0,lastMark:0,smokeT:0,hurtV:0,human:true,ctrl:'',kills:0,spawnT:0}));if(typeof g.bob==='number'&&g.bob>=0){const b=tanks.find(t=>t.slot===g.bob);if(b){b.bob=true;b.col=BOB_COL}}
    musGame();tanks.forEach((t,i)=>SFX.spawn(t.x,i));
    pickups=[];mines=[];
    if(!P){NET.kfShown=Math.max(0,...(Array.isArray(g.kf)?g.kf.map(e=>Array.isArray(e)?e[0]|0:0):[0]))}
  }
  if(Array.isArray(g.sx)){const top=g.sx.reduce((m,e)=>Array.isArray(e)?Math.max(m,e[0]|0):m,0);if(NET.sxShown==null||top<NET.sxShown)NET.sxShown=top;else for(const e of g.sx)if(Array.isArray(e)&&(e[0]|0)>NET.sxShown&&(e[1]==='bump'||e[1]==='ram')){NET.sxShown=e[0]|0;SFX[e[1]](num(e[2],0,W),num(e[3],0,100)/100)}}
  {const aw=Array.isArray(g.aw)?g.aw:[];for(const t of tanks)t.away=aw.includes(t.slot)}
  applyBlocks(g.bk);flApply(g.fl);
  let dirty=newRound;
  for(const x of g.tk){if(!Array.isArray(x))continue;const t=tanks.find(q=>q.slot===x[0]);if(!t)continue;
    t.team=x[12]===0||x[12]===1?x[12]:-1;t.tag=String(x[9]||'').slice(0,20);t.desc=String(x[10]||'').slice(0,30);t.label=t.tag;t.isBot=/^(Easy|Normal|Hard|Insane|Brutal) /.test(t.desc);
    const hp=x[5]|0,alive=!!x[6];
    if(!newRound){
      if(alive&&hp<t.hp){fxHit(t,num(x[1],0,W),num(x[2],0,H),0,0,false,t.hp-hp);dirty=true}
      if(alive&&t.alive&&hp>t.hp){parts.push({k:'text',x:t.x,y:t.y-50,vx:0,vy:-60,life:.9,age:0,s:'+'+(hp-t.hp),c:PU.repair.c});SFX.pick(t.x,1.3);sparkBurst(t.x,t.y,14,PU.repair.c,260);dirty=true}
      if(t.alive&&!alive){t.x=num(x[1],0,W);t.y=num(x[2],0,H);fxHit(t,t.x,t.y,0,0,true);fxKill(t);dirty=true}
    }
    {const ki=(x[13]|0)-1,k=PU_KEYS[ki]||null,v=x[14]|0;const was=puOf(t);
      if(!newRound&&alive&&k&&k!==was)fxGrab(t,k);
      if(!newRound&&alive&&was==='shield'&&!k&&hp>=t.hp)fxShield(t,t);
      t.pu=k?{k,n:v<0?-v:null,t:v>=0?v/100:null,T:1}:null;
      const dz=num(x[15]|0,0,600)/10;if(!newRound&&alive&&dz>0&&!(t.dz>0))fxGrab(t,'dizzy');t.dz=dz}
    t.hp=hp;t.alive=alive;
  }
  {const M0=new Map(mines.map(m=>[m.id,m])),now=performance.now();mines=(Array.isArray(g.mn)?g.mn:[]).filter(a=>Array.isArray(a)&&COLORS[a[3]]).map(a=>{const o=M0.get(a[0]);if(!o)SFX.mine(num(a[1],0,W));return {id:a[0],x:num(a[1],0,W),y:num(a[2],0,H),owner:{col:COLORS[a[3]],slot:a[3]},armed:!!a[4],g:1,t0:o?o.t0:now-num(a[5],0,1e5)*10,armT:1}})}
  {const P2=new Map(pickups.map(p=>[p.id,p]));pickups=(Array.isArray(g.pu)?g.pu:[]).filter(Array.isArray).map(a=>({id:a[0],k:(a[1]|0)<0?'mystery':PU_KEYS[a[1]]||'speed',x:num(a[2],0,W),y:num(a[3],0,H),age:num(a[4],0,999)/10}));
    if(!newRound&&pickups.some(p=>!P2.has(p.id)))SFX.puSpawn(W/2)}
  const prevSh=new Map((P&&!newRound&&Array.isArray(P.sh)?P.sh:[]).map(s=>[s[0],s]));
  for(const s of g.sh){if(!Array.isArray(s))continue;const p=prevSh.get(s[0]);
    if(!p){const ow=tanks.find(t=>t.slot===s[5]);if(ow&&!newRound&&!(ow.slot===NET.mySlot&&performance.now()-(NET.shotT||0)<900))fxShot(ow,SH_K[s[7]|0]||'n')}
    else if((s[6]|0)>(p[6]|0)){SFX.bounce(s[1]);sparkBurst(num(s[1],0,W),num(s[2],0,H),7,(COLORS[s[5]]||COLORS[0]).l,240)}
    prevSh.delete(s[0])}
  for(const p of prevSh.values()){const x=num(p[1],0,W),y=num(p[2],0,H);if(p[7]===2)blastFx(x,y,0,.8);else sparkBurst(x,y,8,'#ffd27a');NET.shellObjs.delete(p[0])}
  if(Array.isArray(g.bn)&&(g.bn[0]|0)>0&&(g.bn[0]|0)!==NET.bnShown){NET.bnShown=g.bn[0]|0;showAnnounce(String(g.bn[1]),g.bn[2],g.bn[3])}
  if(Array.isArray(g.kf))for(const e of g.kf){if(Array.isArray(e)&&(e[0]|0)>NET.kfShown){NET.kfShown=e[0]|0;const by=tanks.find(t=>t.slot===e[1]),v=tanks.find(t=>t.slot===e[2]);if(v)feed(by,v,num(e[3],0,999)|0,num(e[4],0,9)|0,e[5]===1,e[6]===2?2:e[6]===1);guestPfFeed(e)}}
  if(!P||g.st!==P.st){
    if(g.st==='c')guestPfStart(g);
    if(g.st==='o'){showOver(g);guestPfMatch(g)}else $('over').classList.add('hide');
    if(g.st==='w'){guestRoundStats(g);guestPfRound(g)}else $('rres').classList.add('hide');
    if(g.st==='z')banner('Paused by '+(typeof g.pb==='string'&&g.pb?esc(cleanName(g.pb)):'host'));else if(P&&P.st==='z')$('banner').classList.add('off');
  }
  if(dirty)hud();
  if(g.st==='p')musicCheck();
  NET.prev=g;
}
function clientStep(dt){
  updateParts(dt);
  const S=NET.snaps;if(!S.length)return;
  const rt=performance.now()-INTERP;
  for(const s of S){if(!s.done&&s.t<=rt){s.done=true;applySnap(s.g)}}
  while(S.length>2&&S[1].t<=rt)S.shift();
  const a=S[0];if(!a.done)return;
  const b=S.find(s=>s.t>rt)||a;const k=b===a?0:clamp((rt-a.t)/(b.t-a.t),0,1);
  for(const ta of a.g.tk){if(!Array.isArray(ta))continue;const t=tanks.find(q=>q.slot===ta[0]);if(!t)continue;
    const tb=(b.g.tk.find(x=>Array.isArray(x)&&x[0]===ta[0]))||ta;
    if(!t.alive){updateTank(t,dt);continue}
    const nx=lerp(num(ta[1],0,W),num(tb[1],0,W),k),ny=lerp(num(ta[2],0,H),num(tb[2],0,H),k);const moved=Math.hypot(nx-t.x,ny-t.y);
    t.x=nx;t.y=ny;const a0=num(ta[3],-2e3,2e3)/100,a1=num(tb[3],-2e3,2e3)/100,u0=num(ta[4],-2e3,2e3)/100,u1=num(tb[4],-2e3,2e3)/100;
    t.ang=a0+angDiff(a0,a1)*k;t.tur=u0+angDiff(u0,u1)*k;t.vx=num(ta[7],-999,999);t.vy=num(ta[8],-999,999);
    if(ta[0]===NET.mySlot&&NET.myAim!=null&&NET.prev&&(NET.prev.st==='p'||NET.prev.st==='c')&&!vk(t).gate)t.tur=NET.myAim;// your own turret answers instantly (not while paused)// your own turret answers instantly
    if(ta[0]===NET.mySlot&&NET.pred){const m2=predStep(dt,t);if(m2!=null&&m2<40){t.tread+=m2;treadFx(t,m2)}}
    else if(moved<40){t.tread+=moved;treadFx(t,moved)}
    if(ta[0]===NET.mySlot&&!NET.pred)predStep(dt,t);
    if(puOf(t)==='speed'&&Math.hypot(t.vx,t.vy)>120&&Math.random()<.5)parts.push({k:'spark',x:t.x-t.vx*.08+rnd(-8,8),y:t.y-t.vy*.08+rnd(-8,8),vx:-t.vx*.6,vy:-t.vy*.6,life:.15,age:0,c:PU.speed.c});
    t.flash=Math.max(0,t.flash-dt*4);t.recoil=Math.max(0,t.recoil-dt*6);t.hurtV=Math.max(0,t.hurtV-dt*2.2);t.spawnT=(t.spawnT||0)+dt;
  }
  const ms=(rt-a.t)/1000;
  shells=a.g.sh.filter(Array.isArray).map(sa=>{let o=NET.shellObjs.get(sa[0]);
    if(!o){const k=SH_K[sa[7]|0]||'n';o={id:sa[0],trail:[],x:0,y:0,k,r:shellSpec(k).r};NET.shellObjs.set(sa[0],o)}
    o.owner=tanks.find(t=>t.slot===sa[5])||{col:COLORS[0]};o.vx=num(sa[3],-999,999);o.vy=num(sa[4],-999,999);
    const sb=b.g.sh.find(x=>Array.isArray(x)&&x[0]===sa[0]);
    if(sb&&b!==a){o.x=lerp(num(sa[1],0,W),num(sb[1],0,W),k);o.y=lerp(num(sa[2],0,H),num(sb[2],0,H),k)}
    else{o.x=num(sa[1],0,W)+num(sa[3],-999,999)*Math.min(ms,.1);o.y=num(sa[2],0,H)+num(sa[4],-999,999)*Math.min(ms,.1)}
    o.trail.push({x:o.x,y:o.y});if(o.trail.length>7)o.trail.shift();return o});
}
