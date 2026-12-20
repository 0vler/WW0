// the lobby screen, the same for everyone
// the rules the match will use right now: the leading style + changes everyone agreed to
function qpLead(pv){let best=0,L=[];(pv||[]).forEach((c,i)=>{if(c>best){best=c;L=[i]}else if(c===best&&c>0)L.push(i)});return best?L:[0]}
function qpCurVal(k,d){d=d||qpData();if(k==='ai')return LEVELS.indexOf(d.ai);const o=Object.assign({},QP_DEF,qpPreset(qpLead(d.pv)[0]),d.ok||{});return o[k]|0}
const fmtS=t=>t>=60?`${t/60|0}:${String(t%60).padStart(2,'0')}`:`${t} s`;
function qpMine(d){const mk=NET.mode==='host'?['host']:myKeys();const me=d.pl.find(p=>mk.includes(p[0]));return me?me[2]:-1}
function qpRender(d){if(!d)return;const mk=NET.mode==='host'?['host']:myKeys();const n=d.pl.length;const nr=d.pl.filter(p=>p[3]).length;
  qpSay(n<2?`Waiting for players… <b>${n}</b>/8<br><small style="font-size:14px;color:var(--dim)">Others who press Quick play will land here.</small>`
    :d.t>=0?`Starting in <span class="tmr">${d.t}</span>`
    :`${nr}/${n} ready<br><small style="font-size:14px;color:var(--dim)">Starts when everyone is ready${d.req.length?' and the rule questions are done':''}. Anyone who does nothing for 15 s counts as ready.${d.w>=0?` At the latest in ${fmtS(d.w)}.`:''}</small>`);
  setHTML('qpPl',d.pl.map(([k,nm,sl,rd,h,idle])=>{const C=COLORS[sl]||COLORS[0];idle=idle|0;const st=rd?['#9fe08a','✓ Ready']:idle>=QP_IDLE?['#cfc58a','Away (counts as ready)']:idle>=5?['var(--dim)',`Idle · ready in ${QP_IDLE-idle} s`]:['var(--dim)','Choosing…'];
    return `<div style="color:${C.c}"><span>${esc(cleanName(nm)||C.n)}${mk.includes(k)?' (you)':''}${h?' <small style="color:var(--dim)">· hosting</small>':''}</span><small style="color:${st[0]}">${st[1]}</small></div>`}).join(''));
  // you: controls, color, profile
  const mine=qpMine(d),taken=new Map(d.pl.map(p=>[p[2],p]));
  const ctls=NET.mode==='guest'?GUEST_CTL:playerCtls().filter(c=>c!=='Custom keys'),curC=NET.mode==='guest'?GUEST_CTL[NET.ctlIdx]:((slotCfg.find(isLocalPlayer)||{}).c||'');
  const pfCur=NET.mode==='guest'?store.get('gPf',''):((slotCfg.find(isLocalPlayer)||{}).pf||'');
  setHTML('qpMe',`<h3>You</h3><div class="qpme"><span class="lab">Controls</span><div class="qpbtns">${ctls.map(c=>`<button data-qctl="${esc(c)}" class="${c===curC?'on':''}">${esc(c)}</button>`).join('')}${ctls.includes(curC)?'':`<button class="on" disabled>${esc(curC)}</button>`}</div></div>
    <div class="qpme"><span class="lab">Color</span><div class="qpcols">${COLORS.map((C,i)=>{const t=taken.get(i),me=i===mine;return `<button data-qcol="${i}" class="${me?'on':''}${t&&!me?' tk':''}" style="--cc:${C.c}" title="${C.n}${t&&!me?' (taken, tap to ask)':''}" aria-label="${C.n}">${t&&!me?'<i>?</i>':''}</button>`}).join('')}</div></div>
    ${PROFILES.length?`<div class="qpme"><span class="lab">Profile</span><select id="qpPf" aria-label="Load a profile"><option value="">${pfCur?'No profile':'Load a profile…'}</option>${PROFILES.map(p=>`<option value="${p.id}"${p.id===pfCur?' selected':''}>👤 ${esc(p.name)}</option>`).join('')}</select></div>`:''}`);
  // color questions for me
  const asks=NET.mode==='host'?(NET.asks||[]).filter(a=>a.tk==='local').map(a=>[a.id,a.from,a.to,a.who]):(NET.lastLb&&Array.isArray(NET.lastLb.ask)?NET.lastLb.ask.filter(a=>Array.isArray(a)&&mk.includes(a[3])&&COLORS[a[1]]&&COLORS[a[2]]&&!(NET.cyDone||new Set()).has(a[0])).map(a=>[a[0]|0,a[1],a[2],a[4]]):[]);
  setHTML('qpAsks',asks.map(a=>`<div class="qpreq" style="--cc:${COLORS[a[1]].c}"><span><span style="color:${COLORS[a[1]].c}">${esc(cleanName(a[3])||COLORS[a[1]].n)}</span> wants your color, <span style="color:${COLORS[a[2]].c}">${COLORS[a[2]].n}</span></span><button class="go" data-qask="${a[0]}" data-y="1" style="margin:0">Give it (take ${COLORS[a[1]].n})</button><button class="ghost" data-qask="${a[0]}" data-y="0">Keep</button></div>`).join(''));
  $('qpAsks').classList.toggle('hide',!asks.length);
  setHTML('qpVote',`<h3>Vote: game style</h3><div class="qpbtns">${QP_PRE.map((p,i)=>`<button data-qv="${i}" class="${QPV.p===i?'on':''}">${esc(p)}<b>${d.pv[i]||''}</b></button>`).join('')}</div>`);
  setHTML('qpAi',d.need?`<h3>Fill empty spots with AI (up to 4 tanks)?</h3><div class="qpbtns"><button data-qa="1" class="${QPV.a===1?'on':''}">Yes<b>${d.av[0]||''}</b></button><button data-qa="0" class="${QPV.a===0?'on':''}">No<b>${d.av[1]||''}</b></button></div>`:'');
  // the rules, as a plain list: tap one to see its choices
  const lead=qpLead(d.pv),cur=Object.assign({},QP_DEF,qpPreset(lead[0]),d.ok||{});const ask=new Map(d.req.map(r=>[r[8],r]));
  const shown=QSET.filter(([k])=>k!=='ai'||d.need);
  const val=k=>k==='ai'?Math.max(0,LEVELS.indexOf(d.ai)):cur[k]|0;
  const open=QPV.open&&shown.find(x=>x[0]===QPV.open);
  setHTML('qpRules',`<h3>Rules${lead.length>1?` <small>(a tie: ${lead.map(i=>esc(QP_PRE[i])).join(' or ')}, picked at random)</small>`:` <small>(${esc(QP_PRE[lead[0]])}${Object.keys(d.ok||{}).length?' + changes':''})</small>`}</h3>
    <div class="qprules">${shown.map(([k,lab,vals])=>`<button data-qr="${k}" class="${QPV.open===k?'on':''}${k in (d.ok||{})?' ch':''}"><small>${esc(lab)}</small><b>${esc(vals()[val(k)]||'')}</b>${ask.has(k)?'<i title="Someone asked to change this">⏳</i>':''}</button>`).join('')}</div>
    ${open?`<div class="qpopts"><span>${esc(open[1])}:</span>${open[2]().map((v,i)=>`<button data-qo="${i}" class="${i===val(open[0])?'on':''}"${i===val(open[0])?' disabled':''}>${esc(v)}</button>`).join('')}<button class="ghost" data-qo="x">Close</button></div><p class="sub" style="font-size:12px;margin:2px 0 0">Tap a choice to ask everyone. It changes unless more than half say no.</p>`:'<p class="sub" style="font-size:12px;margin:2px 0 0">Tap a rule to ask for a change.</p>'}`);
  setHTML('qpReq',d.req.length?`<h3>Rule change questions</h3>`+d.req.map(([id,by,nm,lab,val,left,a,dn])=>{const mine=mk.includes(by),ans=QPV.ans.find(x=>x[0]===id);
    return `<div class="qpreq"><span><b>${esc(cleanName(nm)||'Someone')}</b> wants <b>${esc(lab)}: ${esc(val)}</b></span>${mine?'<small style="color:var(--dim)">your request</small>':`<button class="${ans&&ans[1]===1?'go':'ghost'}" data-qy="${id}" data-y="1" style="margin:0">Accept</button><button class="${ans&&ans[1]===0?'go':'ghost'}" data-qy="${id}" data-y="0">Decline</button>`}<span class="tm">👍 ${a} · 👎 ${dn} · ${left}s</span></div>`}).join('')+'<p class="sub" style="font-size:12px;margin:0">No answer counts as yes.</p>':'');
  const rd=NET.mode==='guest'?!!NET.ready:QPV.rd;$('qpReady').textContent=rd?'Ready ✓':"I'm ready";$('qpReady').classList.toggle('go',rd);$('qpReady').classList.toggle('ghost',!rd);
  $('qpNote').textContent=NET.mode==='host'?(QP.listed===false?'Others can\'t find this lobby right now (the lobby list said no). ':'')+'You\'re hosting this lobby (you have no extra powers). Keep this tab open.':'Chat in quick play uses the quick messages only.'}
function qpSendRender(){if(NET.mode==='host')qpRender(qpData());else{NET.sendT=0;if(NET.lastLb&&NET.lastLb.qp)qpRender(NET.lastLb.qp)}}
$('qp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;initAudio();
  if(b.dataset.qv!=null){const i=+b.dataset.qv;QPV.p=QPV.p===i?-1:i;SFX.blip(1.2)}
  else if(b.dataset.qa!=null){const i=+b.dataset.qa;QPV.a=QPV.a===i?-1:i;SFX.blip(1.2)}
  else if(b.dataset.qy!=null){const id=+b.dataset.qy;QPV.ans=QPV.ans.filter(a=>a[0]!==id).concat([[id,b.dataset.y==='1'?1:0]]).slice(-6);SFX.blip(1.2)}
  else if(b.dataset.qr!=null){QPV.open=QPV.open===b.dataset.qr?null:b.dataset.qr;if(NET.mode==='guest')NET.lastLb&&NET.lastLb.qp&&qpRender(NET.lastLb.qp);else qpRender(qpData());return}
  else if(b.dataset.qo!=null){const k=QPV.open;QPV.open=null;if(b.dataset.qo!=='x'&&k){const v=+b.dataset.qo;QPV.cseq++;if(NET.mode==='host')qpRequest('host',k,v);else QPV.ask=[QPV.cseq,k,v];SFX.blip(1.3)}}
  else if(b.dataset.qctl!=null){const c=b.dataset.qctl;if(NET.mode==='guest'){const i=GUEST_CTL.indexOf(c);if(i>=0){NET.ctlIdx=i;renderGuestCtl()}}else{const i=slotCfg.findIndex(isLocalPlayer);if(i>=0&&playerCtls().includes(c)){slotCfg[i].c=c;slotCfg[i].lp=c;slotCfg[i].pad=null;saveLobby()}}SFX.blip(1.2)}
  else if(b.dataset.qcol!=null){const i=+b.dataset.qcol;if(NET.mode==='guest')guestAsk(i);else{const h=slotCfg.findIndex(isLocalPlayer);if(h>=0&&h!==i){colorAsk(h,i,slotCfg[h].name);if(slotCfg[i]&&slotCfg[i].c==='Online')notice(`Asked for ${COLORS[i].n}`,h)}}}
  else if(b.dataset.qask!=null){const id=+b.dataset.qask,y=b.dataset.y==='1';if(NET.mode==='host')askAnswer(id,y,'local');else{NET.cy=[id,y?1:0];(NET.cyDone||(NET.cyDone=new Set())).add(id)}SFX.blip(1.2)}
  else return;qpSendRender()});
$('qp').addEventListener('change',e=>{if(e.target.id!=='qpPf')return;const v=e.target.value;
  if(NET.mode==='guest'){renderGuestPf();const g=$('gPf');g.value=v;g.dispatchEvent(new Event('change'));if(v)guestAskFav()}
  else{const h=slotCfg.findIndex(isLocalPlayer);if(h>=0){if(v){pfLoad(h,v);const s2=slotCfg.find(isLocalPlayer);if(s2&&s2.name)store.set('myName',s2.name)}else{slotCfg[h].pf=null;saveLobby()}}}
  qpSendRender()});
// a profile's favorite color: ask for it right away
function guestAskFav(){const p=pfById(store.get('gPf',''));if(p&&p.col>=0&&p.col!==NET.mySlot&&NET.mySlot>=0)NET.cq=[(NET.cq?NET.cq[0]:0)+1,p.col,1]}
$('qpReady').addEventListener('click',()=>{if(NET.mode==='guest'){NET.ready=!NET.ready;NET.sendT=0;renderReady()}else QPV.rd=!QPV.rd;SFX.blip(1.2);qpSendRender()});
$('qpLeaveB').addEventListener('click',()=>{if(QP.busy)return;if(NET.mode)qpLeave();else{$('qp').classList.add('hide');$('menu').classList.remove('hide')}});
$('qpStay').addEventListener('click',()=>$('qpEsc').classList.add('hide'));$('qpQuit').addEventListener('click',qpLeave);
let playAnyway=false;// extra spawns get added far from the others
