// ================= lobby =================
// Each of the 4 slots is locked to its color. A slot is Off, a Player (with a control) or an AI (level + style).
function normSlot(s){s=s&&typeof s==='object'?s:{c:String(s||'Off')};let c=s.c;
  if(/WASD/.test(c||''))c='WASD';else if(/Arrow/.test(c||''))c='Arrows';else if(/^Gamepad/.test(c||''))c='Gamepad';
  if(!CTRL.includes(c)||(c==='Touch'&&!isTouchDev))c=c==='Touch'?'WASD':'Off';if(c==='Bot: Bob'&&!bobOn())c='Bot: Brutal';
  return {c,style:STYLE_NAMES.includes(s.style)?s.style:'Random',name:cleanName(s.name),pad:null,team:s.team===0||s.team===1?s.team:null,keys:cleanKeys(s.keys),pf:typeof s.pf==='string'?s.pf.slice(0,12):null,lp:PLAYER_CTL.includes(s.lp)?s.lp:/WASD/.test(s.lp||'')?'WASD':/Arrow/.test(s.lp||'')?'Arrows':null,lb:LEVELS.includes(s.lb)?s.lb:c.startsWith('Bot')?c.slice(5):'Normal'}}
function cleanKeys(k){const o={};if(k&&typeof k==='object')for(const [a] of KEY_ACTS)if(typeof k[a]==='string'&&/^[A-Za-z0-9]{1,24}$/.test(k[a]))o[a]=k[a];return Object.assign({},DEF_KEYS,o)}
function cleanName(v){return typeof v==='string'?v.replace(/[\u0000-\u001f\u007f<>]/g,'').slice(0,12):''}
let slotCfg=store.get('slots3',null);
if(!Array.isArray(slotCfg)||(slotCfg.length!==4&&slotCfg.length!==MAXP)){const old=store.get('slots2',null);slotCfg=Array.isArray(old)&&old.length===4?old:['WASD','Bot: Normal','Bot: Normal','Off']}
while(slotCfg.length<MAXP)slotCfg.push({c:'Off'});
if(!store.get('lv5',0)){const up=v=>v==='Bot: Hard'?'Bot: Insane':v==='Bot: Normal'?'Bot: Hard':v==='Hard'?'Insane':v==='Normal'?'Hard':v;// 5 levels now: old Normal is Hard, old Hard is Insane
  slotCfg=slotCfg.map(x=>typeof x==='string'?up(x):x&&typeof x==='object'?{...x,c:up(x.c),lb:up(x.lb)}:x);store.set('lv5',1);store.set('slots3',slotCfg)}
slotCfg=slotCfg.map(normSlot);slotCfg.forEach((s,i)=>{if(s.team==null)s.team=i%2});
if(isTouchDev&&!slotCfg.some(s=>s.c==='Touch')){const i=slotCfg.findIndex(s=>isKeysOnly(s.c));if(i>=0)slotCfg[i].c='Touch'}
pzIdx=store.get('pz',0)===1?1:0;let ramIdx=clamp(store.get('ram',1)|0,0,2),waveIdx=clamp(store.get('wave',1)|0,0,2),gunIdx=clamp(store.get('gun',1)|0,0,2),rldIdx=clamp(store.get('rld',RLD_DEF[store.get('vmode','tanks')]??0)|0,0,2),modeIdx=store.get('mode',0)===1?1:0,bncIdx=clamp(store.get('bnc',1)|0,0,3),selfIdx=store.get('self',0)===1?1:0,ffIdx=store.get('ff',0)===1?1:0,aimIdx=store.get('aim',0)===1?1:0,winIdx=store.get('wins',1),mapIdx=(m=>{if(!store.get('mapv2',0)){store.set('mapv2',1);if(m>=8){m+=4;store.set('map',m)}}/* v0.89: 3 huge built-in arenas were added before the user levels */if(!store.get('mapv3',0)){store.set('mapv3',1);if(m>=12){m+=3;store.set('map',m)}for(const k of ['map_tanks','map_boats']){const v=store.get(k,-1);if(v>=12)store.set(k,v+3)}}return m})(store.get('map',-1)),hpIdx=clamp(store.get('hp',2)|0,0,HPS.length-1),spdIdx=clamp(store.get('spd',1)|0,0,SPEEDS.length-1),puIdx=clamp(store.get('pu',2)|0,0,3),blastIdx=clamp(store.get('blast',0)|0,0,2),chainIdx=clamp(store.get('chain',0)|0,0,2),pumIdx=store.get('pum',0)===1?1:0,visIdx=clamp(store.get('vis',0)|0,0,2),bigIdx=store.get('bigAny',0)===1?1:0,puOff=(store.get('puOff',[])||[]).filter(k=>PU[k]);if(!store.get('puDz',0)){if(!puOff.includes('dizzy'))puOff.push('dizzy');store.set('puDz',1);store.set('puOff',puOff)}
let mysIdx=store.get('mys',0)===1?1:0;const ONOFF2=['Off','On'];
// ---- player profiles: kept on this device only (no accounts) ----
const PF_STATS=['started','matches','wins','rounds','rwins','kills','deaths','hits','taken','shots','best','bob'];
function pfNorm(p){const st={},stb={},stp={};for(const k of PF_STATS){st[k]=Math.max(0,Math.round(+((p.st||{})[k])||0));stb[k]=Math.max(0,Math.round(+((p.stb||{})[k])||0));stp[k]=Math.max(0,Math.round(+((p.stp||{})[k])||0))}const uses={};if(p.uses&&typeof p.uses==='object')for(const k in p.uses)if(CTRL.includes(k))uses[k]=Math.max(0,p.uses[k]|0);
  return {id:String(p.id).replace(/[^a-z0-9]/g,'').slice(0,12)||Math.random().toString(36).slice(2,10),name:cleanName(p.name)||'Player',col:Number.isInteger(p.col)&&p.col>=0&&p.col<MAXP?p.col:-1,ctl:CTRL.includes(p.ctl)?p.ctl:'',keys:p.keys?cleanKeys(p.keys):null,uses,st,stb,stp}}
let PROFILES=(store.get('profiles',[])||[]).filter(p=>p&&typeof p==='object').map(pfNorm);
const pfSave=()=>store.set('profiles',PROFILES),pfById=id=>id?PROFILES.find(p=>p.id===id)||null:null;
function pfNew(name,from){const p=pfNorm({id:Math.random().toString(36).slice(2,10),name:name||'Player '+(PROFILES.length+1),col:-1});if(from){p.ctl=from.c;p.keys=from.c==='Custom keys'?cleanKeys(from.keys):null}PROFILES.push(p);pfSave();return p}
const isLocalPlayer=s=>s&&s.c!=='Off'&&s.c!=='Online'&&!isBotC(s.c);
// put a profile into a slot: its name, controls and (when free or an AI has it) its favorite color
function pfLoad(i,id,quiet){const p=pfById(id),s=slotCfg[i];if(!p||!s||s.c==='Online')return i;
  slotCfg.forEach((o,j)=>{if(j!==i&&o.pf===id)o.pf=null});
  if(!isLocalPlayer(s)){s.c=defaultPlayerCtl(i);s.pad=null}
  if(p.ctl&&playerCtls().includes(p.ctl)&&!(p.ctl==='Touch'&&slotCfg.some((o,j)=>j!==i&&o.c==='Touch'))){s.c=p.ctl;if(s.c!=='Gamepad')s.pad=null}
  if(s.c==='Custom keys'&&p.keys)s.keys=cleanKeys(p.keys);s.lp=s.c;s.name=p.name;s.pf=id;
  let at=i;if(p.col>=0&&p.col!==i&&slotCfg[p.col]&&!isRealC(slotCfg[p.col].c)){const A=slotCfg[i],B=slotCfg[p.col];slotCfg[i]=B;slotCfg[p.col]=A;if(MODES[modeIdx].v&&B.c!=='Off'){const ta=A.team;A.team=B.team;B.team=ta}at=p.col}
  if(!quiet){SFX.blip(1.3);saveLobby();renderLobby();hostSend(performance.now(),true)}return at}
// several profiles at once, in the order picked: each takes the first free player slot
function pfLoadMany(ids){slotCfg.forEach(o=>{if(o.pf&&ids.includes(o.pf))o.pf=null});
  for(const id of ids){let i=slotCfg.findIndex(o=>isLocalPlayer(o)&&!o.pf);if(i<0)i=slotCfg.findIndex(o=>o.c==='Off');if(i<0)i=slotCfg.findIndex(o=>isBotC(o.c));if(i<0)break;pfLoad(i,id,true)}
  SFX.blip(1.3);saveLobby();renderLobby();hostSend(performance.now(),true)}
// stats
// stats are kept per vehicle mode (Tanks / Boats); beating Bob counts everywhere
const pfVM=()=>cfg&&cfg.vm?cfg.vm:VMODE,pst=(p,vm)=>vm==='boats'?p.stb:vm==='planes'?(p.stp||(p.stp={})):p.st;
function pfAdd(id,d){const p=pfById(id);if(!p)return;const S=pst(p,pfVM());for(const k in d){const T=k==='bob'?p.st:S;if(k==='best')T.best=Math.max(T.best,d.best|0);else T[k]=(T[k]||0)+(d[k]|0)}pfSave()}
function pfMatchStart(){for(const s of slotCfg){const p=pfById(s.pf);if(!p||!isLocalPlayer(s))continue;p.ctl=s.c;if(s.c==='Custom keys')p.keys=cleanKeys(s.keys);p.uses[s.c]=(p.uses[s.c]||0)+1;pst(p,VMODE).started++;if(s.name)p.name=s.name}pfSave()}
const pfAcc=S=>S.shots?Math.round(S.hits/S.shots*100)+'%':'–',pfKD=S=>S.deaths?(S.kills/S.deaths).toFixed(1):String(S.kills);
const pfMost=p=>{let b='',n=0;for(const k in p.uses)if(p.uses[k]>n){n=p.uses[k];b=k}return b};
function saveLobby(){store.set('slots3',slotCfg.map(s=>s.c==='Online'?normSlot({c:'Off'}):{c:s.c,style:s.style,name:s.name,lp:s.lp,lb:s.lb,keys:s.keys,team:s.team,pf:s.pf||null}));store.set('wins',winIdx);store.set('pz',pzIdx);store.set('aim',aimIdx);store.set('mode',modeIdx);store.set('bnc',bncIdx);store.set('ram',ramIdx);store.set('wave',waveIdx);store.set('gun',gunIdx);store.set('rld',rldIdx);store.set('self',selfIdx);store.set('ff',ffIdx);store.set('map',mapIdx);store.set('hp',hpIdx);store.set('spd',spdIdx);store.set('pu',puIdx);store.set('blast',blastIdx);store.set('chain',chainIdx);store.set('pum',pumIdx);store.set('mys',mysIdx);store.set('vis',visIdx);store.set('bigAny',bigIdx);store.set('puOff',puOff)}
const isBotC=c=>c.startsWith('Bot');
const usesMouse=c=>isKeysOnly(c);
function playerCtls(){return isTouchDev?['Touch','Gamepad','WASD','Arrows','Custom keys']:['WASD','Arrows','Custom keys','Gamepad']}
function defaultPlayerCtl(i){const s=slotCfg[i];if(s.lp&&playerCtls().includes(s.lp)&&!(s.lp==='Touch'&&slotCfg.some((o,j)=>j!==i&&o.c==='Touch'))&&!(isKeysOnly(s.lp)&&slotCfg.some((o,j)=>j!==i&&o.c===s.lp)))return s.lp;
  if(isTouchDev&&!slotCfg.some(o=>o.c==='Touch'))return 'Touch';
  if(!isTouchDev&&!slotCfg.some((o,j)=>j!==i&&o.c==='WASD'))return 'WASD';
  if(!isTouchDev&&!AIMS[aimIdx].v&&!slotCfg.some((o,j)=>j!==i&&o.c==='Arrows'))return 'Arrows';
  return 'Gamepad'}
function padName(gp){if(!gp)return 'Controller';const id=String(gp.id||'');
  if(/045e|xbox|xinput/i.test(id))return 'Xbox controller';
  if(/054c|playstation|dualsense|dualshock|wireless controller/i.test(id))return 'PlayStation controller';
  if(/057e|pro controller|joy-con|switch/i.test(id))return 'Switch controller';
  const n=id.replace(/\(.*$/,'').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i,'').trim();return n?n.slice(0,24):'Controller'}
function padLabel(s){const gp=s.pad!=null?pads()[s.pad]:null;return gp?`🎮 ${esc(padName(gp))}`:'Press <kbd>A</kbd> on the controller for this tank'}
function cyc(i,a,label,small){return `<div class="cyc${small?' small':''}"><button data-s="${i}" data-a="${a}" data-d="-1" aria-label="Previous">‹</button><span>${label}</span><button data-s="${i}" data-a="${a}" data-d="1" aria-label="Next">›</button></div>`}
// while recording, the host can lock a name so each person's play stays under one name (only for this session)
const lockKey=(s,i)=>s.c==='Online'?s.peer:'local:'+i;
const nameLocked=(s,i)=>!!REC&&REC.on&&REC.locks.has(lockKey(s,i));
const lockBtn=(s,i)=>!!REC&&REC.on&&NET.mode!=='guest'&&(s.name||nameLocked(s,i))?`<button class="lockb${nameLocked(s,i)?' on':''}" data-s="${i}" data-a="lock" title="${nameLocked(s,i)?'Name locked while recording. Click to unlock.':'Lock this name while recording'}">${nameLocked(s,i)?'🔒':'🔓'}</button>`:'';
function slotHTML(s,i){
  const C=COLORS[i],on=s.c!=='Off',bot=isBotC(s.c),online=s.c==='Online';
  let h=`<div class="slot ${on?'':'off'}${swapSel===i?' swapping':''}" style="--pc:${C.c}"><div class="top">${on?`<button class="cname${swapSel===i?' hot':''}" data-s="${i}" data-a="swap" title="${swapSel===i?'Cancel swap':'Swap colors with another tank'}"><span class="sw"></span><b>${C.n}</b><i>⇄</i></button>`:`<span class="sw"></span><b>${C.n}</b>`}`;
  if(on){h+=`<span class="acts">`;
    if(!online)h+=`<button class="tog" data-s="${i}" data-a="${bot?'p':'b'}" title="${bot?'Switch to a player':'Switch to AI'}" aria-label="${bot?'AI, switch to player':'Player, switch to AI'}">${bot?'<i class="te">🤖</i> AI':'<i class="te">👤</i> Player'}</button>`;
    h+=`<button class="x" data-s="${i}" data-a="x" aria-label="Turn off ${C.n}" title="${online?'Remove this friend':'Turn off this tank'}">✕</button></span>`}
  h+='</div>';
  if(swapSel===i)h+=`<div class="note">Pick a color:</div><div class="cpal">${COLORS.map((K,j)=>j===i?'':`<button data-s="${j}" data-a="swap" style="--cc:${K.c}"><i></i>${K.n}${slotCfg[j]&&slotCfg[j].c!=='Off'?`<small>${slotCfg[j].c==='Online'?'ask':isBotC(slotCfg[j].c)?'AI':'swap'}</small>`:''}</button>`).join('')}</div>`;
  if(on&&MODES[modeIdx].v){const T=TEAM_C[s.team]||TEAM_C[0];h+=`<button class="tmb" data-s="${i}" data-a="team" style="--tc:${T.c}" title="Switch team"><span></span>${T.n} team</button>`}
  if(!on)h+=`<div class="add"><button data-s="${i}" data-a="p">+ Player</button><button data-s="${i}" data-a="b">+ AI</button></div>`;
  else if(online){h+=`<div class="info"><b>${esc(s.name||'Online friend')}${lockBtn(s,i)}</b><small>🌐 Online · ${esc(s.ctl?s.ctl+(isKeysOnly(s.ctl)&&AIMS[aimIdx].v?' + mouse':''):'joining…')}${pingHTML(s.peer)}<span class="rdy ${(NET.info.get(s.peer)||{}).rd?'on':'off'}">${(NET.info.get(s.peer)||{}).rd?'✓ Ready':'Not ready'}</span></small></div>`;
    if(kickAsk===i)h+=`<div class="kask">Remove ${esc(s.name||'this friend')} from the game?<div><button class="ghost sm" data-s="${i}" data-a="kick">Remove</button><button class="ghost sm" data-s="${i}" data-a="nokick">Cancel</button></div></div>`}
  else if(bot){h+=cyc(i,'lvl',s.c.slice(5));
    if(s.c!=='Bot: Bob')h+=cyc(i,'st',`<span title="${esc(s.style==='Copycat'?(learnedStyle()?'Plays like the people who play WW0 on this device':'Still learning: play a few more rounds yourself first'):STYLES[s.style]?STYLES[s.style].d:'A different style each match')}">Style: ${s.style}</span>`,true)}
  else{h+=cyc(i,'ctl',s.c+(isKeysOnly(s.c)&&AIMS[aimIdx].v?' + mouse':''));
    if(s.c==='Gamepad')h+=`<div class="padst ${s.pad!=null&&pads()[s.pad]?'ok':'wait'}">${padLabel(s)}</div>`;
    if(isKeysOnly(s.c)){const k=keysOf(s.c,s.keys);
      if(binding&&binding.i===i&&s.c==='Custom keys')h+=`<div class="padst wait">Press the key for <b>${KEY_ACTS[binding.k][1]}</b> <small>(tap anywhere to cancel)</small></div>`;
      else h+=`<div class="keyset">${KEY_ACTS.map(([a,n])=>`<span title="${n}"><kbd>${esc(keyName(k[a]))}</kbd><small>${n}</small></span>`).join('')}${s.c==='Custom keys'?`<button class="ghost sm" data-s="${i}" data-a="bind">Set keys</button>`:''}</div>`;
      h+=`<div class="note">${AIMS[aimIdx].v?'Aim with the mouse.':'Aiming is off: the turret follows where you drive.'}</div>`}
    h+=`<select class="pfsel" data-s="${i}" aria-label="Profile"><option value="">👤 No profile</option>${PROFILES.map(p=>`<option value="${p.id}"${s.pf===p.id?' selected':''}>👤 ${esc(p.name)}</option>`).join('')}<option value="+">＋ Save as a new profile</option></select>`;
    h+=`<div class="nmrow"><input class="nm" data-s="${i}" maxlength="12" placeholder="Name (optional)" value="${esc(s.name)}" autocomplete="off" spellcheck="false" aria-label="${C.n} player name"${nameLocked(s,i)?' disabled':''}>${lockBtn(s,i)}</div>`}
  return h+'</div>'}
// levels taken out of the Random shuffle (level manager), by key
const lvKey=m=>(m.user?'u:':'b:')+m.n,lvOut=m=>(store.get('lvOff',[])||[]).includes(lvKey(m));
const spawnsOf=m=>spN(levelRows(m).join(''));
function renderLobby(){
  if(vmRandom())mapIdx=-1;/* Random vehicles: each round uses that mode's random arena */
  if(mapIdx>=allMaps().length||(mapIdx>=0&&!mOk(allMaps()[mapIdx],VMODE)))mapIdx=-1;
  if(mapIdx>=0&&store.get('apl',''))store.set('apl','');/* picking one map ends the playlist */
  const ae=document.activeElement,focusName=ae&&ae.classList&&ae.classList.contains('nm')?+ae.dataset.s:-1;
  let nv=4;slotCfg.forEach((s,i)=>{if(s.c!=='Off')nv=Math.max(nv,i+2)});nv=Math.min(MAXP,nv);
  $('slots').innerHTML=slotCfg.slice(0,nv).map(slotHTML).join('');
  if(focusName>=0){const el=$('slots').querySelector(`.nm[data-s="${focusName}"]`);if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}}
  $('o-pz').textContent=PZS[pzIdx].n;$('o-wins').textContent=WINS[winIdx];$('o-aim').textContent=AIMS[aimIdx].n;$('o-mode').textContent=MODES[modeIdx].n;$('o-bnc').textContent=BOUNCES[bncIdx];$('o-ram').textContent=RAMS[ramIdx].n;$('o-wave').textContent=WAVES[waveIdx].n;$('o-gun').textContent=GUNS[gunIdx].n;$('o-rld').textContent=rldN(VMODE)[rldIdx].n;$('rTitle').textContent=vmSame()?'Random rules':VMODE==='boats'?'Boat rules':VMODE==='planes'?'Plane rules':'Tank rules';$('rTabT').textContent=vmSame()?'Vehicles & shots':VMODE==='boats'?'Boats & shots':VMODE==='planes'?'Planes & guns':'Tanks & shots';$('o-self').textContent=ONOFF[selfIdx].n;$('o-ff').textContent=ONOFF[ffIdx].n;$('ffOpt').classList.remove('hide');rulesLocks();$('o-map').textContent=arenaLabel();arenaMini();$('o-hp').textContent=!vmSame()&&VMODE==='boats'&&HPS[hpIdx].v>1?Math.ceil(HPS[hpIdx].v*1.5)+' hits':HPS[hpIdx].n;/* boats are sturdier: show what they really get */$('o-pu').textContent=PU_RATES[puIdx].n;$('o-blast').textContent=BLASTS[blastIdx].n;$('o-chain').textContent=CHAINS[chainIdx].n;$('o-pum').textContent=PUMODES[pumIdx].n;$('o-mys').textContent=ONOFF2[mysIdx];$('o-vis').textContent=VISM[visIdx].n;$('o-big').textContent=BIGRND[bigIdx].n;renderPuPick();$('o-spd').textContent=SPEEDS[spdIdx].n;$('rulesSum').textContent=[vmRandom()?'random vehicles':'',MODES[modeIdx].n+(MODES[modeIdx].v?' (friendly fire '+ONOFF[ffIdx].n.toLowerCase()+')':''),'first to '+WINS[winIdx],'aiming '+AIMS[aimIdx].n.toLowerCase(),BOUNCES[bncIdx]+' ricochet'+(BOUNCES[bncIdx]===1?'':'s'),mapIdx<0?'random arena':allMaps()[mapIdx].n,PU_RATES[puIdx].v?'power ups '+PU_RATES[puIdx].n.toLowerCase():'no power ups',VISM[visIdx].v?VISM[visIdx].n.toLowerCase():'',VMODE==='boats'?'ramming '+RAMS[ramIdx].n.toLowerCase():''].filter(Boolean).join(' · ');
  const pm=mapIdx<0?Math.max(0,allMaps().findIndex(m=>mOk(m,VMODE))):mapIdx;if(!map||map.idx!==pm){buildMap(pm);buildStatic(false)}
  renderPads();renderPresets();try{rulesDots()}catch(_){}renderAsks();renderPfBar();$('err').textContent='';
  {const on=slotCfg.filter(s=>s.c==='Online');const r=on.filter(s=>(NET.info.get(s.peer)||{}).rd).length;$('start').innerHTML='<span class="gp" data-k="st"></span>'+(NET.mode==='host'&&on.length?`Play (${r}/${on.length} ready)`:'Play')}
}
function fillPuList(){const el=$('puList');if(el&&!el.childElementCount)el.innerHTML=PU_KEYS.map(k=>`<div><img src="${puImg(k)}" alt=""><span><b>${esc(PU[k].n)}:</b> ${esc(PU[k].d)}</span></div>`).join('')}
function renderPuPick(){const el=$('puPick');const sig=puIdx+'|'+puOff.join();if(el.dataset.h===sig)return;el.dataset.h=sig;el.classList.toggle('dis',!PU_RATES[puIdx].v);
  el.innerHTML='<span>Power ups in play:</span>'+PU_KEYS.map(k=>`<button data-pu="${k}" class="${puOff.includes(k)?'off':''}" title="${esc(PU[k].d)}"><img src="${puImg(k)}" alt="">${esc(PU[k].n)}</button>`).join('')}
$('puPick').addEventListener('click',e=>{const b=e.target.closest('button[data-pu]');if(!b)return;const k=b.dataset.pu;
  if(puOff.includes(k))puOff=puOff.filter(x=>x!==k);else if(puOff.length<PU_KEYS.length-1)puOff.push(k);else{$('err').textContent='Keep at least one power up on, or set Power ups to Off.';return}
  saveLobby();renderLobby();hostSend(performance.now(),true)});
function renderPads(){
  const ps=pads().map((g,i)=>g?i:-1).filter(i=>i>=0);
  $('pads').innerHTML=ps.length?`<b>Controllers:</b> ${ps.map(i=>{const k=slotCfg.findIndex(s=>s.c==='Gamepad'&&s.pad===i);return k>=0?`<span class="pad" style="color:${COLORS[k].c}">🎮 ${esc(padName(pads()[i]))} → ${COLORS[k].n}</span>`:`<span class="pad idle">🎮 ${esc(padName(pads()[i]))}: press <span class="gp" data-k="s"></span><kbd class="hint-kb">A</kbd> to join</span>`}).join('')} <span><span class="gp" data-k="e"></span><kbd class="hint-kb">B</kbd> leaves, <span class="gp" data-k="st"></span><kbd class="hint-kb">Start</kbd> begins.</span>`
    :'';$('pads').classList.toggle('hide',!ps.length&&!slotCfg.some(s=>s.c==='Gamepad'));if(!ps.length&&slotCfg.some(s=>s.c==='Gamepad'))$('pads').innerHTML=`<b>Controllers:</b> <span>none found yet. Plug one in (or pair it), then press any button on it.</span>`;
}
let padSig='',binding=null,kickAsk=-1,swapSel=-1;
document.addEventListener('click',e=>{if(binding&&!(e.target.closest&&e.target.closest('[data-a="bind"]'))){binding=null;setTimeout(()=>{if(state==='menu')renderLobby()},0)}},true);
function bindKey(code){const b=binding;if(!b)return;
  if(code==='Escape'){binding=null;renderLobby();return}
  const taken=Object.values(b.keys);if(taken.includes(code)){SFX.blip(.6);return}
  b.keys[KEY_ACTS[b.k][0]]=code;b.k++;SFX.blip(1.3);
  if(b.k>=KEY_ACTS.length){slotCfg[b.i].keys=cleanKeys(b.keys);binding=null;saveLobby()}
  renderLobby()}
$('slots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;initAudio();const i=+b.dataset.s,a=b.dataset.a,d=+b.dataset.d||0,s=slotCfg[i];if(!s)return;
  if(a==='x'&&s.c==='Online'){kickAsk=i;renderLobby();return}
  if(a==='kick'){kickAsk=-1;kickKey(s.peer);return}
  if(a==='nokick'){kickAsk=-1;renderLobby();return}
  if(a==='swap'){if(swapSel<0||swapSel===i){swapSel=swapSel===i?-1:i;renderLobby();return}
    const j=swapSel;swapSel=-1;
    // a friend online who has that color decides themselves
    if(slotCfg[i].c==='Online'&&slotCfg[j].c!=='Online'){colorAsk(j,i,slotCfg[j].name||COLORS[j].n);renderLobby();return}
    swapSlots(j,i);return}
  if(a==='x'){slotCfg[i]=Object.assign(normSlot({c:'Off'}),{name:s.c==='Online'?'':s.name,lp:s.lp,lb:s.lb,style:s.style});SFX.blip(.8)}
  else if(a==='p'){if(isBotC(s.c)||s.c==='Off'){s.c=defaultPlayerCtl(i);s.pad=null}SFX.blip(1.2)}
  else if(a==='b'){if(!isBotC(s.c)){s.c='Bot: '+s.lb;s.pad=null}SFX.blip(1.2)}
  else if(a==='ctl'){binding=null;const L=playerCtls();s.c=L[(L.indexOf(s.c)+d+L.length)%L.length];s.lp=s.c;if(s.c!=='Gamepad')s.pad=null;SFX.blip(1.2)}
  else if(a==='lvl'){const L=LEVELS.concat(bobOn()&&!slotCfg.some((o,j)=>j!==i&&o.c==='Bot: Bob')&&!NET.qp?['Bob']:[]);const k=L.indexOf(s.c.slice(5));const nx=L[(k+d+L.length)%L.length];if(nx!=='Bob')s.lb=nx;s.c='Bot: '+nx;SFX.blip(nx==='Bob'?.5:1.2)}
  else if(a==='lock'){const k=lockKey(s,i);if(REC.locks.has(k))REC.locks.delete(k);else if(s.name){REC.locks.set(k,s.name);if(s.c==='Online')notice(`While recording, ${s.name} keeps this name`,i)}}
  else if(a==='team'){s.team=s.team===0?1:0}
  else if(a==='bind'){binding={i,k:0,keys:{}};SFX.blip(1.2)}
  else if(a==='st'){const k=STYLE_NAMES.indexOf(s.style);s.style=STYLE_NAMES[(k+d+STYLE_NAMES.length)%STYLE_NAMES.length];SFX.blip(1.2)}
  saveLobby();renderLobby()});
$('slots').addEventListener('input',e=>{const el=e.target;if(!el.classList.contains('nm'))return;const s=slotCfg[+el.dataset.s];if(!s)return;const v=cleanName(el.value);if(v!==el.value)el.value=v;s.name=v;const p=pfById(s.pf);if(p&&v){p.name=v;pfSave()}saveLobby()});
$('slots').addEventListener('change',e=>{const el=e.target;if(!el.classList.contains('pfsel'))return;const i=+el.dataset.s,s=slotCfg[i];if(!s)return;const v=el.value;
  if(v==='+'){const p=pfNew(s.name,s);if(!s.name)s.name=p.name;s.pf=p.id;saveLobby();renderLobby();notice(`Saved profile ${p.name}`,i);return}
  if(!v){s.pf=null;saveLobby();renderLobby();return}pfLoad(i,v)});
const OPTS={ram:[()=>ramIdx,v=>ramIdx=v,RAMS.length],wave:[()=>waveIdx,v=>waveIdx=v,WAVES.length],gun:[()=>gunIdx,v=>gunIdx=v,GUNS.length],rld:[()=>rldIdx,v=>rldIdx=v,3],mys:[()=>mysIdx,v=>mysIdx=v,2],pu:[()=>puIdx,v=>puIdx=v,PU_RATES.length],blast:[()=>blastIdx,v=>blastIdx=v,BLASTS.length],chain:[()=>chainIdx,v=>chainIdx=v,CHAINS.length],pum:[()=>pumIdx,v=>pumIdx=v,PUMODES.length],vis:[()=>visIdx,v=>visIdx=v,VISM.length],big:[()=>bigIdx,v=>bigIdx=v,BIGRND.length],pz:[()=>pzIdx,v=>pzIdx=v,2],mode:[()=>modeIdx,v=>modeIdx=v,MODES.length],bnc:[()=>bncIdx,v=>bncIdx=v,BOUNCES.length],self:[()=>selfIdx,v=>selfIdx=v,2],ff:[()=>ffIdx,v=>ffIdx=v,2],aim:[()=>aimIdx,v=>aimIdx=v,AIMS.length],wins:[()=>winIdx,v=>winIdx=v,WINS.length],hp:[()=>hpIdx,v=>hpIdx=v,HPS.length],spd:[()=>spdIdx,v=>spdIdx=v,SPEEDS.length]};
document.querySelectorAll('.opt button[data-o]').forEach(b=>b.addEventListener('click',()=>{initAudio();SFX.blip(1.2);const d=+b.dataset.d,o=b.dataset.o;
  if(o==='map'){arenaCycle(d);return}else{const [g,s,n]=OPTS[o];s((g()+d+n)%n)}
  saveLobby();renderLobby()}));
// ---- colors: swap two slots; ask the owner first when a real player has the color ----
function swapSlots(j,i){const A=slotCfg[j],B=slotCfg[i];slotCfg[j]=B;slotCfg[i]=A;if(MODES[modeIdx].v&&B.c!=='Off'){const ta=A.team;A.team=B.team;B.team=ta}
  if(A.c==='Online')notice(`${A.name||'A friend'} is now ${COLORS[i].n}`,i);if(B.c==='Online')notice(`${B.name||'A friend'} is now ${COLORS[j].n}`,j);
  NET.asks=(NET.asks||[]).filter(a=>a.from!==j&&a.from!==i&&a.to!==j&&a.to!==i);
  SFX.blip(1.3);saveLobby();renderLobby();hostSend(performance.now(),true)}
const isRealC=c=>c!=='Off'&&!isBotC(c);
const slotKey=i=>{const s=slotCfg[i];return !s?'':s.c==='Online'?s.peer:isRealC(s.c)?'local':''};
// from: slot asking, to: slot with the color. Free or AI colors are given right away
function colorAsk(from,to,who){if(state!=='menu'||from===to||!slotCfg[from]||!slotCfg[to])return;
  if(!isRealC(slotCfg[to].c)){swapSlots(from,to);return}
  if(slotKey(from)==='local'&&slotKey(to)==='local'){swapSlots(from,to);return}// same screen: just swap
  NET.asks=(NET.asks||[]).filter(a=>a.from!==from);NET.askSeq=(NET.askSeq||0)+1;
  NET.asks.push({id:NET.askSeq,from,to,fk:slotKey(from),tk:slotKey(to),who:cleanName(who)||COLORS[from].n,t:Date.now()});
  notice(`${cleanName(who)||COLORS[from].n} asked for ${COLORS[to].n}`,from);renderAsks();hostSend(performance.now(),true)}
function askAnswer(id,yes,byKey){const a=(NET.asks||[]).find(x=>x.id===id);if(!a)return;NET.asks=NET.asks.filter(x=>x!==a);
  if(byKey!==a.tk||slotKey(a.to)!==a.tk||slotKey(a.from)!==a.fk){renderAsks();return}// someone moved meanwhile
  if(yes)swapSlots(a.from,a.to);else{notice(`${slotCfg[a.to].name||COLORS[a.to].n} kept ${COLORS[a.to].n}`,a.to);renderLobby();hostSend(performance.now(),true)}renderAsks()}
function askTick(){if(!NET.asks||!NET.asks.length)return;const n=NET.asks.length;NET.asks=NET.asks.filter(a=>Date.now()-a.t<30000&&slotKey(a.to)===a.tk&&slotKey(a.from)===a.fk);if(NET.asks.length!==n){renderAsks();hostSend(performance.now(),true)}}
setInterval(()=>{if(NET.mode==='host')askTick()},1000);
// questions for players on this screen (host side)
function renderAsks(){const el=$('askBox');if(!el)return;const L=(NET.asks||[]).filter(a=>a.tk==='local');el.classList.toggle('hide',!L.length);
  setHTML('askBox',L.map(a=>`<div style="--cc:${COLORS[a.from].c}"><span><span style="color:${COLORS[a.from].c}">${esc(a.who)}</span> wants your color, <span style="color:${COLORS[a.to].c}">${COLORS[a.to].n}</span></span><button class="go" data-ask="${a.id}" data-y="1" style="margin:0">Give it (take ${COLORS[a.from].n})</button><button class="ghost" data-ask="${a.id}" data-y="0">Keep</button></div>`).join(''))}
$('askBox').addEventListener('click',e=>{const b=e.target.closest('button[data-ask]');if(!b)return;askAnswer(+b.dataset.ask,b.dataset.y==='1','local')});
// guest side: tap a color to ask for it; answer questions from the host
/* request numbers keep growing across page reloads: the host remembers the last one it saw from you, so starting again at 1 after a reload got ignored */
const cqSeq=()=>Math.max((NET.cq?NET.cq[0]:0)+1,(Date.now()/1000|0)-1.7e9);
function guestAsk(i){if(NET.mySlot<0||i===NET.mySlot)return;NET.cq=[cqSeq(),i];NET.cqSlot=i;SFX.blip(1.2);NET.lbSig='';renderGuest(NET.lastLb)}
function renderGuestAsk(lb){const el=$('gAsk');if(!el)return;const mk=myKeys();const L=lb&&Array.isArray(lb.ask)?lb.ask.filter(a=>Array.isArray(a)&&mk.includes(a[3])&&COLORS[a[1]]&&COLORS[a[2]]&&!(NET.cyDone||new Set()).has(a[0])):[];
  el.classList.toggle('hide',!L.length);
  setHTML('gAsk',L.map(a=>`<div style="--cc:${COLORS[a[1]].c}"><span><span style="color:${COLORS[a[1]].c}">${esc(cleanName(a[4])||COLORS[a[1]].n)}</span> wants your color, <span style="color:${COLORS[a[2]].c}">${COLORS[a[2]].n}</span></span><button class="go" data-ask="${a[0]|0}" data-y="1" style="margin:0">Give it (take ${COLORS[a[1]].n})</button><button class="ghost" data-ask="${a[0]|0}" data-y="0">Keep</button></div>`).join(''))}
$('gAsk').addEventListener('click',e=>{const b=e.target.closest('button[data-ask]');if(!b)return;const id=+b.dataset.ask;NET.cy=[id,b.dataset.y==='1'?1:0];(NET.cyDone||(NET.cyDone=new Set())).add(id);SFX.blip(1.2);renderGuestAsk(NET.lastLb)});
$('gSlots').addEventListener('click',e=>{const d=e.target.closest('div[data-c]');if(d)guestAsk(+d.dataset.c)});
const PFB={open:false,pick:[]};
function renderPfBar(){const el=$('pfBar');if(!el)return;if(!PROFILES.length||NET.mode==='guest'){el.innerHTML='';return}
  if(!PFB.open){el.innerHTML='<button class="ghost sm" data-pfb="open">👤 Load profiles</button>';return}
  el.innerHTML='<span class="sub" style="margin:0 4px 0 0;font-size:13px">Tap in the order to load:</span>'+PROFILES.map(p=>{const n=PFB.pick.indexOf(p.id);const C=COLORS[p.col];return `<button class="chip2${n>=0?' on':''}" data-pfb="t" data-id="${p.id}" style="--cc:${C?C.c:'#888'}">${n>=0?`<b>${n+1}</b>`:''}${esc(p.name)}</button>`}).join('')
    +`<button class="go" data-pfb="load" style="margin:0;height:34px;padding:0 14px"${PFB.pick.length?'':' disabled'}>Load ${PFB.pick.length||''}</button><button class="ghost sm" data-pfb="x">Cancel</button>`}
$('pfBar').addEventListener('click',e=>{const b=e.target.closest('button[data-pfb]');if(!b)return;const a=b.dataset.pfb;
  if(a==='open'){PFB.open=true;PFB.pick=[]}else if(a==='x'){PFB.open=false}else if(a==='t'){const id=b.dataset.id,n=PFB.pick.indexOf(id);if(n>=0)PFB.pick.splice(n,1);else PFB.pick.push(id);SFX.blip(1.2)}
  else if(a==='load'){PFB.open=false;pfLoadMany(PFB.pick.slice());return}renderPfBar()});
// profiles screen
const PFM={del:null,rst:null};
$('pfVm').addEventListener('click',e=>{const b=e.target.closest('button[data-vm]');if(!b)return;PFM.vm=b.dataset.vm;SFX.blip(1.2);pfRender()});
function pfRender(){const ctls=playerCtls();$('pfVm').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.vm===(PFM.vm||VMODE)));
  $('pfGrid').innerHTML=PROFILES.length?PROFILES.map(p=>{const C=COLORS[p.col];const S=pst(p,PFM.vm||VMODE);const most=pfMost(p);
    return `<div class="pfcard" data-id="${p.id}" style="--cc:${C?C.c:'var(--line)'}"><input class="nm" data-f="name" maxlength="12" value="${esc(p.name)}" aria-label="Profile name" autocomplete="off" spellcheck="false">
    <div class="cols"><button class="none${p.col<0?' on':''}" data-f="col" data-v="-1">Any color</button>${COLORS.map((K,j)=>`<button data-f="col" data-v="${j}" class="${p.col===j?'on':''}" style="--cc:${K.c}" title="${K.n}" aria-label="${K.n}"></button>`).join('')}</div>
    <div class="cyc small"><button data-f="ctl" data-d="-1" aria-label="Previous">‹</button><span>Controls: ${esc(p.ctl||'Any')}</span><button data-f="ctl" data-d="1" aria-label="Next">›</button></div>
    <div class="pfst"><span><b>${S.wins}/${S.matches}</b>matches won</span><span><b>${S.matches}/${Math.max(S.started,S.matches)}</b>finished</span><span><b>${S.rwins}/${S.rounds}</b>rounds won</span><span><b>${pfKD(S)}</b>K/D</span><span><b>${S.kills}</b>takedowns</span><span><b>${S.deaths}</b>times out</span><span><b>${pfAcc(S)}</b>accuracy</span><span><b>${S.hits}</b>hits given</span><span><b>${S.taken}</b>hits taken</span><span><b>${S.best}m</b>longest kill</span></div>
    ${p.st.bob?`<small class="bobbadge">☠ Beat Bob${p.st.bob>1?' ×'+p.st.bob:''}</small>`:''}${most?`<small class="sub" style="margin:0;font-size:12px">Plays most with ${esc(most)}</small>`:''}
    <div class="gb"><button data-f="rst" class="${PFM.rst===p.id?'del':''}">${PFM.rst===p.id?'Sure? Reset stats':'Reset stats'}</button><button data-f="del" class="del">${PFM.del===p.id?'Sure? Delete':'Delete'}</button></div></div>`}).join(''):'<p class="sub">No profiles yet. Make one here, or pick "Save as a new profile" on a player slot in the lobby.</p>'}
$('pfGrid').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(!b)return;const card=b.closest('.pfcard'),p=pfById(card&&card.dataset.id);if(!p)return;const f=b.dataset.f;
  if(f==='col')p.col=+b.dataset.v;else if(f==='ctl'){const L=['',...playerCtls()];p.ctl=L[(L.indexOf(p.ctl)+(+b.dataset.d)+L.length)%L.length]}
  else if(f==='rst'){if(PFM.rst!==p.id){PFM.rst=p.id;pfRender();return}PFM.rst=null;const S=pst(p,PFM.vm||VMODE);for(const k of PF_STATS)if(k!=='bob')S[k]=0}
  else if(f==='del'){if(PFM.del!==p.id){PFM.del=p.id;pfRender();return}PFM.del=null;PROFILES=PROFILES.filter(x=>x!==p);slotCfg.forEach(o=>{if(o.pf===p.id)o.pf=null});saveLobby()}
  SFX.blip(1.2);pfSave();pfRender()});
$('pfGrid').addEventListener('input',e=>{const el=e.target;if(el.dataset.f!=='name')return;const p=pfById(el.closest('.pfcard').dataset.id);if(!p)return;const v=cleanName(el.value);if(v!==el.value)el.value=v;if(v){p.name=v;slotCfg.forEach(o=>{if(o.pf===p.id)o.name=v});pfSave();saveLobby()}});
function openProfiles(){initAudio();PFM.del=PFM.rst=null;PFM.vm=VMODE;$('menu').classList.add('hide');$('pfMgr').classList.remove('hide');pfRender()}
function closeProfiles(){$('pfMgr').classList.add('hide');$('menu').classList.remove('hide');renderLobby()}
$('pfOpen').addEventListener('click',openProfiles);$('pfBack').addEventListener('click',closeProfiles);
$('pfNew').addEventListener('click',()=>{pfNew();SFX.blip(1.3);pfRender();const c=$('pfGrid').lastElementChild;if(c){const i=c.querySelector('input');if(i){i.focus();i.select()}}});
// ---- vehicles: Tanks / Boats (Planes later). Switching keeps every player, color, name, team and bot; each mode remembers its own rules ----
const VSUB={tanks:'Tank party. Last one rolling takes the round. Shells bounce off walls, so use the angles (and watch your own shots).',
  boats:'Boat party. Last one afloat takes the round. Boats drift and turn slowly, the guns are heavy, and ramming hurts both of you.'};
VSUB.planes='Plane party. Last one flying takes the round. Planes never stop: steer, throttle and hose them down with your wing guns.';
VSUB.random='Random party. Every round rolls the vehicle, with its own arena and rules. Tap a card to leave that one out.';
function renderVModes(){const R=vmRandom();document.querySelectorAll('#vModes [data-vm]').forEach(b=>{const on=R?VMIX.includes(b.dataset.vm):b.dataset.vm===VMODE;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false')});
  const rb=$('vRnd');if(rb){rb.classList.toggle('on',R);rb.setAttribute('aria-pressed',R?'true':'false')}
  document.body.classList.toggle('vm-boats',VMODE==='boats');document.body.classList.toggle('vm-rnd',R);
  document.querySelectorAll('#rMix [data-vm]').forEach(b=>b.classList.toggle('on',b.dataset.vm===VMODE));document.querySelectorAll('#rMix [data-rs]').forEach(b=>b.classList.toggle('on',b.dataset.rs===VMIXR));document.body.classList.toggle('rs-sep',VMIXR==='sep');
  const el=$('menuSub');if(el)el.textContent=R?VSUB.random:VSUB[VMODE]||VSUB.tanks}
// each card's little move: the tank rolls forward and back, the boat bobs along, the plane loops
function vAnim(m){const b=document.querySelector(`#vModes [data-vm="${m}"]`);if(!b)return;b.classList.remove('anim','fade');void b.offsetWidth;b.classList.add('anim');clearTimeout(b._at);clearTimeout(b._af);/* ~2 s of motion, then the details fade out while it settles */b._af=setTimeout(()=>b.classList.add('fade'),2000);b._at=setTimeout(()=>b.classList.remove('anim','fade'),2700)}
function vflash(m){let el=$('vflash');if(!el){el=document.createElement('div');el.id='vflash';el.className='vflash';document.body.appendChild(el)}
  el.style.background=m==='planes'?'radial-gradient(circle at 50% 40%,rgba(200,230,255,.9),rgba(40,70,110,.95))':m==='boats'?'radial-gradient(circle at 50% 40%,rgba(120,220,235,.9),rgba(20,70,90,.95))':'radial-gradient(circle at 50% 40%,rgba(255,200,90,.85),rgba(45,51,38,.95))';el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}
function setVMode(m){if(!VMODES[m]||m===VMODE||state!=='menu')return;
  store.set('rules_'+VMODE,rulesNow());store.set('map_'+VMODE,mapIdx);VMODE=m;store.set('vmode',m);{const mi=store.get('map_'+m,-1),AM=allMaps();mapIdx=mi>=0&&AM[mi]&&mOk(AM[mi],m)?mi:-1}if(!vmRandom())vflash(m);musRefresh();SFX.blip(m==='boats'?.8:1.3);renderVModes();
  const r=store.get('rules_'+m,null);if(!(r&&'rldIdx' in r))rldIdx=RLD_DEF[m]|0;if(r&&typeof r==='object')rulesSet(r);else{saveLobby();renderLobby();hostSend(performance.now(),true)}
  if(map)buildStatic(false)}
function setVMix(L){VMIX=L.length>1?L:[];store.set('vmix',VMIX);renderVModes();saveLobby();renderLobby();hostSend(performance.now(),true)}
function toggleRandom(){if(state!=='menu')return;initAudio();if(vmRandom()){setVMix([]);SFX.blip(.9);return}
  const L=Object.keys(VMODES);setVMix(L);L.forEach((m,i)=>setTimeout(()=>vAnim(m),i*90));SFX.blip(1.5)}
function pickVCard(m){if(state!=='menu')return;initAudio();if(!VMODES[m]){vAnim(m);return}
  if(!vmRandom()){if(m!==VMODE){setVMode(m);vAnim(m)}return}
  if(VMIX.includes(m)){const L=VMIX.filter(x=>x!==m);if(L.length<2){setVMix([]);if(L[0]&&L[0]!==VMODE)setVMode(L[0]);else SFX.blip(.9)}else{setVMix(L);if(m===VMODE)setVMode(L[0])}}
  else{setVMix([...VMIX,m]);vAnim(m);SFX.blip(1.3)}}
$('vModes').addEventListener('click',e=>{const b=e.target.closest('[data-vm]');if(b&&!b.disabled)pickVCard(b.dataset.vm)});
$('vRnd').addEventListener('click',toggleRandom);
$('rMix').addEventListener('click',e=>{if(state!=='menu')return;const r=e.target.closest('[data-rs]');if(r){initAudio();VMIXR=r.dataset.rs;store.set('vmixr',VMIXR);SFX.blip(1.2);renderVModes();renderLobby();return}const b=e.target.closest('[data-vm]');if(b){initAudio();setVMode(b.dataset.vm)}});
renderVModes();
