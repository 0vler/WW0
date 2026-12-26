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
  $('err').textContent='';startMatch();
}
$('start').addEventListener('click',tryStart);
// rule presets: one tap sets a group of rules; "Mine" is whatever you saved
const RKEYS=['mysIdx','modeIdx','ffIdx','winIdx','hpIdx','spdIdx','aimIdx','bncIdx','selfIdx','puIdx','pumIdx','blastIdx','chainIdx','visIdx','bigIdx','ramIdx','waveIdx','gunIdx','rldIdx'];
const PRESETS=[{n:'Classic',v:{modeIdx:0,winIdx:1,hpIdx:2,spdIdx:1,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:2,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:0}},
  {n:'Chaos',v:{modeIdx:0,winIdx:1,hpIdx:2,spdIdx:2,aimIdx:0,bncIdx:3,selfIdx:0,puIdx:3,pumIdx:1,blastIdx:2,chainIdx:2,visIdx:0}},
  {n:'One shot',v:{modeIdx:0,winIdx:2,hpIdx:0,spdIdx:1,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:0,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:0}},
  {n:'Hide and seek',v:{modeIdx:0,winIdx:1,hpIdx:1,spdIdx:0,aimIdx:0,bncIdx:1,selfIdx:0,puIdx:1,pumIdx:0,blastIdx:0,chainIdx:0,visIdx:1}}];
function rulesNow(){const o={};for(const k of RKEYS)o[k]=eval(k);o.puOff=puOff.slice();return o}
function rulesSet(v){for(const k of RKEYS)if(k in v){const x=v[k]|0;eval(k+'='+x)}if(Array.isArray(v.puOff))puOff=v.puOff.filter(k=>PU[k]);saveLobby();renderLobby();hostSend(performance.now(),true)}
function renderPresets(){const cur=JSON.stringify(rulesNow()),mine=store.get('myRules',null);const same=v=>Object.keys(v).every(k=>k==='puOff'||rulesNow()[k]===v[k]);
  const html='<span>Quick set:</span>'+PRESETS.map((p,i)=>`<button data-ps="${i}" class="${same(p.v)?'on':''}">${p.n}</button>`).join('')
  const el=$('presets');if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html}}
$('presets').addEventListener('click',e=>{const b=e.target.closest('button[data-ps]');if(!b)return;const k=b.dataset.ps;
  if(k==='save'){store.set('myRules',rulesNow());showNotice('Saved these rules as ★ Mine.',-1);renderPresets();return}
  rulesSet(k==='m'?store.get('myRules',{}):PRESETS[+k].v)});
function rulesTab(k){if(!'mtap'.includes(k)||k.length!==1)k='m';$('rGrid').dataset.show=k;$('rTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.rt===k));localStorage.setItem('ww0.rtab',k);try{rulesDots()}catch(_){}}
rulesTab(localStorage.getItem('ww0.rtab')||'m');$('rTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-rt]');if(b)rulesTab(b.dataset.rt)});
{const rb=$('rulesBox');if(localStorage.getItem('ww0.rulesOpen')==='1')rb.open=true;rb.addEventListener('toggle',()=>{localStorage.setItem('ww0.rulesOpen',rb.open?'1':'0');SFX.blip&&SFX.blip(.5)})}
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
    el.classList.toggle('chg',!!k&&eval(k)!==D[k]);if(k&&eval(k)!==D[k]&&!(el.classList.contains('bo')&&VMODE!=='boats'&&!vmRandom()))tabs[el.dataset.c]=1});
  const pp=$('puPick');if(pp){pp.classList.toggle('chg',puChanged());if(puChanged())tabs.p=1}
  $('rTabs').querySelectorAll('button[data-rt]').forEach(b=>b.classList.toggle('chg',!!tabs[b.dataset.rt]));
  const rb=$('rReset');if(rb){const t=g.dataset.show||'m';rb.disabled=!tabs[t]}}
$('rReset').addEventListener('click',()=>{const t=$('rGrid').dataset.show||'m',D=RDEF(),v={};
  $('rGrid').querySelectorAll(`.opt[data-c="${t}"] button[data-o]`).forEach(b=>{const k=optKey(b.dataset.o);if(k)v[k]=D[k]});
  if(t==='p')v.puOff=PUOFF_DEF.slice();if('mapIdx' in v){mapIdx=-1;delete v.mapIdx}if('pzIdx' in v){pzIdx=0;delete v.pzIdx}rulesSet(v)});
