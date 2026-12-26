function touchMoveMode(on){TS.edit=on;TS.drag=null;TS.L=TS.R=TS.F=null;$('tlay').classList.toggle('hide',!on);
  if(TS.fromSet){if(!on){TS.fromSet=false;$('settings').classList.remove('hide')}}
  else{const box=NET.mode==='guest'?'gleave':'pause';$(box).classList.toggle('hide',on)}
  resize()}
document.querySelectorAll('[data-tmove]').forEach(b=>b.addEventListener('click',()=>touchMoveMode(true)));
$('tlDone').addEventListener('click',()=>{store.set('touchPos',TPOS);touchMoveMode(false)});
$('tlReset').addEventListener('click',()=>{delete TPOS[tKey()];store.set('touchPos',TPOS)});
$('rrReady').addEventListener('click',()=>{if(NET.mode==='guest'){NET.rrReady=NET.rrReady===NET.rrRound?0:NET.rrRound;NET.sendT=0;rrQpShow(NET.lastRq,NET.rrReady===NET.rrRound&&NET.rrRound>0)}else{QPV.rrd=QPV.rrd===round?0:round;rrQpTick()}SFX.blip(1.2)});
$('rrQLeave').addEventListener('click',()=>{$('rres').classList.add('hide');qpLeave()});
// phones: when the Play button is scrolled out of sight, a floating Play button stays in reach
{const fab=$('playFab'),io=new IntersectionObserver(es=>{for(const e of es)fab.classList.toggle('hide',e.isIntersecting)},{threshold:.6});io.observe($('start'));
  fab.addEventListener('click',()=>{$('start').click();if(state==='menu'&&$('err').textContent)$('start').scrollIntoView({block:'center',behavior:'smooth'})})}
$('quit').addEventListener('click',toMenu);$('rquit').addEventListener('click',()=>{$('rres').classList.add('hide');toMenu()});$('rrLeave').addEventListener('click',()=>{$('rres').classList.add('hide');forgetGame();leaveGame()});
$('again').addEventListener('click',()=>{initAudio();startMatch()});
$('toMenu').addEventListener('click',toMenu);
$('bMus').addEventListener('click',()=>{initAudio();setMus(!AU.musOn)});
// full screen: real full screen where the browser allows it; iPhone Safari doesn't, so it explains Add to Home Screen instead
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
const fsOK=()=>!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)&&(document.fullscreenEnabled!==false||document.webkitFullscreenEnabled);
const standalone=()=>matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone===true;
function toggleFull(){initAudio();
  if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  if(fsOK()){const d=document.documentElement;const p=(d.requestFullscreen||d.webkitRequestFullscreen).call(d,{navigationUI:'hide'});if(p&&p.then)p.then(()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>showNotice('This browser won\'t go full screen here.',-1));return}
  showNotice(/iPhone|iPod/.test(navigator.userAgent)?'iPhone browsers can\'t go full screen. Tap Share, then "Add to Home Screen". WW0 then opens full screen like an app.':'This browser can\'t go full screen. Try adding WW0 to your home screen.',-1)}
$('bFull').addEventListener('click',toggleFull);
if(standalone())$('bFull').classList.add('hide');
['fullscreenchange','webkitfullscreenchange'].forEach(ev=>document.addEventListener(ev,()=>{$('bFull').classList.toggle('on',!!fsEl());setTimeout(resize,60);
  if(!fsEl()&&INGAME.includes(state)&&state!=='net'&&NET.mode!=='guest')pause(true)}));// Esc leaves full screen first, so leaving it pauses too
$('bSfx').addEventListener('click',()=>{initAudio();setSfx(!AU.sfxOn)});
$('bMus').classList.toggle('muted',!AU.musOn);$('bSfx').classList.toggle('muted',!AU.sfxOn);
$('tPause').addEventListener('click',()=>{initAudio();togglePause()});
addEventListener('gamepadconnected',()=>{if(state==='menu')renderLobby()});
addEventListener('gamepaddisconnected',e=>{const i=e.gamepad&&e.gamepad.index;if(state==='menu'){slotCfg.forEach(s=>{if(s.pad===i)s.pad=null});renderLobby()}});
function claimPad(pad){// press A: this controller takes a tank
  if(slotCfg.some(s=>s.c==='Gamepad'&&s.pad===pad))return;
  let i=slotCfg.findIndex(s=>s.c==='Gamepad'&&(s.pad==null||!pads()[s.pad]));
  if(i<0)i=slotCfg.findIndex(s=>s.c==='Off');
  if(i<0)i=slotCfg.findIndex(s=>isBotC(s.c));
  if(i<0)return;
  const s=slotCfg[i];s.c='Gamepad';s.lp='Gamepad';s.pad=pad;if(s.team==null)s.team=i%2;saveLobby();renderLobby();SFX.join();
}
function handlePads(){
  const ev=padEdges();
  const scr=uiScreen(),mv=padCursor(scr);
  if(ev.length||mv>=0){const gp=pads()[ev.length?ev[0].pad:mv];setInMode('pad',gp)}
  showPadCursor(scr);
  if(scr&&ev.length){const rest=[];for(const e of ev){initAudio();
      /* LB / RB switch tabs wherever there's a rules tab row */
      if(e.btn===4||e.btn===5){const bar=[...scr.querySelectorAll('.rtabs')].find(b=>b.offsetParent);const bs=bar?[...bar.querySelectorAll('button[data-rt]')].filter(b=>b.offsetParent):[];
        if(bs.length>1){const i=Math.max(0,bs.findIndex(b=>b.classList.contains('on')));bs[(i+(e.btn===5?1:-1)+bs.length)%bs.length].click();continue}if(e.btn===4)continue}
      /* d-pad left / right changes the rule under the pointer */
      if((e.btn===14||e.btn===15)&&PC.opt){const bs=[...PC.opt.querySelectorAll('button')].filter(b=>!b.disabled);if(bs.length){(e.btn===14?bs[0]:bs[bs.length-1]).click()}continue}
      if(e.btn===3&&RP.on&&(scr.id==='rres'||scr.id==='over')){rpToggleHide();continue}
      if(e.btn===5||e.btn===7){PC.pp=e.pad;padClick();continue}
      /* A clicks what the pointer is on; on the menu a new controller's A still joins it */
      if(e.btn===0&&(PC.hover||padOnMap())&&!(scr.id==='menu'&&!slotCfg.some(s=>s.c==='Gamepad'&&s.pad===e.pad))){PC.pp=e.pad;padClick();continue}
      if(e.btn===0&&scr.id==='over'){$('again').click();continue}
      if(e.btn===0&&scr.id==='pause'){pause(false);continue}
      if(e.btn===1&&scr.id!=='menu'&&uiBack(scr))continue;
      if(e.btn===8&&NET.mode){chatOpen($('chatBox').classList.contains('hide'));continue}
      if(scr.id==='chatBox'||scr.id==='settings'||scr.id==='howto'||scr.id==='tlay')continue;
      rest.push(e)}
    ev.length=0;ev.push(...rest)}
  if(!scr)for(const e of ev)if(e.btn===8&&NET.mode){chatOpen(true);setTimeout(()=>{const b=$('chatQ').querySelector('button');if(b)uiFocus(b)},30)}
  const sig=pads().map(g=>g?1:0).join('');if(sig!==padSig){padSig=sig;if(state==='menu')renderLobby()}
  for(const e of ev){
    initAudio();
    if(NET.mode==='guest'){NET.gpad=e.pad;if(e.btn===9){if(state==='net')togglePause()}continue}
    if(state==='menu'){
      if(e.btn===0)claimPad(e.pad);
      else if(e.btn===9)tryStart();
      else if(e.btn===1){const i=slotCfg.findIndex(s=>s.c==='Gamepad'&&s.pad===e.pad);if(i>=0){slotCfg[i].c='Off';slotCfg[i].pad=null;saveLobby();renderLobby();SFX.blip(.8)}}
    }else if(state==='over'){if(e.btn===9)$('again').click();if(e.btn===1)toMenu()}
    else if(state==='rwait'){if((e.btn===0||e.btn===9)&&!NET.qp)continueRound()}
    else if(e.btn===9)togglePause();
    else if(state==='paused'&&e.btn===1)pause(false);
  }
}

