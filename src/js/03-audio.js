// ================= audio =================
const AU={ac:null,sfxOn:store.get('sfx',true),musOn:store.get('mus',true),buf:{}};
const SAMPLES=['body','tink1','tink2','tink3','clack','metal','boom','rumble','deep','drum','slam','click','lock','tick','ratchet','latch','gobig','spawnw','sting','stinglong','fireworks','slambig','shutter','whoosh','impact','wood','thud','crash','woodslide','winS','winL','crown','clap','popper','splash','drip','bubble','bubble2','drumbig'];
const MUSVOL_=.55,SFXVOL_=.9;let VOLM=clamp(+(localStorage.getItem('ww0.musV')??1)||0,0,1),VOLS=clamp(+(localStorage.getItem('ww0.sfxV')??1)||0,0,1);
const VOL={get mus(){return MUSVOL_*VOLM},get sfx(){return SFXVOL_*VOLS}};
function initAudio(){
  if(AU.ac){if(AU.ac.state!=='running'&&AU.ac.state!=='closed')AU.ac.resume().catch(()=>{});if(AU.ac.state!=='closed')return;AU.ac=null}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  const ac=AU.ac=new AC();
  AU.master=ac.createGain();AU.master.gain.value=.85;
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.2;
  AU.master.connect(comp);comp.connect(ac.destination);
  AU.sfx=ac.createGain();AU.sfx.gain.value=AU.sfxOn?VOL.sfx:0;AU.sfx.connect(AU.master);
  AU.mus=ac.createGain();AU.mus.gain.value=(AU.musOn&&!BOB.on)?VOL.mus:0;AU.mus.connect(AU.master);
  const len=ac.sampleRate;const nb=ac.createBuffer(1,len,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.noise=nb;
  const mkIR=(sec,pow)=>{const ir=ac.createBuffer(2,ac.sampleRate*sec,ac.sampleRate);for(let ch=0;ch<2;ch++){const x=ir.getChannelData(ch);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,pow)}return ir};
  AU.room=ac.createConvolver();AU.room.buffer=mkIR(.9,4);const rg=ac.createGain();rg.gain.value=.35;AU.room.connect(rg);rg.connect(AU.sfx);
  AU.verb=ac.createConvolver();AU.verb.buffer=mkIR(2.6,3);const vg=ac.createGain();vg.gain.value=.45;AU.verb.connect(vg);vg.connect(AU.mus);
  AU.dly=ac.createDelay(1);AU.dly.delayTime.value=60/104*.75;const fb=ac.createGain();fb.gain.value=.3;const lp=ac.createBiquadFilter();lp.frequency.value=2400;
  AU.dly.connect(lp);lp.connect(fb);fb.connect(AU.dly);const dg=ac.createGain();dg.gain.value=.35;lp.connect(dg);dg.connect(AU.mus);
  AU.duck=ac.createGain();AU.duck.connect(AU.mus);
  AU.trk=ac.createBiquadFilter();AU.trk.type='lowpass';AU.trk.frequency.value=1500;AU.trk.Q.value=.7;const tg=ac.createGain();tg.gain.value=1;AU.trk.connect(tg);tg.connect(AU.sfx);
  AU.drive=ac.createWaveShaper();const cur=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cur[i]=Math.tanh(x*3.2)}AU.drive.curve=cur;AU.drive.connect(AU.sfx);
  const en=ac.createBufferSource();en.buffer=AU.noise;en.loop=true;const ef=ac.createBiquadFilter();ef.type='lowpass';ef.frequency.value=140;ef.Q.value=3;
  const eo=ac.createOscillator();eo.type='sawtooth';eo.frequency.value=38;const eof=ac.createBiquadFilter();eof.type='lowpass';eof.frequency.value=120;
  AU.eng=ac.createGain();AU.eng.gain.value=0;en.connect(ef);ef.connect(AU.eng);eo.connect(eof);const eog=ac.createGain();eog.gain.value=.35;eof.connect(eog);eog.connect(AU.eng);AU.eng.connect(AU.sfx);en.start();eo.start();AU.engOsc=eo;AU.engF=ef;
  SAMPLES.forEach(n=>fetch('sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((res,rej)=>ac.decodeAudioData(b,res,rej))).then(b=>{AU.buf[n]=b}).catch(()=>{}));
  startMusic();
}
function out(x,wet=0){const ac=AU.ac;let node=AU.sfx;if(x!=null&&ac.createStereoPanner){node=ac.createStereoPanner();node.pan.value=clamp((x/W)*2-1,-1,1)*.55;node.connect(AU.sfx);if(wet){const g=ac.createGain();g.gain.value=wet;node.connect(g);g.connect(AU.room)}}return node}
function env(g,t,a,peak,dec){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+dec)}
function noise(t,dur,type,f0,f1,peak,dest,q=1){const ac=AU.ac;const s=ac.createBufferSource();s.buffer=AU.noise;s.playbackRate.value=rnd(.9,1.1);const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=ac.createGain();env(g,t,.002,peak,dur);s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
function tone(t,type,f0,f1,dur,peak,dest,a=.003){const ac=AU.ac;const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=ac.createGain();env(g,t,a,peak,dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+a+dur+.05)}
function samp(n,t,dest,rate=1,gain=1,off=0,dur){const b=AU.buf[n];if(!b)return false;const s=AU.ac.createBufferSource();s.buffer=b;s.playbackRate.value=rate;const g=AU.ac.createGain();g.gain.value=gain;s.connect(g);g.connect(dest);if(dur){g.gain.setValueAtTime(gain,t+dur*.7);g.gain.linearRampToValueAtTime(0,t+dur)}s.start(t,off);if(dur)s.stop(t+dur+.02);return true}
const SFX={
  // plane wing guns: a short dry rattle; throttled so several planes firing at once don't pile up
  mg(x){if(!AU.ac)return;const t=AU.ac.currentTime;if(t-(AU.mgT||0)<.035)return;AU.mgT=t;const o=out(x,.3);if(!samp('click',t,o,rnd(1.7,2.1),.32))tone(t,'square',900,500,.025,.05,o);noise(t,.04,'bandpass',2400,1200,.22,o,1.2);tone(t,'sine',160,70,.05,.25,o)},
  tick2(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.2);if(!samp(pick(['tink1','tink2','tink3']),t,o,rnd(1.5,1.9),.35))tone(t,'triangle',1500,900,.04,.08,o)},
  shot(x,kind){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.6),p=rnd(.93,1.07)*(kind==='big'||kind==='boom'?.72:kind==='rapid'?1.12:1);
    if(kind==='big'||kind==='boom')samp('deep',t,o,1.3,.7);
    noise(t,.09,'highpass',3000,900,.5,AU.drive);
    noise(t,.35,'lowpass',2600*p,160,.5,o,.8);
    tone(t,'sine',120*p,42,.22,.85,o);
    samp('body',t,o,rnd(.7,.8),.9);
    samp('clack',t+rnd(.16,.2),out(x),rnd(.95,1.1),.35)},
  bounce(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.5);if(!samp(pick(['tink1','tink2','tink3']),t,o,rnd(.95,1.35),.8))tone(t,'triangle',1100,700,.07,.16,o);noise(t,.05,'bandpass',5000,3000,.12,o,3)},
  hit(x,big){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.8);
    samp('metal',t,o,rnd(1,1.2),big?1:.8,0,.9);samp('body',t,o,rnd(.55,.65),1);
    tone(t,'sine',90,40,.25,.9,o);noise(t,.15,'bandpass',3200,1200,.45,AU.drive,2);
    if(big)samp('deep',t,o,1,.9)},
  boom(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,1);
    if(!samp('boom',t,o,rnd(.9,1.05),1.1))tone(t,'sine',95,28,.7,.9,o);
    samp('rumble',t+.02,o,1,.9);samp('metal',t+.04,o,.6,.5,0,1.2);
    noise(t,1.3,'lowpass',3200,90,.8,o,.7);noise(t,.12,'highpass',2500,800,.5,AU.drive);
    for(let i=0;i<6;i++)noise(t+.15+Math.random()*.6,.05,'bandpass',rnd(1500,4000),900,.18,o,4)},
  blast(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,1);
    if(!samp('boom',t,o,rnd(.72,.82),1.2))tone(t,'sine',80,24,.9,1,o);samp('slambig',t,o,rnd(.7,.8),.9);samp('deep',t,o,.85,1);samp('rumble',t+.03,o,.8,1);samp('crash',t+.01,o,.55,.8);
    tone(t,'sine',62,22,1.1,1,o);noise(t,1.6,'lowpass',2400,70,.9,o,.6);noise(t,.15,'highpass',2200,700,.6,AU.drive);
    for(let i=0;i<8;i++)noise(t+.2+Math.random()*.9,.05,'bandpass',rnd(1200,3500),800,.16,o,4)},
  crate(x,wood,brk){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,brk?.8:.55);
    if(wood){samp('wood',t,o,rnd(.7,.9),1);samp('thud',t,o,rnd(1.1,1.3),.5);if(brk){samp('crash',t,o,rnd(.9,1.05),.9);samp('woodslide',t+.02,o,rnd(1.2,1.5),.6);noise(t,.35,'bandpass',2200,900,.3,o,1.5)}}
    else{samp('thud',t,o,rnd(1.05,1.2),.75);noise(t,.08,'lowpass',900,300,.35,o,1);if(brk){samp('crash',t,o,rnd(.85,.95),.6);samp('woodslide',t+.02,o,rnd(1.6,1.9),.35);noise(t,.5,'lowpass',1300,140,.4,o,.8)}}},
  pick(x,h=1){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.4);samp('lock',t,o,1.25*h,.7);[660,880,1320].forEach((f,i)=>tone(t+i*.06,'triangle',f*h,f*h,.14,.1,o))},
  puSpawn(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.6);samp('spawnw',t,o,1.6,.25);tone(t,'sine',880,1320,.25,.06,o)},
  shield(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.7);samp('metal',t,o,1.6,.7,0,.6);tone(t,'triangle',1500,700,.3,.14,o);noise(t,.25,'bandpass',4000,1500,.2,o,3)},
  pop(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.5);samp('tink3',t,o,1.6,.7);noise(t,.07,'highpass',2500,1500,.3,o)},
  fizz(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x);samp('body',t,o,1.2,.5);noise(t,.15,'bandpass',2000,600,.25,o,1.5)},
  blip(h=1){if(!AU.ac)return;const t=AU.ac.currentTime;if(t-(SFX.lastBlip||0)<.04)return;SFX.lastBlip=t;if(!samp('click',t,AU.sfx,h,.7))tone(t,'sine',660*h,660*h,.08,.18,AU.sfx)},
  tick(n){if(!AU.ac)return;const t=AU.ac.currentTime,h=[1,1.12,1.26][3-n]||1;samp('tick',t,AU.sfx,h,1.2);samp('latch',t+.01,AU.sfx,.8*h,.6);tone(t,'triangle',440*h,440*h,.16,.13,AU.sfx);tone(t,'sine',220*h,220*h,.2,.12,AU.sfx)},
  go(){if(!AU.ac)return;const t=AU.ac.currentTime;if(!samp('gobig',t,AU.sfx,1.05,.9))samp('drum',t,AU.sfx,1,.8);tone(t,'triangle',659,659,.35,.12,AU.sfx);tone(t,'triangle',988,988,.4,.08,AU.sfx)},
  spawn(x,i){if(!AU.ac)return;const t=AU.ac.currentTime+i*.09,o=out(x,.4);samp('spawnw',t,o,rnd(.95,1.1),.45);samp('lock',t+.42,o,rnd(.9,1.05),.6);noise(t+.42,.1,'lowpass',900,200,.25,o)},
  roundWin(){if(!AU.ac)return;const t=AU.ac.currentTime;samp('drumbig',t,AU.sfx,1,.45);samp('winS',t+.04,AU.sfx,1,.6);SFX.crown(.08)},
  champ(v){if(!AU.ac)return;if(!v)return SFX.matchWin();const t=AU.ac.currentTime,R=Math.random,S=(n,d,r=1,g=.5)=>samp(n,t+d,AU.sfx,r,Math.min(1.6,g*1.8)),sh=(d,f0,f1,du,g)=>tone(t+d,'sine',f0,f1,du,g*1.8,AU.sfx);
    /* the music steps back for a few seconds so the champion sounds come through */
    const mg=AU.mus.gain,mv=(AU.musOn&&!BOB.on)?VOL.mus:0;mg.cancelScheduledValues(t);mg.setValueAtTime(mg.value,t);mg.linearRampToValueAtTime(mv*.3,t+.12);mg.setValueAtTime(mv*.3,t+2.6);mg.linearRampToValueAtTime(mv,t+3.6);
    samp('winL',t+.05,AU.sfx,1,.38);SFX.crown({E:1,F:.95,H:.75,L:.55}[v]??.1,1);
    if(v==='A'){S('drumbig',0,.85,.4);S('whoosh',.6,1.25,.25);S('whoosh',.7,1.1,.2);S('slam',.7,1,.5);S('sting',.75,1,.3);[1.35,3.75].forEach(d=>{S('whoosh',d-.1,1.9,.1);[2637,3136,3520,4186].forEach((f,i)=>sh(d+i*.07,f,f,.55,.025))})}
    else if(v==='C'){S('drumbig',0,.85,.4);S('rumble',0,.6,.3);S('rumble',1.6,.55,.22);S('slam',.7,1,.5);S('sting',.75,.9,.25);for(let i=0;i<26;i++)S(i%3?'wood':'tick',.2+R()*3.8,2+R()*1.2,.04+R()*.07)}
    else if(v==='D'){S('drumbig',0,.85,.4);for(let i=0;i<5;i++)S('whoosh',.05+i*.07,.95+i*.15,.26-i*.03);S('lock',.5,.9,.55);S('woodslide',.45,1.6,.2);S('slam',.7,1,.45);S('stinglong',.75,1,.25)}
    else if(v==='E'){S('shutter',.3,.7,.5);S('latch',.35,.7,.9);S('metal',.36,.6,.3);S('shutter',.4,.65,.45);S('latch',.45,.65,.9);S('metal',.46,.55,.3);S('deep',.4,.8,.4);tone(t+.38,'sawtooth',55,55,1.6,.02*1.8,AU.sfx,.2);S('clack',1.1,.6,.8);S('latch',1.1,.55,.7);S('drumbig',1.15,.85,.45);S('slam',1.15,1,.5);S('stinglong',1.2,1,.25)}
    else if(v==='F'){for(let i=0;i<5;i++)S('whoosh',i*.09,1.7+R()*.3,.18);for(let i=0;i<12;i++)S(['tink1','tink2','tink3'][i%3],.12+i*.08+R()*.05,1.1+R()*.5,.2);S('whoosh',.82,2,.2);S('whoosh',.95,2,.2);S('lock',1.02,1.1,.6);S('clack',1.02,1.3,.35);S('lock',1.15,1.2,.6);S('clack',1.15,1.4,.35);S('drumbig',1.1,.85,.4);S('slam',1.1,1,.45)}
    else if(v==='H'){S('rumble',0,.9,.6);S('rumble',.3,.75,.5);S('ratchet',.1,.6,.35);S('ratchet',.4,.55,.35);S('ratchet',.7,.5,.25);S('woodslide',.2,.6,.3);S('thud',.35,.7,.4);S('whoosh',.45,.7,.5);S('drumbig',.7,.85,.45);S('slam',.7,1,.4);S('lock',.8,.9,.45);S('sting',.85,1,.25)}
    else if(v==='K'){for(let i=0;i<4;i++)S('whoosh',.3+i*.03,1.5+i*.1,.18);for(let i=0;i<4;i++)S('clack',.78+i*.025,1.05+i*.05,.45);S('lock',.8,1,.55);S('latch',.82,1.2,.4);S('drumbig',.55,.85,.4);sh(.6,1200,2400,.6,.03);S('stinglong',.85,1.05,.25)}
    else if(v==='L'){S('whoosh',.1,1.7,.4);S('whoosh',.16,1.3,.3);S('slambig',.4,1,.85);S('impact',.4,.8,.65);S('boom',.4,.7,.5);S('crash',.41,.8,.35);S('drumbig',.4,.75,.5);S('thud',.4,.6,.5);S('rumble',.45,.8,.45);S('rumble',1.1,.6,.3);for(let i=0;i<12;i++)S(i%2?'wood':'tick',.42+R()*.6,2.2+R()*.6,.06+R()*.05)}},
  matchWin(){if(!AU.ac)return;const t=AU.ac.currentTime;samp('slam',t,AU.sfx,1,.6);samp('drumbig',t,AU.sfx,.85,.4);samp('winL',t+.05,AU.sfx,1,.62);SFX.crown(.08,1);samp('popper',t+.55,AU.sfx,1,.5);samp('fireworks',t+.8,AU.sfx,1,.38);samp('clap',t+1,AU.sfx,1,.32)},
  // the crown dropping onto the winner: a quick swish in, a metal clink as it lands, then a sparkle
  crown(d=0,big){if(!AU.ac)return;const t=AU.ac.currentTime+d;samp('whoosh',t,AU.sfx,1.5,.16);const L=t+.42;
    samp('tink2',L,AU.sfx,big?1.25:1.45,.5);samp('tink1',L+.012,AU.sfx,big?1.6:1.9,.3);samp('crown',L+.02,AU.sfx,1,big?.55:.45);
    [2093,2637,3136].forEach((f,i)=>tone(L+.03+i*.05,'sine',f,f,.5,.035,AU.sfx))},
  draw(){if(!AU.ac)return;const t=AU.ac.currentTime;samp('deep',t,AU.sfx,.8,.7);tone(t,'triangle',330,220,.6,.12,AU.sfx)},
  over(){if(!AU.ac)return;const t=AU.ac.currentTime;samp('slambig',t,AU.sfx,1,.45);SFX.crown(.15,1)},
  feed(){if(!AU.ac)return;const t=AU.ac.currentTime+.18;samp('shutter',t,AU.sfx,.9,.6);samp('impact',t,AU.sfx,1.3,.25)},
  tread(x,sp){if(!AU.ac||!AU.buf.ratchet)return;const t=AU.ac.currentTime;const p=AU.ac.createStereoPanner?AU.ac.createStereoPanner():null;const g=AU.ac.createGain();g.gain.value=.05+.09*sp;if(p){p.pan.value=clamp((x/W)*2-1,-1,1)*.5;g.connect(p);p.connect(AU.trk)}else g.connect(AU.trk);samp('ratchet',t,g,rnd(.6,.8),1,rnd(0,.28),.06)},
  // ---- boats (CC0 recordings: splash, drip, bubbles) ----
  slap(x,sp){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.35);samp('splash',t,o,rnd(1.35,1.75),.05+.1*sp,0,.35)},// hull slapping the water while cruising
  bump(x,k){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.8);samp('wood',t,o,rnd(.55,.7),.5+.4*k);samp('thud',t,o,rnd(.8,.95),.5*k);samp('splash',t+.02,o,rnd(.85,1.05),.4+.4*k)},// bouncing off a wall or rock
  ram(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,1);samp('impact',t,o,.8,.8);samp('wood',t,o,rnd(.5,.6),.9);samp('crash',t+.01,o,rnd(.8,.9),.45);samp('splash',t+.03,o,.8,.8)},
  sink(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.9);samp('splash',t+.05,o,.6,1);samp('splash',t+.25,o,.75,.6);[.9,1.5,2.1,2.8,3.4].forEach((d,i)=>samp(i%2?'bubble2':'bubble',t+d,o,rnd(.55,.8),.35-i*.05))},
  mine(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.32);samp('latch',t,o,rnd(.8,.88),.55);samp('click',t+.07,o,rnd(1.15,1.25),.35);samp('thud',t,o,1.5,.25)},// a mine set down: a soft metal clunk and a click
  plop(x){if(!AU.ac)return;const t=AU.ac.currentTime,o=out(x,.4);samp('drip',t,o,rnd(.75,.95),.35)},// a shell that runs out drops into the water
  join(){if(!AU.ac)return;const t=AU.ac.currentTime;samp('lock',t,AU.sfx,1,.8);tone(t,'triangle',660,660,.1,.12,AU.sfx);tone(t+.08,'triangle',990,990,.15,.12,AU.sfx)},
  round(){if(!AU.ac)return;const t=AU.ac.currentTime;samp('whoosh',t,AU.sfx,.8,.5);samp('lock',t+.12,AU.sfx,.9,.8)},
  win(){if(!AU.ac)return;const t=AU.ac.currentTime;samp('slam',t,AU.sfx,1,.9);[523,659,784,1047].forEach((f,i)=>tone(t+.1+i*.11,'triangle',f,f,.4,.12,AU.sfx))}
};
// ---- generative music: a groove that rearranges itself every 8 bars ----
const MUS={bpm:104,step:0,next:0,mode:'menu',timer:null,sec:null,secN:0,motif:null,shift:0};
const PENT=[0,3,5,7,10];const MINOR=[0,2,3,5,7,8,10];
const PROGS=[[0,5,3,6],[0,3,4,0],[0,6,5,4],[5,6,0,0],[0,4,5,3],[3,4,5,5],[0,0,5,6]];
const KICKS=[[0,8],[0,6,8],[0,8,10],[0,3,8,11],[0,6,10,13],[0,7,8]];
const SNARES=[[4,12],[4,12,15],[4,11,12],[4,12,14]];
const BASSES=[[[0,0,3],[3,0,1],[6,0,2],[8,0,3],[11,12,1],[14,0,2]],[[0,0,2],[2,0,1],[4,12,1],[6,0,2],[8,0,2],[10,7,1],[12,0,2],[14,12,1]],[[0,0,5],[6,0,2],[8,0,3],[11,0,1],[12,-2,3]],[[0,0,1],[2,0,1],[3,0,1],[6,12,1],[8,0,1],[10,0,1],[11,0,1],[14,7,1]]];
// three battle tracks and a menu track share one engine; each has its own tempo, scale, drums, bass and lead
const TRACKS={
  drive:{bpm:104,swing:.12,root:45,scale:MINOR,kicks:KICKS,snares:SNARES,basses:BASSES,lead:'square',pent:PENT,hat:1},
  blitz:{bpm:128,swing:0,root:43,scale:[0,1,3,5,7,8,10],kicks:[[0,4,8,12],[0,4,8,12,14],[0,4,7,8,12]],snares:[[4,12],[4,12,13],[4,10,12]],
    basses:[[[0,0,1],[2,0,1],[3,12,1],[4,0,1],[6,0,1],[7,12,1],[8,0,1],[10,0,1],[11,12,1],[12,0,1],[14,3,1],[15,12,1]],[[0,0,1],[1,0,1],[2,12,1],[4,0,1],[5,0,1],[6,12,1],[8,0,1],[9,0,1],[10,12,1],[12,1,2],[14,0,2]]],lead:'sawtooth',pent:[0,1,5,7,8],hat:1.2},
  siege:{bpm:86,swing:.08,root:41,scale:[0,2,3,5,7,8,11],kicks:[[0,10],[0,7,10],[0,3,10]],snares:[[8],[8,15],[8,14]],
    basses:[[[0,0,6],[7,0,2],[10,-1,6]],[[0,0,4],[6,0,2],[8,-2,4],[14,0,2]]],lead:'triangle',pent:[0,3,5,7,11],hat:.7,toms:true},
  clash:{bpm:150,swing:0,root:40,scale:[0,1,3,5,7,8,10],kicks:[[0,4,8,12],[0,3,6,8,12,14],[0,4,8,10,12,14]],snares:[[4,12],[4,12,15],[4,7,12,15]],
    basses:[[[0,0,1],[1,0,1],[2,12,1],[3,0,1],[4,0,1],[5,0,1],[6,1,1],[7,0,1],[8,0,1],[9,0,1],[10,12,1],[11,0,1],[12,3,1],[13,0,1],[14,1,1],[15,0,1]],[[0,0,2],[2,0,1],[3,0,1],[4,12,1],[6,0,2],[8,1,2],[10,0,1],[11,0,1],[12,12,1],[14,7,2]]],lead:'sawtooth',pent:[0,1,5,7,10],hat:1.5,toms:true},
  boss:{bpm:138,swing:0,root:38,scale:[0,1,3,5,6,8,10],kicks:[[0,3,6,8,11,14],[0,2,3,8,10,11],[0,6,8,14]],snares:[[8],[8,15],[8,13]],
    basses:[[[0,0,1],[1,0,1],[2,0,1],[3,1,1],[4,0,1],[5,0,1],[6,0,1],[7,-2,1],[8,0,1],[9,0,1],[10,0,1],[11,1,1],[12,0,1],[13,0,1],[14,6,1],[15,1,1]],[[0,0,3],[3,1,1],[4,0,2],[6,0,2],[8,-2,3],[11,1,1],[12,0,2],[14,6,2]]],lead:'sawtooth',pent:[0,1,3,6,8],hat:.8,toms:true},
  menu:{bpm:92,swing:.1,root:48,scale:[0,2,4,5,7,9,11],kicks:KICKS,snares:SNARES,basses:BASSES,lead:'triangle',pent:[0,2,4,7,9],hat:.6},
  // ---- boats: same engine, but a rolling sea feel: heavy lilt (swing), squeezebox lead, a big floor drum and waves washing under it all ----
  tide:{bpm:112,swing:.3,root:50,scale:[0,2,3,5,7,9,10],kicks:[[0,6],[0,6,10],[0,3,6]],snares:[[4,12],[12],[4,12,14]],
    basses:[[[0,0,3],[6,7,2],[8,0,3],[14,7,2]],[[0,0,2],[3,0,1],[6,12,2],[8,0,2],[11,0,1],[14,7,2]]],lead:'acc',pent:[0,2,5,7,9],hat:.5,wash:1},
  squall:{bpm:132,swing:.22,root:45,scale:[0,2,3,5,7,8,11],kicks:[[0,6,8],[0,6,8,14],[0,3,6,8]],snares:[[4,12],[4,12,15],[4,10,12]],
    basses:[[[0,0,2],[2,0,1],[3,7,1],[6,0,2],[8,0,2],[10,0,1],[11,7,1],[14,12,2]],[[0,0,1],[2,7,1],[4,0,1],[6,12,1],[8,0,1],[10,7,1],[12,0,1],[14,11,1]]],lead:'acc',pent:[0,3,5,7,11],hat:.9,toms:true,wash:.8},
  reef:{bpm:96,swing:.26,root:47,scale:[0,2,3,5,7,8,10],kicks:[[0,10],[0,7,10],[0,6,10]],snares:[[8],[8,14],[8,15]],
    basses:[[[0,0,5],[6,0,2],[8,-2,4],[14,0,2]],[[0,0,3],[3,7,3],[8,0,3],[11,5,3]]],lead:'triangle',pent:[0,3,5,7,10],hat:.6,toms:true,wash:1.2},
  storm:{bpm:148,swing:.12,root:43,scale:[0,1,3,5,7,8,10],kicks:[[0,4,8,12],[0,3,6,8,12,14],[0,6,8,14]],snares:[[4,12],[4,12,15],[4,7,12,15]],
    basses:[[[0,0,1],[1,0,1],[2,12,1],[3,0,1],[4,0,1],[5,0,1],[6,1,1],[7,0,1],[8,0,1],[9,0,1],[10,12,1],[11,0,1],[12,3,1],[13,0,1],[14,1,1],[15,0,1]]],lead:'acc',pent:[0,1,5,7,10],hat:1.3,toms:true,wash:1.5},
  harbor:{bpm:84,swing:.28,root:50,scale:[0,2,4,5,7,9,10],kicks:[[0,8]],snares:[[12]],basses:BASSES,lead:'acc',pent:[0,2,4,7,9],hat:.35,wash:1.3}};
// which music set plays: the menu follows the mode you picked (a guest follows the host's), a match follows the match
function musVM(){const v=MUS.mode==='menu'?(NET.mode==='guest'?(NET.hostVm||'tanks'):VMODE):cfg&&cfg.vm;return v==='boats'?'boats':'tanks'}/* planes use the tank music until they get their own */
const BATTLES={tanks:['drive','blitz','siege'],boats:['tide','squall','reef']};
function musRefresh(){if(MUS.mode!=='menu')return;const want=musVM()==='boats'?'harbor':'menu';if(MUS.tn!==want){MUS.mode='';setMusicMode('menu')}}
// a new round: if the vehicle changed (Random mode), the battle music changes with it
function musGame(){if(MUS.mode==='game'&&MUS.gvm&&MUS.gvm!==musVM())MUS.mode='';setMusicMode('game')}
let lastBattle='drive';
const mtof=m=>440*Math.pow(2,(m-69)/12);
const ac=()=>AU.ac;
function newMotif(){const rhythms=[[0,3,6,8,10],[0,2,4,7,10,12],[0,4,6,7,12],[0,3,4,8,11,14],[2,4,6,10,12]];const r=pick(rhythms);let d=Math.floor(Math.random()*3)+2;const a=r.map(s=>{d=clamp(d+pick([-2,-1,-1,1,1,2,0]),0,9);return {s,d,len:pick([1,2,2,3])}});const r2=pick(rhythms);const b=r2.map((s,i)=>({s,d:clamp(a[i%a.length].d+pick([-1,0,1,2]),0,9),len:pick([1,2,3])}));return [a,b]}
function newSection(){
  MUS.secN++;
  let kind;
  if(MUS.mode==='menu')kind=pick(['calm','calm','arp']);
  else if(MUS.mode==='tense')kind=pick(['groove','lead','lead','groove','lead']);// close rounds: no quiet parts
  else kind=MUS.secN===1?'intro':pick(['groove','lead','groove','break','lead','lead']);
  if(MUS.secN%4===0)MUS.shift=pick([0,0,3,-2,5]);
  if(!MUS.motif||Math.random()<.4)MUS.motif=newMotif();
  const T=MUS.T||TRACKS.drive;MUS.sec={kind,prog:pick(PROGS),kick:pick(T.kicks),snare:pick(T.snares),bass:pick(T.basses),hat16:Math.random()<.45,arp:Array.from({length:16},()=>Math.random()<.5?Math.floor(Math.random()*5):-1),bars:0,fill:Math.random()<.6};
}
function startMusic(){setTrack(MUS.mode==='menu'?(musVM()==='boats'?'harbor':'menu'):BATTLES[musVM()].includes(lastBattle)?lastBattle:BATTLES[musVM()][0]);MUS.secN=0;newSection();MUS.next=AU.ac.currentTime+.1;MUS.step=0;clearInterval(MUS.timer);MUS.timer=setInterval(schedMusic,40)}
function setTrack(name){const T=TRACKS[name]||TRACKS.drive;MUS.T=T;MUS.tn=TRACKS[name]?name:'drive';MUS.bpm=T.bpm;if(AU.dly)AU.dly.delayTime.setTargetAtTime(60/T.bpm*.75,AU.ac.currentTime,.05)}
function setMusicMode(m){if(MUS.mode===m)return;MUS.mode=m;MUS.gvm=musVM();
  const pickTrack=()=>{const B=musVM()==='boats';if(m==='menu')return B?'harbor':'menu';if(tanks.some(t=>t.bob))return 'boss';if(m==='tense')return B?'storm':'clash';const opts=BATTLES[B?'boats':'tanks'].filter(x=>x!==lastBattle);lastBattle=pick(opts);return lastBattle};
  if(!AU.ac){MUS.T=TRACKS[pickTrack()];return}
  // fade out, switch, fade back in on a fresh bar
  const a=AU.ac,now=a.currentTime;const tr=pickTrack();clearTimeout(MUS.swT);
  AU.mus.gain.cancelScheduledValues(now);AU.mus.gain.setValueAtTime(AU.mus.gain.value,now);AU.mus.gain.linearRampToValueAtTime(0,now+.35);
  MUS.swT=setTimeout(()=>{setTrack(tr);MUS.secN=0;newSection();MUS.step=0;MUS.next=a.currentTime+.05;const t=a.currentTime;AU.mus.gain.cancelScheduledValues(t);AU.mus.gain.setValueAtTime(0,t);AU.mus.gain.linearRampToValueAtTime((AU.musOn&&!BOB.on)?VOL.mus:0,t+.6)},420)}
// close round (2 tanks left out of more, or someone one win from the match): switch to the intense track
function matchPoint(){return !!cfg&&cfg.wins>1&&scores.some(v=>v>=cfg.wins-1)}
function musicCheck(){if(!cfg||!tanks.length)return;const al=tanks.filter(t=>t.alive);
  const close=(tanks.length>2&&al.length<=2&&al.length>0&&(!cfg.teams||new Set(al.map(t=>t.team)).size>1));
  if(close&&MUS.mode!=='tense'&&!tanks.some(t=>t.bob))setMusicMode('tense')}
function schedMusic(){const a=AU.ac;if(!a||a.state!=='running')return;const sd=60/MUS.bpm/4;if(MUS.next<a.currentTime-.5)MUS.next=a.currentTime+.05;// woke up late (sound was blocked or the tab slept): carry on from now
  while(MUS.next<a.currentTime+.25){playStep(MUS.step,MUS.next,sd);MUS.next+=sd;MUS.step++}}
function degNote(deg,oct){const T=MUS.T||TRACKS.drive;const k=((deg%7)+7)%7;return T.root+MUS.shift+T.scale[k]+12*(oct+Math.floor(deg/7))}
function chord(deg){return [0,2,4].map(i=>degNote(deg+i,1))}
function playStep(s,t,sd){
  const st=s%16;
  if(st===0&&s>0){MUS.sec.bars++;if(MUS.sec.bars>=8)newSection()}
  const S=MUS.sec,bar=Math.floor(s/16),deg=S.prog[bar%4],K=S.kind,full=K==='groove'||K==='lead';
  const T=MUS.T||TRACKS.drive;if(st%2===1)t+=sd*T.swing;// swing
  const lastBar=S.bars===7;
  if(T.wash&&st===0&&bar%2===0)washAt(t,sd*32,T.wash*(K==='calm'||K==='intro'?1.2:1));
  const kickOn=(full||(K==='intro'&&S.bars>=4))&&S.kick.includes(st)&&!(lastBar&&st>=12&&S.fill);
  if(kickOn){AU.duck.gain.setValueAtTime(.45,t);AU.duck.gain.linearRampToValueAtTime(1,t+sd*2.5);
    tone(t,'sine',150,44,.3,.9,AU.mus);noise(t,.02,'highpass',3000,2000,.25,AU.mus)}
  if(full&&S.snare.includes(st)){noise(t,.2,'bandpass',1900,1200,.42,AU.mus,.7);tone(t,'triangle',190,150,.1,.25,AU.mus);const g=ac().createGain();g.gain.value=.25;noise(t,.2,'bandpass',1900,1200,.4,g,.7);g.connect(AU.verb)}
  if(T.toms&&full&&(st===13||st===14||(st===6&&bar%2===1))){tone(t,'sine',st===14?82:st===13?110:130,50,.35,.55,AU.mus);noise(t,.06,'lowpass',700,200,.2,AU.mus)}
  if(full&&lastBar&&S.fill&&st>=12){noise(t,.12,'bandpass',st%2?2400:1500,900,.3,AU.mus,.8);tone(t,'sine',260-st*8,120,.12,.3,AU.mus)}
  if((full||K==='intro'||K==='break')&&(S.hat16||st%2===0)){const open=st%8===6&&!S.hat16;const accent=st%4===2;noise(t,open?.16:.035,'highpass',open?7000:8500,6000,(accent?.09:.045)*(K==='break'?.6:1)*T.hat,AU.mus)}
  // pad
  if(st===0&&(K!=='intro'||S.bars%2===0)){
    const len=sd*16*(K==='intro'?2:1);
    chord(deg).forEach(m=>{[-7,7].forEach(det=>{const o=ac().createOscillator();o.type=K==='calm'||K==='arp'?'triangle':'sawtooth';o.frequency.value=mtof(m);o.detune.value=det;const f=ac().createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(K==='break'?1600:1100,t+len*.6);f.frequency.linearRampToValueAtTime(600,t+len);const g=ac().createGain();const pk=o.type==='sawtooth'?.018:.04;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(pk,t+.5);g.gain.setValueAtTime(pk,t+len-.3);g.gain.linearRampToValueAtTime(0.0001,t+len+.4);o.connect(f);f.connect(g);g.connect(AU.duck);g.connect(AU.verb);o.start(t);o.stop(t+len+.5)})});
  }
  // bass
  if(full||K==='break'||K==='calm'){
    const ev=(full?S.bass:[[0,0,6],[8,0,6]]).find(e=>e[0]===st);
    if(ev){const soft=!full;const m=degNote(deg,0)-12+ev[1];const L=ev[2]*sd;const o=ac().createOscillator();o.type='sawtooth';o.frequency.value=mtof(m);const o2=ac().createOscillator();o2.type='square';o2.frequency.value=mtof(m-12);const f=ac().createBiquadFilter();f.type='lowpass';f.Q.value=6;f.frequency.setValueAtTime(soft?600:1500,t);f.frequency.exponentialRampToValueAtTime(200,t+L);const g=ac().createGain();const pk=soft?.1:.2;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(pk,t+.006);g.gain.setValueAtTime(pk,t+L*.8);g.gain.linearRampToValueAtTime(0.0001,t+L+.05);const g2=ac().createGain();g2.gain.value=.4;o.connect(f);o2.connect(g2);g2.connect(f);f.connect(g);g.connect(AU.duck);o.start(t);o2.start(t);o.stop(t+L+.1);o2.stop(t+L+.1)}
  }
  // lead motif: phrase A on even bars, answer B on the next pair
  if(K==='lead'&&bar%2===0){const mot=MUS.motif[Math.floor(bar/2)%2];const ev=mot.find(e=>e.s===st);
    if(ev){const m=T.root+MUS.shift+24+T.pent[ev.d%5]+12*Math.floor(ev.d/5);const L=ev.len*sd*1.6;const acc=T.lead==='acc';const o=ac().createOscillator();o.type=acc?'square':T.lead;o.frequency.value=mtof(m);const o2=ac().createOscillator();o2.type=acc?'square':'triangle';o2.frequency.value=mtof(acc?m:m+12);if(acc)o2.detune.value=16;/* squeezebox: two reeds slightly out of tune */const lfo=ac().createOscillator();lfo.frequency.value=5.5;const lg=ac().createGain();lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(8,t+L);lfo.connect(lg);lg.connect(o.detune);lg.connect(o2.detune);const f=ac().createBiquadFilter();f.frequency.value=acc?1700:2400;const g=ac().createGain();g.gain.setValueAtTime(0.0001,t);const lv=T.lead==='sawtooth'?.032:T.lead==='triangle'?.08:acc?.034:.05;g.gain.linearRampToValueAtTime(lv,t+.01);g.gain.setValueAtTime(lv*.9,t+L);g.gain.linearRampToValueAtTime(0.0001,t+L+.12);const g2=ac().createGain();g2.gain.value=.5;o.connect(f);o2.connect(g2);g2.connect(f);f.connect(g);g.connect(AU.mus);g.connect(AU.dly);[o,o2,lfo].forEach(x=>{x.start(t);x.stop(t+L+.2)})}
  }
  // plucked arp
  if((K==='arp'||K==='break'||(K==='calm'&&st%4===0)||(K==='groove'&&S.bars>=4))&&S.arp[st]>=0){const ch=chord(deg);const pool=[ch[0],ch[1],ch[2],ch[0]+12,ch[1]+12];const m=pool[S.arp[st]]+12;const o=ac().createOscillator();o.type='triangle';o.frequency.value=mtof(m);const g=ac().createGain();env(g,t,.003,K==='groove'?.035:.06,.3);o.connect(g);g.connect(AU.mus);g.connect(AU.dly);o.start(t);o.stop(t+.4)}
}
// a wave washing in and out under the music (filtered noise that swells and fades)
function washAt(t,dur,k){const a=ac();if(!AU.noise)return;const s=a.createBufferSource();s.buffer=AU.noise;s.loop=true;s.playbackRate.value=rnd(.5,.7);const f=a.createBiquadFilter();f.type='bandpass';f.Q.value=.7;
  f.frequency.setValueAtTime(280,t);f.frequency.exponentialRampToValueAtTime(950,t+dur*.4);f.frequency.exponentialRampToValueAtTime(300,t+dur);const g=a.createGain();const pk=.05*k;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+dur*.38);g.gain.exponentialRampToValueAtTime(pk*.35,t+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(AU.mus);g.connect(AU.verb);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
function setMus(on){AU.musOn=on;store.set('mus',on);if(AU.mus)AU.mus.gain.setTargetAtTime(on?VOL.mus:0,AU.ac.currentTime,.2);$('bMus').classList.toggle('muted',!on)}
function setSfx(on){AU.sfxOn=on;store.set('sfx',on);if(AU.sfx)AU.sfx.gain.setTargetAtTime(on?VOL.sfx:0,AU.ac.currentTime,.05);$('bSfx').classList.toggle('muted',!on)}

