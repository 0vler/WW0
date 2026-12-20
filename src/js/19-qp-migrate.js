// ================= QUICK PLAY: best host + host migration =================
// Every player tests their connection to every other player in the lobby. The one with the best average ping hosts.
// If the host drops mid-match, the next player on the list (best connection first) takes over on a new code that
// everyone can work out by themselves, and the match carries on (the unfinished round starts again, scores stay).
function migCode(old,gen,j){let h=2166136261;for(const ch of old+'|'+gen+'|'+j){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}
  let s='';for(let i=0;i<4;i++){s+=CODECH[h%CODECH.length];h=(Math.floor(h/CODECH.length)^Math.imul(h,2654435761))>>>0}return 'ww0-'+s}
// pings measured by guests to each other: QP.pp.get(fromGid) = {toGid: ms}
function qpLinks(){const H=qpHumans();const gid=h=>h.key==='host'?NET.gid:h.key.slice(2);const L=new Map();
  const rt=(a,b)=>{if(a===NET.gid||b===NET.gid){const o=a===NET.gid?b:a;const i=NET.info.get('g:'+o);return i&&i.rt?i.rt:null}
    const x=(QP.pp.get(a)||{})[b],y=(QP.pp.get(b)||{})[a];const v=[x,y].filter(n=>typeof n==='number'&&n>0&&n<5000);return v.length?v.reduce((s,n)=>s+n,0)/v.length:null};
  const ids=H.map(gid),bias=window.__qpBias||{};for(const a of ids){let s=0,n=0;for(const b of ids){if(a===b)continue;const r=rt(a,b);s+=r==null?400:r;n++}L.set(a,(n?s/n:999)+(+bias[a]||0))}
  return {ids,avg:L,host:NET.gid}}
// who takes over if the host goes: everyone but the host, best average ping to the other guests first
function qpSuccessors(){const H=qpHumans().filter(h=>h.key!=='host').map(h=>h.key.slice(2));if(H.length<1)return [];
  const r=(a,b)=>{const x=(QP.pp.get(a)||{})[b],y=(QP.pp.get(b)||{})[a];const v=[x,y].filter(n=>typeof n==='number'&&n>0&&n<5000);return v.length?v.reduce((s,n)=>s+n,0)/v.length:400};
  const sc=g=>{let s=0,n=0;for(const o of H)if(o!==g){s+=r(g,o);n++}const i=NET.info.get('g:'+g);return (n?s/n:0)+(i&&i.rt?i.rt*.1:40)};
  return H.slice().sort((a,b)=>sc(a)-sc(b)||(a<b?-1:1))}
function qpMigInfo(){const now=performance.now();if(QP.mgT&&now-QP.mgT<1000&&QP.mgC)return QP.mgC;QP.mgT=now;
  const hs=slotCfg.findIndex(isLocalPlayer);QP.mgC={g:NET.gen|0,s:qpSuccessors(),hg:NET.gid,hs,hc:hs>=0?slotCfg[hs].c:'',hn:hs>=0?slotCfg[hs].name:'',R:rulesNow(),po:puOff.slice(),ai:QP.aiLvl,ov:QP.ov,pid:NET.p2p?qpHumans().filter(h=>h.key!=='host').map(h=>[h.key.slice(2),NET.keyPeer.get(h.key)||'']).filter(x=>x[1]):[]};return QP.mgC}
// guests: test the connection to the other players now and then while in the lobby
async function qpGuestPing(){if(!NET.qp||NET.mode!=='guest'||!NET.room||!NET.room.ping||QP.pinging)return;const mg=NET.lastLb&&NET.lastLb.mg;if(!mg||!Array.isArray(mg.pid))return;
  const now=performance.now();if(QP.pingT&&now-QP.pingT<8000)return;QP.pingT=now;QP.pinging=true;const out={};
  try{for(const [g,pid] of mg.pid.slice(0,7)){if(g===NET.gid||typeof pid!=='string')continue;const ms=await NET.room.ping(pid);if(ms>0)out[g]=Math.round(ms)}}catch(_){}
  QP.myPings=out;QP.pinging=false}
// the host went quiet: make sure they're really gone (and that it isn't our own connection) before moving the match
async function qpHostCheck(){if(QP.mig||QP.chk||!NET.room)return;const now=Date.now();if(QP.chkT&&now-QP.chkT<3000)return;QP.chkT=now;QP.chk=true;
  try{if(!NET.hostGone&&NET.room.online&&!NET.room.online()){if(NET.lostAt&&now-NET.lostAt>25000){NET.qp=false;$('qp').classList.add('hide');leaveGame('Lost the connection to the quick play match. Check your internet, then press ⚡ Quick play.');forgetGame()}return}
    if(!NET.hostGone&&NET.room.ping){const ms=await NET.room.ping('ww0game-'+NET.code);if(ms<999)return}// host still answers: keep reconnecting instead
    if(NET.mode==='guest'&&NET.qp&&!QP.mig&&(NET.hostGone||NET.lostAt))qpMigrate(false)}finally{QP.chk=false}}
// leave the old room without going back to the menu
function netDetach(){NET.unsub.forEach(u=>{try{u()}catch(_){}});NET.unsub=[];if(NET.room)NET.room.leave().catch(()=>{});
  NET.room=null;NET.mode=null;NET.hostPeer=null;NET.lostAt=0;NET.hostGone=0;NET.seenAt=new Map();NET.present=new Set();NET.presentNow=new Set();NET.seenOnce=new Set();NET.nt=[];NET.ntShown=-1;NET.gsig='';NET.gcount=-1;NET.toldFull=new Set();NET.snaps=[];NET.prev=null;NET.lastHP=null;NET.lastLb=null}
async function qpTryJoin(code,ms){if(NET.mode)netDetach();NET.qp=true;await joinGame(code);if(NET.mode!=='guest')return false;
  const t0=performance.now();while(performance.now()-t0<ms){await new Promise(r=>setTimeout(r,250));if(NET.hostPeer&&NET.lastLb)return true}
  netDetach();return false}
// pack = what the new host needs: slots, rules, scores, round
function qpPack(planned){const lb=NET.lastLb||{},mg=lb.mg,last=NET.snaps.length?NET.snaps[NET.snaps.length-1].g:NET.prev;
  const st=last&&last.st;const inMatch=!!(last&&st&&!['o','l'].includes(st));
  return {sl:lb.sl,sc:last&&Array.isArray(last.sc)?last.sc:null,r:last?last.r|0:0,done:['w','r','e'].includes(st),inMatch,R:mg.R,po:mg.po,ai:mg.ai,ov:mg.ov,hg:mg.hg,hs:mg.hs,hc:mg.hc,hn:mg.hn,planned:!!planned,w:lb.w}}
async function qpMigrate(planned,mv,pack0){if(QP.mig)return;const lb=NET.lastLb,mg=lb&&lb.mg;if(!pack0&&(!mg||!Array.isArray(mg.s)))return false;
  QP.mig=true;const pack=pack0||qpPack(planned);pack.old=NET.code;if(planned&&mv&&mv.launch)pack.launch=1;const old=NET.code,gen=(mv&&mv.g)||((mg.g|0)+1),hg=pack.hg;
  if(NET.mode==='host'&&old)qpDocDel(old);
  const succ=(mv&&Array.isArray(mv.s)?mv.s:mg.s).filter(x=>typeof x==='string').filter(x=>x!==hg);const me=succ.indexOf(NET.gid);
  const say=t=>{if($('gStatus'))$('gStatus').innerHTML=t};
  banner(planned?'Moving to the best host<small>One moment…</small>':'The host left<small>Moving the match to another player…</small>',2600);
  if(planned&&NET.mode==='host'){/* old host becomes a guest */const c=pack.hc;const i=GUEST_CTL.indexOf(c==='Custom keys'?'WASD':c);if(i>=0)NET.ctlIdx=i}
  netDetach();
  for(let j=0;j<succ.length;j++){const code=migCode(old,gen,j);
    if(j===me){if(await qpBecomeHost(code,pack,gen)){QP.mig=false;return true}continue}
    say('Moving the match to another player…');
    if(await qpTryJoin(code,me>=0&&j<me?(planned?11000:8000):(planned?14000:10000))){QP.mig=false;NET.gen=gen;showNotice('The match moved to a new host.',-1);return true}}
  QP.mig=false;NET.qp=false;$('qp').classList.add('hide');leaveGame('The quick play host left. Press ⚡ Quick play to find another match.');forgetGame();return false}
async function qpBecomeHost(code,pack,gen){const mk='g:'+NET.gid;const myCtl=GUEST_CTL[NET.ctlIdx]||'WASD';const ownName=myName();
  QP.saved=QP.saved||{rules:rulesNow(),slots:slotCfg.map(s=>({...s})),map:mapIdx,puOff:puOff.slice()};
  const on=(k,nm,team,ctl)=>Object.assign(normSlot({c:'Off'}),{c:'Online',peer:k,name:cleanName(nm),ctl:GUEST_CTL.includes(ctl)?ctl:'',team:team===0||team===1?team:null});
  slotCfg=Array.from({length:MAXP},(_,i)=>{const x=Array.isArray(pack.sl)?pack.sl[i]:null;if(!Array.isArray(x))return normSlot({c:'Off'});
    if(x[0]==='Online'){if(x[1]===mk){const s=normSlot({c:myCtl,name:x[2]||ownName,team:x[3]});if(s.c==='Gamepad')s.pad=NET.gpad;return s}return on(x[1],x[2],x[3],x[4])}
    if(i===pack.hs)return pack.planned?on('g:'+pack.hg,pack.hn||x[2],x[3],pack.hc==='Custom keys'?'WASD':pack.hc):normSlot({c:'Bot: '+(pack.ai||'Normal'),style:'Random',team:x[3]});
    return normSlot({c:x[0],style:x[1],name:x[2]||'',team:x[3]})});
  if(pack.R)rulesSet(pack.R);if(Array.isArray(pack.po))puOff=pack.po.filter(k=>PU_KEYS.includes(k));mapIdx=-1;
  NET.qp=true;NET.gen=gen;await hostGame(code);if(NET.mode!=='host'){netDetach();return false}
  QP.t=-1;QP.wait=0;lastAct=performance.now();QP.idle=new Map();QP.votes=new Map();QP.req=[];QP.ov=pack.ov||{};QP.aiLvl=pack.ai||'Normal';QPV.p=-1;QPV.a=-1;QPV.rd=false;QP.beat=0;QP.pp=new Map();
  showNotice('You\'re the host now. Keep this tab open.',-1);
  const want=slotCfg.filter(s=>s.c==='Online').map(s=>s.peer);
  if(pack.inMatch||pack.launch){state='menu';$('guest').classList.add('hide');$('qp').classList.add('hide');banner('Waiting for players<small>The match carries on in a moment</small>',6000);
    const t0=performance.now();while(performance.now()-t0<7000){await new Promise(r=>setTimeout(r,250));hostPeers();if(want.every(k=>NET.presentNow.has(k)))break}
    banner('',1);
    if(!pack.planned&&!slotCfg.some(s=>s.c==='Online'&&NET.presentNow.has(s.peer))){// nobody followed: maybe it was only our own connection. Try the old game again
      clearInterval(QP.iv);netDetach();if(pack.old&&await qpTryJoin(pack.old,8000)){showNotice('Reconnected to the host');return true}
      qpRestore();NET.qp=false;$('qp').classList.add('hide');leaveGame('Lost the quick play match. Press ⚡ Quick play to find another one.');forgetGame();return true}
    if(pack.launch){startMatch()}else resumeMatch(pack);
    qpDoc('playing')}
  else{state='menu';$('guest').classList.add('hide');qpShow();qpDoc('open');qpRender(qpData())}
  clearInterval(QP.iv);QP.iv=setInterval(qpTick,1000);hostSend(performance.now(),true);return true}
// carry on a match after the host moved: same scores, the unfinished round starts again
function resumeMatch(p){startMatch({sc:p.sc,r:p.done?p.r|0:Math.max(0,(p.r|0)-1),w:p.w})}

function qpToLobby(){slotCfg.forEach((s,i)=>{if(isBotC(s.c))slotCfg[i]=normSlot({c:'Off',lb:s.lb})});QPV.rd=false;QP.t=-1;QP.wait=0;lastAct=performance.now();QP.idle=new Map();toMenu();qpShow();qpDoc('open');qpRender(qpData());hostSend(performance.now(),true)}
