function tryStart(){
  initAudio();
  const on=slotCfg.map((s,i)=>({s,i})).filter(o=>o.s.c!=='Off');
  const err=m=>{const e=$('err');e.textContent=m;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');e.scrollIntoView({block:'nearest',behavior:'smooth'});SFX.blip(.6)};
  if(on.length<2)return err('Turn on at least two tanks.');
  if(AIMS[aimIdx].v&&on.filter(o=>isKeysOnly(o.s.c)).length>1){$('rulesBox').open=true;return err('More than one player is on the keyboard, so there is only one mouse to aim with. Turn Aiming off in Game rules or give someone a gamepad.')}
  if(on.filter(o=>o.s.c==='Touch').length>1)return err('Only one tank can use touch on this device.');
  if(VISM[visIdx].v&&on.filter(o=>!isBotC(o.s.c)&&o.s.c!=='Online').length>1){$('rulesBox').open=true;rulesTab('m');return err(VISM[visIdx].n+' vision needs each player on their own device, so only one person can play on this one. Invite the others online, or set Vision to Normal.')}
  if(mapIdx>=0&&allMaps()[mapIdx]&&!MODES[modeIdx].v&&!playAnyway&&isTeamLv(levelRows(allMaps()[mapIdx]))){const m=allMaps()[mapIdx];err('');$('err').innerHTML=`${esc(m.n)} is made for Teams mode (its spawns are red and blue). Turn on Teams in Game rules, or <button class="ghost" id="playAny" style="height:30px;padding:0 10px;margin-left:6px">Play anyway</button>`;
    $('playAny').onclick=()=>{playAnyway=true;try{tryStart()}finally{playAnyway=false}};return}
  if(mapIdx>=0&&allMaps()[mapIdx]&&!playAnyway){const m=allMaps()[mapIdx],n=spawnsOf(m);if(n<on.length){err('');$('err').innerHTML=`${esc(m.n)} only has ${n} spawns for ${on.length} tanks. <button class="ghost" id="playAny" style="height:30px;padding:0 10px;margin-left:6px">Play anyway</button>`;
    $('playAny').onclick=()=>{playAnyway=true;try{tryStart()}finally{playAnyway=false}};return}}
  if(mapIdx<0)for(const vm of vmRandom()?VMIX:[VMODE])if(!allMaps().some(m=>mapMode(m)===vm&&spawnsOf(m)>=on.length))return err(`No ${vmRandom()?VMODES[vm].n.toLowerCase().slice(0,-1)+' ':''}arena has ${on.length} spawns.`);
  if(MODES[modeIdx].v&&new Set(on.map(o=>o.s.team)).size<2)return err('Teams mode needs at least one tank on each team.');
  const used=new Map();
  for(const o of on){const c=o.s.c;const k=keysOf(c,o.s.keys);if(!k)continue;
    for(const code of Object.values(k)){if(used.has(code)&&used.get(code)!==o.i)return err(`${COLORS[o.i].n} and ${COLORS[used.get(code)].n} use the same key (${keyName(code)}). Pick different controls or set custom keys.`);used.set(code,o.i)}}
  const wp=on.find(o=>o.s.c==='Gamepad'&&(o.s.pad==null||!pads()[o.s.pad]));if(wp)return err(`Press A on the controller for ${COLORS[wp.i].n}.`);
  /* online: ask the host before starting while some friends are not ready yet */
  if(NET.mode==='host'&&!NET.qp&&!readyAnyway){const nr=on.filter(o=>o.s.c==='Online'&&!(NET.info.get(o.s.peer)||{}).rd).map(o=>o.s.name||COLORS[o.i].n);
    if(nr.length){err('');$('err').innerHTML=`Not everyone's ready yet: ${nr.map(esc).join(', ')}. <button class="ghost" id="playAny" style="height:30px;padding:0 10px;margin-left:6px">Start anyway</button>`;
      $('playAny').onclick=()=>{readyAnyway=true;try{tryStart()}finally{readyAnyway=false}};return}}
  $('err').textContent='';startMatch();
}
let readyAnyway=false;
$('start').addEventListener('click',tryStart);
// rule presets: one tap sets a group of rules; "Mine" is whatever you saved
const RKEYS=['mysIdx','modeIdx','ffIdx','winIdx','hpIdx','spdIdx','aimIdx','bncIdx','selfIdx','puIdx','pumIdx','blastIdx','chainIdx','visIdx','bigIdx','ramIdx','waveIdx','gunIdx','rldIdx'];
const PRESETS=[{n:'Classic',v:{modeIdx:0,winIdx:1,hpIdx:2,spdIdx:1,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:2,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:0}},
  {n:'Chaos',v:{modeIdx:0,winIdx:1,hpIdx:2,spdIdx:2,aimIdx:0,bncIdx:3,selfIdx:0,puIdx:3,pumIdx:1,blastIdx:2,chainIdx:2,visIdx:0}},
  {n:'One shot',v:{modeIdx:0,winIdx:2,hpIdx:0,spdIdx:1,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:0,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:0}},
  {n:'Hide and seek',v:{modeIdx:0,winIdx:1,hpIdx:1,spdIdx:0,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:1,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:1}}];
function rulesNow(){const o={};for(const k of RKEYS)o[k]=eval(k);o.puOff=puOff.slice();return o}
function rulesSet(v){for(const k of RKEYS)if(k in v){const x=v[k]|0;eval(k+'='+x)}if(Array.isArray(v.puOff))puOff=v.puOff.filter(k=>PU[k]);saveLobby();renderLobby();hostSend(performance.now(),true)}
/* preset picture cards: a tiny scene for each style of game */
const pTank=(x,y,c,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-8" y="-6" width="16" height="12" rx="2.5" fill="${c}"/><rect x="-9" y="-7" width="18" height="3" rx="1.5" fill="rgba(0,0,0,.35)"/><rect x="-9" y="4" width="18" height="3" rx="1.5" fill="rgba(0,0,0,.35)"/><rect x="0" y="-1.6" width="12" height="3.2" rx="1.2" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width=".6"/><circle r="4.2" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width=".8"/></g>`;
const pShell=(x,y,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-4" y="-1.6" width="8" height="3.2" rx="1.6" fill="#ffd27a"/></g>`;
const PRESET_ART={
  'Classic':['Normal rules, a fair fight',`${pTank(18,24,'#ff7a2e')}${pShell(46,24)}${pTank(78,24,'#3ab8ff',180)}`],
  'Chaos':['Fast, bouncy, lots of power ups',`<path d="M10 40 L30 8 L52 38 L72 6 L90 30" fill="none" stroke="#ffd27a" stroke-width="1.6" stroke-dasharray="3 3"/><circle cx="62" cy="26" r="9" fill="#ff7a2e" opacity=".8"/><circle cx="62" cy="26" r="5" fill="#ffd24a"/>${pTank(16,30,'#ff5fb0',-40)}${pTank(84,14,'#7fe04a',150)}`],
  'One shot':['One hit and you\'re out',`${pTank(22,24,'#ff7a2e')}${pShell(50,24)}<text x="76" y="31" font-size="20" font-weight="800" fill="#ffd24a" text-anchor="middle" font-family="Chakra Petch,sans-serif">1</text>`],
  'Hide and seek':['Dark: you only see what you face',`<rect width="96" height="48" fill="#0b0d08"/><path d="M20 24 L92 6 L92 42 Z" fill="rgba(255,240,200,.16)"/>${pTank(20,24,'#ff7a2e')}<circle cx="78" cy="30" r="3" fill="#3ab8ff" opacity=".5"/>`],
  'Teams':['Red against blue',`${pTank(16,14,'#e5484d')}${pTank(16,34,'#e5484d')}${pTank(80,14,'#3b82f6',180)}${pTank(80,34,'#3b82f6',180)}`]};
function presetCard(name,attrs,cls,extra=''){const A=PRESET_ART[name]||['',''];return `<button ${attrs} class="pcard ${cls||''}"><svg viewBox="0 0 96 48" aria-hidden="true"><rect width="96" height="48" rx="6" fill="#1a1f14"/>${A[1]}</svg><b>${esc(name)}</b><small>${esc(A[0])}</small>${extra}</button>`}
function renderPresets(){const cur=JSON.stringify(rulesNow()),mine=store.get('myRules',null);const same=v=>Object.keys(v).every(k=>k==='puOff'||rulesNow()[k]===v[k]);
  const html='<span class="plab">Quick set</span><div class="pcards">'+PRESETS.map((p,i)=>presetCard(p.n,`data-ps="${i}"`,same(p.v)?'on':'')).join('')+'</div>'
  const el=$('presets');if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html}}
$('presets').addEventListener('click',e=>{const b=e.target.closest('button[data-ps]');if(!b)return;const k=b.dataset.ps;
  if(k==='save'){store.set('myRules',rulesNow());showNotice('Saved these rules as ★ Mine.',-1);renderPresets();return}
  rulesSet(k==='m'?store.get('myRules',{}):PRESETS[+k].v)});
function rulesTab(k){if(!'mtap'.includes(k)||k.length!==1)k='m';$('rGrid').dataset.show=k;$('rTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.rt===k));localStorage.setItem('ww0.rtab',k);try{rulesDots()}catch(_){}}
rulesTab(localStorage.getItem('ww0.rtab')||'m');$('rTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-rt]');if(b)rulesTab(b.dataset.rt)});
/* starts folded to the summary each time the game opens; stays how you left it until then */
{const rb=$('rulesBox');if(sessionStorage.getItem('ww0.rulesOpen')==='1')rb.open=true;rb.addEventListener('toggle',()=>{sessionStorage.setItem('ww0.rulesOpen',rb.open?'1':'0');SFX.blip&&SFX.blip(.5)})}
$('reset').addEventListener('click',()=>{// settings back to default; players too, except friends who are connected online
  pzIdx=0;aimIdx=0;modeIdx=0;bncIdx=1;selfIdx=0;ffIdx=0;winIdx=1;mapIdx=-1;hpIdx=2;spdIdx=1;puIdx=2;blastIdx=0;chainIdx=0;pumIdx=0;visIdx=0;bigIdx=0;mysIdx=0;ramIdx=1;waveIdx=1;gunIdx=1;rldIdx=RLD_DEF[VMODE]|0;puOff=['dizzy'];binding=null;
  const def=[isTouchDev?'Touch':'WASD','Bot: Normal','Bot: Normal','Off','Off','Off','Off','Off'];
  slotCfg=slotCfg.map((s,i)=>s.c==='Online'?s:normSlot({c:def[i]}));
  saveLobby();renderLobby()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button')){initAudio();SFX.blip(1.15)}},true);
$('resume').addEventListener('click',()=>pause(false));
$('rcont').addEventListener('click',continueRound);

/* ---- defaults: a dot on every rule that's not the default, and a Reset tab button ---- */
const RDEF=()=>({mysIdx:0,modeIdx:0,ffIdx:0,winIdx:1,hpIdx:2,spdIdx:1,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:2,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:0,bigIdx:0,ramIdx:1,waveIdx:1,gunIdx:1,rldIdx:RLD_DEF[VMODE]|0,pzIdx:0,mapIdx:-1});
const PUOFF_DEF=['dizzy'];
const optKey=o=>o==='map'?'mapIdx':o==='pz'?'pzIdx':GR_OPTS[o]?GR_OPTS[o][0]:null;
function puChanged(){const a=puOff.slice().sort().join(),b=PUOFF_DEF.slice().sort().join();return a!==b}
function rulesDots(){const g=$('rGrid');if(!g)return;const D=RDEF(),tabs={};
  g.querySelectorAll('.opt').forEach(el=>{const b=el.querySelector('button[data-o]'),k=b&&optKey(b.dataset.o);const ch=!!k&&eval(k)!==D[k]&&getComputedStyle(el).display!=='none'||false;
    const chg=!!k&&(k==='mapIdx'?(mapIdx>=0||!!arenaPl()):eval(k)!==D[k]);el.classList.toggle('chg',chg);if(chg&&!(el.classList.contains('bo')&&VMODE!=='boats'&&!vmRandom()))tabs[el.dataset.c]=1});
  const pp=$('puPick');if(pp){pp.classList.toggle('chg',puChanged());if(puChanged())tabs.p=1}
  $('rTabs').querySelectorAll('button[data-rt]').forEach(b=>b.classList.toggle('chg',!!tabs[b.dataset.rt]));
  const rb=$('rReset');if(rb){const t=g.dataset.show||'m';rb.disabled=!tabs[t]}
  {let n=g.querySelectorAll('.opt.chg').length-[...g.querySelectorAll('.opt.chg.bo')].filter(()=>VMODE!=='boats'&&!vmRandom()).length+(puChanged()?1:0);let c=$('rChg');if(!c){c=document.createElement('span');c.id='rChg';$('rTitle').after(c)}c.textContent=n?n+' changed':'';c.classList.toggle('hide',!n)}}
$('rReset').addEventListener('click',()=>{const t=$('rGrid').dataset.show||'m',D=RDEF(),v={};
  $('rGrid').querySelectorAll(`.opt[data-c="${t}"] button[data-o]`).forEach(b=>{const k=optKey(b.dataset.o);if(k)v[k]=D[k]});
  if(t==='p')v.puOff=PUOFF_DEF.slice();if('mapIdx' in v){mapIdx=-1;store.set('apl','');delete v.mapIdx}if('pzIdx' in v){pzIdx=0;delete v.pzIdx}rulesSet(v)});
/* ---- tap a rule's value to see every choice as chips ---- */
function chipClose(){const el=$('chipPop');if(el)el.remove();document.querySelectorAll('.opt.chipping').forEach(o=>o.classList.remove('chipping'))}
function chipOpen(opt){const b=opt.querySelector('button[data-o]');if(!b||opt.classList.contains('locked'))return;const o=b.dataset.o;if(o==='map'||!OPTS[o])return;
  const was=opt.classList.contains('chipping');chipClose();if(was)return;
  const [g,s,n]=OPTS[o],k=optKey(o),cur=g(),D=RDEF();
  const lab=i=>o==='pz'?PZS[i].n:o==='rld'?rldN(VMODE)[i].n:grLabel(k,i,VMODE);
  const el=document.createElement('div');el.id='chipPop';el.className='chippop';
  el.innerHTML=Array.from({length:n},(_,i)=>`<button data-ci="${i}" class="${i===cur?'on':''}${i===D[k]?' def':''}">${esc(lab(i))}</button>`).join('');
  opt.classList.add('chipping');opt.appendChild(el);
  el.addEventListener('click',e=>{e.stopPropagation();const c=e.target.closest('[data-ci]');if(!c)return;s(+c.dataset.ci);SFX.blip(1.3);chipClose();saveLobby();renderLobby();hostSend(performance.now(),true)})}
$('rGrid').addEventListener('click',e=>{const am=e.target.closest('.aopt>span,.aopt>canvas');if(am&&!am.parentElement.classList.contains('locked')){openArena();e.stopPropagation();return}const sp=e.target.closest('.opt>span');if(sp&&!e.target.closest('#chipPop')){chipOpen(sp.parentElement);e.stopPropagation()}});
document.addEventListener('click',e=>{if(!e.target.closest('#chipPop')&&!e.target.closest('.opt>span'))chipClose()},true);

/* ---- rules that can't change right now show a lock and why, instead of hiding ---- */
function rulesLocks(){const L={ff:!MODES[modeIdx].v&&'Teams only',map:vmRandom()&&'Random vehicles pick the arena',big:(mapIdx>=0&&!vmRandom())&&'Only with a Random arena'};
  for(const [o,why] of Object.entries(L)){const b=document.querySelector(`#rGrid .opt button[data-o="${o}"]`);if(!b)continue;const opt=b.parentElement;
    opt.classList.toggle('locked',!!why);opt.querySelectorAll('button').forEach(x=>x.disabled=!!why);let w=opt.querySelector('.why');
    if(why){if(!w){w=document.createElement('small');w.className='why';opt.appendChild(w)}w.textContent='🔒 '+why}else if(w)w.remove()}}
