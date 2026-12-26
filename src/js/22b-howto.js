// ---- How to play: short pages; the Controls page has a labelled picture for each way to play ----
const KEY=(x,y,w,t,hi)=>`<rect x="${x}" y="${y}" width="${w}" height="30" rx="5" fill="${hi?'#3a3220':'#2a3121'}" stroke="${hi?'#ffb020':'#6a7458'}" stroke-width="1.5"/><text x="${x+w/2}" y="${y+20}" text-anchor="middle" fill="#efe9d6" font-size="13" font-weight="700">${t}</text>`;
const LBL=(x,y,t,a='start',c='#ffd25a')=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" font-size="13" font-weight="700">${t}</text>`;
const LN=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#ffd25a" stroke-width="1.2" stroke-dasharray="3 3" opacity=".8"/>`;
const CTL_PIC={
  kb:()=>`${KEY(70,40,34,'W',1)}${KEY(32,76,34,'A',1)}${KEY(70,76,34,'S',1)}${KEY(108,76,34,'D',1)}${KEY(8,112,64,'L-Shift')}${KEY(80,112,150,'Space',1)}
    ${LBL(87,26,'Drive','middle')}${LN(150,120,262,128)}${LBL(266,132,'Fire (or click)')}${LN(40,142,40,160)}${LBL(8,174,'Hold: lock the turret','start','#a8a58f')}
    <rect x="330" y="30" width="62" height="96" rx="30" fill="#2a3121" stroke="#6a7458" stroke-width="1.5"/><path d="M361 30v40M330 70h62" stroke="#6a7458" stroke-width="1.5"/><path d="M331 64q0-32 30-34v40z" fill="#3a3220" stroke="#ffb020" stroke-width="1.5"/>
    ${LBL(410,52,'Move to aim')}${LBL(410,72,'Left click fires','start','#a8a58f')}${LBL(250,200,'Arrows player: ↑ ← ↓ → drive, Enter fires','middle','#a8a58f')}
    ${LBL(250,222,'P or Esc pauses · T opens chat · H hides results','middle','#a8a58f')}`,
  pad:()=>`<path d="M150 70q20-26 60-26h80q40 0 60 26l24 82q6 28-18 30q-18 2-34-26l-10-16h-124l-10 16q-16 28-34 26q-24-2-18-30z" fill="#2a3121" stroke="#6a7458" stroke-width="2"/>
    <circle cx="200" cy="96" r="18" fill="#1d2316" stroke="#ffb020" stroke-width="2"/><circle cx="200" cy="96" r="9" fill="#3a3220"/>
    <circle cx="275" cy="128" r="18" fill="#1d2316" stroke="#ffb020" stroke-width="2"/><circle cx="275" cy="128" r="9" fill="#3a3220"/>
    <rect x="168" y="118" width="30" height="10" rx="2" fill="#3a4230"/><rect x="178" y="108" width="10" height="30" rx="2" fill="#3a4230"/>
    <circle cx="318" cy="112" r="7" fill="#6fdc5a"/><circle cx="332" cy="98" r="7" fill="#ff5a4a"/><circle cx="304" cy="98" r="7" fill="#3d8bff"/><circle cx="318" cy="84" r="7" fill="#ffd25a"/>
    <rect x="232" y="76" width="12" height="7" rx="3" fill="#6a7458"/><rect x="256" y="76" width="12" height="7" rx="3" fill="#6a7458"/>
    <rect x="300" y="40" width="44" height="12" rx="5" fill="#3a3220" stroke="#ffb020" stroke-width="1.5"/><rect x="156" y="40" width="44" height="12" rx="5" fill="#2a3121" stroke="#6a7458" stroke-width="1.5"/>
    ${LN(186,90,110,70)}${LBL(104,74,'Left stick: drive','end')}${LN(275,146,300,196)}${LBL(304,206,'Right stick: aim')}${LN(344,46,400,30)}${LBL(404,34,'RT: fire')}
    ${LN(156,46,110,30)}${LBL(104,34,'LB / RB: switch tabs','end','#a8a58f')}${LN(325,112,400,126)}${LBL(404,130,'A: join / click')}${LN(339,98,400,100)}${LBL(404,104,'B: back','start','#a8a58f')}
    ${LN(318,77,400,72)}${LBL(404,76,'Y: hide results','start','#a8a58f')}${LN(262,79,262,30)}${LBL(262,24,'Start: pause','middle','#a8a58f')}${LN(178,123,110,150)}${LBL(104,154,'D-pad: change a rule','end','#a8a58f')}`,
  touch:()=>`<rect x="40" y="20" width="420" height="200" rx="22" fill="#1d2316" stroke="#6a7458" stroke-width="2"/><rect x="120" y="34" width="260" height="172" rx="6" fill="#2d3326"/>
    <circle cx="82" cy="164" r="32" fill="rgba(255,255,255,.06)" stroke="#ffb020" stroke-width="2"/><circle cx="82" cy="164" r="14" fill="#ff7a2f"/>
    <circle cx="420" cy="94" r="20" fill="#ff7a2f" stroke="#ffb020" stroke-width="2"/><circle cx="418" cy="164" r="32" fill="rgba(255,255,255,.06)" stroke="#6a7458" stroke-width="2"/><circle cx="418" cy="164" r="14" fill="#5a6448"/>
    <rect x="236" y="110" width="22" height="16" rx="3" fill="#ff7a2f"/><rect x="250" y="116" width="18" height="4" rx="2" fill="#ff7a2f"/>
    ${LN(82,130,82,236)}${LBL(82,250,'Drive stick','middle')}${LN(420,74,440,10)}${LBL(470,10,'Fire (drag it to aim while firing)','end')}${LN(418,198,418,236)}${LBL(418,250,'Aim stick (quick tap fires)','middle')}
    ${LBL(250,272,'Settings: control size, floating sticks, Tap to aim (tap the arena to fire there)','middle','#a8a58f')}`};
const CTL_VB={kb:'0 0 500 236',pad:'-70 0 600 220',touch:'0 0 500 284'};
function howCtl(k){HOW_C=k;document.querySelectorAll('#hCtl button').forEach(b=>b.classList.toggle('on',b.dataset.c===k));$('hCtlPic').innerHTML=`<svg viewBox="${CTL_VB[k]}" width="100%" role="img" aria-label="Controls picture">${CTL_PIC[k]()}</svg>`}
let HOW_P=0,HOW_C='kb';
function howPage(i){const P=[...document.querySelectorAll('#howto .hpage')];HOW_P=clamp(i,0,P.length-1);P.forEach((p,k)=>p.classList.toggle('hide',k!==HOW_P));
  document.querySelectorAll('#hTabs button').forEach((b,k)=>b.classList.toggle('on',k===HOW_P));
  $('hDots').innerHTML=P.map((_,k)=>`<i class="${k===HOW_P?'on':''}"></i>`).join('');$('hPrev').disabled=HOW_P===0;$('hNext').innerHTML=HOW_P===P.length-1?'Done':'Next ▶';
  if(P[HOW_P].querySelector('#hCtlPic'))howCtl(document.body.classList.contains('padmode')?'pad':document.body.classList.contains('touch')?'touch':HOW_C)}
$('hTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-rt]');if(b)howPage(+b.dataset.rt.slice(1))});
$('hCtl').addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(b)howCtl(b.dataset.c)});
$('hPrev').addEventListener('click',()=>howPage(HOW_P-1));
$('hNext').addEventListener('click',()=>{if(HOW_P>=document.querySelectorAll('#howto .hpage').length-1)$('hDone').click();else howPage(HOW_P+1)});
try{howPage(0)}catch(_){}
