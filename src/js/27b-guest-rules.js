// ---- join screen: guests see the host's own rules box (same tabs and layout) and can ask for changes. The host gets a pop-up to accept or decline ----
const GR_OPTS={mode:['modeIdx',()=>MODES.map(x=>x.n)],ff:['ffIdx',()=>ONOFF.map(x=>x.n)],wins:['winIdx',()=>WINS.map(String)],hp:['hpIdx',()=>HPS.map(x=>x.n)],spd:['spdIdx',()=>SPEEDS.map(x=>x.n)],aim:['aimIdx',()=>AIMS.map(x=>x.n)],bnc:['bncIdx',()=>BOUNCES.map(String)],self:['selfIdx',()=>ONOFF.map(x=>x.n)],
  ram:['ramIdx',()=>RAMS.map(x=>x.n)],wave:['waveIdx',()=>WAVES.map(x=>x.n)],gun:['gunIdx',()=>GUNS.map(x=>x.n)],rld:['rldIdx',vm=>rldN(vm||(NET.mode==='guest'?NET.hostVm:VMODE)).map(x=>x.n)],pu:['puIdx',()=>PU_RATES.map(x=>x.n)],mys:['mysIdx',()=>ONOFF2.slice()],pum:['pumIdx',()=>PUMODES.map(x=>x.n)],blast:['blastIdx',()=>BLASTS.map(x=>x.n)],chain:['chainIdx',()=>CHAINS.map(x=>x.n)],vis:['visIdx',()=>VISM.map(x=>x.n)],big:['bigIdx',()=>BIGRND.map(x=>x.n)]};
const GR_KEY=Object.fromEntries(Object.entries(GR_OPTS).map(([o,[k,L]])=>[k,[o,L]]));// rule key -> [option, labels]
const GR_NAME={modeIdx:'Mode',ffIdx:'Friendly fire',winIdx:'First to',hpIdx:'Health',spdIdx:'Speed',aimIdx:'Aiming',bncIdx:'Ricochets',selfIdx:'Self-hits',ramIdx:'Ramming',waveIdx:'Waves',gunIdx:'Gun speed',rldIdx:'Reload',puIdx:'Power ups',mysIdx:'Mystery power ups',pumIdx:'Power up spots',blastIdx:'Crate blast size',chainIdx:'Crate chain reach',visIdx:'Vision',bigIdx:'Random arena',vm:'Vehicles'};
const VM_N={tanks:'Tanks',boats:'Boats',planes:'Planes'};
const GR={E:{},rt:'m',seq:(Date.now()/1000|0)-1.7e9,/* keeps growing across reloads (the host ignores numbers it has already seen) */sent:0,built:false,lb:null};
function grLabel(k,i,vm){if(k==='vm')return VM_N[i]||'Tanks';const g=GR_KEY[k];if(!g)return '';const L=g[1](vm);const s=L[i]!=null?String(L[i]):'';if(k==='hpIdx'&&vm==='boats'&&HPS[i]&&HPS[i].v>1)return Math.ceil(HPS[i].v*1.5)+' hits';return s}
function grBuild(){const el=$('gRules');if(!el)return;
  const strip=h=>h.replace(/\sid="[^"]*"/g,'').replace(/ chg\b/g,'').replace(/<button class="rrs"[^>]*>[^<]*<\/button>/g,'');
  const tabs=strip($('rTabs').innerHTML);
  const opts=[...$('rGrid').querySelectorAll(':scope>.opt')].map(o=>{const b=o.querySelector('button[data-o]'),k=b?b.dataset.o:'';const lab=o.querySelector('label').textContent;
    if(GR_OPTS[k])return `<div class="${o.className}" data-c="${o.dataset.c}" data-go="${k}"><label>${esc(lab)}</label><button data-gd="-1" aria-label="Previous">‹</button><span></span><button data-gd="1" aria-label="Next">›</button></div>`;
    if(k==='map'||k==='pz')return `<div class="opt ro" data-c="${o.dataset.c}" data-ro="${k}"><label>${esc(lab)}</label><span></span></div>`;return ''}).join('');
  el.className='grules rulesBox';
  el.innerHTML=`<div class="grhead"><b>Game rules</b><small>Change something to ask the host for it</small></div>
    <div class="grveh"><span>Vehicles</span><button data-gv="tanks">Tanks</button><button data-gv="boats">Boats</button><button data-gv="planes">Planes</button><i class="grrnd hide">Random every round</i></div>
    <div class="rtabs">${tabs}</div><div class="rgrid">${opts}</div>
    <div class="grbar"><button class="ghost hide" data-ga="undo">Undo</button><button class="go" data-ga="send" disabled>Request change</button><span class="grst"></span></div>`;
  el.onclick=e=>{const t=e.target.closest('button');if(!t||t.disabled)return;initAudio();
    if(t.dataset.rt){GR.rt=t.dataset.rt;grRender();return}
    const H=GR.lb&&GR.lb.ri;if(!H)return;
    if(t.dataset.gd){const o=t.closest('[data-go]').dataset.go,[k,L]=GR_OPTS[o],n=L().length,cur=k in GR.E?GR.E[k]:H[k]|0,v=(cur+(+t.dataset.gd)+n)%n;if(v===(H[k]|0))delete GR.E[k];else GR.E[k]=v;SFX.blip(1.1);grRender();return}
    if(t.dataset.gv){const hv=VM_OF[GR.lb.vm]||'tanks';if(t.dataset.gv===hv)delete GR.E.vm;else GR.E.vm=t.dataset.gv;SFX.blip(1.1);grRender();return}
    if(t.dataset.ga==='undo'){GR.E={};grRender();return}
    if(t.dataset.ga==='send'&&Object.keys(GR.E).length){GR.seq=Math.max(GR.seq,NET.rq?NET.rq[0]|0:0)+1;NET.rq=[GR.seq,Object.assign({},GR.E)];GR.sent=GR.seq;GR.sentT=performance.now();SFX.blip(1.4);grRender();setTimeout(()=>{if(GR.sent===NET.rq[0]){GR.sent=0;grRender()}},26500)}};
  GR.built=true}
function grRender(lb){if(lb)GR.lb=lb;lb=GR.lb;const el=$('gRules');if(!el||!lb)return;
  if(!lb.ri||typeof lb.ri!=='object'){GR.built=false;el.className='rules';setHTML('gRules',rulesHTML(lb));return}// an older host: plain list
  if(!GR.built||!el.querySelector('.grbar')){el._h=null;grBuild()}
  const H=lb.ri,E=GR.E,hv=VM_OF[lb.vm]||'tanks',vm=E.vm||hv;
  for(const k of Object.keys(E))if(k!=='vm'&&E[k]===(H[k]|0))delete E[k];if(E.vm===hv)delete E.vm;
  el.classList.toggle('boats',vm==='boats');
  el.querySelectorAll('.rtabs button').forEach(b=>b.classList.toggle('on',b.dataset.rt===GR.rt));
  el.querySelectorAll('.rtabs button[data-rt="t"]').forEach(b=>b.textContent=vm==='boats'?'Boats & shots':'Tanks & shots');
  const teams=(('modeIdx' in E)?E.modeIdx:H.modeIdx|0)===1;
  el.querySelectorAll('.rgrid>[data-c]').forEach(o=>{let show=o.dataset.c===GR.rt;if(o.classList.contains('bo')&&vm!=='boats')show=false;if(o.dataset.go==='ff'&&!teams)show=false;o.style.display=show?'':'none';
    if(o.dataset.ro){o.querySelector('span').textContent=o.dataset.ro==='map'?String(lb.m||'Random'):lb.pz?'Anyone':'Host only';return}
    const k=GR_OPTS[o.dataset.go][0],ch=k in E,v=ch?E[k]:H[k]|0;o.querySelector('span').textContent=grLabel(k,v,vm);o.classList.toggle('req',ch);
    let w=o.querySelector('.was');if(ch){if(!w){w=document.createElement('small');w.className='was';o.appendChild(w)}w.textContent='↑ Now: '+grLabel(k,H[k]|0,hv)}else if(w)w.remove()});
  el.querySelectorAll('[data-gv]').forEach(b=>{b.classList.toggle('on',b.dataset.gv===vm);b.classList.toggle('req',!!E.vm&&b.dataset.gv===E.vm);b.classList.toggle('hide',Array.isArray(lb.mx))});
  el.querySelector('.grrnd').classList.toggle('hide',!Array.isArray(lb.mx));
  const n=Object.keys(E).length,waiting=GR.sent&&performance.now()-GR.sentT<26000;
  const send=el.querySelector('[data-ga=send]');send.disabled=!n||waiting;send.textContent=waiting?'Waiting for the host…':n>1?`Request ${n} changes`:'Request change';
  el.querySelector('[data-ga=undo]').classList.toggle('hide',!n||waiting);
  el.querySelector('.grst').textContent=n&&!waiting?'':'';}
// guest: the host answered (lb.rqa: [key, seq, 1 accepted / 0 declined])
function grAnswer(lb){if(!Array.isArray(lb.rqa)||!GR.sent)return;const mk=myKeys();for(const a of lb.rqa){if(!Array.isArray(a)||!mk.includes(a[0])||(a[1]|0)!==GR.sent)continue;
  GR.sent=0;if(a[2]===1){GR.E={};showNotice('The host accepted your change')}else showNotice('The host kept the rules as they are');SFX.blip(a[2]===1?1.5:.7);grRender();return}}
// host: a request arrived
const RQ_SECS=20;
function hostReq(k,rq){if(!Array.isArray(rq)||typeof rq[1]!=='object'||!rq[1])return;const ch={};
  for(const [key,v] of Object.entries(rq[1])){if(key==='vm'){if(VM_N[v])ch.vm=v;continue}const g=GR_KEY[key];if(!g)continue;const n=g[1]().length,i=v|0;if(i>=0&&i<n)ch[key]=i}
  if(!Object.keys(ch).length)return;NET.rqs=(NET.rqs||[]).filter(r=>r.k!==k);NET.rqs.push({k,seq:rq[0]|0,ch,nm:gName(k)});SFX.blip(1.3);reqShow()}
function reqAnswer(ok){const r=(NET.rqs||[]).shift();clearTimeout(NET.rqT);if(!r){reqShow();return}
  if(ok){const R=rulesNow();if(r.ch.vm&&r.ch.vm!==VMODE&&state==='menu'){if(vmRandom())setVMix([]);setVMode(r.ch.vm)}const R2=Object.assign(rulesNow(),Object.fromEntries(Object.entries(r.ch).filter(([k])=>k!=='vm')));rulesSet(R2);notice(`Rules changed for ${r.nm}`)}
  NET.rqa=(NET.rqa||[]).concat([[r.k,r.seq,ok?1:0]]).slice(-10);hostSend(performance.now(),true);reqShow()}
function reqShow(){let el=$('reqPop');const r=(NET.rqs||[])[0];if(!r){if(el)el.classList.add('hide');return}
  if(!el){el=document.createElement('div');el.id='reqPop';document.body.appendChild(el);el.addEventListener('click',e=>{const b=e.target.closest('[data-rq]');if(b)reqAnswer(b.dataset.rq==='y')})}
  const cur=Object.assign(rulesNow(),{vm:VMODE}),vmTo=r.ch.vm||VMODE;
  el.innerHTML=`<b>${esc(r.nm)} asks to change</b><ul>${Object.entries(r.ch).map(([k,v])=>`<li><span>${esc(GR_NAME[k]||k)}</span> ${esc(grLabel(k,cur[k],VMODE))} → <b>${esc(grLabel(k,v,vmTo))}</b></li>`).join('')}</ul><div><button class="go" data-rq="y">Accept</button><button class="ghost" data-rq="n">Decline</button></div><i class="tbar" style="animation-duration:${RQ_SECS}s"></i>`;
  el.classList.remove('hide');clearTimeout(NET.rqT);NET.rqT=setTimeout(()=>reqAnswer(false),RQ_SECS*1000)}
// ---- Quick play: the same rules box (only the rules quick play lets you change). A request goes to a vote: it passes unless more than half say no ----
const QG_OPTS=['mode','wins','vis','hp','spd','aim','bnc','pu','mys'];
const QG={E:{},rt:'m',built:false,cur:null,d:null};
function qgBuild(el){const strip=h=>h.replace(/\sid="[^"]*"/g,'').replace(/ chg\b/g,'').replace(/<button class="rrs"[^>]*>[^<]*<\/button>/g,'');
  const opts=[...$('rGrid').querySelectorAll(':scope>.opt')].map(o=>{const b=o.querySelector('button[data-o]'),k=b?b.dataset.o:'';if(!QG_OPTS.includes(k))return '';
    return `<div class="opt" data-c="${o.dataset.c}" data-go="${k}"><label>${esc(o.querySelector('label').textContent)}</label><button data-gd="-1" aria-label="Previous">‹</button><span></span><button data-gd="1" aria-label="Next">›</button></div>`}).join('')+
    `<div class="opt" data-c="m" data-go="ai"><label>AI level</label><button data-gd="-1" aria-label="Previous">‹</button><span></span><button data-gd="1" aria-label="Next">›</button></div>`;
  el.className='qpbox grules rulesBox';
  el.innerHTML=`<div class="grhead"><b>Game rules</b><small class="qgsub"></small></div>
    <div class="rtabs">${strip($('rTabs').innerHTML)}</div><div class="rgrid">${opts}</div>
    <div class="grbar"><button class="ghost hide" data-ga="undo">Undo</button><button class="go" data-ga="send" disabled>Ask everyone</button><span class="grst"></span></div>`;
  el.querySelectorAll('.rtabs button').forEach(b=>{if(!el.querySelector(`.rgrid>[data-c="${b.dataset.rt}"]`))b.remove()});
  el.onclick=e=>{const t=e.target.closest('button');if(!t||t.disabled)return;e.stopPropagation();initAudio();const H=QG.cur;
    if(t.dataset.rt){QG.rt=t.dataset.rt;qgRender();return}if(!H)return;
    if(t.dataset.gd){const o=t.closest('[data-go]').dataset.go,k=o==='ai'?'ai':GR_OPTS[o][0],n=o==='ai'?LEVELS.length:GR_OPTS[o][1]().length,cur=k in QG.E?QG.E[k]:H[k]|0,v=(cur+(+t.dataset.gd)+n)%n;
      if(v===(H[k]|0))delete QG.E[k];else QG.E[k]=v;SFX.blip(1.1);qgRender();return}
    if(t.dataset.ga==='undo'){QG.E={};qgRender();return}
    if(t.dataset.ga==='send'&&Object.keys(QG.E).length){QPV.cseq=Math.max(QPV.cseq+1,(Date.now()/1000|0)-1.7e9);const ch=Object.assign({},QG.E);
      if(NET.mode==='host')qpRequest('host','*',ch);else QPV.ask=[QPV.cseq,'*',ch];QG.sentT=performance.now();SFX.blip(1.4);qpSendRender()}};
  QG.built=true}
/* cur: the rules as they are now (lobby preset + passed changes), d: the lobby data from the host */
function qgRender(cur,d){if(cur)QG.cur=cur;if(d)QG.d=d;cur=QG.cur;d=QG.d;const el=$('qpRules');if(!el||!cur||!d)return;
  if(!QG.built||!el.querySelector('.grbar'))qgBuild(el);const E=QG.E;
  for(const k of Object.keys(E))if(E[k]===(cur[k]|0))delete E[k];
  if(!d.need)delete E.ai;
  el.querySelectorAll('.rtabs button').forEach(b=>b.classList.toggle('on',b.dataset.rt===QG.rt));
  const teams=(('modeIdx' in E)?E.modeIdx:cur.modeIdx|0)===1;
  el.querySelectorAll('.rgrid>[data-c]').forEach(o=>{const g=o.dataset.go,k=g==='ai'?'ai':GR_OPTS[g][0];let show=o.dataset.c===QG.rt;if(g==='ai'&&!d.need)show=false;o.style.display=show?'':'none';
    const ch=k in E,v=ch?E[k]:cur[k]|0,lab=x=>k==='ai'?LEVELS[x]||'':grLabel(k,x,'tanks');o.querySelector('span').textContent=lab(v);o.classList.toggle('req',ch);
    let w=o.querySelector('.was');if(ch){if(!w){w=document.createElement('small');w.className='was';o.appendChild(w)}w.textContent='↑ Now: '+lab(cur[k]|0)}else if(w)w.remove()});
  const mk=NET.mode==='host'?['host']:myKeys(),mine=(d.req||[]).some(r=>mk.includes(r[1]));
  const n=Object.keys(E).length,lead=qpLead(d.pv);
  el.querySelector('.qgsub').textContent=(lead.length>1?'A tie: '+lead.map(i=>QP_PRE[i]).join(' or ')+', picked at random':QP_PRE[lead[0]]+(Object.keys(d.ok||{}).length?' + changes':''))+(mine?'':' · change something to ask everyone');
  const send=el.querySelector('[data-ga=send]');send.disabled=!n||mine;send.textContent=mine?'Waiting for votes…':n>1?`Ask everyone (${n} changes)`:'Ask everyone';
  el.querySelector('[data-ga=undo]').classList.toggle('hide',!n||mine);
  el.querySelector('.grst').textContent=n&&!mine?'Passes unless more than half say no':''}
