// ================= the secret: crack the 0 in the logo =================
const BOB={taps:0,tapT:0,stage:0,on:false,run:0};
$('bob0').addEventListener('click',e=>{e.stopPropagation();const now=performance.now();if(now-BOB.tapT>2500)BOB.taps=0;BOB.tapT=now;BOB.taps++;const el=$('bob0');
  if(BOB.taps<5){el.dataset.c=BOB.taps-1?BOB.taps-1:1;el.dataset.c=String(Math.min(4,BOB.taps));try{SFX.pop(W/2)}catch(_){}return}
  BOB.taps=0;el.classList.add('shat');try{SFX.crate(W/2,true,true)}catch(_){}setTimeout(()=>{el.classList.remove('shat');el.dataset.c='0';bobOpen()},520)});
const bobSleep=ms=>new Promise(r=>setTimeout(r,ms*(BOB.fast||1)));
// a plain text terminal: one line per row, it jumps a whole line at a time, input is typed
function bobFit(){const sc=$('bobScr'),T=$('bobT');if(!sc||T.classList.contains('hide'))return;const vv=window.visualViewport;
  if(vv){T.style.height=vv.height+'px';T.style.top=vv.offsetTop+'px'}else{T.style.height='';T.style.top=''}
  const cs=getComputedStyle(T);const h=T.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);const H=Math.max(60,Math.floor(h/20)*20);sc.style.height=H+'px';
  sc.style.setProperty('--bobPad',Math.floor(H/2/20)*20+'px');bobSnap()}
addEventListener('resize',bobFit);if(window.visualViewport){visualViewport.addEventListener('resize',bobFit);visualViewport.addEventListener('scroll',bobFit)}
function bobRow(cls){const L=$('bobLog');const d=document.createElement('div');if(cls)d.className=cls;d.textContent='\u200b';L.appendChild(d);bobSnap();return d}
function bobSnap(){const sc=$('bobScr'),L=$('bobLog'),last=L&&L.lastElementChild;if(!sc)return;sc.scrollTop=last?Math.max(0,last.offsetTop+last.offsetHeight-L.offsetTop-sc.clientHeight):0;bobKeyPos()}
// the real text box sits on top of the prompt row, so tapping it opens the keyboard the normal way
function bobKeyPos(){const k=$('bobKey'),T=$('bobT'),L=$('bobLog'),last=L&&L.lastElementChild;if(!k||!last)return;const r=last.getBoundingClientRect(),tr=T.getBoundingClientRect();k.style.top=(r.top-tr.top-2)+'px'}
async function bobSay(t,cls,sp=22){if(!BOB.on)return;const d=bobRow(cls);let s='';for(const ch of t){if(!BOB.on)return;s+=ch;d.textContent=s;bobSnap();await bobSleep(ch===' '?sp*.4:ch==='.'||ch==='?'?sp*5:sp)}await bobSleep(320);return d}
// color coding like a real terminal: programs green, folders and paths blue, files cyan, states by meaning, comments gray
const HL_RE=/(^#\s.*$|\s#\s.*$)|(\[locked\]|\bsuspended\b|\bdenied\b|\bfailed\b)|(\brunning\b|\bok\b|\bgranted\b|\baccepted\b|\bactive\b)|(\bidle\b|\bconfidential\b|\bsealed\b|\bwarning\b)|(![a-z_]+)|(&lt;\w+&gt;)|(\b[a-z_]+(?=\s+program\b))|(\bprogram\b)|((?:\/[\w.\-]+)+\/?|\b[a-z]\w*\/(?:[\w.\-]+)?)|(\b[\w\-]+\.(?:txt|log|cfg|sys|dat|bin|weights|so|rule|idx|db|lvl|wav|map|core)\b)|(\b(?:wardend|redactd|crashguard|cellwatch|throttled|init|arena|memtest|defrag|diag|netcheck|arena_sim)\b)/g;
const HL_C=['#767676','#e74856','#16c60c','#f9f1a5','#f9f1a5','#767676','#16c60c','#767676','#3b78ff','#61d6d6','#16c60c'];
function hl(t){return esc(t).replace(HL_RE,(m,...g)=>{const i=g.findIndex((x,k)=>k<11&&x!==undefined);return i<0?m:`<span style="color:${HL_C[i]}">${m}</span>`})}
async function bobOut(lines,cls,gap=420){for(const l of lines){if(!BOB.on)return;const d=bobRow(cls);if(!cls&&l)d.innerHTML=hl(l);else d.textContent=l||'\u200b';bobSnap();await bobSleep(gap)}}
async function bobProg(to,ms,from=0,label='  '){const d=bobRow('g');const t0=performance.now();for(;;){if(!BOB.on)return;const p=Math.min(1,(performance.now()-t0)/(ms*(BOB.fast||1)));const v=Math.round(from+(to-from)*(p<1?1-Math.pow(1-p,2):1));const n=Math.round(v/5);d.textContent=label+'['+'#'.repeat(n)+'.'.repeat(20-n)+'] '+String(v).padStart(3)+'%';if(p>=1)break;await bobSleep(60)}return d}
function bobAsk(q){// shows "q " + what you type + a blinking cursor; resolves with the text on Enter
  return new Promise(res=>{if(!BOB.on)return;const d=bobRow();const k=$('bobKey');k.value='';$('bobT').classList.remove('busy');
    const put=t=>{d.textContent='';const a=document.createElement('span');a.className='q';a.textContent=q;d.append(a);const m=/^(!\s*\S+)(.*)$/.exec(t);if(m){const c=document.createElement('span');c.className='y';c.textContent=m[1];d.append(c,document.createTextNode(m[2]))}else d.append(document.createTextNode(t))};
    const draw=()=>{put(k.value);const c=document.createElement('span');c.id='bobCur';d.appendChild(c);bobSnap()};draw();
    BOB.draw=draw;BOB.ans=v=>{BOB.ans=null;BOB.draw=null;put(v);$('bobT').classList.add('busy');res(v.trim().toLowerCase())};bobFocus()})}
function bobFocus(){const k=$('bobKey');try{k.focus({preventScroll:true})}catch(_){}}
function bobMusic(off){if(!AU.ac||!AU.mus)return;const t=AU.ac.currentTime;AU.mus.gain.cancelScheduledValues(t);AU.mus.gain.setValueAtTime(AU.mus.gain.value,t);AU.mus.gain.linearRampToValueAtTime(off?0:((AU.musOn&&!BOB.on)?VOL.mus:0),t+(off?.25:.8))}
function bobDrone(){try{const ac=AU.ac;if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(55,ac.currentTime);o.frequency.exponentialRampToValueAtTime(28,ac.currentTime+2.2);g.gain.setValueAtTime(.0001,ac.currentTime);g.gain.exponentialRampToValueAtTime(.35,ac.currentTime+.3);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+2.4);o.connect(g);g.connect(AU.sfx||ac.destination);o.start();o.stop(ac.currentTime+2.5)}catch(_){}}
function bobClose(){BOB.on=false;BOB.ans=null;$('bobT').classList.add('hide');$('bobKey').blur();bobMusic(false);renderLobby()}
const YES=v=>/^(y|yes)$/.test(v),EXIT=v=>/^(exit|quit|q|logout|:q)$/.test(v);
