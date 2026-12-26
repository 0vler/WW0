// ================= QUICK PLAY: find strangers, vote on rules, play. The first player hosts but gets no special tools =================
// idle = no touches, clicks, keys or gamepad for a while. In the quick play lobby, 15 s idle counts as ready
var lastAct=performance.now();['pointerdown','keydown','touchstart','wheel'].forEach(ev=>addEventListener(ev,()=>{lastAct=performance.now()},{passive:true,capture:true}));
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&Math.abs(e.movementX)+Math.abs(e.movementY)>3)lastAct=performance.now()},{passive:true});
const idleSec=()=>Math.min(99,(performance.now()-lastAct)/1000|0);
const QP_IDLE=15,QP_CAP=120,QP_GO=5;
const QP_DEF={mysIdx:0,modeIdx:0,ffIdx:0,winIdx:1,hpIdx:2,spdIdx:1,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:2,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:0,bigIdx:0,ramIdx:1,waveIdx:1,gunIdx:1,rldIdx:0};
const QP={t:-1,wait:0,idle:new Map(),votes:new Map(),req:[],ov:{},aiLvl:'Normal',seq:0,overT:0,beat:0,saved:null,busy:false,iv:null,gone:new Set(),pp:new Map(),mv:null,mig:false,myPings:null};
const QPV={p:-1,a:-1,rd:false,cseq:0,ans:[],ask:null,open:null};// this device's own votes
const QP_PRE=['Classic','Chaos','One shot','Hide and seek','Teams'];
const QSET=[['winIdx','First to',()=>WINS.map(String)],['hpIdx','Health',()=>HPS.map(x=>x.n)],['spdIdx','Tank speed',()=>SPEEDS.map(x=>x.n)],['aimIdx','Aiming',()=>AIMS.map(x=>x.n)],['bncIdx','Ricochets',()=>BOUNCES.map(String)],['puIdx','Power ups',()=>PU_RATES.map(x=>x.n)],['mysIdx','Mystery power ups',()=>['Off','On']],['visIdx','Vision',()=>VISM.map(x=>x.n)],['modeIdx','Mode',()=>MODES.map(x=>x.n)],['ai','AI level',()=>LEVELS.slice()]];
const qpPreset=i=>i===4?Object.assign({},PRESETS[0].v,{modeIdx:1}):(PRESETS.find(p=>p.n===QP_PRE[i])||PRESETS[0]).v;
const QP_COL=()=>`${GAL_DOCS()}/qp`;
function qpMyKey(){return NET.mode==='guest'?'g:'+NET.gid:'host'}
// who is in the lobby: the host's own player plus every friend online
function qpHumans(){const L=[];const hs=slotCfg.findIndex(isLocalPlayer);if(hs>=0)L.push({key:'host',slot:hs,name:slotCfg[hs].name||COLORS[hs].n,rd:QPV.rd,host:1,idle:idleSec()});
  slotCfg.forEach((s,i)=>{if(s.c==='Online'&&NET.presentNow&&NET.presentNow.has(s.peer)){const inf=NET.info.get(s.peer)||{};L.push({key:s.peer,slot:i,name:inf.nm||COLORS[i].n,rd:!!inf.rd,idle:QP.idle.get(s.peer)|0})}});return L}
async function qpDoc(st){if(!NET.code)return;try{const au=await galAuth();const n=qpHumans().length;
  const r=await fetch(`${QP_COL()}/${NET.code}?key=${GAL.key}`,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+au.id},body:JSON.stringify({fields:{uid:{stringValue:au.uid},n:{integerValue:String(n)},st:{stringValue:st},v:{stringValue:VERSION}}})});QP.listed=r.ok}catch(e){QP.listed=false}}
async function qpDocDel(code){try{const au=await galAuth();await fetch(`${QP_COL()}/${code}?key=${GAL.key}`,{method:'DELETE',headers:{Authorization:'Bearer '+au.id}})}catch(e){}}
function qpSay(t){$('qpStat').innerHTML=t}
function qpShow(){['menu','guest','over','rres'].forEach(id=>$(id).classList.add('hide'));$('qp').classList.remove('hide')}
// press Quick play: join the fullest open lobby of this version, or open a new one
async function qpFind(){if(QP.busy||NET.mode||!NET.lobby)return;QP.busy=true;initAudio();qpShow();qpSay('Looking for a match…');['qpPl','qpVote','qpAi','qpReq','qpMe','qpRules','qpAsks'].forEach(id=>{$(id).innerHTML='';$(id)._h=''});
  const list=await qpList();
  for(const o of list.slice(0,3)){qpSay(`Joining a lobby with ${o.n} player${o.n===1?'':'s'}…`);if(await qpJoin(o.code)){QP.busy=false;return}QP.gone.add(o.code);qpSay('Couldn\'t connect to that lobby. Trying another…');await new Promise(r=>setTimeout(r,800))}
  qpSay('No open lobbies, so you\'re opening one. Waiting for players…');await qpCreate();QP.busy=false}
async function qpList(){let list=[];try{const r=await fetch(GAL_DOCS()+':runQuery?key='+GAL.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'qp'}],where:{fieldFilter:{field:{fieldPath:'st'},op:'EQUAL',value:{stringValue:'open'}}},limit:30}})});
    const j=await r.json();if(Array.isArray(j))list=j.filter(x=>x.document).map(x=>{const f=x.document.fields||{};return {code:x.document.name.split('/').pop(),n:+(f.n&&f.n.integerValue)||0,v:(f.v||{}).stringValue,t:Date.parse(x.document.updateTime)||0}}).filter(o=>/^ww0-[a-z0-9]{4}$/.test(o.code)&&o.v===VERSION&&Date.now()-o.t<45000&&o.n<MAXP&&!QP.gone.has(o.code)).sort((a,b)=>b.n-a.n||(a.code<b.code?-1:1))}catch(e){}return list}
// alone in your own lobby: keep looking. If two people opened lobbies at once, the newer/smaller one moves into the other
async function qpMerge(){if(QP.busy||NET.mode!=='host'||state!=='menu'||qpHumans().length!==1)return;const me=NET.code;
  const L=(await qpList()).filter(o=>o.code!==me&&(o.n>1||o.code<me));if(!L.length||NET.mode!=='host'||qpHumans().length!==1||state!=='menu')return;
  QP.busy=true;clearInterval(QP.iv);QP.iv=null;qpDocDel(me);NET.qp=false;leaveGame();forgetGame();qpRestore();qpShow();
  qpSay('Found another lobby, moving you there…');for(const o of L.slice(0,2)){if(await qpJoin(o.code)){QP.busy=false;return}QP.gone.add(o.code)}
  qpSay('No open lobbies, so you\'re opening one. Waiting for players…');await qpCreate();QP.busy=false}
async function qpJoin(code){NET.qp=true;await joinGame(code);if(NET.mode!=='guest'){NET.qp=false;return false}
  for(let i=0;i<52;i++){await new Promise(r=>setTimeout(r,250));if(i===20)qpSay('Still connecting…');if(NET.hostPeer&&NET.lastLb&&NET.lastLb.qp)return true}
  leaveGame();forgetGame();NET.qp=true;NET.qp=false;return false}
async function qpCreate(){QP.saved=QP.saved||{rules:rulesNow(),slots:slotCfg.map(s=>({...s})),map:mapIdx,puOff:puOff.slice()};
  let hs=slotCfg.findIndex(isLocalPlayer);if(hs<0){hs=0;slotCfg[0].c=defaultPlayerCtl(0)}slotCfg.forEach((s,i)=>{if(i!==hs)slotCfg[i]=normSlot({c:'Off',lb:s.lb})});
  if(!slotCfg[hs].name)slotCfg[hs].name=store.get('myName','')||'';if(rudeName(slotCfg[hs].name))slotCfg[hs].name='';
  NET.qp=true;store.set('hostCode',null);await hostGame();if(NET.mode!=='host'){NET.qp=false;qpRestore();qpSay('Couldn\'t open a lobby. Check your internet and try again.');return}
  QP.t=-1;QP.wait=0;lastAct=performance.now();QP.idle=new Map();QP.votes=new Map();QP.req=[];QP.ov={};QP.aiLvl='Normal';QPV.p=-1;QPV.a=-1;QPV.rd=false;state='menu';qpShow();qpDoc('open');QP.beat=0;
  clearInterval(QP.iv);QP.iv=setInterval(qpTick,1000);qpRender(qpData())}
function qpRestore(){if(!QP.saved)return;slotCfg=QP.saved.slots.map(normSlot);mapIdx=QP.saved.map;rulesSet(QP.saved.rules);if(QP.saved.puOff)puOff=QP.saved.puOff;QP.saved=null}
function qpLeave(){const code=NET.code,host=NET.mode==='host';clearInterval(QP.iv);QP.iv=null;$('qpEsc').classList.add('hide');
  if(host&&code)qpDocDel(code);NET.qp=false;const st=state;leaveGame();forgetGame();if(host||QP.saved){qpRestore();if(st!=='menu')toMenu()}
  $('qp').classList.add('hide');$('menu').classList.remove('hide');renderLobby()}
// votes and requests that arrive from friends
function qpGuestPres(k,P){if(!NET.qp)return;if(P.qg&&typeof P.qg==='object'&&k.startsWith('g:')){const o={};for(const g in P.qg){const v=P.qg[g];if(/^[a-z0-9]{10}$/.test(g)&&typeof v==='number'&&isFinite(v))o[g]=clamp(v,1,5000)}QP.pp.set(k.slice(2),o)}const v=QP.votes.get(k)||{p:-1,a:-1};if(Array.isArray(P.qv)){v.p=clamp(P.qv[0]|0,-1,QP_PRE.length-1);v.a=P.qv[1]===1?1:P.qv[1]===0?0:-1}QP.votes.set(k,v);if(P.qi!=null)QP.idle.set(k,clamp(P.qi|0,0,99));
  if(Array.isArray(P.qc)){const sk='q'+k,q=P.qc[0]|0;if(q>(NET.prSeen.get(sk)||0)){NET.prSeen.set(sk,q);qpRequest(k,String(P.qc[1]),P.qc[1]==='*'?P.qc[2]:P.qc[2]|0)}}
  if(Array.isArray(P.qy))for(const a of P.qy){if(!Array.isArray(a))continue;const r=QP.req.find(x=>x.id===(a[0]|0));if(r&&r.by!==k)r.ans.set(k,a[1]===1?1:0)}}
/* k:'*' and v:{key:value,...} = several changes in one question (the rules box); older devices send one key and one value */
function qpRequest(by,k,v){if(state!=='menu')return;const ch={};
  if(k==='*'){if(!v||typeof v!=='object')return;for(const [kk,vv] of Object.entries(v).slice(0,10)){const S=QSET.find(x=>x[0]===kk);if(!S)continue;const i=vv|0;if(i<0||i>=S[2]().length||qpCurVal(kk)===i)continue;ch[kk]=i}}
  else{const S=QSET.find(x=>x[0]===k);if(!S)return;const vals=S[2]();if(v<0||v>=vals.length||qpCurVal(k)===v)return;ch[k]=v}
  const ks=Object.keys(ch);if(!ks.length)return;QP.req=QP.req.filter(r=>r.by!==by);if(QP.req.length>=4)return;
  QP.req.push({id:++QP.seq,by,k:ks[0],v:ch[ks[0]],ch,left:10,ans:new Map()});const nm=(qpHumans().find(h=>h.key===by)||{}).name||'Someone';notice(`${nm} wants ${qpChText(ch)}`)}
function qpChText(ch){return Object.entries(ch).map(([k,v])=>{const S=QSET.find(x=>x[0]===k);return S?S[1]+': '+S[2]()[v]:''}).filter(Boolean).join(', ')}
function qpData(){const H=qpHumans();const pv=QP_PRE.map(()=>0),av=[0,0];const vs=new Map(QP.votes);vs.set('host',{p:QPV.p,a:QPV.a});
  for(const h of H){const v=vs.get(h.key);if(!v)continue;if(v.p>=0)pv[v.p]++;if(v.a===1)av[0]++;else if(v.a===0)av[1]++}
  return {st:state==='menu'?'l':'m',t:QP.t,pl:H.map(h=>[h.key,h.name,h.slot,h.rd?1:0,h.host?1:0,h.idle|0]),pv,av,need:H.length<4?1:0,ai:QP.aiLvl,ok:QP.ov,w:H.length>=2?Math.max(0,QP_CAP-QP.wait):-1,
    req:QP.req.map(r=>{const S=QSET.find(x=>x[0]===r.k);let a=0,d=0;for(const x of r.ans.values())x?a++:d++;const one=Object.keys(r.ch).length===1;return [r.id,r.by,(H.find(h=>h.key===r.by)||{}).name||'Someone',one?S[1]:qpChText(r.ch),one?S[2]()[r.v]:'',r.left,a,d,r.k]}),
    ov:Object.entries(QP.ov).map(([k,v])=>{const S=QSET.find(x=>x[0]===k);return S?S[1]+': '+S[2]()[v]:''}).filter(Boolean)}}
// host: once a second
function qpTick(){if(!NET.qp||NET.mode!=='host'){clearInterval(QP.iv);QP.iv=null;return}const H=qpHumans();
  // requests: pass unless more than half of the players said no
  for(const r of QP.req.slice()){if(!H.some(h=>h.key===r.by)){QP.req.splice(QP.req.indexOf(r),1);continue}const mine=QPV.ans.find(a=>a[0]===r.id);if(mine&&r.by!=='host')r.ans.set('host',mine[1]);
    if(--r.left<=0){QP.req.splice(QP.req.indexOf(r),1);let d=0;for(const x of r.ans.values())if(!x)d++;const S=QSET.find(x=>x[0]===r.k);
      const txt=qpChText(r.ch);if(d*2>H.length)notice(`Not changed: ${txt} (too many said no)`);else{for(const [k,v] of Object.entries(r.ch)){if(k==='ai')QP.aiLvl=LEVELS[v];else QP.ov[k]=v}notice(`Changed: ${txt}`)}}}
  // start: once everyone is ready (or idle 15 s), count down from 5. Never waits more than 2 minutes. Waits for open requests
  if(state==='menu'){if(H.length>=2){QP.wait++;const go=H.every(h=>h.rd||h.idle>=QP_IDLE)||QP.wait>=QP_CAP;
      if(go&&!QP.req.length){if(QP.t<0)QP.t=QP_GO;else QP.t--;if(QP.t<=0)qpLaunch()}else QP.t=-1}else{QP.t=-1;QP.wait=0}}
  else if(state==='over'){if(++QP.overT>=9){QP.overT=0;qpToLobby()}}
  if(state==='menu'&&H.length===1&&QP.beat%5===3)qpMerge();
  if(++QP.beat%15===1)qpDoc(state==='menu'&&H.length<MAXP?'open':'playing');
  if(state==='menu')qpRender(qpData());hostSend(performance.now(),true)}
function qpLaunch(){const D=qpData();const H=qpHumans();if(H.length<2)return;
  let best=0,bi=[0];D.pv.forEach((c,i)=>{if(c>best){best=c;bi=[i]}else if(c===best&&c>0)bi.push(i)});const w=best?pick(bi):0;
  rulesSet(Object.assign({},QP_DEF,qpPreset(w),QP.ov));puOff=['dizzy'];mapIdx=-1;
  slotCfg.forEach((s,i)=>{if(isBotC(s.c))slotCfg[i]=normSlot({c:'Off',lb:s.lb})});
  if(H.length<4&&D.av[0]>=D.av[1]){let n=H.length;for(let i=0;i<MAXP&&n<4;i++)if(slotCfg[i].c==='Off'){slotCfg[i]=normSlot({c:'Bot: '+QP.aiLvl,style:'Random'});n++}}
  if(MODES[modeIdx].v){let k=0;slotCfg.forEach(s=>{if(s.c!=='Off')s.team=k++%2})}
  QP.t=-1;QP.wait=0;QP.req=[];QPV.rd=false;QPV.open=null;notice(`Playing ${QP_PRE[w]}${QP.ov&&Object.keys(QP.ov).length?' with changes':''}. Good luck!`);
  $('qp').classList.add('hide');QP.mgT=0;
  // the player with the best connection to everyone hosts: hand the match over before it starts
  if(NET.p2p&&!QP.mig){const L=qpLinks();let best=NET.gid,bv=L.avg.get(NET.gid)||999;for(const [g,v] of L.avg)if(v<bv-40){best=g;bv=v}
    if(best!==NET.gid&&H.length>=2){const mg=qpMigInfo();const s=[best,...mg.s.filter(x=>x!==best)];QP.mv={g:(NET.gen|0)+1,s,launch:1};hostSend(performance.now(),true);
      const hs=mg.hs,pack={sl:slotCfg.map(x=>x.c==='Online'?['Online',x.peer,x.name,x.team,x.ctl||'']:[x.c,x.style,isBotC(x.c)?'':x.name,x.team]),sc:null,r:0,done:false,inMatch:false,R:rulesNow(),po:puOff.slice(),ai:QP.aiLvl,ov:QP.ov,hg:NET.gid,hs,hc:mg.hc,hn:mg.hn,planned:true,launch:1};
      const mv=QP.mv;setTimeout(()=>{QP.mv=null;qpMigrate(true,mv,pack)},900);return}}
  startMatch();qpDoc('playing');showNotice('You\'re hosting this match. Keep this tab open so it doesn\'t end for everyone.',-1)}
