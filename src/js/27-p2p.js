// ---- player-to-player rooms, for the website copy (no claude.ai): same calls as the room capability ----
let peerLib=null;
function loadPeerJS(){if(window.Peer)return Promise.resolve();if(peerLib)return peerLib;
  peerLib=new Promise((res,rej)=>{const tryLoad=(srcs)=>{if(!srcs.length)return rej(new Error('peerjs'));const sc=document.createElement('script');sc.src=srcs[0];sc.onload=()=>res();sc.onerror=()=>{sc.remove();tryLoad(srcs.slice(1))};document.head.appendChild(sc)};
    tryLoad(['peerjs.min.js','https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'])});return peerLib}
// connection helpers: STUN finds a direct path; TURN relays the game when networks block direct links (school Wi-Fi, some phone data)
const TURN_API='';// optional: Open Relay (metered.ca) credentials link, e.g. https://APP.metered.live/api/v1/turn/credentials?apiKey=KEY
let iceCache=null;
async function iceServers(){if(iceCache)return iceCache;let L=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}];
  if(TURN_API){try{const r=await fetch(TURN_API,{signal:AbortSignal.timeout?AbortSignal.timeout(5000):undefined});const j=await r.json();if(Array.isArray(j))L=j.concat(L)}catch(e){}}return iceCache=L}
function p2pLobby(){return {join:async(name,role)=>{await loadPeerJS();const ice=await iceServers();return p2pRoom(name,role,ice)}}}
function p2pRoom(name,role,ice){
  const opts=Object.assign({debug:0},window.WW0_PEER_OPTS||{});if(!opts.config&&ice)opts.config={iceServers:ice,sdpSemantics:'unified-plan'};
  let hostId='ww0game-'+name;
  let me=null,mine={},closed=false,peer=null;const others=new Map(),conns=new Map(),subs=[];let snap=Object.freeze([]);
  const entry=(peer,pres,isMe)=>Object.freeze({peer,by:null,isMe,sameTab:isMe,kind:'viewer',guest:false,presence:Object.freeze(Object.assign({},pres||{})),updatedAt:Date.now()});
  const rebuild=()=>{snap=Object.freeze([entry(me||'me',mine,true),...others.values()]);subs.forEach(f=>{try{f({peers:snap,joined:[],left:[],updated:[]})}catch(_){}})};
  const byes=new Set();
  const wire=c=>{c.on('data',d=>{if(d&&typeof d==='object'&&d.bye){byes.add(c.peer);others.delete(c.peer);rebuild();return}if(d&&typeof d==='object'&&d.p&&typeof d.p==='object'){conns.set(c.peer,c);byes.delete(c.peer);others.set(c.peer,entry(c.peer,d.p,false));rebuild()}});
    c.on('close',()=>{if(conns.get(c.peer)===c){conns.delete(c.peer);others.delete(c.peer);rebuild()}});c.on('error',()=>{});
    const hello=()=>{conns.set(c.peer,c);try{c.send({p:mine})}catch(_){}};if(c.open)hello();else c.on('open',hello)};
  const connectHost=()=>{if(closed||!peer||peer.destroyed||peer.disconnected||!me)return;try{wire(peer.connect(hostId,{serialization:'json',reliable:true}))}catch(_){}};
  let done=null;
  // a Peer that dies (lost signaling, phone slept) is replaced by a fresh one; the game keys friends by their own id, not the Peer's
  const start=()=>{const p=role==='host'?new Peer(hostId,opts):new Peer(opts);peer=p;
    p.on('open',id=>{if(peer!==p)return;me=id;rebuild();if(role!=='host')connectHost();if(done){done[0](room);done=null}});
    p.on('connection',c=>{if(peer!==p){try{c.close()}catch(_){}return}
      if(c.label==='png'){c.on('data',d=>{try{c.send(d)}catch(_){}});c.on('error',()=>{});setTimeout(()=>{try{c.close()}catch(_){}},8000);return}// connection test from another player: echo back
      if(role==='host')wire(c);else c.close()});
    p.on('error',e=>{const t=e&&e.type;if(t==='peer-unavailable')return;
      if(done&&!me){const rj=done[1];done=null;closed=true;try{p.destroy()}catch(_){}rj({code:t==='unavailable-id'?'limit_reached':'upstream_error',message:String(t)});return}
      if(t==='unavailable-id'&&peer===p)try{p.destroy()}catch(_){}});
    p.on('disconnected',()=>{setTimeout(()=>{try{if(!closed&&peer===p&&p.disconnected&&!p.destroyed)p.reconnect()}catch(_){}},400)});
    p.on('close',()=>{if(!closed&&peer===p)setTimeout(()=>{if(!closed&&peer===p)start()},2000)})};
  const room={name,
    presence:async patch=>{const next=Object.assign({},mine);for(const k in patch){if(patch[k]===null)delete next[k];else next[k]=patch[k]}mine=JSON.parse(JSON.stringify(next));for(const c of conns.values()){try{const dc=c.dataChannel;if(dc&&dc.bufferedAmount>262144)continue;c.send({p:mine})}catch(_){}}snap=Object.freeze([entry(me||'me',mine,true),...others.values()])},
    peers:()=>snap,onPeers:f=>{subs.push(f);setTimeout(()=>f({peers:snap,joined:snap,left:[],updated:[]}),0);return()=>{const i=subs.indexOf(f);if(i>=0)subs.splice(i,1)}},
    emit:async()=>{},on:()=>()=>{},connected:()=>!closed,onConnection:f=>{setTimeout(()=>f(!closed));return()=>{}},
    gone:p=>byes.has(p),
    online:()=>!closed&&!!(peer&&me&&!peer.disconnected&&!peer.destroyed),
    // round trip time to another player's Peer in ms (999 = could not reach them)
    ping:pid=>new Promise(res=>{if(closed||!peer||!me||peer.disconnected)return res(999);let c,fin=false;const R=[];
      const end=v=>{if(fin)return;fin=true;clearTimeout(to);try{c&&c.close()}catch(_){}res(v)};const med=()=>{const a=R.slice().sort((x,y)=>x-y);return a[a.length>>1]};
      const to=setTimeout(()=>end(R.length?med():999),4000);
      try{c=peer.connect(pid,{label:'png',serialization:'json',reliable:true})}catch(_){return end(999)}if(!c)return end(999);
      const send=()=>{try{c.send({t:performance.now()})}catch(_){end(999)}};
      c.on('open',send);c.on('error',()=>end(R.length?med():999));c.on('data',d=>{if(d&&typeof d.t==='number'){R.push(performance.now()-d.t);if(R.length>=4)end(med());else send()}})}),
    // throw the connection away (no goodbye) and come back with a fresh Peer
    // host: open under a new code. Friends already here stay connected through the old Peer until they move over, then it closes
    recode:nn=>{if(closed||role!=='host')return;const old=peer;hostId='ww0game-'+nn;peer=null;me=null;start();setTimeout(()=>{try{old&&old.destroy()}catch(_){}},25000)},
    // guest: the host moved to a new code: reconnect there
    retarget:nn=>{if(closed||role==='host')return;hostId='ww0game-'+nn;for(const c of conns.values()){try{c.close()}catch(_){}}conns.clear();others.clear();rebuild();connectHost()},
    renew:()=>{if(closed)return;const old=peer;peer=null;me=null;for(const c of conns.values()){try{c.close()}catch(_){}}conns.clear();others.clear();rebuild();try{old&&old.destroy()}catch(_){}start()},
    leave:async()=>{closed=true;clearInterval(retry);for(const c of conns.values()){try{c.send({bye:1})}catch(_){}}await new Promise(r=>setTimeout(r,120));try{peer&&peer.destroy()}catch(_){}}};
  const retry=setInterval(()=>{if(role!=='host'&&!closed&&!conns.size)connectHost()},1500);
  return new Promise((resolve,reject)=>{done=[resolve,reject];start()});
}
async function netInit(){
  if(!window.claude||typeof window.claude.use!=='function'){
    if(/^https?:/.test(location.protocol)){NET.lobby=p2pLobby();NET.ok=true;NET.p2p=true}else NET.ok=false;
  }else try{const r=await window.claude.use('room');NET.lobby=r;NET.ok=!!r}catch(e){NET.ok=false}
  renderOnline();
  const raw=(location.hash||'').slice(1);if(raw.startsWith('L=')){const l=unpackLevel(raw);if(l){history.replaceState(null,'',location.href.split('#')[0]);openEditor(false);ED.hist=[];edLoadLevel(l,l.n);edMsg(`Someone shared "${l.n}" with you. Press Save to add it to your arenas, or Test play to try it.`,'good');return}}
  const h=raw.toLowerCase();
  if(NET.ok&&/^ww0-[a-z0-9]{4}$/.test(h)&&!NET.mode)joinGame(h);
}
function cleanCode(v){v=String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');if(v.startsWith('ww0'))v=v.slice(3);return /^[a-z0-9]{4}$/.test(v)?'ww0-'+v:null}
async function hostGame(forceCode){
  if(!NET.lobby||NET.mode)return;
  const fresh=()=>'ww0-'+Array.from({length:4},()=>CODECH[Math.random()*CODECH.length|0]).join('');
  const hc=forceCode?null:store.get('hostCode',null);let code=forceCode||(hc&&/^ww0-[a-z0-9]{4}$/.test(hc.c)&&Date.now()-hc.t<1800000?hc.c:fresh());
  let room;try{room=await NET.lobby.join(code,'host')}catch(e){if(hc&&code===hc.c){code=fresh();try{room=await NET.lobby.join(code,'host')}catch(e2){netErr(e2);return}}else{if(!forceCode)netErr(e);return}}
  if(!forceCode)store.set('hostCode',{c:code,t:Date.now()});
  NET.room=room;NET.mode='host';NET.code=code;NET.nc=null;NET.rqs=[];NET.rqa=[];NET.kicked.clear();NET.kickP=new Map();NET.kickSpare=new Set();NET.nt=[];NET.present=new Set();NET.presentNow=new Set();
  NET.unsub.push(room.onPeers(()=>hostPeers(),e=>netErr(e)));
  {let n=0;const iv=setInterval(()=>{if(NET.mode!=='host')return;hostPeers();if(++n%30===0)store.set('hostCode',{c:NET.code,t:Date.now()})},1000);NET.unsub.push(()=>clearInterval(iv))}
  hostSend(performance.now(),true);renderOnline();
}
// after a kick: a new code so the removed player can't come back with the old one. Nobody else is kicked: their games move to the new code
function changeCode(){if(NET.mode!=='host'||!NET.p2p||!NET.room||!NET.room.recode)return;const code='ww0-'+Array.from({length:4},()=>CODECH[Math.random()*CODECH.length|0]).join('');
  NET.room.recode(code);NET.code=code;store.set('hostCode',{c:code,t:Date.now()});NET.nc=[(NET.nc?NET.nc[0]:0)+1,code];notice(`New game code: ${code.slice(4).toUpperCase()}. Everyone here stays in.`);renderOnline();hostSend(performance.now(),true)}
function codeAsk(nm){if(NET.mode!=='host'||!NET.p2p)return;let el=$('codeAsk');if(!el){el=document.createElement('div');el.id='codeAsk';document.body.appendChild(el)}
  el.innerHTML=`<b>${esc(nm)} was removed.</b><span>Change the game code so they can't rejoin? Everyone else stays in.</span><div><button class="go" data-a="y">Change code</button><button class="ghost" data-a="n">Keep code</button></div>`;el.classList.remove('hide');
  clearTimeout(el._t);el._t=setTimeout(()=>el.classList.add('hide'),15000);el.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;el.classList.add('hide');if(b.dataset.a==='y')changeCode()}}
// sounds only the host's game makes (boat bumps and rams): play them here and send them along so guests hear them too
function sfxNet(k,x,v){SFX[k](x,v);if(NET.mode!=='host')return;const L=NET.sx||(NET.sx=[]);NET.sxSeq=(NET.sxSeq|0)+1;L.push([NET.sxSeq,k,Math.round(x),Math.round(v*100)]);if(L.length>8)L.shift()}
const NET_GRACE=30000;// how long a dropped friend keeps their tank and slot while they reconnect
const rawKey=p=>{const g=p&&p.presence&&p.presence.gid;return typeof g==='string'&&/^[a-z0-9]{10}$/.test(g)?'g:'+g:p.peer};
const keyOf=p=>NET.peerKey.get(p.peer)||rawKey(p);
const freshP=p=>!NET.p2p||Date.now()-(p.updatedAt||0)<2500;
const myKeys=()=>['g:'+NET.gid,NET.myPeer].filter(Boolean);
// each friend is known by their own id (kept across reloads), not by their connection: a second tab with the same id is treated as someone new
// a new connection from the same tab (same tid) is the same person reconnecting, never a second player
const tidOf=p=>{const v=p&&p.presence&&p.presence.tid;return typeof v==='string'?v:''};
function refreshKeys(){const gp=guestPeers(),m=new Map(),used=new Map();const take=(k,p)=>{m.set(p.peer,k);if(!used.has(k))used.set(k,tidOf(p))};const sameTab=(k,p)=>used.has(k)&&tidOf(p)&&used.get(k)===tidOf(p);
  if(NET.kickSpare)for(const p of gp)if(NET.kickSpare.has(p.peer))take(p.peer,p);
  for(const p of gp){if(m.has(p.peer))continue;const rk=rawKey(p);if(freshP(p)&&NET.peerKey.get(p.peer)===rk&&(!used.has(rk)||sameTab(rk,p)))take(rk,p)}
  for(const p of gp){if(m.has(p.peer))continue;const rk=rawKey(p);if(!freshP(p)){m.set(p.peer,NET.peerKey.get(p.peer)||rk);continue}
    take(used.has(rk)&&!sameTab(rk,p)?p.peer:rk,p)}
  NET.peerKey=m}
function liveGuests(){refreshKeys();const now=Date.now(),seen=NET.seenAt||(NET.seenAt=new Map());const live=new Set(),pres=new Set();NET.keyPeer=NET.keyPeer||new Map();
  for(const p of guestPeers()){const k=keyOf(p);if(!freshP(p))continue;NET.keyPeer.set(k,p.peer);if(NET.kicked.has(k))continue;seen.set(k,now);live.add(k);pres.add(k);
    const P=p.presence,nm=REC.on&&REC.locks.has(k)?REC.locks.get(k):NET.qp&&rudeName(P.nm)?'':cleanName(P.nm),ctl=GUEST_CTL.includes(P.ctl)?P.ctl:'';const old=NET.info.get(k);
    NET.info.set(k,{nm,ctl,rd:P.rd===1,rr:P.rr|0,rt:typeof P.rt==='number'&&isFinite(P.rt)?clamp(P.rt|0,0,9999):(old?old.rt:0),pt:typeof P.pt==='number'&&isFinite(P.pt)?P.pt:0});
    if(Array.isArray(P.ch)){const first=!NET.chSeen.has(k);let last=NET.chSeen.get(k)||0;for(const e of P.ch){if(!Array.isArray(e))continue;const q=e[0]|0;if(q>last){last=q;if(!first&&!(NET.qp&&!QUICK.includes(cleanChat(e[1])))){const t=tankOfKey(k);hostChat(gName(k)==='A friend'?'Friend':gName(k),t?t.slot:slotOfKey(k),cleanChat(e[1]))}}}NET.chSeen.set(k,last)}
    if(typeof P.pr==='number'){const first=!NET.prSeen.has(k),q=P.pr|0;if(!first&&q>NET.prSeen.get(k))pauseReq(k);NET.prSeen.set(k,q)}
    if(typeof P.ur==='number'){const sk='u'+k,first=!NET.prSeen.has(sk),q=P.ur|0;if(!first&&q>NET.prSeen.get(sk)&&state==='paused'&&NET.pausedByKey===k){notice(`${gName(k)} resumed the game`);pause(false)}NET.prSeen.set(sk,q)}
    if(Array.isArray(P.cq)&&state==='menu'){const sk='c'+k,q=P.cq[0]|0;if(q>(NET.prSeen.get(sk)||0)){const from=slotCfg.findIndex(s=>s.c==='Online'&&s.peer===k),to=P.cq[1]|0;if(from>=0&&to>=0&&to<MAXP&&to!==from){if(P.cq[2]===1){if(slotCfg[to]&&!isRealC(slotCfg[to].c))swapSlots(from,to)}else colorAsk(from,to,gName(k))}}NET.prSeen.set(sk,q)}
    if(Array.isArray(P.rq)){const sk='q'+k,q=P.rq[0]|0;if(q>(NET.prSeen.get(sk)||0)){NET.prSeen.set(sk,q);hostReq(k,P.rq)}}
    if(Array.isArray(P.cy)){const sk='y'+k,id=P.cy[0]|0;if(NET.prSeen.get(sk)!==id){NET.prSeen.set(sk,id);askAnswer(id,P.cy[1]===1,k)}}
    qpGuestPres(k,P);
    if(old&&!old.rd&&P.rd===1&&state==='menu')notice(`${gName(k)} is ready`,slotOfKey(k))}
  for(const [k,t] of seen){if(live.has(k))continue;const gone=NET.room&&NET.room.gone&&NET.room.gone(NET.keyPeer.get(k));if(!gone&&now-t<NET_GRACE)live.add(k);else seen.delete(k)}
  NET.presentNow=pres;return live}
function guestPeers(){return NET.room?NET.room.peers().filter(p=>!p.sameTab&&p.presence&&p.presence.role==="guest"):[]}
const gName=k=>{const i=NET.info.get(k);return i&&i.nm?i.nm:'A friend'};
const gCtl=k=>{const i=NET.info.get(k);return i&&i.ctl?i.ctl:''};
// short messages for everyone: who joined, left, came back, moved
function notice(txt,col){if(NET.mode==='host'){NET.nt.push([++NET.ntSeq,String(txt).slice(0,120),col==null?-1:col]);if(NET.nt.length>8)NET.nt.shift();hostSend(performance.now(),true)}showNotice(txt,col)}
function showNotice(txt,col){const box=$('toasts');const el=document.createElement('div');el.textContent=txt;if(COLORS[col])el.style.borderLeftColor=COLORS[col].c;box.appendChild(el);
  setTimeout(()=>el.classList.add('out'),4600);setTimeout(()=>el.remove(),5200);while(box.children.length>4)box.firstChild.remove()}
const tankOfKey=k=>tanks.find(t=>t.ctrl==='Online'&&t.peer===k);
const slotOfKey=k=>slotCfg.findIndex(s=>s.c==='Online'&&s.peer===k);
// move everything that belongs to one friend id over to another (they came back with a new id but the same name)
function rekey(a,b){if(a===b)return;slotCfg.forEach(s=>{if(s.peer===a)s.peer=b});tanks.forEach(t=>{if(t.peer===a)t.peer=b;if(t.back&&t.back.key===a){t.back.key=b;t.back.s.peer=b}});
  cfg&&cfg.slots&&cfg.slots.forEach(s=>{if(s.peer===a)s.peer=b;if(s.back&&s.back.key===a){s.back.key=b;s.back.s.peer=b}});
  if(NET.seenAt&&NET.seenAt.has(a)){NET.seenAt.delete(a)}}
function aiTakeover(t,auto){const st=pick(Object.keys(STYLES));const key=t.ctrl==='Online'?t.peer:null;
  t.back=key?{key,auto,s:{c:'Online',peer:key,name:NAMES[t.slot]||gName(key),ctl:t.gctl||gCtl(key),team:t.team}}:{local:1,s:Object.assign({},cfg.slots[t.slot]),pad:t.pad,keys:t.keys};
  t.back.pf=t.pf;t.pf=null;// the AI's shots don't count in the player's profile
  t.ctrl='Bot: Normal';t.human=false;t.bot=newBrain('Normal',st);t.label=st;
  if(cfg&&cfg.slots)cfg.slots[t.slot]={c:'Bot: Normal',style:st,team:cfg.slots[t.slot]&&cfg.slots[t.slot].team,back:t.back};hud()}
function giveBack(t){const b=t.back;if(!b)return;
  if(b.key){t.ctrl='Online';t.peer=b.key;t.gctl=gCtl(b.key)||b.s.ctl||'';if(NET.info.get(b.key)&&NET.info.get(b.key).nm)NAMES[t.slot]=NET.info.get(b.key).nm}
  else{t.ctrl=b.s.c;t.pad=b.pad;t.keys=b.keys;if(b.pf)t.pf=b.pf}
  t.human=true;t.bot=null;delete t.label;t.back=null;t.fcSeen=null;if(cfg&&cfg.slots)cfg.slots[t.slot]=Object.assign({},b.s,b.key?{peer:b.key,ctl:t.gctl}:{});hud()}
function giveTo(t,k){// a friend who is watching takes over this AI tank
  const old=tankOfKey(k);if(old)return;t.ctrl='Online';t.peer=k;t.gctl=gCtl(k);t.human=true;t.bot=null;delete t.label;t.back=null;t.fcSeen=null;NAMES[t.slot]=gName(k)==='A friend'?'':gName(k);
  if(cfg&&cfg.slots)cfg.slots[t.slot]={c:'Online',peer:k,name:NAMES[t.slot],ctl:t.gctl,team:t.team};
  const j=slotOfKey(k);if(j<0&&!isOnlineC(slotCfg[t.slot]))slotCfg[t.slot]=Object.assign(normSlot({c:'Off',lb:slotCfg[t.slot].lb}),{c:'Online',peer:k,name:NAMES[t.slot],ctl:t.gctl,team:t.team});
  hud();notice(`${gName(k)} took over ${COLORS[t.slot].n}${t.gctl?' · '+t.gctl:''}`,t.slot)}
const isOnlineC=s=>s&&s.c==='Online';
function hostPeers(){
  hostLevels();
  const live=liveGuests(),pres=NET.presentNow,prev=NET.present;const known=k=>tankOfKey(k)||slotOfKey(k)>=0||tanks.some(t=>t.back&&t.back.key===k);
  // came back with a new id but the same name: give them their old place
  for(const k of pres){if(known(k)||prev.has(k))continue;const nm=(NET.info.get(k)||{}).nm;if(!nm)continue;
    const t=tanks.find(t=>t.back&&t.back.key&&!pres.has(t.back.key)&&(t.back.s.name||'').toLowerCase()===nm.toLowerCase());
    if(t){rekey(t.back.key,k);continue}
    const i=slotCfg.findIndex(s=>s.c==='Online'&&!pres.has(s.peer)&&(s.name||'').toLowerCase()===nm.toLowerCase());if(i>=0)rekey(slotCfg[i].peer,k)}
  for(const k of prev){if(pres.has(k)||NET.kicked.has(k))continue;const gone=!live.has(k);const t=tankOfKey(k),i=slotOfKey(k);const where=t?t.slot:i;
    if(gone){if(!t)notice(`${gName(k)} left the game`,where)}else if(where>=0)notice(`${gName(k)} lost connection. Holding ${COLORS[where].n} for them…`,where)}
  for(const k of pres){if(prev.has(k))continue;const t=tankOfKey(k),i=slotOfKey(k);
    if(t||i>=0){if(NET.seenOnce&&NET.seenOnce.has(k)&&!tanks.some(q=>q.back&&q.back.key===k&&q.ctrl!=='Online'))notice(`${gName(k)} is back on ${COLORS[t?t.slot:i].n}`,t?t.slot:i)}
    else if(state!=='menu'&&!tanks.some(q=>q.back&&q.back.key===k))notice(`${gName(k)} joined and is watching. Pause to give them a tank.`)}
  NET.present=new Set(pres);NET.seenOnce=NET.seenOnce||new Set();pres.forEach(k=>NET.seenOnce.add(k));
  // dropped but still inside the grace time: their tank is held, faded and safe
  tanks.forEach(t=>{t.away=t.ctrl==='Online'&&live.has(t.peer)&&!pres.has(t.peer)});
  // a friend dropped in the middle of a match: a bot takes over their tank until they come back
  tanks.forEach(t=>{if(t.ctrl==='Online'&&!live.has(t.peer)){const k=t.peer;aiTakeover(t,true);notice(pres.has(k)||NET.seenAt.has(k)?`AI is driving ${COLORS[t.slot].n} until ${gName(k)} reconnects`:`${gName(k)} left. AI is driving ${COLORS[t.slot].n} until they're back`,t.slot)}});
  tanks.forEach(t=>{if(t.back&&t.back.key&&t.back.auto&&t.ctrl!=='Online'&&pres.has(t.back.key)&&!tankOfKey(t.back.key)){giveBack(t);notice(`${gName(t.peer)} is driving ${COLORS[t.slot].n} again`,t.slot)}});
  cfg&&cfg.slots&&cfg.slots.forEach((s,i)=>{if(s.c==='Online'&&!live.has(s.peer)&&!tanks.length)cfg.slots[i]={c:'Bot: Normal',style:'Random',team:s.team,back:{key:s.peer,auto:true,s}}});
  assignGuests();
  if(state==='paused')renderPausePlayers();
  const sig=[...live].map(k=>{const i=NET.info.get(k)||{};return k+gName(k)+gCtl(k)+slotOfKey(k)+(i.rd?1:0)+pingC(i.rt)}).join()+'|'+NET.kicked.size;if(sig!==NET.gsig){NET.gsig=sig;renderOnline();if(state==='menu')renderLobby()}
}
function assignGuests(){
  if(NET.mode!=='host'||state!=='menu')return;
  let changed=false;const live=liveGuests();
  slotCfg.forEach((s,i)=>{if(s.c==='Online'&&!live.has(s.peer)){slotCfg[i]=normSlot({c:'Off',lb:s.lb,team:s.team});changed=true}});
  for(const k of NET.presentNow){const nm=gName(k)==='A friend'?'':gName(k),ctl=gCtl(k);
    const cur=slotCfg.find(s=>s.c==='Online'&&s.peer===k);
    if(cur){if(cur.name!==nm||cur.ctl!==ctl){cur.name=nm;cur.ctl=ctl;changed=true}continue}
    if(NET.kicked.has(k)||(NET.watchOnly&&NET.watchOnly.has(k)))continue;
    let i=slotCfg.findIndex(s=>s.c==='Off');if(i<0)i=slotCfg.findIndex(s=>isBotC(s.c));
    if(i<0){if(!(NET.toldFull||(NET.toldFull=new Set())).has(k)){NET.toldFull.add(k);notice(`${gName(k)} joined. All 8 tanks are taken, so they are watching.`)}continue}
    slotCfg[i]=Object.assign(normSlot({c:'Off',lb:slotCfg[i].lb}),{c:'Online',peer:k,name:nm,ctl,team:slotCfg[i].team??i%2});changed=true;SFX.join();
    notice(`${gName(k)} joined as ${COLORS[i].n}${ctl?' · '+ctl:''}`,i)}
  if(changed)renderLobby();
}
function pauseReq(k){const nm=gName(k);
  if(PZS[pzIdx].v&&['play','countdown','slowmo','roundEnd','matchEnd'].includes(state)){NET.pausedBy=nm;NET.pausedByKey=k;pause(true);notice(`${nm} paused the game`)}
  else if(state==='paused')notice(`${nm} wants to stay paused`);else notice(`${nm} asks to pause`)}
const pingC=ms=>!ms?'#777':ms<90?'#6fdc5a':ms<200?'#ffcc33':'#ff5a4a';
function pingHTML(k){const i=NET.info.get(k);const ms=i&&i.rt;return barsHTML(ms)+`<small>${ms?ms+' ms':''}</small>`}
/* connection strength as 4 bars (more bars = faster connection) */
function barsHTML(ms,silent){const n=silent?1:!ms?0:ms<70?4:ms<130?3:ms<NETBAD_MS?2:1;return `<i class="cbars" style="--bc:${silent?'#ff5a4a':pingC(ms)}" title="Connection${ms?': '+ms+' ms':''}">${[1,2,3,4].map(k=>`<i class="${k<=n?'on':''}"></i>`).join('')}</i>`}
function kickKey(k){if(!k)return;const nm=gName(k);NET.kicked.add(k);const cur=guestPeers().filter(q=>keyOf(q)===k&&freshP(q)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))[0],kp=cur?cur.peer:'~'/* '~' = a leftover slot with no live connection: removes the slot, kicks nobody */,tg=cur,rk=tg?rawKey(tg):k,spare=guestPeers().filter(p=>p.peer!==kp&&rawKey(p)===rk).map(p=>p.peer);
  (NET.kickP||(NET.kickP=new Map())).set(k,[kp,spare]);NET.kickSpare=NET.kickSpare||new Set();spare.forEach(q=>NET.kickSpare.add(q));/* other copies of the same person (second tab) stay */if(NET.watchOnly)NET.watchOnly.delete(k);
  const i=slotOfKey(k);if(i>=0)slotCfg[i]=Object.assign(normSlot({c:'Off',lb:slotCfg[i].lb,team:slotCfg[i].team}));
  const t=tankOfKey(k);if(t){aiTakeover(t,false);t.back=null;if(cfg&&cfg.slots)cfg.slots[t.slot].back=null}
  tanks.forEach(q=>{if(q.back&&q.back.key===k){q.back=null;if(cfg&&cfg.slots)cfg.slots[q.slot].back=null}});
  notice(`${nm} was removed by the host`,t?t.slot:i);codeAsk(nm);if(state==='menu')renderLobby();renderOnline();hostSend(performance.now(),true)}
const num=(x,a,b)=>typeof x==='number'&&isFinite(x)?clamp(x,a,b):0;
function netInput(t){
  const I={mx:0,my:0,aim:null,fire:false,lock:false};
  let p=null;if(NET.room)for(const q of NET.room.peers()){if(!q.sameTab&&keyOf(q)===t.peer&&(!p||(q.updatedAt||0)>(p.updatedAt||0)))p=q}
  const v=p&&p.presence&&p.presence.in;if(!Array.isArray(v))return I;
  if(NET.p2p&&Date.now()-(p.updatedAt||0)>900){if(typeof v[2]==='number'&&isFinite(v[2]))I.aim=v[2];return I}// nothing new from them: stop, don't keep driving
  I.mx=num(v[0],-1,1);I.my=num(v[1],-1,1);if(typeof v[2]==='number'&&isFinite(v[2]))I.aim=v[2];I.fire=v[3]===1;I.lock=v[4]===1;if(v[6]===1){I.kb=1;if(I.aim!=null)I.mouse=I.aim}
  const fc=num(v[5],0,1e9);if(t.fcSeen!=null&&fc>t.fcSeen)I.fire=true;t.fcSeen=fc;
  return I;
}
const STC={resuming:'u',countdown:'c',play:'p',slowmo:'s',roundEnd:'r',matchEnd:'e',over:'o',paused:'z',menu:'l',rwait:'w'};
// blocks that differ from the level's start: [cell, type*10+hp]
function blockDiff(){const d=[];if(!map)return d;for(let c=0;c<NC;c++){const v=map.grid[c];if(map.grid0[c]!==T_BLOCK)continue;const fz=map.fuse[c]>0;if(v!==T_BLOCK||map.bhp[c]<map.bhp0[c]||fz)d.push([c,v*10+(fz?9:map.bhp[c])])}return d}
function applyBlocks(bk){if(!map||!Array.isArray(bk))return;const want=new Map();for(const e of bk){if(!Array.isArray(e))continue;const c=e[0]|0;if(c<0||c>=NC)continue;want.set(c,e[1]|0)}
  let ch=false;for(let c=0;c<NC;c++){if(map.grid0[c]!==T_BLOCK)continue;const w=want.get(c);let v=T_BLOCK,hp=map.bhp0[c],fz=false;
    if(w!=null){v=clamp((w/10)|0,0,4);hp=w%10;if(hp===9){fz=true;hp=map.bhp[c]||1}hp=clamp(hp,0,BLOCK_HP)}
    map.fuse[c]=fz?1:0;
    if(v===map.grid[c]&&hp===map.bhp[c])continue;
    if(map.grid[c]===T_BLOCK&&(hp<map.bhp[c]||v!==T_BLOCK))blockFx(c,map.bf[c],v===T_BLOCK?hp:0,(c%GW)*CELL+25,((c/GW)|0)*CELL+25);
    map.grid[c]=v;map.bhp[c]=v===T_BLOCK?hp:0;ch=true}
  if(ch){syncBlocks();drawBlocks()}}
function hostSend(now,force){
  if(NET.mode!=='host'||!NET.room||(!force&&now-NET.sendT<33))return;NET.sendT=now;
  const lb={ri:rulesNow(),rqa:NET.rqa&&NET.rqa.length?NET.rqa:undefined,nc:NET.nc,pg:tanks.filter(t=>t.ctrl==='Online').map(t=>{const inf=NET.info.get(t.peer)||{},sa=NET.seenAt&&NET.seenAt.get(t.peer);return [t.slot,inf.rt|0,sa?Math.min(99,Math.round((Date.now()-sa)/100)):0]}),qp:NET.qp&&NET.mode==='host'?qpData():undefined,mg:NET.qp&&NET.p2p?qpMigInfo():undefined,mv:NET.qp&&QP.mv?QP.mv:undefined,my:mysIdx,ask:(NET.asks||[]).filter(a=>a.tk!=='local').map(a=>[a.id,a.from,a.to,a.tk,a.who]),lvs:NET.lvs.map(e=>[e.id,e.from,e.n,e.p]),pu:puIdx,puo:puOff.slice(),br:blastIdx,cr:chainIdx,pm:pumIdx,vi:visIdx,ba:bigIdx,vm:VM_I(VMODE),mx:vmRandom()?VMIX.map(VM_I):undefined,rm:ramIdx,wv:waveIdx,gn:gunIdx,rl:rldIdx,tms:MODES[modeIdx].v?1:0,bnc:BOUNCES[bncIdx],self:selfIdx,ff:ffIdx,aim:AIMS[aimIdx].v?1:0,kp:[...NET.kicked].slice(-20).map(k=>{const e=NET.kickP&&NET.kickP.get(k);return [k,e?e[0]:'',e?e[1]:[]]}),nt:NET.nt,ch:NET.chLog,pz:PZS[pzIdx].v,pe:Object.fromEntries([...(NET.presentNow||[])].map(k=>[k,(NET.info.get(k)||{}).pt||0])),sl:slotCfg.map(s=>s.c==='Online'?['Online',s.peer,s.name,s.team,s.ctl||'',(NET.info.get(s.peer)||{}).rt|0,(NET.info.get(s.peer)||{}).rd?1:0]:[s.c,s.style,isBotC(s.c)?'':s.name,s.team]),w:WINS[winIdx],hp:HPS[hpIdx].n,sp:SPEEDS[spdIdx].n,m:arenaPl()?'Playlist: '+plGet(arenaPl()).n:mapIdx<0||!allMaps()[mapIdx]?'Random':allMaps()[mapIdx].n};
  let g=null;
  if(state!=='menu'&&cfg)g={vm:VM_I(cfg.vm)||undefined,st:STC[state]||'p',r:round,m:map.idx,hp:cfg.hp,w:cfg.wins,sc:scores.slice(),
    sx:NET.sx&&NET.sx.length?NET.sx:undefined,aw:tanks.filter(t=>t.away).map(t=>t.slot),tk:tanks.map(t=>[t.slot,Math.round(t.x),Math.round(t.y),Math.round(wrapA(t.ang)*100),Math.round(wrapA(t.tur)*100),t.hp,t.alive?1:0,Math.round(t.vx),Math.round(t.vy),tagOf(t),descOf(t),t.ctrl==='Online'?t.peer:'',t.team,t.pu?PU_KEYS.indexOf(t.pu.k)+1:0,t.pu?(t.pu.n!=null?-t.pu.n:Math.round(clamp(t.pu.t/t.pu.T,0,1)*100)):0,t.dz>0?Math.ceil(t.dz*10):0,...(t.vk&&t.vk!=='tank'?[t.vk]:[])]),
    bl:cfg&&cfg.blind?(cfg.dark?2:1):0,sh:shells.map(s=>[s.id,Math.round(s.x),Math.round(s.y),Math.round(s.vx),Math.round(s.vy),s.owner.slot,s.b,SH_K.indexOf(s.k||'n')]),pu:pickups.map(p=>[p.id,cfg.mys?-1:PU_KEYS.indexOf(p.k),Math.round(p.x),Math.round(p.y),Math.round(p.age*10)]),mn:mines.length?mines.map(m=>[m.id,Math.round(m.x),Math.round(m.y),m.owner.slot,m.armed?1:0,Math.round(m.age*100)]):undefined,br:blastR(),bn:NET.bn,kf:NET.kf,nm:NAMES.slice(),bob:(tanks.find(t=>t.bob)||{slot:-1}).slot,tms:cfg.teams?1:0,aim:cfg.aim===false?0:1,bk:blockDiff(),fl:flPack()};
  if(g&&map.user)g.lv=map.key;
  if(g&&state==='rwait'){g.rs=rRows();g.rt=RR.k;if(NET.qp)g.rq=RR.q}
  if(g&&state==='over')g.ms=mRows();
  if(g&&state==='paused'){g.pb=NET.pausedBy||myChatName();if(NET.pausedByKey)g.pk=NET.pausedByKey}
  NET.room.presence({role:'host',lb,g}).catch(()=>{});
}
async function joinGame(raw){
  if(!NET.lobby||NET.mode)return;
  const code=cleanCode(raw);if(!code){$('err').textContent='Game codes are 4 letters or numbers.';return}
  let room;try{room=await NET.lobby.join(code,'guest')}catch(e){netErr(e);return}
  store.set('lastGame',{c:code,t:Date.now()});try{history.replaceState(null,'','#'+code)}catch(_){}NET.hostGone=0;NET.ready=false;
  NET.cqAuto=true;NET.gAcc=null;NET.slowShown=false;
  NET.room=room;NET.mode='guest';NET.code=code;NET.rq=null;GR.E={};GR.sent=0;GR.built=false;GR.lb=null;NET.joinedAt=performance.now();NET.hostPeer=null;NET.snaps=[];NET.prev=null;NET.lbSig='';
  $('err').textContent='';guestToWait();$('gStatus').textContent='Looking for the host…';
  NET.unsub.push(room.onPeers(()=>guestPeersChange(),e=>netErr(e)));
  {const iv=setInterval(guestWatch,500);NET.unsub.push(()=>clearInterval(iv))}
  renderGuestCtl();
}
const GUEST_GIVEUP=600000,HOSTGONE_GIVEUP=180000;
// guest watchdog: host silent? reconnect with a fresh connection; only give up after a long time and several tries
function guestWatch(){
  // never reached the host at all: say so and offer to try again (it keeps trying meanwhile)
  if(NET.mode==='guest'&&NET.room&&!NET.hostPeer&&!NET.qp&&state==='gwait'&&performance.now()-NET.joinedAt>12000&&!NET.slowShown){NET.slowShown=true;const C=NET.code.slice(4).toUpperCase();
    $('gStatus').innerHTML=`Can't reach the host of <b>${C}</b> yet.<br><small style="font-size:14px;color:var(--dim)">Check the code is right and the host is still in the lobby. Some networks (school or work Wi-Fi, some phone data) block games like this, so trying another network can help. Still trying…</small><br><button class="go" id="gRetry" style="margin-top:8px">Try again</button>`;
    $('gRetry').onclick=()=>{const c=NET.code;leaveGame();forgetGame();setTimeout(()=>joinGame(c),300)}}
  if(NET.qp&&NET.mode==='guest'&&state==='gwait'&&NET.hostPeer)qpGuestPing();
  if(NET.mode!=='guest'||!NET.room||!NET.hostPeer||QP.mig)return;const now=Date.now(),h=findHost();
  if(h&&!NET.hostGone&&(!NET.p2p||now-(h.updatedAt||now)<2500)){if(NET.lostAt){NET.lostAt=0;NET.tries=0;banner('Reconnected!',1200);showNotice('Reconnected to the host')}return}
  if(NET.qp&&NET.p2p&&NET.lastLb&&NET.lastLb.mg&&!QP.mig&&(NET.hostGone||(NET.lostAt&&now-NET.lostAt>6000))){qpHostCheck();return}
  if(NET.qp&&(NET.hostGone||(NET.lostAt&&now-NET.lostAt>(NET.p2p?20000:9000)))){NET.qp=false;$('qp').classList.add('hide');leaveGame('The quick play host left. Press ⚡ Quick play to find another match.');forgetGame();return}
  if(!NET.lostAt){NET.lostAt=now;NET.tries=0;NET.renewAt=now;if(!NET.hostGone)banner('Connection hiccup<small>Reconnecting to the host…</small>')}
  const C=NET.code.slice(4).toUpperCase();
  // still nothing after a while: go to the waiting screen and keep trying there
  if((now-NET.lostAt>15000||NET.hostGone)&&state!=='gwait'){guestToWait();$('gSlots').innerHTML=''}
  if(state==='gwait')$('gStatus').innerHTML=NET.hostGone?`The host left the game. Waiting here in case they come back (code <b>${C}</b>)…`:`<i class="spin"></i>Lost the connection to the host. Reconnecting… (code <b>${C}</b>)`;
  if(NET.p2p&&NET.room.renew&&now-NET.lostAt>3000&&now-NET.renewAt>(NET.tries<3?6000:10000)){NET.renewAt=now;NET.tries++;NET.room.renew()}
  if(now-NET.lostAt>(NET.hostGone?HOSTGONE_GIVEUP:GUEST_GIVEUP)&&(!NET.p2p||NET.tries>=3)){leaveGame(NET.hostGone?'The host left the game.':'Lost the connection to the host.')}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&NET.mode==='guest'&&NET.lostAt){NET.tries=0;NET.lostAt=Date.now()-3500;NET.renewAt=0}});
function findHost(){return NET.room?NET.room.peers().find(p=>!p.sameTab&&p.presence&&p.presence.role==="host"):null}
function guestPeersChange(){
  const h=findHost();
  if(!h){if(NET.hostPeer&&NET.room&&NET.room.gone&&NET.room.gone(NET.hostPeer)&&!NET.hostGone){NET.hostGone=Date.now();guestWatch()}return}
  NET.hostGone=0;
  NET.hostPeer=h.peer;
  const me=NET.room.peers().find(p=>p.isMe&&p.sameTab);NET.myPeer=me?me.peer:null;
  if(h.presence===NET.lastHP)return;NET.lastHP=h.presence;
  const lb=h.presence.lb,g=h.presence.g;
  if(lb&&Array.isArray(lb.pg))NET.pg=lb.pg;
  if(lb&&'rl' in lb)NET.hostRl=lb.rl|0;if(lb&&typeof lb.vm==='number'){const hv=VM_OF[lb.vm]||'tanks';if(NET.hostVm!==hv){NET.hostVm=hv;musRefresh()}}// lobby music follows the host's mode
  {const av=g&&g.aim!=null?g.aim:lb&&lb.aim!=null?lb.aim:1;const was=NET.aim;NET.aim=av!==0;if(was!==NET.aim)renderGuestCtl()}
  const mk=myKeys();
  // removed? only if the host kicked THIS connection. Kicked by id while that kicked connection is still here = a second copy of me was removed, not me
  if(lb&&Array.isArray(lb.kp)&&lb.kp.some(e=>Array.isArray(e)&&(e[1]?e[1]===NET.myPeer||(e[0]==='g:'+NET.gid&&!(Array.isArray(e[2])&&e[2].includes(NET.myPeer))):mk.includes(e[0])))){forgetGame();leaveGame('The host removed you from this game.');return}
  if(lb&&Array.isArray(lb.nc)&&typeof lb.nc[1]==='string'&&/^ww0-[a-z0-9]{4}$/.test(lb.nc[1])&&lb.nc[1]!==NET.code&&NET.room.retarget&&!NET.qp){NET.code=lb.nc[1];store.set('lastGame',{c:NET.code,t:Date.now()});try{history.replaceState(null,'','#'+NET.code)}catch(_){}NET.room.retarget(NET.code);renderOnline()}
  if(lb)grAnswer(lb);
  if(lb&&Array.isArray(lb.ch)){const top=lb.ch.reduce((m,e)=>Array.isArray(e)?Math.max(m,e[0]|0):m,0);
    if(NET.chShown<0)NET.chShown=top;else for(const e of lb.ch)if(Array.isArray(e)&&(e[0]|0)>NET.chShown){NET.chShown=e[0]|0;const mine=(NET.chMine||0)>0&&cleanName(e[1])===cleanName(myChatName());if(mine)NET.chMine--;else showChat(cleanName(e[1])||'Friend',e[2]|0,cleanChat(e[3]))}}
  if(lb&&lb.mg&&typeof lb.mg==='object')NET.gen=Math.max(NET.gen|0,lb.mg.g|0);
  if(lb&&NET.qp&&lb.mv&&typeof lb.mv==='object'&&(lb.mv.g|0)>(NET.gen|0)&&!QP.mig){NET.lastLb=lb;qpMigrate(true,lb.mv);return}
  if(lb){NET.pz=!!lb.pz;NET.lastLb=lb;const pe=lb.pe&&typeof lb.pe==='object'?lb.pe['g:'+NET.gid]:null;if(typeof pe==='number'&&pe>0&&pe!==NET.lastPe){NET.lastPe=pe;const r=performance.now()-pe;if(r>=0&&r<10000)NET.rtt=NET.rtt?NET.rtt*.8+r*.2:r}}
  if(lb&&Array.isArray(lb.nt)){const top=lb.nt.reduce((m,e)=>Array.isArray(e)?Math.max(m,e[0]|0):m,0);
    if(NET.ntShown<0)NET.ntShown=top;else for(const e of lb.nt)if(Array.isArray(e)&&(e[0]|0)>NET.ntShown){NET.ntShown=e[0]|0;showNotice(String(e[1]||'').slice(0,120),e[2]|0)}}
  if(g&&Array.isArray(g.tk)){const me=g.tk.find(x=>Array.isArray(x)&&mk.includes(x[11]));NET.mySlot=me?me[0]|0:-1}
  else if(lb&&Array.isArray(lb.sl))NET.mySlot=lb.sl.findIndex(x=>Array.isArray(x)&&x[0]==='Online'&&mk.includes(x[1]));
  if(g&&typeof g==='object'&&Array.isArray(g.tk)&&Array.isArray(g.sh)){
    NET.snaps.push({t:performance.now(),g});if(NET.snaps.length>40)NET.snaps.shift();netJitter();
    if(state==='gwait'){state='net';$('guest').classList.add('hide');$('qp').classList.add('hide');$('hint').classList.remove('hide');NET.ready=false;renderReady()}
  }else{if(state!=='gwait')guestToWait();renderGuest(lb)}
}
addEventListener('pagehide',()=>{if(NET.room&&NET.p2p&&NET.mode)try{NET.room.leave()}catch(_){}});// closing the tab says goodbye right away
function renderGuestPlayers(){const g=NET.prev;const el=$('gPlayers');if(!el)return;if(!g||!Array.isArray(g.tk)){el.innerHTML='';return}const mk=myKeys();
  el.innerHTML=g.tk.filter(Array.isArray).slice().sort((a,b)=>a[0]-b[0]).map(x=>{const C=COLORS[x[0]]||COLORS[0];const nm=Array.isArray(g.nm)&&g.nm[x[0]]?cleanName(g.nm[x[0]]):C.n;const d=String(x[10]||'').slice(0,40);
    return `<div class="prow" style="--pc:${C.c}"><b>${esc(nm)}${mk.includes(x[11])?' (you)':''}</b><small>${esc(/^(Easy|Normal|Hard|Insane|Brutal)/.test(d)?'AI '+d:d.replace(/^Online/,'🌐 Online'))}</small></div>`}).join('')}
function guestToWait(){state='gwait';tanks=[];shells=[];parts=[];NET.snaps=[];NET.prev=null;NET.shellObjs=new Map();setMusicMode('menu');
  $('hud').innerHTML='';$('feed').innerHTML='';$('banner').classList.add('off');$('hint').classList.add('hide');
  ['menu','over','pause','gleave','rres'].forEach(id=>$(id).classList.add('hide'));if(NET.qp){$('guest').classList.add('hide');$('qp').classList.remove('hide')}else $('guest').classList.remove('hide')}
function renderGuest(lb){
  if(lb&&lb.qp&&typeof lb.qp==='object'){NET.qp=true;if(Array.isArray(lb.qp.pl)&&Array.isArray(lb.qp.pv)&&Array.isArray(lb.qp.req)){if(NET.qpWas==='m'&&lb.qp.st==='l'){NET.ready=false;renderReady();lastAct=performance.now()}NET.qpWas=lb.qp.st;if(state==='gwait'){qpShow();qpRender(lb.qp)}}}
  if(lb&&Array.isArray(lb.lvs)){NET.lvs=lb.lvs.filter(x=>Array.isArray(x)).slice(-5).map(x=>({id:String(x[0]).slice(0,9),from:cleanName(x[1])||'Friend',n:cleanLvName(x[2]),p:String(x[3]||'')}));if(NET.lvOut&&NET.lvs.some(e=>e.id===NET.lvOut.id))NET.lvOut=null}renderShare();
  if(!lb||!Array.isArray(lb.sl))return;const sig=JSON.stringify(lb)+NET.myPeer;if(sig===NET.lbSig)return;NET.lbSig=sig;
  const mine=NET.mySlot;if(NET.cqSlot!=null&&NET.cqSlot===mine)NET.cqSlot=null;renderGuestAsk(lb);
  if(NET.cqAuto&&mine>=0){NET.cqAuto=false;const pp=pfById(store.get('gPf',''));if(pp&&pp.col>=0&&pp.col!==mine)NET.cq=[cqSeq(),pp.col,1]}
  $('gStatus').innerHTML=mine>=0?`Connected. You are <span style="color:${COLORS[mine].c}">${COLORS[mine].n}</span>. Tap another color below to ask for it. Waiting for the host to start…`:'Connected. All 8 tanks are taken, so you are watching. You will get a tank when a slot opens.';
  setHTML('gSlots',guestCards(lb,mine));;grRender(lb);
}
function setHTML(id,h){const el=$(id);if(el&&el._h!==h){el._h=h;el.innerHTML=h}}
function rulesHTML(lb){if(!lb)return '';const r=[['Vehicles',Array.isArray(lb.mx)?'Random every round':VMODES[VM_OF[lb.vm]||'tanks'].n],...(lb.vm===1?[['Ramming',(RAMS[lb.rm|0]||RAMS[1]).n],['Waves',(WAVES[lb.wv|0]||WAVES[1]).n],['Gun speed',(GUNS[lb.gn|0]||GUNS[1]).n]]:[]),['Reload',(rldN(lb.vm===1?'boats':'tanks')[lb.rl|0]||{n:'Normal'}).n],['Mode',lb.tms===1?'Teams':'Free for all']];if(lb.tms===1)r.push(['Friendly fire',lb.ff===1?'Off':'On']);
  r.push(['First to',num(lb.w,1,10)],['Health',String(lb.hp||'')],['Speed',String(lb.sp||'')],['Aiming',lb.aim===0?'Off':'On'],['Ricochets',num(lb.bnc,0,3)],['Self-hits',lb.self===1?'Off':'On'],['Arena',String(lb.m||'')],['Power ups',(PU_RATES[lb.pu|0]||PU_RATES[2]).n+(Array.isArray(lb.puo)&&lb.puo.length&&lb.pu?' (not '+lb.puo.filter(k=>PU[k]).map(k=>PU[k].n.toLowerCase()).join(', ')+')':'')],['Vision',(VISM[lb.vi|0]||VISM[0]).n],['Mystery power ups',lb.my===1?'On':'Off'],['Power up spots',(PUMODES[lb.pm|0]||PUMODES[0]).n],['Crate blast size',(BLASTS[lb.br|0]||BLASTS[0]).n],['Crate chain reach',(CHAINS[lb.cr|0]||CHAINS[0]).n],['Online pause',lb.pz?'Anyone':'Host only']);
  return r.map(([a,b])=>`<div><span>${esc(a)}:</span> <b>${esc(String(b))}</b></div>`).join('')}
function renderGuestCtl(){const c=GUEST_CTL[NET.ctlIdx];$('gCtl').textContent=c+(isKeysOnly(c)&&NET.aim!==false?' + mouse':'')}
const myName=()=>cleanName($('gName').value).trim();
$('gName').value=cleanName(store.get('myName',''));
$('gName').addEventListener('input',e=>{const v=cleanName(e.target.value);if(v!==e.target.value)e.target.value=v;store.set('myName',v);const p=pfById(store.get('gPf',''));if(p&&v){p.name=v;pfSave()}});
function renderGuestPf(){const el=$('gPf');if(!el)return;const cur=store.get('gPf','');el.innerHTML='<option value="">No profile</option>'+PROFILES.map(p=>`<option value="${p.id}"${p.id===cur?' selected':''}>👤 ${esc(p.name)}</option>`).join('')+'<option value="+">＋ Save as a new profile</option>'}
$('gPf').addEventListener('change',e=>{const v=e.target.value;
  if(v==='+'){const p=pfNew(cleanName($('gName').value)||'',{c:GUEST_CTL[NET.ctlIdx]});store.set('gPf',p.id);if(!$('gName').value){$('gName').value=p.name;store.set('myName',p.name)}}
  else if(!v)store.set('gPf','');
  else{const p=pfById(v);if(p){store.set('gPf',v);$('gName').value=p.name;store.set('myName',p.name);const ci=GUEST_CTL.indexOf(p.ctl);if(ci>=0){NET.ctlIdx=ci;renderGuestCtl()}NET.cqAuto=true;NET.lbSig='';renderGuest(NET.lastLb)}}
  renderGuestPf();SFX.blip(1.2)});
// a guest's stats go to their own profile: rounds from the round results, the last round from the match totals
function guestPfFeed(e){const id=store.get('gPf','');if(!id||NET.mySlot<0)return;const by=e[1],v=e[2],me=NET.mySlot,self=by===v;
  if(e[5]===1){if(by===me&&!self)pfAdd(id,{hits:1});if(v===me)pfAdd(id,{taken:1});return}
  if(by===me&&!self)pfAdd(id,{kills:1,hits:1,best:num(e[3],0,999)|0});if(v===me)pfAdd(id,{deaths:1,taken:1})}
function guestPfStart(g){const id=store.get('gPf','');if(!id||NET.mySlot<0)return;const key=NET.code+':'+(NET.gMatchN||0);if(NET.gStarted===key)return;NET.gStarted=key;pfAdd(id,{started:1})}
function guestPfRound(g){const p=pfById(store.get('gPf',''));if(!p||!Array.isArray(g.rs)||!Array.isArray(g.rt))return;const key=NET.code+':'+(g.rt[2]|0);const A=NET.gAcc||(NET.gAcc={seen:new Set(),k:0,s:0,h:0,b:0,t:0,d:0,r:0,w:0});if(A.seen.has(key))return;A.seen.add(key);
  const r=g.rs.find(x=>Array.isArray(x)&&x[0]===NET.mySlot);if(!r)return;const me=Array.isArray(g.tk)?g.tk.find(x=>Array.isArray(x)&&x[0]===NET.mySlot):null;
  const won=g.rt[0]===2?g.rt[1]===NET.mySlot:g.rt[0]===1&&me?g.rt[1]===me[12]:false;
  pfAdd(p.id,{rounds:1,rwins:won?1:0});A.r++}
function guestPfMatch(g){const p=pfById(store.get('gPf',''));const A=NET.gAcc||{k:0,s:0,h:0,t:0,d:0,r:0,w:0};NET.gAcc=null;if(!p||!Array.isArray(g.ms)||NET.mySlot<0)return;const key=NET.code+':m'+(g.r|0);if(NET.gMatchSeen===key)return;NET.gMatchSeen=key;
  const r=g.ms.find(x=>Array.isArray(x)&&x[0]===NET.mySlot);if(!r)return;const won=Array.isArray(g.sc)&&(g.sc[NET.mySlot]|0)>=(g.w|0)&&(g.w|0)>0;
  pfAdd(p.id,{matches:1,wins:won?1:0,rounds:1,rwins:won?1:0});NET.gMatchN=(NET.gMatchN||0)+1}
renderGuestPf();
document.querySelectorAll('[data-g]').forEach(b=>b.addEventListener('click',()=>{NET.ctlIdx=(NET.ctlIdx+ +b.dataset.g+GUEST_CTL.length)%GUEST_CTL.length;renderGuestCtl();SFX.blip(1.2)}));
function forgetGame(){store.set('lastGame',null);try{if(location.hash)history.replaceState(null,'',location.href.split('#')[0])}catch(_){}}
$('gLeave').addEventListener('click',()=>{forgetGame();leaveGame()});
$('gQuit').addEventListener('click',()=>{forgetGame();leaveGame()});
$('gPause').addEventListener('click',()=>{const b=$('gPause');if(b.dataset.r){NET.uReq=(NET.uReq||0)+1}else{if(NET.prev&&NET.prev.st==='z')return;NET.pReq++;showNotice(NET.pz?'Pausing…':'Asked the host to pause')}NET.sendT=0;$('gleave').classList.add('hide')});
$('gReady').addEventListener('click',()=>{NET.ready=!NET.ready;NET.sendT=0;renderReady()});
function renderReady(){$('gReady').textContent=NET.ready?'Ready ✓':"I'm ready";$('gReady').classList.toggle('go',!!NET.ready)}
$('gStay').addEventListener('click',()=>$('gleave').classList.add('hide'));
function leaveGame(msg){
  NET.unsub.forEach(u=>{try{u()}catch(_){}});NET.unsub=[];
  if(NET.room)NET.room.leave().catch(()=>{});
  const wasHost=NET.mode==='host';
  NET.room=null;NET.mode=null;NET.code=null;NET.hostPeer=null;NET.lostAt=0;NET.seenAt=new Map();NET.present=new Set();NET.presentNow=new Set();NET.seenOnce=new Set();NET.toldFull=new Set();NET.nt=[];NET.ntShown=-1;NET.gsig='';NET.gcount=-1;NET.snaps=[];NET.prev=null;
  slotCfg.forEach((s,i)=>{if(s.c==='Online')slotCfg[i]=normSlot({c:'Off',lb:s.lb})});
  tanks.forEach(t=>{if(t.ctrl==='Online'){const st=pick(Object.keys(STYLES));t.ctrl='Bot: Normal';t.human=false;t.bot=newBrain('Normal',st);t.label=st}});
  if(!wasHost||state==='menu'){toMenu()}
  renderOnline();if(msg)$('err').textContent=msg;
}

// ---- bad connection warnings: a signal icon over laggy players, and a note saying whose internet it is ----
const NETBAD_MS=230;
function netHealth(){const bad=new Set();let msg='';
  if(NET.mode==='host'){const on=tanks.filter(t=>t.ctrl==='Online');const isBad=t=>{const i=NET.info.get(t.peer)||{},sa=NET.seenAt&&NET.seenAt.get(t.peer);return (i.rt|0)>NETBAD_MS||(sa&&Date.now()-sa>1500)};
    const b=on.filter(isBad);b.forEach(t=>bad.add(t.slot));
    if(on.length>=2&&b.length===on.length)msg='Your connection looks slow: every online player is lagging';
    else if(b.length)msg=b.map(t=>pname(t.slot)).join(', ')+(b.length>1?' have':' has')+' a slow connection'}
  else if(NET.mode==='guest'){const pg=Array.isArray(NET.pg)?NET.pg:[];for(const e of pg)if(Array.isArray(e)&&((e[1]|0)>NETBAD_MS||(e[2]|0)>15))bad.add(e[0]|0);
    const silent=NET.snaps&&NET.snaps.length?performance.now()-NET.snaps[NET.snaps.length-1].t>1200:false;
    const mine=(NET.rtt|0)>NETBAD_MS||silent||(NET.gapDev||0)>60;if(mine&&NET.mySlot>=0)bad.add(NET.mySlot);
    const others=pg.filter(e=>Array.isArray(e)&&e[0]!==NET.mySlot);
    if(mine){if(others.length&&others.every(e=>bad.has(e[0]|0)))msg="The host's connection looks slow (everyone is lagging)";else if(others.length)msg='Your connection looks slow (other players are fine)';else msg='Slow connection to the host'}}
  NET.bad=bad;return msg}
function netWarnTick(){const el=$('netWarn');if(!el)return;const on=NET.mode&&(INGAME.includes(state)||state==='paused'||state==='rwait'||state==='gwait');const m=on?netHealth():'';
  if(!on)NET.bad=new Set();el.textContent=m?'📶 '+m:'';el.classList.toggle('hide',!m)}
setInterval(netWarnTick,500);

/* the join screen's player cards: tank in its color, who drives it, ready and connection */
function guestCards(lb,mine){const last=lb.sl.slice(0,MAXP).reduce((a,x,i)=>Array.isArray(x)&&x[0]!=='Off'?i:a,-1);const mk=myKeys();
  return `<div class="jcards">`+lb.sl.slice(0,MAXP).map((x,i)=>{const c=Array.isArray(x)?x:['Off'];if(c[0]==='Off'&&i>Math.max(last+1,mine))return '';
    const C=COLORS[i],nm=cleanName(c[2]),me=i===mine,on=c[0]==='Online',off=c[0]==='Off',bot=/^Bot/.test(String(c[0]));const can=mine>=0&&!me;const real=on||(!off&&!bot);
    const title=me?'You':nm||(on?'Online friend':off?'Empty':bot?String(c[0]).replace(/^Bot: /,'')+' AI':C.n);
    const sub=off?'Free color':bot?`AI · ${esc(String(c[0]).replace(/^Bot: /,''))}${c[1]?' '+esc(String(c[1])):''}`:on?`Online${c[4]?' · '+esc(String(c[4]).slice(0,12)):''}`:`Host's device · ${esc(String(c[0]).slice(0,12))}`;
    const tm=lb.tms===1&&TEAM_C[c[3]]&&!off?`<em style="color:${TEAM_C[c[3]].c}">${TEAM_C[c[3]].n}</em>`:'';
    const rd=on?(c[6]===1||(me&&NET.ready)?'<span class="jrd on">✓ Ready</span>':'<span class="jrd">Not ready</span>'):'';
    const bars=on?barsHTML(me?NET.rtt|0:c[5]|0):'';
    const ask=can?`<span class="jask">${NET.cqSlot===i?'Asked…':real?'Tap to ask':'Tap to take'}</span>`:'';
    return `<div class="jc${off?' off':''}${me?' me':''}${can?' ask':''}${NET.cqSlot===i&&can?' asked':''}" style="--c:${C.c}"${can?` data-c="${i}" title="${real?'Ask for this color':'Take this color'}"`:''}><svg viewBox="-13 -10 28 20" width="38" height="27" aria-hidden="true">${pTank(0,0,off?'rgba(255,255,255,.18)':C.c)}</svg><span class="jt"><b>${esc(title)}</b><small>${sub}</small></span><span class="jx">${tm}${rd}${bars}${ask}</span></div>`}).join('')+`</div>`}
