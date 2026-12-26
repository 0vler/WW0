// ---- playlists: lists of maps that take turns (in order or shuffled). Random is the built-in one: every map except the ones you took out ----
function plList(){const L=store.get('playlists',[]);return Array.isArray(L)?L.filter(p=>p&&typeof p.id==='string'&&Array.isArray(p.k)):[]}
function plSave(L){store.set('playlists',L)}
function plGet(id){return plList().find(p=>p.id===id)||null}
function arenaPl(){const id=store.get('apl','');return id&&plGet(id)?id:''}
function setArena(kind,v){/* kind: 'r' random, 'p' playlist id, 'm' map index */
  if(kind==='p'){store.set('apl',v);mapIdx=-1}else{store.set('apl','');mapIdx=kind==='m'?v:-1}saveLobby();renderLobby();hostSend(performance.now(),true)}
function mapByKey(k){return allMaps().findIndex(m=>lvKey(m)===k)}
function plMaps(p,vm){const AM=allMaps();return p.k.map(mapByKey).filter(i=>i>=0&&(!vm||mapMode(AM[i])===vm))}
function plName(n){n=String(n||'').replace(/[^\w .'!?&-]/g,'').slice(0,24).trim();return n||'Playlist'}
function plNew(n,keys=[]){const L=plList(),id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);let nm=plName(n),k=2;while(L.some(p=>p.n===nm))nm=plName(n).slice(0,20)+' '+k++;L.push({id,n:nm,k:keys.slice(),sh:0});plSave(L);return id}
function plEdit(id,fn){const L=plList(),p=L.find(x=>x.id===id);if(!p)return;fn(p);plSave(L)}
/* the next map of a playlist for this round (only maps of this vehicle with enough spawns, unless none fit) */
function plNext(nOn){const P=cfg.pl;if(!P)return -1;const AM=allMaps(),vm=cfg.vm||'tanks';
  let L=P.k.map(mapByKey).filter(i=>i>=0&&mapMode(AM[i])===vm);const fit=L.filter(i=>spawnsOf(AM[i])>=nOn);if(fit.length)L=fit;if(!L.length)return -1;
  if(P.sh){P.bag=(P.bag||[]).filter(i=>L.includes(i));if(!P.bag.length){P.bag=L.slice();for(let i=P.bag.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[P.bag[i],P.bag[j]]=[P.bag[j],P.bag[i]]}if(P.bag.length>1&&P.bag[0]===P.last)P.bag.push(P.bag.shift())}
    P.last=P.bag.shift();return P.last}
  const i=L[(P.i|0)%L.length];P.i=(P.i|0)+1;return i}
/* what the Arena rule shows */
function arenaLabel(){const id=arenaPl();if(vmRandom())return 'Random (per vehicle)';if(id){const p=plGet(id);return '🔁 '+p.n}return mapIdx<0?'🎲 Random':allMaps()[mapIdx].n+(isBigLv(allMaps()[mapIdx])?' ('+sizeName(allMaps()[mapIdx]).toLowerCase()+')':'')}
function arenaMini(){const cv=$('o-mapMini');if(!cv)return;const id=arenaPl(),AM=allMaps();let i=mapIdx;if(id){const L=plMaps(plGet(id),VMODE);i=L.length?L[0]:-1}
  const key=(id||'')+'|'+i+'|'+VMODE+'|'+(i>=0?levelRows(AM[i]).join('').length:0);if(cv.dataset.k===key)return;cv.dataset.k=key;
  if(i>=0&&AM[i]){drawMini(cv,levelRows(AM[i]));cv.classList.remove('rnd')}else{const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);cv.classList.add('rnd')}
  cv.classList.toggle('pl',!!id)}
/* the cycle the ‹ › arrows go through: Random, playlists, then single maps of this vehicle */
function arenaCycle(d){const AM=allMaps(),L=[['r',-1],...plList().map(p=>['p',p.id]),...AM.map((m,i)=>i).filter(i=>mapMode(AM[i])===VMODE).map(i=>['m',i])];
  const id=arenaPl(),cur=L.findIndex(([k,v])=>id?k==='p'&&v===id:mapIdx<0?k==='r':k==='m'&&v===mapIdx);const n=L[((cur<0?0:cur)+d+L.length)%L.length];setArena(n[0],n[1])}

// ---- the arena picker (tap the Arena rule) ----
function openArena(){if(vmRandom())return;initAudio();$('arPick').classList.remove('hide');apRender()}
function closeArena(){$('arPick').classList.add('hide')}
function apRender(){const AM=allMaps(),id=arenaPl(),nOn=slotCfg.filter(s=>s.c!=='Off').length;
  const rndN=AM.filter(m=>mapMode(m)===VMODE&&!lvOut(m)).length;
  const card=(attr,sel,title,sub,cls='')=>`<div class="gcard apc ${cls}${sel?' sel':''}" ${attr}><canvas width="320" height="180"></canvas><div class="gt"><b title="${esc(title)}">${esc(title)}</b></div><small>${sub}</small></div>`;
  let h=`<h3 class="aph">Random and playlists</h3><div class="galgrid apgrid">`;
  h+=card('data-ap="r"',!id&&mapIdx<0,'🎲 Random',`${rndN} map${rndN===1?'':'s'} · any that fit`,'rndc');
  for(const p of plList()){const L=plMaps(p,VMODE);h+=card(`data-ap="p" data-id="${p.id}"`,id===p.id,'🔁 '+p.n,`${L.length} ${VMODES[VMODE].n.toLowerCase().slice(0,-1)} map${L.length===1?'':'s'}${p.k.length>L.length?` (+${p.k.length-L.length} other)`:''} · ${p.sh?'shuffled':'in order'}`)}
  h+=`<div class="gcard apc apnew" data-ap="new"><div class="plus">＋</div><b>New playlist</b><small>Pick maps in Manage maps</small></div></div>`;
  h+=`<h3 class="aph">One map every round</h3><div class="galgrid apgrid">`;
  AM.forEach((m,i)=>{if(mapMode(m)!==VMODE)return;const n=spawnsOf(m);h+=card(`data-ap="m" data-i="${i}"`,!id&&mapIdx===i,m.n,`${m.user?'Yours':'Built-in'} · ${sizeName(m)} · ${n} spawns${n<nOn?' <i class="warn">(too few)</i>':''}`)});
  h+='</div>';$('apBody').innerHTML=h;
  $('apBody').querySelectorAll('.apc').forEach(el=>{const cv=el.querySelector('canvas');if(!cv)return;const k=el.dataset.ap;let i=-1;
    if(k==='m')i=+el.dataset.i;else if(k==='p'){const L=plMaps(plGet(el.dataset.id),VMODE);i=L.length?L[0]:-1}else if(k==='r'){const L=AM.map((m,j)=>j).filter(j=>mapMode(AM[j])===VMODE&&!lvOut(AM[j]));i=L.length?L[(Date.now()/4000|0)%L.length]:-1}
    if(i>=0)drawMini(cv,levelRows(AM[i]))})}
$('apBody').addEventListener('click',e=>{const c=e.target.closest('.apc');if(!c)return;SFX.blip(1.3);const k=c.dataset.ap;
  if(k==='new'){closeArena();openLevels();lmTab('pl');plCreateUI();return}
  if(k==='r')setArena('r');else if(k==='p')setArena('p',c.dataset.id);else if(k==='m')setArena('m',+c.dataset.i);closeArena()});
$('apBack').addEventListener('click',closeArena);
$('apManage').addEventListener('click',()=>{closeArena();openLevels()});

// ---- Maps screen: All maps / Playlists tabs ----
let LM_TAB='all',PL_ADD='';
function lmTab(t){LM_TAB=t;$('lmTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.lt===t));
  $('lmGrid').classList.toggle('hide',t!=='all');$('plView').classList.toggle('hide',t!=='pl');$('lmQ').classList.toggle('hide',t!=='all');$('lmF').classList.toggle('hide',t!=='all');
  $('lmFoot').textContent=t==='all'?'Maps "In Random" can come up when the arena is Random. Maps with fewer spawns than your party are skipped automatically.':'A playlist plays its maps one per round, in order or shuffled. Pick one in Game rules > Arena, or press Use here.';
  if(t==='all')lmRender();else plRender()}
$('lmTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-lt]');if(b){SFX.blip(1.2);lmTab(b.dataset.lt)}});
function plCreateUI(){const id=plNew('Playlist '+(plList().length+1));PL_ADD=id;plRender();lmSay('Made a new playlist. Tap maps below to add them.')}
function plRender(){const AM=allMaps(),id=arenaPl();const L=plList();const rnd=AM.map((m,i)=>i).filter(i=>!lvOut(AM[i]));
  const thumb=(i,pid,j,n)=>{const m=AM[i];return `<div class="plm" data-i="${i}"><canvas width="320" height="180"></canvas><span title="${esc(m.n)}">${mapMode(m)==='boats'?'⛵ ':''}${esc(m.n)}</span>${pid?`<div class="plb"><button data-pa="l" data-p="${pid}" data-j="${j}" ${j===0?'disabled':''} title="Move earlier">◀</button><button data-pa="x" data-p="${pid}" data-j="${j}" title="Take it out">✕</button><button data-pa="r" data-p="${pid}" data-j="${j}" ${j===n-1?'disabled':''} title="Move later">▶</button></div>`:''}</div>`};
  let h=`<div class="plcard${!id&&mapIdx<0?' sel':''}"><div class="plh"><b>🎲 Random</b><small>Built in · ${rnd.length} maps · any that fit your party</small><button data-pa="use" data-p="" class="${!id&&mapIdx<0?'done':''}">${!id&&mapIdx<0?'✓ In use':'Use'}</button></div><p class="sub" style="margin:4px 0 0">Every map except the ones you took out. Take a map out with "In Random" in All maps.</p></div>`;
  for(const p of L){const keys=p.k.filter(k=>mapByKey(k)>=0),idx=keys.map(mapByKey),sel=id===p.id,adding=PL_ADD===p.id;
    h+=`<div class="plcard${sel?' sel':''}" data-p="${p.id}"><div class="plh"><input class="pln" data-p="${p.id}" value="${esc(p.n)}" maxlength="24" aria-label="Playlist name"><small>${idx.length} map${idx.length===1?'':'s'}</small>
      <button data-pa="sh" data-p="${p.id}" class="${p.sh?'done':''}">${p.sh?'🔀 Shuffled':'➡ In order'}</button><button data-pa="add" data-p="${p.id}" class="${adding?'done':''}">${adding?'✓ Done adding':'＋ Add maps'}</button><button data-pa="use" data-p="${p.id}" class="${sel?'done':''}">${sel?'✓ In use':'Use'}</button><button data-pa="del" data-p="${p.id}" class="del">Delete</button></div>
      <div class="plstrip">${idx.length?idx.map((i,j)=>thumb(i,p.id,j,idx.length)).join(''):'<p class="sub" style="margin:6px">No maps yet. Press ＋ Add maps.</p>'}</div>
      ${adding?`<div class="pladd"><p class="sub" style="margin:4px 0">Tap a map to add it:</p><div class="plstrip">${AM.map((m,i)=>i).filter(i=>!keys.includes(lvKey(AM[i]))).map(i=>`<div class="plm add" data-pa="put" data-p="${p.id}" data-i="${i}"><canvas width="320" height="180"></canvas><span>${mapMode(AM[i])==='boats'?'⛵ ':''}${esc(AM[i].n)}</span></div>`).join('')||'<p class="sub">Every map is in it already.</p>'}</div></div>`:''}</div>`}
  h+=`<button class="ghost plnew" data-pa="new">＋ New playlist</button>`;
  $('plView').innerHTML=h;$('plView').querySelectorAll('.plm').forEach(el=>{const i=+el.dataset.i;if(AM[i])drawMini(el.querySelector('canvas'),levelRows(AM[i]))});
  if(!$('lmMsg').dataset.keep)$('lmMsg').textContent=`${L.length} playlist${L.length===1?'':'s'} (plus Random).`;$('lmMsg').dataset.keep=''}
$('plView').addEventListener('click',e=>{const b=e.target.closest('[data-pa]');if(!b||b.disabled)return;SFX.blip(1.2);const a=b.dataset.pa,pid=b.dataset.p,j=+b.dataset.j;
  if(a==='new'){plCreateUI();return}
  if(a==='use'){if(pid)setArena('p',pid);else setArena('r');lmSay(pid?`Arena set to the playlist "${plGet(pid).n}".`:'Arena set to Random.');plRender();return}
  if(a==='sh')plEdit(pid,p=>{p.sh=p.sh?0:1});
  else if(a==='add'){PL_ADD=PL_ADD===pid?'':pid}
  else if(a==='put'){const k=lvKey(allMaps()[+b.dataset.i]);plEdit(pid,p=>{if(!p.k.includes(k))p.k.push(k)})}
  else if(a==='l'||a==='r'||a==='x'){plEdit(pid,p=>{const K=p.k.filter(k=>mapByKey(k)>=0);if(a==='x')K.splice(j,1);else{const t=a==='l'?j-1:j+1;if(t>=0&&t<K.length)[K[j],K[t]]=[K[t],K[j]]}p.k=K})}
  else if(a==='del'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Delete for good?';setTimeout(()=>{if(b.isConnected){b.dataset.arm='';b.textContent='Delete'}},3500);return}
    plSave(plList().filter(p=>p.id!==pid));if(store.get('apl','')===pid)store.set('apl','');lmSay('Deleted the playlist.')}
  plRender()});
$('plView').addEventListener('input',e=>{const el=e.target;if(!el.classList.contains('pln'))return;plEdit(el.dataset.p,p=>{p.n=plName(el.value)})});
/* All maps tab: add a map to a playlist from its card */
function plPop(btn,i){document.querySelectorAll('.plpop').forEach(x=>x.remove());const k=lvKey(allMaps()[i]);const L=plList();
  const el=document.createElement('div');el.className='plpop chippop';el.innerHTML=L.map(p=>`<button data-pp="${p.id}" class="${p.k.includes(k)?'on':''}">${p.k.includes(k)?'✓ ':''}${esc(p.n)}</button>`).join('')+`<button data-pp="+">＋ New playlist</button>`;
  btn.parentElement.style.position='relative';btn.parentElement.appendChild(el);
  el.addEventListener('click',e=>{e.stopPropagation();const c=e.target.closest('[data-pp]');if(!c)return;SFX.blip(1.3);
    if(c.dataset.pp==='+'){const id=plNew('Playlist '+(L.length+1),[k]);lmSay(`Made "${plGet(id).n}" with ${allMaps()[i].n} in it.`)}
    else plEdit(c.dataset.pp,p=>{p.k=p.k.includes(k)?p.k.filter(x=>x!==k):[...p.k,k]});el.remove();lmRender()})}
document.addEventListener('click',e=>{if(!e.target.closest('.plpop')&&!e.target.closest('[data-l="pl"]'))document.querySelectorAll('.plpop').forEach(x=>x.remove())},true);
