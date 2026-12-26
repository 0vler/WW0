// ================= flow =================
function hud(){
  $('hud').classList.toggle('many',tanks.length>4);
  const many=tanks.length>4;
  const mpOn=t=>!!cfg&&cfg.wins>1&&(scores[t.slot]|0)>=cfg.wins-1&&!['over'].includes(state);
  /* phones with many players: dead players fold into one row of small skulls in their colors */
  const fold=many&&document.body.classList.contains('tl'),dead=fold?tanks.filter(t=>!t.alive):[];
  $('hud').innerHTML=(fold?tanks.filter(t=>t.alive):tanks).map(t=>`<div class="chip ${t.alive?'':'dead'}${mpOn(t)?' mp':''}" data-s="${t.slot}" style="color:${t.col.c}${cfg&&cfg.teams&&TEAM_C[t.team]?`;--tm:${TEAM_C[t.team].c}`:''}">${t.alive?'':`<span class="dsk">${SKULL}</span>`}${['roundEnd','matchEnd','rwait','over'].includes(state)&&RR.k&&((RR.k[0]===2&&RR.k[1]===t.slot)||(RR.k[0]===1&&cfg&&cfg.teams&&RR.k[1]===t.team))?crown(t.col.c,'pop'):''}<span>${SYM_ON?SYMS[t.slot]+' ':''}${esc(pname(t.slot))}${t.bob?'':t.bot||t.isBot?` <small>${esc(t.label)}</small>`:t.ctrl==='Online'||t.desc&&/^Online/.test(t.desc)?` <small>🌐${esc((t.gctl||String(t.desc||'').replace(/^Online( · )?/,''))?' '+(t.gctl||String(t.desc||'').replace(/^Online( · )?/,'')):'')}</small>`:''}</span>${many?`<b class="sc">${scores[t.slot]|0}</b>`:''}<span class="pips">${Array.from({length:cfg.wins},(_,i)=>`<i class="${i<(scores[t.slot]|0)?'on':''}"></i>`).join('')}</span></div>`).join('');
  {const live=tanks.filter(t=>t.alive);let txt='';if(tanks.length>2&&INGAME.concat(['paused','net']).includes(state)){if(cfg&&cfg.teams){const a=live.filter(t=>t.team===0).length,b=live.filter(t=>t.team===1).length;txt=`<span style="color:${TEAM_C[0].c}">${a}</span> v <span style="color:${TEAM_C[1].c}">${b}</span> left`}else txt=`${live.length} left`}
   if(dead.length)$('hud').insertAdjacentHTML('beforeend',`<div class="chip deadrow">${dead.map(t=>`<span class="dk" style="color:${t.col.c}" title="${esc(pname(t.slot))}">${SKULL}<b>${scores[t.slot]|0}</b></span>`).join('')}</div>`);
   if(txt&&!fold)$('hud').insertAdjacentHTML('beforeend',`<div class="chip left">${txt}</div>`)}
  rndTag()
}
/* round number and what you play to, small at the top (in the HUD strip on phones) */
function rndTag(){let el=$('rndTag');if(!el){el=document.createElement('div');el.id='rndTag';document.body.appendChild(el)}
  const r=NET.mode==='guest'?(NET.prev&&NET.prev.r|0):round,on=!!cfg&&r>0&&INGAME.concat(['paused','net']).includes(state)&&!(NET.mode==='guest'&&state==='menu');
  const h=on?`Round ${r} <i>·</i> first to ${cfg.wins}`:'';if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}el.classList.toggle('hide',!on);
  if(on&&!document.body.classList.contains('hudb'))$('hud').insertAdjacentHTML('afterbegin',`<div class="chip rnd">R${r} · to ${cfg.wins}</div>`)}
function blindRoster(){const me=NET.mode==='guest'?NET.mySlot:(tanks.find(t=>t.human&&t.ctrl!=='Online')||{}).slot;
  const L=tanks.filter(t=>t.slot!==me).map(t=>`<span class="rb" style="border-color:${t.col.c};color:${t.col.l}">${esc(pname(t.slot))} <i>${esc(badgeOf(t))}</i></span>`).join('');return L?`<div class="roster">${L}</div>`:''}
let bannerT=null;
// Dark/Blind: who is playing, under the countdown. Stays put through the 3-2-1 (and a resume), fades out at Go
function rosterShow(html){let el=$('roster');if(!el){el=document.createElement('div');el.id='roster';el.className='off';$('banner').after(el)}if(html){if(el.dataset.h!==html){el.innerHTML=html;el.dataset.h=html}el.classList.remove('off')}else el.classList.add('off')}
function banner(html,ms){const b=$('banner');b.innerHTML=html;b.classList.remove('off');clearTimeout(bannerT);if(ms)bannerT=setTimeout(()=>b.classList.add('off'),ms)}
const cspan=slot=>{const t=tanks.find(x=>x.slot===slot);const c=t?t.col:COLORS[slot];return c?`<span style="color:${c.c}">${esc(pname(slot))}</span>`:''};
const CROWN_SVG='<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M3 20 1 6l8 6 7-10 7 10 8-6-2 14z" fill="currentColor" stroke="rgba(0,0,0,.35)" stroke-width="1.2" stroke-linejoin="round"/><rect x="3" y="20" width="26" height="3.2" rx="1.2" fill="currentColor"/><circle cx="16" cy="13" r="2.1" fill="#fff" opacity=".85"/></svg>';
const crown=(c,cls='')=>`<span class="crown ${cls}" style="--cc:${c}">${CROWN_SVG}</span>`;
const colOf=slot=>{const t=tanks.find(x=>x.slot===slot);return (t?t.col:COLORS[slot]||COLORS[0]).c};
// announcements go to the screen and, when hosting, to everyone online
function announce(k,a,b){NET.bn=[++NET.bnSeq,k,a,b];showAnnounce(k,a,b)}
function showAnnounce(k,a,b){
  if(k==='round'){banner(`Round ${a|0}<small>${esc(typeof b==='string'?b.slice(0,34):'')}</small>`,950);SFX.round()}
  else if(k==='cd'){banner(`<span class="cdn">${a|0}</span>`,760);rosterShow(cfg&&cfg.blind?blindRoster():'');SFX.tick(a|0)}
  else if(k==='go'){banner('<span class="cdn cdgo">Go!</span>',650);rosterShow('');SFX.go()}
  else if(k==='rwin'){banner(`${crown(colOf(a|0),'pop')}${cspan(a|0)} takes round ${b|0}`,2200);SFX.roundWin()}
  else if(k==='mwin'){SFX.champ(showChamp([2,a|0,0],b))}
  else if(k==='draw'){banner('Draw',2000);SFX.draw()}
  else if(k==='twin'){banner(`${TEAM_C[a|0]?crown(TEAM_C[a|0].c,'pop'):''}${tspan(a|0)} takes round ${b|0}`,2200);SFX.roundWin()}
  else if(k==='tmwin'){SFX.champ(showChamp([1,a|0,0],b))}
}
let styleLock={},MST={};const RR={k:[0,0,0],auto:0};
const rTitle=k=>Array.isArray(k)?(k[0]===1?`${tspan(k[1]|0)} takes round ${k[2]|0}`:k[0]===2?`${cspan(k[1]|0)} takes round ${k[2]|0}`:`Round ${k[2]|0}: draw`):'Round over';
/* who won, in a card beside the stats: k = [1 team | 2 player | 0 draw, who, round] */
function winInfo(k){if(!Array.isArray(k))return null;if(k[0]===2){const s=k[1]|0,t=tanks.find(x=>x.slot===s),c=(t?t.col:COLORS[s]||COLORS[0]).c;return {c,n:pname(s)}}
  if(k[0]===1&&TEAM_C[k[1]|0])return {c:TEAM_C[k[1]|0].c,n:TEAM_C[k[1]|0].n+' team'};return null}
function winCard(el,k,champ){const w=winInfo(k);if(!el)return;el.className='wincard'+(champ?' champ':'')+(w?'':' draw');
  if(!w){el.style.removeProperty('--wc');el.innerHTML=`<div class="wcn">Draw</div><div class="wcs">Nobody scores</div>`;return}
  el.style.setProperty('--wc',w.c);el.innerHTML=`<span class="wcc">${CROWN_SVG}</span><div><div class="wcn">${esc(w.n)}</div><div class="wcs">${champ?'Wins the match':'Takes round '+(k[2]|0)}</div></div>`;
  el.style.animation='none';void el.offsetWidth;el.style.animation=''}
/* the match is won: the whole screen celebrates with one of 8 animations, picked at random (the host picks, so everyone online sees the same one) */
const CHV=['A','C','D','E','F','H','K','L'];let chvLast=-1;
function champPick(){let i;do{i=Math.random()*CHV.length|0}while(i===chvLast&&CHV.length>1);chvLast=i;return i+1}
const CHAMP_TANK='<svg class="tk" viewBox="0 0 120 86"><rect x="6" y="10" width="112" height="76" rx="10" fill="rgba(0,0,0,.35)"/><rect x="4" y="2" width="112" height="18" rx="8" fill="#2b2f26"/><rect x="4" y="60" width="112" height="18" rx="8" fill="#2b2f26"/><g fill="rgba(255,255,255,.09)"><rect x="8" y="4" width="5" height="14" rx="1"/><rect x="8" y="62" width="5" height="14" rx="1"/><rect x="18" y="4" width="5" height="14" rx="1"/><rect x="18" y="62" width="5" height="14" rx="1"/><rect x="28" y="4" width="5" height="14" rx="1"/><rect x="28" y="62" width="5" height="14" rx="1"/><rect x="38" y="4" width="5" height="14" rx="1"/><rect x="38" y="62" width="5" height="14" rx="1"/><rect x="48" y="4" width="5" height="14" rx="1"/><rect x="48" y="62" width="5" height="14" rx="1"/><rect x="58" y="4" width="5" height="14" rx="1"/><rect x="58" y="62" width="5" height="14" rx="1"/><rect x="68" y="4" width="5" height="14" rx="1"/><rect x="68" y="62" width="5" height="14" rx="1"/><rect x="78" y="4" width="5" height="14" rx="1"/><rect x="78" y="62" width="5" height="14" rx="1"/><rect x="88" y="4" width="5" height="14" rx="1"/><rect x="88" y="62" width="5" height="14" rx="1"/><rect x="98" y="4" width="5" height="14" rx="1"/><rect x="98" y="62" width="5" height="14" rx="1"/><rect x="108" y="4" width="5" height="14" rx="1"/><rect x="108" y="62" width="5" height="14" rx="1"/></g><rect x="12" y="14" width="96" height="52" rx="8" fill="var(--wc)"/><rect x="12" y="14" width="96" height="52" rx="8" fill="url(#chTkG)"/><circle cx="58" cy="40" r="18" fill="var(--wc)" stroke="rgba(0,0,0,.35)" stroke-width="3"/><rect x="70" y="35" width="48" height="10" rx="3" fill="var(--wc)" stroke="rgba(0,0,0,.35)" stroke-width="3"/><defs><linearGradient id="chTkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs></svg>';
function champRico(W,H,m){const R=Math.random,out=[],cols=['','g','','g',''],E=W+H;
  for(let n=0;n<5;n++){let x=n%2?W+60:-60,y=H*.12+R()*H*.76,a=(n%2?Math.PI:0)+(R()*.9-.45)+(R()<.5?.35:-.35),vx=Math.cos(a),vy=Math.sin(a),pts=[[x,y]],len=0,b=0;
    x+=vx*60;y+=vy*60;len+=60;pts.push([x,y]);
    while(len<E*2.2&&b<7){const tx=vx>0?(W-x)/vx:vx<0?-x/vx:1e9,ty=vy>0?(H-y)/vy:vy<0?-y/vy:1e9,t=Math.max(0,Math.min(tx,ty));x+=vx*t;y+=vy*t;len+=t;pts.push([x,y]);if(tx<ty)vx=-vx;else vy=-vy;b++}
    x+=vx*240;y+=vy*240;len+=240;pts.push([x,y]);// the last leg runs well off screen, so no ends are left at the edges
    out.push(`<path class="t ${cols[n]}" style="--len:${Math.round(len)}px;--du:${(1.1+R()*.4).toFixed(2)}s;--de:${(n*.09).toFixed(2)}s" d="M${pts.map(p=>p.map(v=>Math.round(v)).join(' ')).join('L')}"/>`)}
  const L=Math.round(Math.max(m.u*9,30)),D=Math.round(Math.max(m.u*30,110));
  [[m.x0-m.px,m.y0-m.py,1,.82],[m.x1+m.px,m.y1+m.py,-1,.95]].forEach(([cx,cy,d,de])=>{const sx=cx-d*D,sy=cy+d*(L+D),p1=[cx,cy+d*L].map(Math.round),p3=[cx+d*L,cy].map(Math.round),dl=D*Math.SQRT2,len=dl+2*L,du=.42,v=len/du;cx=Math.round(cx);cy=Math.round(cy);
    out.push(`<path class="cb" style="--bl:${2*L}px;--bd:${(2*L/v).toFixed(3)}s;--bde:${(de+dl/v).toFixed(3)}s" d="M${p1}L${cx},${cy}L${p3}"/><path class="cs" style="--len:${Math.round(len)+90}px;--du:${du}s;--de:${de}s" d="M${Math.round(sx)},${Math.round(sy)}L${p1}L${cx},${cy}L${p3}"/>`)});
  return `<svg class="tr" viewBox="0 0 ${W} ${H}">${out.join('')}</svg>`}
function champFx(v,W,H,m){const R=Math.random,u=m.u,px=n=>n.toFixed(1)+'px';
  if(v==='A')return `<i class="ln l1"></i><i class="ln l2"></i>`;
  if(v==='C')return `<div class="glow"></div>`+Array.from({length:40},()=>`<i class="em" style="--m:${[100,100,70,45][R()*4|0]}%;left:${(R()*100).toFixed(1)}%;--dx:${Math.round(R()*100-50)}px;animation-duration:${(3+R()*3).toFixed(2)}s;animation-delay:${(R()*4).toFixed(2)}s"></i>`).join('');
  if(v==='D')return [5,1,2,3,4].map(i=>`<i class="bar b${i}"></i>`).join('')+`<div class="band"></div>`;
  if(v==='E')return `<div class="black"></div><div class="spot s1"></div><div class="spot s2"></div><div class="spot s3"></div><div class="floor"></div>`+Array.from({length:18},()=>`<i class="dust" style="left:${(30+R()*40).toFixed(1)}%;top:${(20+R()*50).toFixed(1)}%;animation-delay:${(1.2+R()*3).toFixed(2)}s"></i>`).join('');
  if(v==='F')return champRico(W,H,m);
  if(v==='H')return `<div class="lane"><i class="trk a"></i><i class="trk b"></i>${CHAMP_TANK}</div><i class="hl h1"></i><i class="hl h2"></i>`;
  if(v==='K')return `<div class="wash"></div><div class="br"><i></i><i></i><i></i><i></i></div>`;
  if(v==='L'){const J=[.3,.8,.1,.6,.95,.45,.2,.7,.05,.55,.85,.35,.15];
    return [-34,-20,-7,7,20,34].map((x,i)=>`<i class="sl" style="margin-left:${px(x*u)};animation-delay:${(.18+(i%3)*.02).toFixed(2)}s"></i>`).join('')
    +Array.from({length:26},(_,i)=>{const q=J[i%13],sd=i%2?1:-1,r=Math.floor(i/2)/12,f=.2+r*.8,s=(14+q*12+(1-r)*6)*u;return `<i class="pf" style="--s:${px(s)};--x:${px(sd*(f*80+q*6)*u)};--y:${px(-(q*q)*22*u-(1-f)*6*u)};--t:${(1.3+r*.9+q*.4).toFixed(2)}s"></i>`}).join('')
    +Array.from({length:9},(_,i)=>{const q=J[(i*5)%13],sd=i%2?1:-1,s=(12+q*10)*u;return `<i class="hz" style="--s:${px(s)};margin-left:${px(sd*(8+i*7)*u-s/2)};--dx:${px(sd*(6+q*10)*u)};--t:${(4+q*3).toFixed(1)}s"></i>`}).join('')
    +Array.from({length:28},()=>{const sd=R()<.5?1:-1;return `<i class="ch" style="--w:${(2+R()*3.5).toFixed(1)}px;margin-left:${px(sd*(3+R()*24)*u)};--x:${px(sd*(18+R()*55)*u)};--y:${px(-(2+R()*16)*u)};--t:${(.55+R()*.35).toFixed(2)}s;--to:${(1+R()*1.4).toFixed(2)}s;margin-top:${px((R()*3-1.5)*u)};--dl:${(.4+R()*.06).toFixed(2)}s"></i>`}).join('')}
  return ''}
function showChamp(k,vi){const w=winInfo(k),el=$('champ');if(!w||!el)return;el.style.setProperty('--wc',w.c);
  const v=CHV[(vi|0)-1]||CHV[champPick()-1];
  const rows=tanks.slice().sort((a,b)=>(scores[b.slot]|0)-(scores[a.slot]|0));
  const sc=cfg&&cfg.teams?'':rows.map(t=>`<span style="color:${t.col.c}">${esc(pname(t.slot))} ${scores[t.slot]|0}</span>`).join('');
  el.className='cv'+v;
  el.innerHTML=`<div class="cfx"></div><div class="chk">CHAMPION</div><span class="chc">${CROWN_SVG}</span><div class="chn" data-t="${esc(w.n)}">${esc(w.n)}</div><div class="chw">wins the match</div>${sc?`<div class="chs">${sc}</div>`:''}`;
  $('banner').classList.add('off');
  /* measure where the name and the title block sit (layout only, so the slam animations don't change it) */
  const W=el.clientWidth||innerWidth,H=el.clientHeight||innerHeight,q=c=>el.querySelector(c),n=q('.chn'),kk=q('.chk'),ww=q('.chw'),cr=q('.chc');
  const bw=Math.max(n.offsetWidth-24,kk.offsetWidth,ww.offsetWidth,cr.offsetWidth),y0=kk.offsetTop,y1=ww.offsetTop+ww.offsetHeight,u=Math.min(H,W*.6)/100;
  const m={u,y0,y1,x0:(W-bw)/2,x1:(W+bw)/2,px:Math.max(u*9,26),py:Math.max(u*4,14)},th=Math.min(H*.78,W*.62),st=el.style;
  [['--u',u],['--W',W],['--H',H],['--ny',n.offsetTop+n.offsetHeight/2],['--nh',n.offsetHeight],['--y0',y0],['--y1',y1],['--th',th],['--lw',W*1.4],['--bx',m.x0-m.px],['--by',y0-m.py],['--bw',bw+m.px*2],['--bh',y1-y0+m.py*2]].forEach(([a,b])=>st.setProperty(a,b.toFixed(1)+'px'));
  q('.cfx').innerHTML=champFx(v,W,H,m);
  if(v==='L')setTimeout(()=>{if(['matchEnd','e','net'].includes(state))addShake(.35)},400);
  return v}
/* Settings > Champion screens: play all 8 one after another (tap for the next one) */
let CHPV=false;
function champPreview(){CHPV=true;const set=$('settings');set.classList.add('hide');let i=0;const S=slotCfg.findIndex(c=>c&&c.c!=='Off'),sl=S<0?0:S;
  const next=()=>{i++;if(i>CHV.length){done();return}hideChamp();SFX.champ(showChamp([2,sl,0],i));const el=$('champ');const t=document.createElement('div');t.className='chpv';t.textContent=`${i} of ${CHV.length} · tap for the next one`;el.appendChild(t)};
  const tap=e=>{e.preventDefault();e.stopPropagation();next()},key=e=>{e.preventDefault();e.stopPropagation();if(e.key==='Escape')done();else if(e.key==='Enter'||e.key===' ')next()};/* every other key is swallowed too, so P can't unpause the game behind the preview */
  const eat=e=>{e.preventDefault();e.stopPropagation()};
  const done=()=>{CHPV=false;removeEventListener('pointerdown',tap,true);removeEventListener('keydown',key,true);setTimeout(()=>removeEventListener('click',eat,true),350);hideChamp();set.classList.remove('hide')};
  setTimeout(()=>{addEventListener('pointerdown',tap,true);addEventListener('keydown',key,true);addEventListener('click',eat,true)},50);next()}
function hideChamp(){const el=$('champ');if(el){el.className='hide';el.innerHTML=''}}
// after each round: a stats table, then the host (or anyone on this device) presses Continue
const pct=(h,n)=>n?Math.round(h/n*100)+'%':'–';
function rRows(){return tanks.slice().sort((a,b)=>(scores[b.slot]|0)-(scores[a.slot]|0)||b.st.kills-a.st.kills).map(t=>[t.slot,t.st.kills,t.st.shots,t.st.hits,t.st.best,t.st.rico,t.alive?1:0,scores[t.slot]|0,t.st.taken|0])}
function mRows(){return tanks.slice().sort((a,b)=>(scores[b.slot]|0)-(scores[a.slot]|0)).map(t=>{const m=MST[t.slot]||{};return [t.slot,m.kills|0,m.shots|0,m.hits|0,m.best|0,m.rico|0,1,scores[t.slot]|0,m.taken|0,m.deaths|0]})}
function statTable(rows,match){const R=Array.isArray(rows)?rows.filter(r=>Array.isArray(r)&&COLORS[r[0]]):[];
  /* the best of each column gets a yellow outline */const acc=r=>(r[2]|0)>=2?Math.round((r[3]|0)/(r[2]|0)*1000):0;const best={1:Math.max(0,...R.map(r=>r[1]|0)),2:Math.max(0,...R.map(acc)),4:Math.max(0,...R.map(r=>r[4]|0)),5:Math.max(0,...R.map(r=>r[5]|0))};
  return `<tr><th>${match?'Match stats':'Player'}</th><th>Wins</th><th>Kills</th><th>Accuracy</th><th>Longest kill</th><th>Ricochet kills</th></tr>`+R.map(r=>{const C=COLORS[r[0]];
    const B=(i,v,h)=>v>0&&v===best[i]?`<span class="bp">${h}</span>`:h;
    return `<tr class="${r[6]?'':'dead'}"><td style="color:${C.c}">${esc(pname(r[0]))}${!match&&r[6]?' <small>survived</small>':''}</td><td>${r[7]|0}</td><td>${B(1,r[1]|0,r[1]|0)}</td><td>${B(2,acc(r),`${pct(r[3]|0,r[2]|0)} <small>${r[3]|0}/${r[2]|0}</small>`)}</td><td>${B(4,r[4]|0,r[4]?(r[4]|0)+' m':'–')}</td><td>${B(5,r[5]|0,r[5]|0)}</td></tr>`}).join('')}
const rHead=k=>Array.isArray(k)&&k[2]?`Round ${k[2]|0}`:'Round over';
function showRoundStats(){state='rwait';$('rrT').innerHTML=rHead(RR.k)+rrPips(rRows(),cfg.wins);winCard($('rrWin'),RR.k);$('rrTab').innerHTML=statTable(rRows());
  const anyHuman=tanks.some(t=>t.human);RR.auto=NET.qp?15:anyHuman?0:6;RR.autoT=RR.auto;$('rcont').classList.toggle('auto',RR.auto>0);$('rcont').style.setProperty('--p',0);QPV.rrd=0;
  $('rrBtns').classList.toggle('hide',!!NET.qp);$('rrWait').classList.add('hide');$('rrQp').classList.toggle('hide',!NET.qp);if(NET.qp)rrQpTick();
  $('rrNote').innerHTML=NET.qp?'':anyHuman?(NET.mode==='host'?'Everyone waits for you. ':'')+'<span class="hint-kb"><kbd>Enter</kbd> continues</span>':'Only AI tanks: next round starts by itself.';
  $('rres').classList.remove('hide');hostSend(performance.now(),true);rpRoundScreen()}
// quick play: nobody is in charge. Everyone presses Ready, or the next round starts when the timer runs out
function rrQpReady(){const H=qpHumans();let n=0;for(const h of H){if(h.key==='host'?QPV.rrd===round:((NET.info.get(h.key)||{}).rr|0)===round)n++}return [n,H.length]}
function rrQpTick(){if(!NET.qp||NET.mode!=='host'||state!=='rwait')return;const [n,tot]=rrQpReady();RR.q=[Math.ceil(Math.max(0,RR.auto)),n,tot];rrQpShow(RR.q,QPV.rrd===round);if(tot&&n>=tot)continueRound()}
function rrQpShow(q,me){if(!Array.isArray(q))return;$('rrQs').textContent=`Next round in ${q[0]|0} s · ${q[1]|0}/${q[2]|0} ready`;$('rrReady').textContent=me?'Ready ✓':'Ready';$('rrReady').classList.toggle('go',!me);$('rrReady').classList.toggle('ghost',!!me)}
function continueRound(){if(state!=='rwait')return;$('rres').classList.add('hide');SFX.blip(1.2);startRound()}
function guestRoundStats(g){$('rrT').innerHTML=rHead(g.rt)+rrPips(g.rs,g.w||cfg.wins);winCard($('rrWin'),g.rt);$('rrTab').innerHTML=statTable(g.rs);$('rrBtns').classList.add('hide');$('rrWait').classList.toggle('hide',!!NET.qp);$('rrQp').classList.toggle('hide',!NET.qp);if(NET.qp){NET.rrRound=Array.isArray(g.rt)?g.rt[2]|0:0;NET.lastRq=g.rq;rrQpShow(g.rq,NET.rrReady===NET.rrRound&&NET.rrRound>0)}$('rrNote').textContent='';$('rres').classList.remove('hide')}
const CD_LEN=3.4;// round title, then 3, 2, 1, Go
// one mode's saved rules -> the match settings that can differ per mode (Match tab, aiming and vision stay shared)
function mixRules(r){const I=(k,A)=>{const v=r&&k in r?r[k]|0:eval(k);return A[v]!==undefined?A[v]:A[eval(k)]};
  return {hp:I('hpIdx',HPS).v,spd:I('spdIdx',SPEEDS).v,bounces:I('bncIdx',BOUNCES),self:I('selfIdx',ONOFF).v,pu:I('puIdx',PU_RATES).v,puOff:r&&Array.isArray(r.puOff)?r.puOff.filter(k=>PU[k]):puOff.slice(),blastR:I('blastIdx',BLASTS).v,chainR:I('chainIdx',CHAINS).v,puRnd:I('pumIdx',PUMODES).v===1,bigAny:I('bigIdx',BIGRND).v,ram:I('ramIdx',RAMS).v,wave:I('waveIdx',WAVES).v,gun:I('gunIdx',GUNS).v,rld:clamp(r&&'rldIdx' in r?r.rldIdx|0:rldIdx,0,2)}}
function startMatch(keep){
  rpStop();rpMatchStart();pfMatchStart();
  if(REC.on&&NET.mode==='host'&&slotCfg.some(s=>s.c==='Online'))notice('The host is recording how everyone plays, to make the bots more human.');
  cfg={qp:!!NET.qp,vm:NET.qp?'tanks':ED.testing&&ED.vm?ED.vm:VMODE,slots:slotCfg.map(s=>({...s})),wins:WINS[winIdx],map:mapIdx,pl:(()=>{const id=arenaPl();if(!id||NET.qp||ED.testing||vmRandom())return null;const p=plGet(id);return {k:p.k.slice(),sh:p.sh,i:0}})(),hp:HPS[hpIdx].v,aim:AIMS[aimIdx].v,teams:MODES[modeIdx].v,bounces:BOUNCES[bncIdx],self:ONOFF[selfIdx].v,ff:ONOFF[ffIdx].v,pu:PU_RATES[puIdx].v,puOff:puOff.slice(),blastR:BLASTS[blastIdx].v,chainR:CHAINS[chainIdx].v,blind:VISM[visIdx].v>=1,dark:VISM[visIdx].v===2,puRnd:PUMODES[pumIdx].v===1,mys:mysIdx===1,bigAny:BIGRND[bigIdx].v,ram:RAMS[ramIdx].v,wave:WAVES[waveIdx].v,rld:rldIdx,gun:GUNS[gunIdx].v};
  if(vmRandom()&&!cfg.qp&&!ED.testing){store.set('rules_'+VMODE,rulesNow());cfg.map=-1;cfg.mix=VMIX.slice();cfg.vmR={};for(const m of cfg.mix)cfg.vmR[m]=mixRules(m===VMODE||VMIXR==='same'?rulesNow():store.get('rules_'+m,null)||rulesNow())}
  TUNE.bounces=cfg.bounces;
  {let b=0;cfg.slots.forEach(s=>{if(s.c==='Bot: Bob'&&(b++||!bobOn()))s.c='Bot: Brutal'})}// only one Bob
  cfg.slots.forEach((s,i)=>{NAMES[i]=s.c==='Bot: Bob'?'Bob':s.c!=='Off'&&!isBotC(s.c)?cleanName(s.name).trim():''});
  TUNE.speed=SPEEDS[spdIdx].v;
  scores=Array(MAXP).fill(0);round=0;styleLock={};MST={};
  if(keep){if(Array.isArray(keep.sc))scores=scores.map((_,i)=>clamp(keep.sc[i]|0,0,99));round=clamp(keep.r|0,0,999)}// carried on after the host moved
  ['menu','over','pause','rres'].forEach(id=>$(id).classList.add('hide'));
  startRound();
}
function startRound(){hideChamp();rpRoundStart();
  round++;
  if(cfg.mix){const was=cfg.vm;cfg.vm=pick(cfg.mix);const R=cfg.vmR[cfg.vm];if(R){Object.assign(cfg,R,{puOff:R.puOff.slice()});TUNE.bounces=cfg.bounces;TUNE.speed=cfg.spd}if(round>1&&was!==cfg.vm)vflash(cfg.vm)}
  const AM=allMaps(),nOn=cfg.slots.filter(s=>s.c!=='Off').length;
  // random arena: big arenas only when more than 4 tanks play
  const mine=AM.map((m,i)=>i).filter(i=>mapMode(AM[i])===(cfg.vm||'tanks')),fits=mine.filter(i=>spawnsOf(AM[i])>=nOn&&!(cfg.qp&&AM[i].user)),inPool=fits.filter(i=>!lvOut(AM[i])&&(cfg.teams||!isTeamLv(levelRows(AM[i]))));
  let pool=inPool.filter(i=>cfg.bigAny||(isHugeLv(AM[i])?nOn>5:nOn>4||!isBigLv(AM[i])));if(!pool.length)pool=inPool.length?inPool:fits.length?fits:mine;
  const plMi=cfg.pl?plNext(nOn):-1;
  const mi=plMi>=0?plMi:cfg.map<0||cfg.map>=AM.length||mapMode(AM[cfg.map])!==(cfg.vm||'tanks')?(pool.length?pick(pool):0):cfg.map;
  buildMap(mi);
  buildStatic(false);
  tanks=[];shells=[];parts=[];pickups=[];clearMines();puT=cfg.pu?PU_RATE[cfg.pu].first:0;$('feed').innerHTML='';
  const active=cfg.slots.map((s,i)=>({s,i})).filter(o=>o.s.c!=='Off');
  // use the level's own spawns first, extra ones only when there are more tanks than that
  const nsp=Math.max(Math.min(map.spD||4,map.spawns.length),Math.min(active.length,map.spawns.length));let order;
  if(active.length<=2){order=[0,1];if(Math.random()<.5)order.reverse()}// a duel starts across the arena
  else{const own=[...Array(Math.min(nsp,map.spD||nsp)).keys()].sort(()=>Math.random()-.5),more=[...Array(nsp).keys()].slice(own.length);order=own.concat(more);while(order.length<active.length)order.push(order[order.length%nsp])}
  if(cfg.teams&&map.teamLv){// team level: each tank goes to a spawn painted its team's color, the level's own spawns first
    const used=new Set(),shuf=a=>a.sort(()=>Math.random()-.5);const des=shuf(map.spawns.map((p,j)=>j).filter(j=>!map.spawns[j].extra)),ext=shuf(map.spawns.map((p,j)=>j).filter(j=>map.spawns[j].extra));
    active.forEach((o,k)=>{const tm=o.s.team??o.i%2,all=des.concat(ext);const j=all.find(j=>!used.has(j)&&map.spawns[j].tm===tm)??all.find(j=>!used.has(j)&&map.spawns[j].tm<0)??all.find(j=>!used.has(j))??0;used.add(j);order[k]=j})}
  else if(cfg.teams){const sp=map.spawns.slice(0,nsp).map((p,j)=>j).sort((a,b)=>map.spawns[a].x-map.spawns[b].x);const side=[sp.slice(0,nsp>>1),sp.slice(nsp>>1)];if(Math.random()<.5)side.reverse();
    const left=sp.slice();active.forEach((o,k)=>{const want=side[o.s.team]||[];const j=want.find(x=>left.includes(x))??left[0];order[k]=j;left.splice(left.indexOf(j),1)})}
  active.forEach((o,k)=>{const t=makeTank(o.i,o.s,map.spawns[order[k]]);
    if(t.bot){if(styleLock[o.i])t.bot=newBrain(t.bot.level,styleLock[o.i]);styleLock[o.i]=t.bot.style;t.label=t.bot.style}// a random style stays for the whole match
    if(o.s.c==='Online')t.peer=o.s.peer;else if(o.s.back)t.back=o.s.back;
    tanks.push(t)});
  state='countdown';stTimer=CD_LEN;timeScale=1;musGame();cam.snap=true;
  tanks.forEach((t,i)=>SFX.spawn(t.x,i));
  if(round===1)bobMatchStart();
  hud();announce('round',round,(cfg.mix?VMODES[cfg.vm].n+' · ':'')+map.n);
  $('hint').classList.toggle('hide',isTouchDev);
}
// the round is decided: every shell still flying pops, so nobody dies after the winner is known
function popShells(){if(map&&map.fuse)map.fuse.fill(0);// lit explosives go out too
  if(!shells.length)return;for(const s of shells)sparkBurst(s.x,s.y,9,'#ffd27a',260);try{SFX.pop(shells[0].x)}catch(_){}shells.length=0}
function roundOver(){const al=tanks.filter(t=>t.alive);if(!cfg||!cfg.teams)return al.length<=1;return new Set(al.map(t=>t.team)).size<=1}
function endRound(){store.set('learn',LEARN);recLast();rpCut();
  const alive=tanks.filter(t=>t.alive);
  for(const t of tanks){const m=MST[t.slot]||(MST[t.slot]={shots:0,hits:0,kills:0,best:0,rico:0,taken:0,deaths:0});m.taken+=t.st.taken|0;m.deaths+=t.alive?0:1;m.shots+=t.st.shots;m.hits+=t.st.hits;m.kills+=t.st.kills;m.rico+=t.st.rico;m.best=Math.max(m.best,t.st.best)}
  RR.k=cfg.teams&&alive.length?[1,alive[0].team,round]:alive.length===1?[2,alive[0].slot,round]:[0,0,round];
  const rWon=t=>cfg.teams?alive.length>0&&t.team===alive[0].team:alive.length===1&&alive[0]===t;
  for(const t of tanks)if(t.pf&&t.human&&t.ctrl!=='Online')pfAdd(t.pf,{rounds:1,rwins:rWon(t)?1:0});
  state='roundEnd';stTimer=2.6;if(MUS.mode==='tense')setMusicMode('game');
  if(cfg.teams&&alive.length){const tm=alive[0].team;const mem=tanks.filter(t=>t.team===tm);mem.forEach(t=>{scores[t.slot]++;chipFx(t.slot,'bump')});hud();
    if(mem.some(t=>scores[t.slot]>=cfg.wins)){pfMatchEnd(t=>t.team===tm);state='matchEnd';stTimer=99;rpFinal(()=>{announce('tmwin',tm,champPick());stTimer=4.6})}else announce('twin',tm,round)}
  else if(alive.length===1){const w=alive[0];scores[w.slot]++;hud();chipFx(w.slot,'bump');
    if(scores[w.slot]>=cfg.wins){pfMatchEnd(t=>t===w);state='matchEnd';stTimer=99;rpFinal(()=>{announce('mwin',w.slot,champPick());stTimer=4.6})}
    else announce('rwin',w.slot,round);
  }else announce('draw',0,0);
}
function pfMatchEnd(won){for(const t of tanks)if(t.pf&&t.human&&t.ctrl!=='Online')pfAdd(t.pf,{matches:1,wins:won(t)?1:0})}
function descOf(t){return t.desc||(t.bot?t.bot.level+' '+t.label:t.ctrl==='Online'?'Online'+(t.gctl?' · '+t.gctl:''):t.ctrl)}
function showOver(guest){
  rpStop();if(!guest)state='over';SFX.over();hideChamp();
  setMusicMode('menu');$('hint').classList.add('hide');
  if(!tanks.length)return;
  const w=tanks.reduce((a,t)=>(scores[t.slot]|0)>(scores[a.slot]|0)?t:a,tanks[0]);
  $('ovT').textContent='Match over';winCard($('ovWin'),cfg&&cfg.teams&&w.team>=0?[1,w.team,0]:[2,w.slot,0],true);
  $('stand').innerHTML=tanks.slice().sort((a,b)=>(scores[b.slot]|0)-(scores[a.slot]|0)).map(t=>`<div style="color:${t.col.c}"><span>${(cfg&&cfg.teams?t.team===w.team:t===w)?crown(t.col.c):''}${esc(pname(t.slot))} <small style="color:var(--dim)">${esc(descOf(t))}</small></span><span>${scores[t.slot]|0}</span></div>`).join('');
  $('mstats').innerHTML=guest?(Array.isArray(guest.ms)?statTable(guest.ms,true):''):statTable(mRows(),true);
  $('overBtns').classList.toggle('hide',!!guest);
  $('overNote').innerHTML=guest?'Waiting for the host to start a rematch…':'';
  $('ovAw').innerHTML=awardsHTML(guest?guest.ms:mRows());
  $('over').classList.remove('hide');if(!guest)rpMatchLoop()
}
let state0='play',pAsk=-1;const RES={to:'play',t:0,n:0};
function renderPausePlayers(){const el=$('pList');if(!el)return;if(!tanks.length){el.innerHTML='';return}
  const live=NET.mode==='host'?NET.presentNow||new Set():new Set();
  const watchers=[...live].filter(k=>!tankOfKey(k)&&!NET.kicked.has(k));
  let h=tanks.slice().sort((a,b)=>a.slot-b.slot).map(t=>{const C=COLORS[t.slot];let who=esc(pname(t.slot)),d='',acts='';
    if(t.ctrl==='Online'){d='🌐 Online'+(t.gctl?' · '+esc(t.gctl):'')+`${t.away?' · <b class="recon">reconnecting…</b>':''}${barsHTML((NET.info.get(t.peer)||{}).rt,t.away)}`;
      acts=pAsk===t.slot?`<span>Remove ${who}?</span><button class="ghost" data-pa="kick" data-s="${t.slot}">Remove</button><button class="ghost" data-pa="nok" data-s="${t.slot}">Cancel</button>`
        :`<button class="ghost" data-pa="ai" data-s="${t.slot}">AI takes over</button><button class="ghost" data-pa="ask" data-s="${t.slot}">Remove</button>`}
    else if(t.bot){d='🤖 AI '+esc(t.bot.level)+' · '+esc(t.label);if(t.back&&t.back.key)d+=` <i>(${t.back.auto?'holding for':'benched:'} ${esc(gName(t.back.key))})</i>`;else if(t.back)d+=' <i>(filling in for the player)</i>';
      acts=cyc(t.slot,'lvl',esc(t.bot.level),true).replace(/data-a="lvl"/g,'data-pa="lvl"');
      if(t.back&&(!t.back.key||live.has(t.back.key)))acts+=`<button class="ghost" data-pa="back" data-s="${t.slot}">Give back${t.back.key?' to '+esc(gName(t.back.key)):''}</button>`;
      for(const k of watchers)acts+=`<button class="ghost" data-pa="give" data-k="${esc(k)}" data-s="${t.slot}">Give to ${esc(gName(k))}</button>`}
    else{d=esc(t.ctrl)+(t.ctrl==='Gamepad'?'':'')+' · this device';acts=`<button class="ghost" data-pa="ai" data-s="${t.slot}">AI takes over</button>`}
    return `<div class="prow" style="--pc:${C.c}"><b>${who}</b><small>${d}</small><span class="pacts">${acts}</span></div>`}).join('');
  for(const k of watchers)h+=`<div class="prow" style="--pc:#888"><b>${esc(gName(k))}</b><small>🌐 Watching${gCtl(k)?' · '+esc(gCtl(k)):''}. Give them an AI tank above.</small><span class="pacts">${pAsk===k?`<button class="ghost" data-pa="kickw" data-k="${esc(k)}">Remove</button><button class="ghost" data-pa="nok">Cancel</button>`:`<button class="ghost" data-pa="askw" data-k="${esc(k)}">Remove</button>`}</span></div>`;
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}

function pause(on){
  if(on&&state!=='paused'){state0=state;state='paused';pAsk=-1;renderPausePlayers();if(NET.mode==='host'&&!NET.pausedByKey)notice(`${myChatName()} paused the game`);
    $('pCode').innerHTML=NET.mode==='host'?`<span>Game code <b class="bigc">${esc(NET.code.slice(4).toUpperCase())}</b></span><button class="ghost" id="pCopy">📋 Copy invite link</button>`:'';const pc=$('pCopy');if(pc)pc.onclick=()=>copyLink(pc);
    $('rres').classList.add('hide');$('pause').classList.remove('hide')}else if(!on&&state==='paused'){NET.pausedBy='';NET.pausedByKey='';$('pause').classList.add('hide');
    if(!$('settings').classList.contains('hide')){$('settings').classList.add('hide');setFrom=null}if(!$('howto').classList.contains('hide')){$('howto').classList.add('hide');howFrom=null}if(TS.edit){store.set('touchPos',TPOS);TS.fromSet=false;touchMoveMode(false);$('pause').classList.add('hide')}
    if(state0==='rwait'){state='rwait';$('rres').classList.remove('hide')}
    else if(state0==='countdown'){state='countdown';stTimer=CD_LEN;announce('round',round,(cfg.mix?VMODES[cfg.vm].n+' · ':'')+map.n)}// paused before the round began: the round's own countdown starts over
    else if(state0==='play'||state0==='slowmo'){state='resuming';RES.to=state0;RES.t=3;RES.n=0}// 3, 2, 1 before the action starts again
    else state=state0}
}
// a screen opened from the pause menu (Settings, How to play, moving touch controls) is closed first: back to the pause menu, never straight into the game
function subScreenBack(){if(!$('tlay').classList.contains('hide')){$('tlDone').click();return true}
  if(!$('settings').classList.contains('hide')){closeSettings();return true}if(!$('howto').classList.contains('hide')){$('hDone').click();return true}return false}
function togglePause(){if(CHPV)return;
  if(state!=='menu'&&state!=='edit'&&subScreenBack())return;
  if(NET.qp&&NET.mode==='host'){$('qpEsc').classList.toggle('hide');return}
  if(NET.mode==='guest'){if(state==='net'){$('gleave').classList.toggle('hide');$('gPause').classList.toggle('hide',!!NET.qp);renderGuestPlayers();$('gRules2').innerHTML=rulesHTML(NET.lastLb);const g=NET.prev,mineP=g&&g.st==='z'&&typeof g.pk==='string'&&myKeys().includes(g.pk);$('gPause').textContent=mineP?'Resume game':g&&g.st==='z'?'Paused':NET.pz?'Pause game':'Ask host to pause';$('gPause').dataset.r=mineP?'1':'';$('gPing').textContent=NET.rtt?`Connection to the host: ${Math.round(NET.rtt)} ms`:''}return}
  if(state==='paused')pause(false);else if(state==='resuming'){state=RES.to;pause(true)}else if(['play','countdown','roundEnd','slowmo','matchEnd','rwait'].includes(state))pause(true)}
function toMenu(){rpStop();state='menu';hideChamp();rosterShow('');NAMES.fill('');setMusicMode('menu');tanks=[];shells=[];clearMines();parts=[];pickups=[];$('hud').innerHTML='';$('feed').innerHTML='';$('banner').classList.add('off');$('hint').classList.add('hide');['pause','over','guest','gleave','rres'].forEach(id=>$(id).classList.add('hide'));$('menu').classList.remove('hide');if(NET.qp&&NET.mode==='host'){$('menu').classList.add('hide');$('qp').classList.remove('hide')}if(TS.edit&&!TS.fromSet)touchMoveMode(false);{const back=$('qp').classList.contains('hide')?'menu':'qp';if(!$('settings').classList.contains('hide')){setFrom=back;$(back).classList.add('hide')}if(!$('howto').classList.contains('hide')){howFrom=back;$(back).classList.add('hide')}}assignGuests();renderLobby();if(ED.testing){ED.testing=false;openEditor(true)}}


/* the match so far: dots per player under the round title */
function rrPips(rows,wins){if(!Array.isArray(rows)||!wins||wins<2)return '';
  return `<div class="rrpips">${rows.filter(r=>Array.isArray(r)&&COLORS[r[0]]).map(r=>`<span style="color:${COLORS[r[0]].c}">${esc(pname(r[0]))}${Array.from({length:wins},(_,i)=>`<i class="${i<(r[7]|0)?'f':''}"></i>`).join('')}</span>`).join('')}<span class="ft">first to ${wins}</span></div>`}
/* end of match awards, as cards that flip in */
function awardsHTML(rows){if(!Array.isArray(rows))return '';const R=rows.filter(r=>Array.isArray(r)&&COLORS[r[0]]);if(R.length<2)return '';
  /* awards are earned, not handed out: each has a bar to clear, and a tie means nobody gets it */
  const rounds=Math.max(1,round|0);const one=(f,ok)=>{const c=R.filter(ok);if(!c.length)return null;let bv=-1e9,b=null;for(const r of c){const v=f(r);if(v>bv){bv=v;b=r}}return c.filter(r=>f(r)===bv).length===1?b:null};
  const acc=r=>(r[2]|0)?(r[3]|0)/(r[2]|0):0;const A=[];
  let w=one(acc,r=>(r[2]|0)>=8&&acc(r)>=.45);if(w)A.push(['🎯','Sharpshooter',w,Math.round(acc(w)*100)+'% hits']);
  w=one(r=>r[5]|0,r=>(r[5]|0)>=2&&(r[5]|0)>=(r[1]|0)/2);if(w)A.push(['↯','Ricochet king',w,(w[5]|0)+' of '+(w[1]|0)+' kills off a bounce']);
  w=one(r=>-(r[9]|0),r=>(r[9]|0)<=Math.floor(rounds/4)&&rounds>=3);if(w)A.push(['🛡️','Survivor',w,(w[9]|0)?(w[9]|0)+' death'+((w[9]|0)>1?'s':'')+' in '+rounds+' rounds':'never died']);
  w=one(r=>r[4]|0,r=>(r[4]|0)>=60);if(w)A.push(['📏','Long shot',w,(w[4]|0)+' m kill']);
  return A.map(([ic,t,r,v],i)=>`<div class="aw" style="--d:${(.5+i*.22).toFixed(2)}s;--ac:${COLORS[r[0]].c}"><div class="awi"><b>${ic}</b><span>${t}</span><em style="color:${COLORS[r[0]].c}">${esc(pname(r[0]))}</em><small>${esc(v)}</small></div></div>`).join('')}
