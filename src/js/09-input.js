// ================= input =================
const keys=new Set();let mouse={x:W/2,y:H/2,down:false};
const GAMEKEYS=new Set(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','ShiftLeft','ShiftRight','ControlRight','KeyW','KeyA','KeyS','KeyD']);
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT'){if(e.code==='Escape')e.target.blur();return}
  if(binding){e.preventDefault();bindKey(e.code);return}
  if(state==='edit'){edKey(e);return}
  if(state!=='menu'&&!e.metaKey&&!e.ctrlKey&&!/^F\d/.test(e.code)&&e.code!=='Tab')e.preventDefault();
  else if(GAMEKEYS.has(e.code)&&state!=='menu')e.preventDefault();
  keys.add(e.code);initAudio();
  if(e.code==='Escape'){if(!$('chatBox').classList.contains('hide')){chatOpen(false);return}if(state!=='menu'&&subScreenBack())return;{const sc=uiScreen();if(sc&&!['menu','pause','rres','over','guest','gleave','editor','reqPop','codeAsk','qp','bobT'].includes(sc.id)&&uiBack(sc))return}togglePause()}
  if((e.code==='Enter'||e.code==='NumpadEnter')&&!e.repeat&&!(e.target.closest&&e.target.closest('input,textarea,select,button,summary'))){const sc=uiScreen();
    if(state==='menu'&&sc&&sc.id==='menu'&&!NET.qp&&NET.mode!=='guest'){tryStart();return}if(state==='over'&&sc&&sc.id==='over'&&!$('overBtns').classList.contains('hide')){$('again').click();return}}
  if(state==='rwait'&&(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space')&&NET.mode!=='guest'&&!NET.qp){continueRound();return}
  if(e.code==='KeyP'&&!localUsesKey('KeyP')&&state!=='menu'){togglePause();return}
  if(e.code==='KeyT'&&NET.mode&&!localUsesKey('KeyT')){e.preventDefault();chatOpen(true);return}
  if(e.code==='KeyM')setMus(!AU.musOn);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();mouse.down=false;TS.L=TS.R=TS.F=null;if(NET.mode!=='host'&&NET.mode!=='guest'){if(state==='resuming'){state=RES.to;pause(true)}else if(state==='play'||state==='countdown'||state==='slowmo')pause(true)}});
// ---- touch controls: fixed sticks in the side margins, separate fire button ----
const TS={L:null,R:null,F:null,ftap:0,aimed:false,seen:false};
const isTouchDev=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);
if(isTouchDev)document.body.classList.add('touch');
/* touch settings: control size, floating drive stick, tap the arena to aim */
const TSZ_K=[.8,1,1.22],TSZ_N=['Small','Medium','Large'];let TSZ=clamp(store.get('tsize',1)|0,0,2),TFLOAT=clamp(store.get('tfloat2',store.get('tfloat',false)?1:0)|0,0,3),TTAP=!!store.get('ttap',false);
function touchGeo(){return applyTPos(touchGeoBase())}
/* with the floating stick the drive control sits where your finger first touched */
const TFL_N=['Off','Drive','Aim','Both'];
function floatG(G){const s=TS.L,a=TS.R;const fl=s&&s.bx!=null,fa=a&&a.bx!=null&&G.A;if(!fl&&!fa)return G;const o=Object.assign({},G);if(fl){if(G.D)o.D=Object.assign({},G.D,{x:s.bx,y:s.by});o.L={x:s.bx,y:s.by}}if(fa)o.A={x:a.bx,y:a.by};return o}
/* where a touch on the left side drives: on the stick (or anywhere low on the left when it floats); with Tap to aim, other touches aim */
function driveZone(G,x,y){if(TFLOAT&1)return x<innerWidth*.45&&y>innerHeight*.3;const c=G.D||G.L,r=(G.D?G.D.r:G.R)*1.7;return Math.hypot(x-c.x,y-c.y)<r}
function touchGeoBase(){const g=touchGeo0();if(!aimOn()){g.F={x:g.A.x,y:g.A.y,r:g.R*.8};g.A=null;
  // arrow pad: a bigger round pad than the drive stick
  const r=g.R*1.1+8;g.D={x:Math.max(g.L.x,r+8),y:Math.min(g.L.y,innerHeight-r-6),r}}return g}
// touch players can drag the controls where they like (saved per device, separately for Aiming on and off)
const TPOS=store.get('touchPos',{});const tKey=()=>aimOn()?'on':'off';
function applyTPos(g){const p=TPOS[tKey()];if(!p)return g;for(const k of ['L','A','F','D'])if(p[k]&&g[k]){g[k].x=clamp(p[k][0]*innerWidth,24,innerWidth-24);g[k].y=clamp(p[k][1]*innerHeight,24,innerHeight-24)}return g}
function tControls(G){const c=[[G.D?'D':'L',G.D||G.L,G.D?G.D.r:G.R],['F',G.F,G.F.r]];if(G.A)c.push(['A',G.A,G.R]);return c}
function tNearest(G,x,y,lim){let best=null,bd=lim;for(const [k,c,r] of tControls(G)){const d=Math.hypot(x-c.x,y-c.y)/Math.max(r,30);if(d<bd){bd=d;best={k,c}}}return best}
function touchGeo0(){
  const K=TSZ_K[TSZ]||1;
  if(view.mode==='bottom'){const R=clamp(view.band*.4,48,72)*K,by=innerHeight-view.band/2+4,fr=R*.6,m=R+24;
    return {R,L:{x:m,y:by},A:{x:innerWidth-m,y:by},F:{x:innerWidth-m*2-fr-4,y:by+R*.25,r:fr}}}
  const side=view.side||clamp(innerWidth*.14,96,180),R=clamp(Math.min(innerHeight*.17,side*.56),50,72)*K,by=innerHeight-R-14,cx=Math.max(R+14,side*.5+R*.2);
  const fr=R*.6;return {R,L:{x:cx,y:by},A:{x:innerWidth-cx,y:by},F:{x:innerWidth-Math.max(fr+12,side*.5),y:by-R-20-fr,r:fr}}}
function tStart(e){const G=touchGeo(),x=e.clientX,y=e.clientY,o={id:e.pointerId,x,y,t0:performance.now(),far:0,x0:x,y0:y};TS.seen=true;const tapM=TTAP&&aimOn();
  if(TS.edit){const n=tNearest(G,x,y,2.5);if(n)TS.drag={id:e.pointerId,k:n.k,dx:n.c.x-x,dy:n.c.y-y};try{cv.setPointerCapture(e.pointerId)}catch(_){}return}
  if(TPOS[tKey()]){// moved controls: grab whichever one is nearest
    const n=tNearest(G,x,y,1e9);const k=n.k==='D'?'L':n.k;
    if(k==='L'){if(TS.L)return;if(TFLOAT&1){o.bx=x;o.by=y}TS.L=o}else if(k==='F'){if(TS.F)return;o.bx=x;o.by=y;TS.F=o;TS.ftap++}else{if(TS.R)return;if(tapM)o.tap=true;else if(TFLOAT&2){o.bx=x;o.by=y}TS.R=o;TS.aimed=true}
    try{cv.setPointerCapture(e.pointerId)}catch(_){}return}
  const onF=Math.hypot(x-G.F.x,y-G.F.y)<G.F.r*1.4;
  if(x<innerWidth/2&&!onF&&(!tapM||driveZone(G,x,y))){if(TS.L)return;if(TFLOAT&1){o.bx=x;o.by=y}TS.L=o}
  else if(tapM&&!onF&&!(view.mode==='side'&&y<G.F.y+G.F.r*.6&&x>innerWidth-view.side&&Math.hypot(x-G.F.x,y-G.F.y)<G.F.r*2.2)){if(TS.R)return;o.tap=true;TS.R=o;TS.aimed=true}
  else if(!G.A||Math.hypot(x-G.F.x,y-G.F.y)<G.F.r*1.4||(view.mode==='side'&&y<G.F.y+G.F.r*.6&&x>innerWidth-view.side)||(view.mode==='bottom'&&y>innerHeight-view.band&&x<G.F.x+G.F.r*1.2)){if(TS.F)return;o.bx=x;o.by=y;TS.F=o;TS.ftap++}
  else{if(TS.R)return;if(TFLOAT&2&&G.A){o.bx=x;o.by=y}TS.R=o;TS.aimed=true}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}}
function tMove(e){if(TS.edit){const d=TS.drag;if(d&&d.id===e.pointerId){const p=TPOS[tKey()]||(TPOS[tKey()]={});const G=touchGeoBase();if(!p.F)for(const [k,c] of tControls(G))p[k]=[c.x/innerWidth,c.y/innerHeight];p[d.k]=[(e.clientX+d.dx)/innerWidth,(e.clientY+d.dy)/innerHeight]}return}const G=floatG(touchGeo());for(const k of ['L','R','F']){const s=TS[k];if(s&&s.id===e.pointerId){s.x=e.clientX;s.y=e.clientY;if(k==='R'&&G.A){const v=stick(s,G.A,G.R);s.far=Math.max(s.far,v.m)}}}}
function tEnd(e){if(TS.edit){if(TS.drag&&TS.drag.id===e.pointerId){TS.drag=null;store.set('touchPos',TPOS)}return}const G=touchGeo();for(const k of ['L','R','F']){const s=TS[k];if(!s||s.id!==e.pointerId)continue;
  if(k==='R'&&s.tap){if(performance.now()-s.t0<300&&Math.hypot(s.x-s.x0,s.y-s.y0)<28)TS.tf={x:s.x,y:s.y,t:performance.now()}}// tap to aim: a quick tap turns and fires at that spot
  else if(k==='R'&&performance.now()-s.t0<250&&s.far<.35)TS.ftap++;// a quick tap on the aim stick fires too
  TS[k]=null}}
function stick(s,base,R){if(!s)return null;let x=(s.x-base.x)/(R*.8),y=(s.y-base.y)/(R*.8);const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}return {x,y,m:Math.min(1,m)}}
// the fire button is a stick too: press to shoot, hold to keep shooting, drag it to aim while you shoot
function fireStick(G){const s=TS.F;if(!s)return null;return stick(s,{x:s.bx,y:s.by},G.F.r*1.5)}
// Aiming off on touch: arrow buttons. Hold forward or back and two diagonal arrows appear beside it; slide onto one to turn while driving.
function dpad(s,G){if(!s)return null;const D=G.D||{x:G.L.x,y:G.L.y,r:G.R};const cs=D.r*.5;const dx=(s.x-D.x)/cs,dy=(s.y-D.y)/cs;
  let cx=Math.abs(dx)>.5?Math.sign(dx):0,cy=Math.abs(dy)>.5?Math.sign(dy):0;
  if(cx&&!cy)s.fb=0;if(cy&&!cx)s.fb=cy;
  if(cx&&cy&&s.fb!==cy){if(Math.abs(dx)>Math.abs(dy))cy=0;else cx=0}
  return {mx:cx,my:cy,fb:s.fb||0}}
let ftapSeen=0;
function touchInput(I,t){const G=floatG(touchGeo()),tap=TTAP&&aimOn(),A=G.A&&!tap?stick(TS.R,G.A,G.R):null,F=fireStick(G);
  if(tap&&t){const at=(sx,sy)=>{const w=scr2w(sx,sy);return Math.atan2(w.y-t.y,w.x-t.x)};
    if(TS.R&&TS.R.tap){I.aim=at(TS.R.x,TS.R.y);TS.tf=null}
    else if(TS.tf){const a=at(TS.tf.x,TS.tf.y),age=performance.now()-TS.tf.t;I.aim=a;const off=t.tur!=null?Math.abs(Math.atan2(Math.sin(a-t.tur),Math.cos(a-t.tur))):9;if(off<.1||age>(t.tur!=null?600:280)){I.fire=true;TS.tf=null}}}
  if(!aimOn()){const d=dpad(TS.L,G);if(d){I.mx=d.mx;I.my=d.my}}
  else{const L=stick(TS.L,G.L,G.R);if(L&&L.m>.12){const k=Math.min(1,(L.m-.12)/.7)/L.m;I.mx=L.x*k;I.my=L.y*k}}
  if(F&&F.m>.45)I.aim=Math.atan2(F.y,F.x);else if(A&&A.m>.2)I.aim=Math.atan2(A.y,A.x);
  I.fire=I.fire||!!TS.F;if(TS.ftap!==ftapSeen){ftapSeen=TS.ftap;I.fire=true}
  I.lock=TS.aimed&&aimOn();if(tap&&(TS.R||TS.tf))I.lock=false;return I}
cv.addEventListener('pointerdown',e=>{initAudio();if(state==='edit'){edDown(e);return}if(e.pointerType==='touch'){e.preventDefault();tStart(e)}else{mouse.down=true}});
cv.addEventListener('pointermove',e=>{if(state==='edit'){edMove(e);return}if(e.pointerType==='touch')tMove(e);else{lastPtr={x:e.clientX,y:e.clientY};const p=scr2w(e.clientX,e.clientY);mouse.x=p.x;mouse.y=p.y}});
addEventListener('pointerup',e=>{if(state==='edit'){edUp(e);return}if(e.pointerType==='touch')tEnd(e);else mouse.down=false});
addEventListener('pointercancel',e=>{if(state==='edit'){edUp(e);return}if(e.pointerType==='touch')tEnd(e)});
document.addEventListener('touchmove',e=>{if(e.target===cv)e.preventDefault()},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function kb(up,dn,lf,rt){return {x:(keys.has(rt)?1:0)-(keys.has(lf)?1:0),y:(keys.has(dn)?1:0)-(keys.has(up)?1:0)}}
// headsets and other HID devices can show up as 'gamepads': only keep ones that look like a controller
const realPad=g=>!!g&&g.connected!==false&&(g.mapping==='standard'||(g.buttons.length>=8&&g.axes.length>=2));
function pads(){try{return navigator.getGamepads?[...navigator.getGamepads()].map(g=>realPad(g)?g:null):[]}catch(e){return []}}
function padInput(gp,I){
  const dz=v=>Math.abs(v)<.2?0:v;I.mx=dz(gp.axes[0]||0);I.my=dz(gp.axes[1]||0);
  if(gp.buttons[12]?.pressed)I.my=-1;if(gp.buttons[13]?.pressed)I.my=1;if(gp.buttons[14]?.pressed)I.mx=-1;if(gp.buttons[15]?.pressed)I.mx=1;
  const ax=gp.axes[2]||0,ay=gp.axes[3]||0;if(Math.hypot(ax,ay)>.45)I.aim=Math.atan2(ay,ax);
  const b=i=>gp.buttons[i]&&(gp.buttons[i].pressed||gp.buttons[i].value>.4);I.fire=b(7)||b(5)||b(0);I.lock=b(6)||b(4);return I}
// taps / guest fire presses made while the round isn't running are thrown away, so nobody fires by themselves when it starts
function drainFire(t){if(t.ctrl==='Touch')ftapSeen=TS.ftap;else if(t.ctrl==='Online'){const I=netInput(t);void I}}
function readInput(t){
  if(t.dummy)return t.dummy(t);// test bench only
  const c=t.ctrl;const I={mx:0,my:0,aim:null,fire:false,lock:false};
  if(isKeysOnly(c)){const k=keysOf(c,t.keys);const m=kb(k.up,k.down,k.left,k.right);I.mx=m.x;I.my=m.y;I.fire=keys.has(k.fire)||(c==='Arrows'&&(keys.has('NumpadEnter')||keys.has('ControlRight')));I.lock=keys.has(k.hold);I.kb=1;
    if(aimOn()){I.aim=Math.atan2(mouse.y-t.y,mouse.x-t.x);I.mouse=I.aim;I.fire=I.fire||mouse.down}}
  else if(c==='Touch')touchInput(I,t);
  else if(c==='Online')return netInput(t);
  else if(c==='Gamepad'){const gp=t.pad!=null?pads()[t.pad]:null;if(gp)padInput(gp,I)}
  else if(t.bot)return t.vk==='plane'?planeBot(t):botMineAdj(t,botThink(t));
  if(!aimOn()){I.aim=null;if(c==='Touch')I.lock=false}
  return I;
}
const padPrev={};
// which input you're using right now: gamepad glyphs only show while a pad is in use
const GLY={xbox:{s:'A',e:'B',w:'X',n:'Y',st:'☰',sel:'⧉',rt:'RT',ls:'L',rs:'R',lb:'LB',rb:'RB'},ps:{s:'✕',e:'○',w:'□',n:'△',st:'Options',sel:'Share',rt:'R2',ls:'L',rs:'R',lb:'L1',rb:'R1'},nin:{s:'B',e:'A',w:'Y',n:'X',st:'+',sel:'−',rt:'ZR',ls:'L',rs:'R',lb:'L',rb:'R'}};
let inMode='kbm',padKind='';
function padKindOf(gp){const id=String(gp&&gp.id||'');return /054c|playstation|dualsense|dualshock|wireless controller/i.test(id)?'ps':/057e|pro controller|joy-con|switch/i.test(id)?'nin':'xbox'}
function setInMode(m,gp){if(m==='pad'&&gp){const k=padKindOf(gp);if(k!==padKind){padKind=k;document.body.dataset.pad=k;const G=GLY[k];document.querySelectorAll('.gp').forEach(el=>el.textContent=G[el.dataset.k]||'')}}
  if(m===inMode)return;inMode=m;document.body.classList.toggle('padmode',m==='pad');if(m==='pad')fillGlyphs()}
function fillGlyphs(){const G=GLY[padKind||'xbox'];document.querySelectorAll('.gp').forEach(el=>{if(!el.textContent)el.textContent=G[el.dataset.k]||''})}
new MutationObserver(()=>{if(inMode==='pad')fillGlyphs()}).observe(document.body,{childList:true,subtree:true});
addEventListener('keydown',()=>setInMode('kbm'),true);
addEventListener('pointerdown',e=>setInMode(e.pointerType==='touch'?'touch':'kbm'),true);
{let mx=0,my=0;addEventListener('mousemove',e=>{if(Math.abs(e.clientX-mx)+Math.abs(e.clientY-my)>6&&inMode==='pad')setInMode('kbm');mx=e.clientX;my=e.clientY},true)}
// the screen a gamepad is pointing at (null while you're driving)
const UI_ORDER=['reqPop','codeAsk','chatBox','bobT','settings','howto','galUp','gallery','arPick','lvMgr','pfMgr','qp','tlay','pause','rres','over','gleave','guest','menu','editor'];
function uiScreen(){for(const id of UI_ORDER){const el=$(id);if(el&&!el.classList.contains('hide')&&(id!=='menu'||state==='menu')&&(id!=='editor'||state==='edit'))return el}return null}
function uiItems(scr){return [...scr.querySelectorAll('button,input,select,summary,[data-nav]')].filter(el=>{if(el.disabled)return false;const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return false;const d=el.closest('details');if(d&&!d.open&&el.tagName!=='SUMMARY')return false;return getComputedStyle(el).visibility!=='hidden'})}
function uiFocus(el){if(!el)return;try{el.focus({preventScroll:true})}catch(_){}el.scrollIntoView({block:'nearest',inline:'nearest'})}
function uiStart(scr){const it=uiItems(scr);uiFocus(it.find(e=>e.classList.contains('go'))||it[0])}
function uiMove(scr,dir){const it=uiItems(scr);const cur=document.activeElement;if(!it.includes(cur)){uiStart(scr);return}
  if(cur.type==='range'&&(dir==='l'||dir==='r')){const st=+cur.step||1;cur.value=clamp(+cur.value+(dir==='r'?st:-st),+cur.min,+cur.max);cur.dispatchEvent(new Event('input',{bubbles:true}));cur.dispatchEvent(new Event('change',{bubbles:true}));return}
  const a=cur.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bs=1e9;
  for(const el of it){if(el===cur)continue;const b=el.getBoundingClientRect(),bx=b.left+b.width/2,by=b.top+b.height/2,dx=bx-ax,dy=by-ay;
    let m,c;if(dir==='r'){m=dx;c=dy}else if(dir==='l'){m=-dx;c=dy}else if(dir==='d'){m=dy;c=dx}else{m=-dy;c=dx}
    if(m<4)continue;const sc=m+Math.abs(c)*2.2;if(sc<bs){bs=sc;best=el}}
  if(best){uiFocus(best);SFX.blip&&SFX.blip(1.5)}}
// gamepad in menus: the left stick moves a cursor, RB or RT clicks what's under it, the right stick scrolls
const PC={x:innerWidth/2,y:innerHeight/2,vis:false,hover:null,drag:null};
function padCursor(scr){if(!scr)return -1;let moved=false,who=-1;const dt=1/60;
  pads().forEach((gp,i)=>{if(!gp)return;const ax=gp.axes[0]||0,ay=gp.axes[1]||0,rx=gp.axes[2]||0,ry=gp.axes[3]||0,B=k=>gp.buttons[k]&&gp.buttons[k].pressed;
    let dx=Math.abs(ax)>.15?ax:0,dy=Math.abs(ay)>.15?ay:0;if(!PC.opt){if(B(14))dx=-.35;if(B(15))dx=.35}if(B(12))dy=-.35;if(B(13))dy=.35;
    if(dx||dy){lastAct=performance.now();const m=Math.hypot(dx,dy),sp=(260+1100*m*m)*Math.min(1,m)/m;PC.x=clamp(PC.x+dx*sp*dt,2,innerWidth-2);PC.y=clamp(PC.y+dy*sp*dt,2,innerHeight-2);moved=true;who=i}
    if(Math.abs(ry)>.2||Math.abs(rx)>.2){const el=scrollerAt(PC.x,PC.y,scr);if(el){el.scrollTop+=ry*900*dt;el.scrollLeft+=rx*900*dt}moved=true;who=i}
    const trig=(gp.buttons[7]&&gp.buttons[7].value)||0;if(PC.drag&&(B(5)||trig>.4)){setRange(PC.drag,PC.x)}else PC.drag=null;
    if(PC.paint&&i===PC.pp){if(B(0)||B(5)||trig>.4){if(dx||dy)edMove(padEv())}else{PC.paint=false;edUp(padEv())}}});
  if(!moved&&PC.vis&&!padOnMap()&&!PC.paint)padPull(scr,dt);
  return moved?who:-1}
let PULL={t:0,its:[]};
function padPull(scr,dt){const now=performance.now();if(now-PULL.t>300){PULL.t=now;PULL.its=uiItems(scr).filter(e=>e.tagName!=='INPUT'||e.type!=='range').map(e=>e.getBoundingClientRect())}
  let best=null,bd=56;for(const r of PULL.its){const cx=clamp(PC.x,r.left+4,r.right-4),cy=clamp(PC.y,r.top+4,r.bottom-4),d=Math.hypot(cx-PC.x,cy-PC.y);if(d<bd){bd=d;best=[cx,cy]}}
  if(best&&bd>.5){const k=Math.min(1,dt*9);PC.x+=(best[0]-PC.x)*k;PC.y+=(best[1]-PC.y)*k}}
function scrollerAt(x,y,scr){let el=document.elementFromPoint(x,y);while(el&&el!==document.body){const st=getComputedStyle(el);if(/(auto|scroll)/.test(st.overflowY)&&el.scrollHeight>el.clientHeight+2)return el;el=el.parentElement}return scr.querySelector('.box')||scr}
function showPadCursor(scr){const on=!!scr&&inMode==='pad';const c=$('padCur'),h=$('padHint');
  if(on!==PC.vis){PC.vis=on;c.classList.toggle('hide',!on);h.classList.toggle('hide',!on);if(on){h.innerHTML=`<span><span class="gp" data-k="ls">L</span>move</span><span><span class="gp" data-k="s"></span>or <span class="gp" data-k="rt">RT</span>select</span><span><span class="gp" data-k="rs">R</span>scroll</span><span><span class="gp" data-k="e"></span>back</span>`;fillGlyphs()}}
  if(!on){if(PC.hover){PC.hover.classList.remove('padhover');PC.hover=null}if(PC.opt){PC.opt.classList.remove('padopt');PC.opt=null}return}
  c.style.transform=`translate(${PC.x}px,${PC.y}px)`;
  let el=document.elementFromPoint(PC.x,PC.y);el=el&&el.closest('button,input,select,summary,label,a,[data-nav]');if(el&&el.tagName==='LABEL'){const f=el.querySelector('input,button');el=f||null}
  {const raw=document.elementFromPoint(PC.x,PC.y),o=raw&&raw.closest('.opt');if(o!==PC.opt){if(PC.opt)PC.opt.classList.remove('padopt');PC.opt=o||null;if(o)o.classList.add('padopt')}}
  if(el!==PC.hover){if(PC.hover)PC.hover.classList.remove('padhover');PC.hover=el;if(el){el.classList.add('padhover');SFX.blip&&SFX.blip(1.7)}}}
function setRange(r,x){const b=r.getBoundingClientRect();const v=+r.min+(clamp((x-b.left)/b.width,0,1))*(+r.max-+r.min);const st=+r.step||1;r.value=Math.round(v/st)*st;r.dispatchEvent(new Event('input',{bubbles:true}))}
const padEv=(t='mouse')=>({clientX:PC.x,clientY:PC.y,button:0,pointerType:t,pointerId:-7,isPrimary:true,preventDefault(){}});
function padOnMap(){if(state!=='edit')return false;const el=document.elementFromPoint(PC.x,PC.y);return el===cv}
function padClick(){if(CHPV){dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}));return}const el=PC.hover;const c=$('padCur');c.classList.add('press');setTimeout(()=>c.classList.remove('press'),120);if(!el){if(padOnMap()){PC.paint=true;edDown(padEv())}return}
  if(el.tagName==='INPUT'&&el.type==='range'){PC.drag=el;setRange(el,PC.x);return}
  if(el.tagName==='INPUT'||el.tagName==='SELECT'){el.focus();if(el.tagName==='SELECT')el.click();return}
  el.click()}
function uiPress(scr){const cur=document.activeElement;if(!uiItems(scr).includes(cur)){uiStart(scr);if(scr.id==='rres'||scr.id==='over'){const f=document.activeElement;if(f&&f.classList.contains('go'))f.click()}return}
  if(cur.tagName==='INPUT'&&cur.type!=='range'){cur.focus();return}cur.click()}
function uiBack(scr){if(CHPV){dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}));return true}if(typeof galFullClose==="function"&&galFullClose())return true;const id=scr.id;
  if(id==='reqPop'){const b=scr.querySelector('[data-rq="n"]');if(b)b.click()}else if(id==='codeAsk'){const b=scr.querySelector('[data-a="n"]');if(b)b.click()}
  else if(id==='bobT')bobClose();else if(id==='qp')$('qpLeaveB').click();else if(id==='editor')$('edBack').click();
  else if(id==='chatBox')chatOpen(false);else if(id==='settings')closeSettings();else if(id==='howto')$('hDone').click();else if(id==='tlay')$('tlDone').click();
  else if(id==='galUp')$('guCancel').click();else if(id==='gallery')$('galBack').click();else if(id==='lvMgr')$('lmBack').click();else if(id==='arPick')closeArena();else if(id==='pfMgr')$('pfBack').click();
  else if(id==='pause')pause(false);else if(id==='over')toMenu();else if(id==='gleave')$('gleave').classList.add('hide');else return false;return true}
const NAVR={};
function padNav(){const out=[],now=performance.now();pads().forEach((gp,i)=>{if(!gp)return;const B=k=>gp.buttons[k]&&gp.buttons[k].pressed,ax=gp.axes[0]||0,ay=gp.axes[1]||0;
  const d=B(12)||ay<-.6?'u':B(13)||ay>.6?'d':B(14)||ax<-.6?'l':B(15)||ax>.6?'r':'';const S=NAVR[i]||(NAVR[i]={d:'',t:0});
  if(!d){S.d='';return}if(d!==S.d){S.d=d;S.t=now+380;out.push({pad:i,dir:d})}else if(now>=S.t){S.t=now+130;out.push({pad:i,dir:d})}});return out}
function padEdges(){
  const res=[];pads().forEach((gp,i)=>{if(!gp)return;const p=padPrev[i]||[];gp.buttons.forEach((b,k)=>{const d=b.pressed;if(d&&!p[k])res.push({pad:i,btn:k});p[k]=d});padPrev[i]=p});return res;
}

