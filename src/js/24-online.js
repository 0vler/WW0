// ================= online play =================
// The host's page runs the match. Each friend's page sends its controls in its room presence;
// the host sends the game state back in its own presence, about 30 times a second.
const GAME_URL='https://claude.ai/artifact/SgK4zMRzj1F6io3AYmvWBU';
const gameLink=()=>(NET.p2p?location.origin+location.pathname:GAME_URL)+'#'+NET.code;
const CODECH='abcdefghjkmnpqrstuvwxyz23456789';
const GUEST_CTL=isTouchDev?['Touch','Gamepad','WASD','Arrows']:['WASD','Arrows','Gamepad'];
const NET={gid:(()=>{const ok=g=>/^[a-z0-9]{10}$/.test(g||'');let g='';
    try{g=sessionStorage.getItem('ww0.gid')||''}catch(_){}
    if(!ok(g))try{g=localStorage.getItem('ww0.gid')||''}catch(_){}
    if(!ok(g)){g='';for(let i=0;i<10;i++)g+='abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]}
    try{sessionStorage.setItem('ww0.gid',g)}catch(_){}try{localStorage.setItem('ww0.gid',g)}catch(_){}return g})(),peerKey:new Map(),info:new Map(),present:new Set(),nt:[],ntSeq:0,ntShown:-1,keyPeer:new Map(),chLog:[],chId:0,chOut:[],chSeq:0,chShown:-1,chSeen:new Map(),prSeen:new Map(),pReq:0,pausedBy:'',rtt:0,lobby:null,room:null,mode:null,code:null,ok:null,bn:[0],bnSeq:0,kf:[],kfSeq:0,snaps:[],prev:null,hostPeer:null,mySlot:-1,myPeer:null,
  ctlIdx:0,gpad:null,fc:0,lastFire:false,sendT:0,kicked:new Set(),unsub:[],gcount:-1,lbSig:'',shellObjs:new Map(),bnShown:0,kfShown:0,joinedAt:0,myAim:null,lastHP:null};
function netErr(e){const c=e&&e.code;if(['revoked','not_granted','capability_disabled','capability_removed','transform_error','not_permitted'].includes(c)){NET.ok=false}
  const msg=c==='not_permitted'||c==='not_granted'?'Online play is not available for this account here.':c==='limit_reached'?'Too many games open right now. Try again in a moment.':'Lost the connection. Try again.';
  if(NET.mode)leaveGame(msg);else{$('err').textContent=msg;renderOnline()}}
function friendList(){const P=NET.presentNow||new Set();if(!P.size)return '';
  return `<div class="olist">${[...P].map(k=>{const t=tankOfKey(k),i=slotOfKey(k);const sl=t?t.slot:state==='menu'?i:-1;
    return `<span>🌐 <b style="color:${sl>=0?COLORS[sl].c:'var(--ink)'}">${esc(gName(k))}</b> <small style="color:var(--dim)">${sl>=0?COLORS[sl].n:'watching'}${gCtl(k)?' · '+esc(gCtl(k)):''}${(NET.info.get(k)||{}).rd&&state==='menu'?' · ✓ ready':''}</small>${pingHTML(k)}</span>`}).join('')}</div>`}
// ---- levels shared in a party: anyone sends one of their saved levels; everyone can save it, the host can also play it ----
// a level packed for sharing/uploading: rows joined by '/', run-length coded. Boat levels end with an extra '//' (older copies just skip them)
function lvPack(rows,vm){const s=rows.join('/')+(vm==='boats'?'//':'');let o='';for(let i=0;i<s.length;){let j=i;while(j<s.length&&s[j]===s[i])j++;o+=s[i]+(j-i>1?j-i:'');i=j}return o}
function lvUnpack(p){if(typeof p!=='string'||p.length>2000)return null;let s='';const re=/([^0-9])(\d*)/g;let t;while((t=re.exec(p))){s+=t[1].repeat(t[2]?Math.min(+t[2],1000):1);if(s.length>1200)return null}let vm;if(s.endsWith('//')){vm='boats';s=s.slice(0,-2)}const rows=s.split('/');if(!okRows(rows))return null;if(vm)rows.vm=vm;return rows}
NET.lvs=[];NET.lvOut=null;NET.lvSaved=new Set();
function shareLevel(i){const l=userLevels()[i];if(!l)return;const e={id:Math.random().toString(36).slice(2,9),from:myChatName()||'Host',n:cleanLvName(l.n),p:lvPack(l.rows,l.vm)};
  if(NET.mode==='host'){addShared(e);notice(`${e.from} shared the level "${e.n}"`)}else NET.lvOut=e;SFX.blip(1.3);renderShare()}
const cleanLvName=n=>String(n||'Level').replace(/[^\w .'!?-]/g,'').slice(0,20)||'Level';
function addShared(e){if(!e||NET.lvs.some(x=>x.id===e.id)||!lvUnpack(e.p))return;NET.lvs.push(e);if(NET.lvs.length>5)NET.lvs.shift();renderShare();hostSend(performance.now(),true)}
function hostLevels(){if(!NET.room)return;for(const q of NET.room.peers()){if(q.sameTab)continue;const v=q.presence&&q.presence.lv;if(!Array.isArray(v)||typeof v[0]!=='string')continue;
  if(NET.lvSeen&&NET.lvSeen.has(v[0]))continue;(NET.lvSeen=NET.lvSeen||new Set()).add(v[0]);const e={id:v[0].slice(0,9),from:cleanName(q.presence.nm)||(COLORS[slotOfKey(keyOf(q))]||{}).n||'A friend',n:cleanLvName(v[1]),p:String(v[2]||'')};
  if(lvUnpack(e.p)){addShared(e);notice(`${e.from} shared the level "${e.n}"`)}}}
function saveShared(e){const rows=lvUnpack(e.p);if(!rows)return -1;const ls=userLevels();let i=ls.findIndex(l=>l.rows.join()===rows.join());
  if(i<0){let n=e.n,k=2;while(ls.some(l=>l.n===n))n=(e.n.slice(0,17)+' '+k++);ls.push(rows.vm?{n,rows:rows.slice(),vm:'boats'}:{n,rows:rows.slice()});store.set('levels',ls);i=ls.length-1}
  NET.lvSaved.add(e.id);return MAPS.length+i}
function renderShare(){const el=NET.mode==='host'?$('lvShareH'):NET.mode==='guest'?$('gShare'):null;['lvShareH','gShare'].forEach(id=>{if($(id)!==el)$(id).classList.add('hide')});if(!el)return;
  const ul=userLevels(),host=NET.mode==='host';const sig=JSON.stringify([ul.map(l=>l.n),NET.lvs.map(e=>e.id),[...NET.lvSaved],NET.lvOut&&NET.lvOut.id,host?mapIdx:0]);
  if(el.dataset.h===sig||(document.activeElement&&document.activeElement.id==='lvPick'&&el.contains(document.activeElement)))return;el.dataset.h=sig;el.classList.remove('hide');
  let h=`<b>Levels in this party</b>`;
  h+=ul.length?`<select id="lvPick" aria-label="Share one of your levels"><option value="">Share one of your levels with everyone…</option>${ul.map((l,i)=>`<option value="${i}">${esc(l.n)}</option>`).join('')}</select>`:`<span style="color:var(--dim)">Make a level in the Level editor and save it, then you can share it here.</span>`;
  if(NET.lvOut)h+=`<span style="color:var(--dim)">Sending "${esc(NET.lvOut.n)}"…</span>`;
  h+=NET.lvs.slice().reverse().map(e=>{const saved=NET.lvSaved.has(e.id);const mi=host?allMaps().findIndex(m=>m.user&&lvUnpack(e.p)&&m.rows.join()===lvUnpack(e.p).join()):-1;
    return `<div class="lv"><span><b>${esc(e.n)}</b> from ${esc(e.from)}</span><button data-lvs="${e.id}">${saved?'Saved ✓':'Save'}</button>${host?`<button data-lvp="${e.id}">${mi>=0&&mi===mapIdx?'Playing next ✓':'Play it next'}</button>`:''}</div>`}).join('');
  if(host&&NET.lvs.length)h+=`<span style="color:var(--dim);font-size:12px">Saved levels join the Random arena pool. "Play it next" also picks it as the Arena.</span>`;
  el.innerHTML=h}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='lvPick'&&e.target.value!==''){const i=+e.target.value;e.target.blur();shareLevel(i)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-lvs],button[data-lvp]');if(!b)return;const id=b.dataset.lvs||b.dataset.lvp;const ent=NET.lvs.find(x=>x.id===id);if(!ent)return;
  const mi=saveShared(ent);if(mi<0)return;SFX.blip(1.3);if(b.dataset.lvp&&NET.mode==='host'){{const m=allMaps()[mi];if(m&&mapMode(m)!==VMODE)setVMode(mapMode(m))}mapIdx=mi;saveLobby();renderLobby();hostSend(performance.now(),true)}renderShare()});
