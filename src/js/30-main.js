// ================= main loop =================
let last=performance.now(),acc=0;
var SIMT=0;// game clock (stops while paused)
function step(dt){
  DT=dt;SIMT+=dt;
  if(state==='countdown'){const was=stTimer;stTimer-=dt;for(const n of [3,2,1])if(was>n*.8&&stTimer<=n*.8)announce('cd',n,0);if(stTimer<=0){state='play';announce('go',0,0)}}
  if(state==='play'){learnT-=dt;if(learnT<=0){learnT=.25;learnSample()}recSample(dt);rpRec(dt)}
  if(state==='matchEnd'&&RP.on){rpTick(dt)}
  else if(state==='play'||state==='countdown'||state==='roundEnd'||state==='matchEnd'){
    tanks.forEach(t=>updateTank(t,dt));updateShells(dt);updateParts(dt);if(state==='play'){updatePickups(dt);musicCheck()}
    if(state==='play'){if(roundOver()){timeScale=.3;state='slowmo';stTimer=.8;popShells();hud()}}
    else if(state==='roundEnd'||state==='matchEnd'){stTimer-=dt;if(stTimer<=0){if(state==='matchEnd')showOver();else showRoundStats()}}
  }else if(state==='resuming'){const n=Math.ceil(RES.t);if(n!==RES.n&&n>0){RES.n=n;announce('cd',n)}RES.t-=dt;if(RES.t<=0){state=RES.to;announce('go',0,0)}
  }else if(state==='rwait'){if(RP.on)rpTick(dt);else updateParts(dt);if(NET.qp)rrQpTick();if(RR.auto>0){RR.auto-=dt;$('rcont').style.setProperty('--p',(1-Math.max(0,RR.auto)/(RR.autoT||1)).toFixed(3));if(RR.auto<=0)continueRound()}}
  else if(state==='slowmo'){rpRec(dt);tanks.forEach(t=>updateTank(t,dt));updateShells(dt);updateParts(dt);stTimer-=dt/timeScale;if(stTimer<=0){timeScale=1;endRound()}}
  else if(state==='over'&&RP.on)rpTick(dt);
  else if(state==='menu'||state==='over')updateParts(dt);
  engineSound();
}
let learnT=0,learnSaveT=0;
// ---- play recorder (developer tool): samples every human tank 20 times a second, plus every shot ----
var REC={locks:new Map(),on:store.get('recOn',false),rows:[],ev:[],rounds:0,t:0,acc:0,lastRound:-1};
const r1=v=>Math.round(v),r2=v=>Math.round(v*100)/100;
const REC_RULES=()=>{const o={};for(const k of RKEYS)o[k]=eval(k);o.puOff=puOff.slice();return o};
const recEv=(...a)=>{if(REC.on&&cfg&&(state==='play'||state==='slowmo'||state==='roundEnd')&&REC.ev.length<400000)REC.ev.push([r2(REC.t),...a])};
// what tank t can actually see right now: bitmask of tank slots (Blind: its cone and small circle; Normal: clear line of sight)
function recSeen(t){let m=0;for(const o of tanks){if(o===t||!o.alive)continue;if(cfg.blind?blindSeesPt(t,o.x,o.y,10):los(t.x,t.y,o.x,o.y,0))m|=1<<o.slot}return m}
function recLast(){if(REC.on&&cfg)REC.last=tanks.filter(t=>t.st).map(t=>[t.slot,pname(t.slot),t.st.shots,t.st.hits,t.st.kills,t.alive?1:0,t.hp])}
function recSample(dt){if(!REC.on||!cfg)return;REC.acc+=dt;REC.t+=dt;if(REC.acc<.05)return;REC.acc=0;if(REC.rows.length>300000)return;/* 20 samples a second: about 80 minutes with 5 players */
  const ping=t=>t.ctrl==='Online'?((NET.info.get(t.peer)||{}).rt|0):0;
  if(round!==REC.lastRound){if(REC.last)REC.rows.push(['S',REC.lastRound,REC.last]);REC.lastRound=round;REC.rounds++;
    REC.grid=Array.from(map.grid);REC.bver=map.bver;
    REC.rows.push(['R',round,map.n||'',tanks.length,cfg.aim===false?0:1,tanks.filter(t=>t.human).map(t=>[t.slot,pname(t.slot),t.ctrl==='Online'?'Online '+(t.gctl||''):t.ctrl,ping(t),recTag(pname(t.slot))]),tanks.filter(t=>t.bot).map(t=>[t.slot,t.bot.level,t.bot.style]),cfg.blind?1:0,REC_RULES(),
      {gw:GW,gh:GH,cell:CELL,g:REC.grid.join(''),shp:REC.grid.map((v,c)=>v===T_SHAPE?[c,map.shp[c]]:null).filter(Boolean),teams:cfg.teams?tanks.map(t=>[t.slot,t.team]):null,pk:pickups.map(p=>[p.k,r1(p.x),r1(p.y)])}])}
  if(map.bver!==REC.bver){REC.bver=map.bver;const ch=[];for(let c=0;c<map.grid.length;c++)if(map.grid[c]!==REC.grid[c]){ch.push([c,map.grid[c]]);REC.grid[c]=map.grid[c]}if(ch.length)REC.ev.push([r2(REC.t),'G',ch])}
  recLast();
  for(const t of tanks){if(!t.alive)continue;const I=t.lastI||{};
    REC.rows.push([r2(REC.t),t.slot,r1(t.x),r1(t.y),r1(t.vx),r1(t.vy),r2(t.ang),r2(t.tur),r2(I.mx||0),r2(I.my||0),I.aim==null?null:r2(I.aim),I.fire?1:0,t.hp,puOf(t)||'',t.bot?(t.bot.mode||'')[0]||'':'',recSeen(t),t.cd>0?1:0,ping(t)])}}
const REC_TAGS=['New','Casual','Good','Expert'];
const recTag=n=>(store.get('recTags',{})||{})[String(n||'').toLowerCase()]||'';
function recTagsUI(){const el=$('recTags');if(!el)return;const names=[...new Set(slotCfg.filter(s=>s.c!=='Off'&&!isBotC(s.c)).map((s,i)=>s.name).filter(Boolean))];
  el.innerHTML=names.length?'<small>How good is each player? (helps match bot levels to real people)</small>'+names.map(n=>`<div class="rtag"><b>${esc(n)}</b>${REC_TAGS.map(k=>`<button class="ghost sm${recTag(n)===k?' on':''}" data-rt="${esc(n)}" data-k="${k}">${k}</button>`).join('')}</div>`).join(''):'<small>Give players names in the lobby to tag how good each one is.</small>'}
function recUI(){recTagsUI();const min=REC.rows.filter(r=>typeof r[0]==='number').length/20/Math.max(1,tanks.length||2)/60;$('recOn').textContent=REC.on?'⏺ Recording: On':'Recording: Off';$('recOn').classList.toggle('on',REC.on);$('recInfo').textContent=REC.rows.length?`${min.toFixed(1)} min recorded, ${REC.ev.filter(e=>e[1]==='F').length} shots`:'Nothing recorded yet.'}
$('recOn').addEventListener('click',()=>{REC.on=!REC.on;if(!REC.on)REC.locks.clear();store.set('recOn',REC.on);recUI();$('recMsg').textContent=REC.on?'Recording starts with your next round. Play normally, a few matches is plenty.':''});
$('recClr').addEventListener('click',()=>{REC.rows=[];REC.ev=[];REC.rounds=0;recUI();$('recMsg').textContent='Cleared.'});
$('recDl').addEventListener('click',async()=>{if(REC.last){REC.rows.push(['S',REC.lastRound,REC.last]);REC.last=null}if(!REC.rows.length){$('recMsg').textContent='Play a round with recording on first.';return}
  const data=JSON.stringify({ww0rec:1,ww0ver:5,note:'R rows = round start [R,round,map,tanks,aim,humans[slot,name,ctrl,pingMs,skillTag],bots[slot,level,style],blind,rules,arena{gw,gh,cell,g (grid digits 0 floor 1 wall 2 crate 3 pit 4 hole 5 shape),shp,teams,pk}]; S rows = round end [S,round,[slot,name,shots,hits,kills,alive,hp]]. Sample rows every 1/20 s for EVERY tank (bots too). seenMask bit n = can actually see tank slot n. botMode h hunt f fight c cover. Events: F fire [t,F,slot,shellId,x,y,vx,vy,kind,maxBounce,angle]; B bounce [t,B,id,x,y,vx,vy]; E shell end [t,E,id,how,hitSlot,bounces,x,y]; H hit [t,H,victim,by,shellId,hit|kill|shield,bounces,kind]; P power up grab [t,P,slot,kind]; G arena change [t,G,[[cell,type]]]',cols:'t,slot,x,y,vx,vy,ang,tur,mx,my,aim,fire,hp,powerUp,botMode,seenMask,reloading,pingMs',speed:TUNE.speed,shellSpeed:TUNE.shellSpeed,radius:TUNE.radius,cooldown:TUNE.cooldown,blindHalf:BLIND.half,blindNear:BLIND.near,rows:REC.rows,ev:REC.ev});
  const fn='ww0-recording-'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.json';
  if(window.claude&&typeof window.claude.use==='function'){let dl=null;try{dl=await window.claude.use('downloads')}catch(e){}if(dl){try{await dl.save({filename:fn,data});$('recMsg').textContent='Saved '+fn+'. Send it to Claude.'}catch(e){$('recMsg').textContent='Download was cancelled.'}return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);$('recMsg').textContent='Downloaded '+fn+'. Send it to Claude.'});
$('recTags').addEventListener('click',e=>{const b=e.target.closest('button[data-rt]');if(!b)return;const T=store.get('recTags',{})||{},k=b.dataset.rt.toLowerCase();T[k]=T[k]===b.dataset.k?'':b.dataset.k;store.set('recTags',T);recTagsUI()});
recUI();
setInterval(()=>{$('recTag').classList.toggle('hide',!(REC.on&&NET.mode!=='guest'&&INGAME.includes(state)))},500);
// ---- power up pickups: they appear in pairs at mirrored spots, so no side is closer ----
function puReach(){if(map.reach)return map.reach;const seen=new Uint8Array(NC),q=map.spawns.map(p=>cellOf(p.x,p.y));q.forEach(c=>seen[c]=1);
  while(q.length){const k=q.pop(),x=k%GW,y=(k/GW)|0;for(const [dx,dy] of DIRS.slice(0,4)){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const nk=ny*GW+nx,v=map.grid[nk];if(seen[nk]||!(v===0||(v===T_BLOCK&&!(map.bf[nk]&B_HOLE))))continue;seen[nk]=1;q.push(nk)}}
  return map.reach=seen}
function spawnPickups(){if(cfg&&cfg.vm==='planes')return;/* no power ups for planes yet */const on=PU_KEYS.filter(k=>!(cfg.puOff||[]).includes(k));if(!on.length)return;const R=PU_RATE[cfg.pu];const reach=puReach();
  const ok=c=>{if(map.grid[c]!==0||!reach[c])return false;const x=(c%GW)*CELL+25,y=((c/GW)|0)*CELL+25;
    if(tanks.some(t=>t.alive&&Math.hypot(t.x-x,t.y-y)<200))return false;if(pickups.some(p=>Math.hypot(p.x-x,p.y-y)<CELL*3))return false;
    if(map.spawns.some(p=>Math.hypot(p.x-x,p.y-y)<CELL*2.5))return false;return true};
  const cand=[];for(let c=0;c<NC;c++){const x=c%GW,y=(c/GW)|0,m=(GH-1-y)*GW+(GW-1-x);if(m<c)continue;if(!ok(c)||!ok(m))continue;if(m!==c&&Math.hypot((GW-1-2*x),(GH-1-2*y))<4)continue;cand.push([c,m])}
  if(cfg.puRnd){const one=[];for(let c=0;c<NC;c++)if(ok(c))one.push(c);if(!one.length)return;const c=pick(one);// Random: one pickup anywhere, any kind
    pickups.push({id:++puId,k:pick(on),x:(c%GW)*CELL+25,y:((c/GW)|0)*CELL+25,age:0});SFX.puSpawn((c%GW)*CELL);return}
  if(!cand.length)return;const [a,b]=pick(cand);const k=pick(on);const cells=a===b?[a]:[a,b];if(pickups.length+cells.length>R.max)return;
  for(const c of cells)pickups.push({id:++puId,k,x:(c%GW)*CELL+25,y:((c/GW)|0)*CELL+25,age:0});SFX.puSpawn((a%GW)*CELL)}
function updatePickups(dt){if(!cfg||!cfg.pu)return;const R=PU_RATE[cfg.pu];
  puT-=dt;if(puT<=0){puT=R.every*rnd(.8,1.2);if(pickups.length<R.max)spawnPickups()}
  for(const p of pickups){p.age+=dt;if(p.age>22){p.gone=true;parts.push({k:'flash',x:p.x,y:p.y,life:.15,age:0,r:30});continue}
    for(const t of tanks){if(!t.alive||Math.hypot(t.x-p.x,t.y-p.y)>vk(t).radius()+16)continue;if(t.bob&&p.k==='laser'&&!cfg.mys)continue;if(p.k==='repair'&&t.hp>=maxHp()){p.gone=true;parts.push({k:'text',x:t.x,y:t.y-50,vx:0,vy:-60,life:.9,age:0,s:'Full',c:PU.repair.c});SFX.pick(t.x,.9);break}/* full health: you still pick it up (so you learn what it was), it just does nothing */grab(t,p.k);p.gone=true;break}}
  pickups=pickups.filter(p=>!p.gone)}
function grab(t,k){recEv('P',t.slot,k);const D=PU[k];
  if(D.trap){// Bamboozled: controls flip for a while; it doesn't take the power up you hold
    t.dz=t.dzT=D.dur;if(t.bot){const li=Math.max(0,LEVELS.indexOf(t.bot.level));t.dzK=[3.4,2.6,1.9,1.3,.9][li]*rnd(.6,1.5);t.dzR=rnd(1.3,2.4);t.dzF=1;t.dzN=0}fxGrab(t,k);return}
  t.pu={k,t:D.dur||null,T:D.dur||1,n:D.ammo||null};fxGrab(t,k)}
// while bamboozled, driving is flipped. Bots notice after a while (slower the easier they are), then take a moment to get used to it
function dizzyIn(t,I,dt){t.dz-=dt;if(t.dz<=0){t.dz=0;return I}let flip=true;
  if(t.bot){const el=t.dzT-t.dz;if(el>t.dzK){const f=(el-t.dzK)/t.dzR;if(f>=1)flip=false;else{t.dzN-=dt;if(t.dzN<=0){t.dzN=rnd(.2,.45);t.dzF=Math.random()<1-f?1:0}flip=!!t.dzF}}}
  return flip?{...I,mx:-I.mx,my:-I.my}:I}
function fxGrab(t,k){const D=PU[k];SFX.pick(t.x);sparkBurst(t.x,t.y,16,D.c,320);parts.push({k:'ring',x:t.x,y:t.y,life:.35,age:0,r:10,R:56});parts.push({k:'text',x:t.x,y:t.y-58,vx:0,vy:-45,life:1.3,age:0,s:D.n,c:D.c})}
function nearestFoe(t){let f=null,bd=1e9;for(const o of tanks){if(!isFoe(t,o)||!o.alive)continue;const d=Math.hypot(o.x-t.x,o.y-t.y);if(d<bd){bd=d;f=o}}return f}
function learnSample(){
  const L=LEARN;
  for(const t of tanks){if(!t.human||!t.alive)continue;const f=nearestFoe(t);if(!f)continue;
    L.n++;const sp=Math.hypot(t.vx,t.vy);if(sp>40)L.move++;
    const anyVis=tanks.some(o=>o!==t&&o.alive&&los(t.x,t.y,o.x,o.y,TUNE.shellR));if(!anyVis)L.cover++;
    if(los(t.x,t.y,f.x,f.y,TUNE.shellR)){const d=Math.hypot(f.x-t.x,f.y-t.y)||1,ux=(f.x-t.x)/d,uy=(f.y-t.y)/d;L.visN++;L.dist+=d;L.app+=t.vx*ux+t.vy*uy;L.lat+=Math.abs(-t.vx*uy+t.vy*ux);L.visT+=.25}}
  if(L.n>6000)for(const k in L)L[k]*=.5;// keep recent habits
  learnSaveT+=.25;if(learnSaveT>10){learnSaveT=0;store.set('learn',L)}
}
function learnShot(t){const L=LEARN;L.shots++;const f=nearestFoe(t);if(f&&los(t.x,t.y,f.x,f.y,TUNE.shellR))L.visShots++;else if(!tanks.some(o=>o!==t&&o.alive&&los(t.x,t.y,o.x,o.y,TUNE.shellR)))L.blind++}
function engineSound(){if(AU.ac&&AU.eng){const sp=tanks.reduce((a,t)=>a+(t.alive?Math.hypot(t.vx,t.vy):0),0);const PL=cfg&&cfg.vm==='planes'&&INGAME.includes(state),n=sp/TUNE.speed*(PL?.45:1),B=cfg&&cfg.vm==='boats'&&INGAME.includes(state),T=AU.ac.currentTime;
  // boats: a softer, lower outboard hum plus the rush of water past the hulls
  AU.eng.gain.setTargetAtTime(Math.min(B?.09:.16,n*(B?.035:.06)),T,.1);AU.engOsc.frequency.setTargetAtTime(PL?52+Math.min(30,n*14):B?24+Math.min(18,n*9):34+Math.min(26,n*12),T,.2);AU.engF.frequency.setTargetAtTime(B?90+Math.min(110,n*50):110+Math.min(160,n*70),T,.2);
  if(B&&!AU.wat&&AU.noise){const s=AU.ac.createBufferSource();s.buffer=AU.noise;s.loop=true;s.playbackRate.value=.6;const f=AU.ac.createBiquadFilter();f.type='bandpass';f.frequency.value=650;f.Q.value=.6;const g=AU.ac.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(AU.sfx);s.start();AU.wat=g;AU.watF=f}
  if(AU.wat){AU.wat.gain.setTargetAtTime(B?Math.min(.07,n*.025):0,T,.25);AU.watF.frequency.setTargetAtTime(500+Math.min(700,n*220),T,.3)}}}
const INGAME=['play','countdown','roundEnd','slowmo','matchEnd','net','resuming'];
function overlays(){
  const ing=INGAME.includes(state);document.body.classList.toggle('ingame',ing);$('bPause').classList.toggle('hide',!(ing||state==='net')||touchLayout);
  if(wantTouchLayout()!==touchLayout)resize();
  const port=isTouchDev&&ing&&innerHeight>innerWidth;
  $('rotate').classList.toggle('hide',!port);
  if(port!==overlays.port){overlays.port=port;$('rotSub').textContent=NET.mode?'WW0 plays in landscape.':'WW0 plays in landscape. The game waits until you turn.'}
  $('tPause').classList.toggle('hide',!(TS.seen||isTouchDev)||!ing);
  const ct=!!NET.mode&&NET.code&&state!=='menu';$('codeTag').classList.toggle('hide',!ct);if(ct){const tx=NET.code.slice(4).toUpperCase();if($('codeTag').dataset.c!==tx){$('codeTag').dataset.c=tx;$('codeTag').innerHTML=`Code <b>${tx}</b>`}}
  $('bChat').classList.toggle('hide',!NET.mode);
}
function copyLink(btn){const link=gameLink();const done=ok=>{if(btn){const o=btn.dataset.t||btn.innerHTML;btn.dataset.t=o;btn.textContent=ok?'Link copied':'Copy failed';setTimeout(()=>{btn.innerHTML=o},1400)}};try{navigator.clipboard.writeText(link).then(()=>done(true),()=>done(false))}catch(_){done(false)}}
$('codeTag').addEventListener('click',()=>copyLink($('codeTag')));
// ---- chat: friends' messages go through the host, who sends the last few to everyone ----
const QUICK=['GG','Nice shot!','Wait!','Ready?','Oops','Rematch?','😂','👍'];
const cleanChat=v=>String(v||'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,80);
function localUsesKey(c){const L=[];if(NET.mode==='guest')L.push(keysOf(GUEST_CTL[NET.ctlIdx]));else tanks.forEach(t=>{if(t.human&&t.ctrl!=='Online')L.push(keysOf(t.ctrl,t.keys))});return L.some(k=>k&&Object.values(k).includes(c))}
/* every button gives a soft click (one sound even when its own handler plays one too) */
addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled&&AU.ac&&SFX.blip)SFX.blip(1.25)},true);
function showChat(name,slot,text){if(slot>=0&&cfg&&(INGAME.includes(state)||state==='net'||state==='paused')&&!$('rres').offsetParent&&tanks.some(t=>t.slot===slot&&t.alive)&&!RP.on){BUB[slot]={s:String(text),t:performance.now()}}const box=$('chatLog');const el=document.createElement('div');const b=document.createElement('b');b.textContent=name;b.style.color=COLORS[slot]?COLORS[slot].c:'var(--acc,#ffb020)';el.appendChild(b);el.appendChild(document.createTextNode(text));box.appendChild(el);
  setTimeout(()=>el.classList.add('old'),9000);setTimeout(()=>el.remove(),9700);while(box.children.length>6)box.firstChild.remove();SFX.blip&&SFX.blip(1.6)}
function myChatName(){if(NET.mode==='guest')return myName()||(COLORS[NET.mySlot]?COLORS[NET.mySlot].n:'Friend');const t=tanks.find(t=>t.human&&t.ctrl!=='Online');const i=slotCfg.findIndex(s=>s.c!=='Off'&&s.c!=='Online'&&!isBotC(s.c));return (t&&NAMES[t.slot])||(i>=0&&slotCfg[i].name)||'Host'}
function hostChat(name,slot,text){if(!text)return;NET.chLog.push([++NET.chId,cleanName(name)||'Friend',slot,text]);if(NET.chLog.length>10)NET.chLog.shift();showChat(cleanName(name)||'Friend',slot,text);hostSend(performance.now(),true)}
function chatSend(v){const text=cleanChat(v);if(!text||!NET.mode)return;if(NET.qp&&!QUICK.includes(text))return;const now=performance.now();if(now-(NET.chT||0)<600)return;NET.chT=now;
  if(NET.mode==='host'){const t=tanks.find(t=>t.human&&t.ctrl!=='Online');const i=slotCfg.findIndex(s=>s.c!=='Off'&&s.c!=='Online'&&!isBotC(s.c));hostChat(myChatName(),t?t.slot:i,text)}
  else{NET.chOut.push([++NET.chSeq,text]);if(NET.chOut.length>5)NET.chOut.shift();NET.sendT=0;showChat(myChatName(),NET.mySlot,text);NET.chMine=(NET.chMine||0)+1}}
function chatOpen(on){$('chatBox').classList.toggle('hide',!on);$('chatIn').parentElement.classList.toggle('hide',!!NET.qp);if(on){$('chatQ').innerHTML=QUICK.map(q=>`<button class="ghost" data-q="${esc(q)}">${esc(q)}</button>`).join('');keys.clear();if(inMode!=='pad')setTimeout(()=>$('chatIn').focus(),0);else setTimeout(()=>{const b=$('chatQ').querySelector('button');if(b)uiFocus(b)},0)}else{$('chatIn').value='';$('chatIn').blur()}}
$('bPause').addEventListener('click',()=>togglePause());
$('bChat').addEventListener('click',()=>chatOpen($('chatBox').classList.contains('hide')));
$('chatSend').addEventListener('click',()=>{chatSend($('chatIn').value);chatOpen(false)});
$('chatIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();chatSend(e.target.value);chatOpen(false)}else if(e.key==='Escape'){e.preventDefault();chatOpen(false)}e.stopPropagation()});
$('chatQ').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;chatSend(b.dataset.q);chatOpen(false)});
function frame(now){
  let dt=Math.min(.05,(now-last)/1000);last=now;updateCam(dt);
  handlePads();overlays();
  if(NET.mode==='guest'){
    guestInputTick();guestSend(now);
    if(hitStop>0){hitStop-=dt;dt=0}
    shake=Math.max(0,shake-dt*1.8);punch=Math.max(0,punch-dt*.25);screenFlash=Math.max(0,screenFlash-dt*2.5);
    if(state==='net')clientStep(dt);else updateParts(dt);
    engineSound();
    if(state==='gwait'&&!NET.hostPeer&&now-NET.joinedAt>8000)$('gStatus').textContent='No game found with that code yet. Check the code, or wait for the host to open it.';
  }else{
    const hold=isTouchDev&&innerHeight>innerWidth&&NET.mode!=='host'&&['countdown','play','slowmo','roundEnd','matchEnd'].includes(state);
    if(state!=='paused'&&!hold){
      if(hitStop>0){hitStop-=dt;dt=0}
      shake=Math.max(0,shake-dt*1.8);punch=Math.max(0,punch-dt*.25);screenFlash=Math.max(0,screenFlash-dt*2.5);
      acc+=dt*timeScale;const FIX=1/120;let n=0;
      while(acc>=FIX&&n<12){step(FIX);acc-=FIX;n++}
      if(n>=12)acc=0;
    }
    hostSend(now);
  }
  render();
  requestAnimationFrame(frame);
}
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(!AU.ac)return;if(document.hidden)AU.ac.suspend();else AU.ac.resume().catch(()=>{})});
addEventListener('pageshow',()=>{if(AU.ac)AU.ac.resume().catch(()=>{})});
// iPhone/iPad only let sound start from a finished tap (touchend/click): start audio on the very first one anywhere, not just on buttons
['touchend','click','pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{if(document.hidden)return;if(!AU.ac&&ev!=='pointerdown'){initAudio();return}if(AU.ac&&AU.ac.state!=='running')AU.ac.resume().catch(()=>{})},{passive:true,capture:true}));
buildMap(0);resize();renderLobby();renderOnline();renderGuestCtl();netInit();
requestAnimationFrame(frame);
window.__mm=()=>mines.map(m=>[m.x|0,m.y|0,m.armed]);window.__ww0={ev:s=>eval(s),RP,BUB,get cam(){return cam},get view(){return {W,H,VW,VH,ZFULL,...view}},hook:()=>({GAL,galRender,MAPS,levelRows}),SFX,AU,MUS,get gmode(){return G_MODE},BOB,BOB_STYLE,SKILL,damage:(t,s,b,n)=>damage(t,s,b,n),geo:()=>touchGeo(),TS,get round(){return round},get state(){return state},get tanks(){return tanks},get shells(){return shells},get map(){return map},get net(){return NET},MAPS,buildMap,hitBlock,los,get view(){return view},bfsField,pathTo,dangerFor,cellOf,get pickups(){return pickups},grab,get MUS(){return MUS},get cfg(){return cfg},set cfg(v){cfg=v},ED,step,continueRound,get scores(){return scores},get RR(){return RR},get MST(){return MST},get slotCfg(){return slotCfg},set slotCfg(v){slotCfg=v},get mapIdx(){return mapIdx},set mapIdx(v){mapIdx=v},get puOff(){return puOff},set puOff(v){puOff=v},get dims(){return {GW,GH,CELL}},get parts(){return parts},QP,qpLinks,qpMigInfo,get gen(){return NET.gen},SKILL,STYLES,TUNE,BLIND,blindState,get cam(){return cam},navEdge,staticFree,updateFuses,shapeBounce,shapeHit};
