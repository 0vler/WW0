// ================= level editor =================
const ED={spc:0,rot:0,rows:null,name:'',mirror:3,tool:'#',under:false,exp:0,hist:[],testing:false,down:false,paint:null,last:-1,hover:-1,delArm:0};
const ED_TOOLS=[['#','Wall','#b7ab8c'],['t','Half','#b7ab8c'],['q','Slant','#b7ab8c'],['x','Crate','#a8733a'],['c','Cork','#c0915a'],['o','Hole','#060705'],['S','Spawn','#ffb020'],['.','Erase','#2d3326']];
const ED_EXP=['Off','3 hits','1 hit'];
const SWT_CLIP={t:['inset(0 0 50% 0)','inset(0 0 0 50%)','inset(50% 0 0 0)','inset(0 50% 0 0)'],q:['polygon(0 0,100% 0,0 100%)','polygon(0 0,100% 0,100% 100%)','polygon(100% 0,100% 100%,0 100%)','polygon(0 0,100% 100%,0 100%)']};
function edBrush(){if(ED.tool==='S')return 'SRU'[ED.spc|0];if(ED.tool==='t'){const c=HALF_CH[ED.rot&3];return ED.under?HSH_OF[c]:c}if(ED.tool==='q'){const c=SLANT_CH[ED.rot&3];return ED.under?HSH_OF[c]:c}if(ED.tool!=='x'&&ED.tool!=='c')return ED.tool;return CH_OF[(ED.tool==='c'?B_CORK:0)|(ED.under?B_HOLE:0)|(ED.exp?B_EXP:0)|(ED.exp===2?B_ONE:0)]}
const MIRRORS=['Off','Left-right','Top-bottom','Both'];
function blankRows(){const r=[];const big=GW>32;for(let y=0;y<GH;y++){let row='';for(let x=0;x<GW;x++)row+=(x===0||y===0||x===GW-1||y===GH-1)?'#':'.';r.push(row)}
  for(const [x,y] of [[2,2],[GW-3,2],[2,GH-3],[GW-3,GH-3],...(big?(()=>{const a=Math.round(GW/3),b=Math.floor((GH-1)/3.5);return [[a,b],[GW-1-a,b],[a,GH-1-b],[GW-1-a,GH-1-b]]})():[])])r[y]=r[y].slice(0,x)+'S'+r[y].slice(x+1);return r}
function edMsg(t,cls){const m=$('edMsg');m.textContent=t;m.className=cls||''}
function edSetCell(x,y,ch){if(x<=0||y<=0||x>=GW-1||y>=GH-1)return false;const r=ED.rows[y];if(r[x]===ch)return false;ED.rows[y]=r.slice(0,x)+ch+r.slice(x+1);return true}
function edMirrors(x,y){const pts=[[x,y]],m=ED.mirror;if(m===1||m===3)pts.push([GW-1-x,y]);if(m===2||m===3)pts.push([x,GH-1-y]);if(m===3)pts.push([GW-1-x,GH-1-y]);return pts}
// mirrored halves/slants face the mirrored way
function edMirCh(c,fx,fy){if(c==='R'||c==='U'){const sw=ED.mirror===2?fy:fx;return sw?(c==='R'?'U':'R'):c}const hh=c in HSH_CH;if(hh)c=HSH_CH[c];if(!(c in SHAPE_CH))return c;let k=SHAPE_CH[c];if(fx)k=SH_FLIPX[k];if(fy)k=SH_FLIPY[k];return hh?HSH_OF[SH_OF[k]]:SH_OF[k]}
function edPaint(x,y){let ch=false;for(const [px,py] of edMirrors(x,y))ch=edSetCell(px,py,edMirCh(ED.paint,px!==x,py!==y))||ch;return ch}
const edFam=c=>HALF_CH.includes(c)?HALF_CH:SLANT_CH.includes(c)?SLANT_CH:null;
function edCell(e){const x=Math.floor((e.clientX-view.x)/view.s/CELL),y=Math.floor((e.clientY-view.y)/view.s/CELL);return x<0||y<0||x>=GW||y>=GH?null:{x,y}}
// zoom: pinch with two fingers (also pans), mouse wheel, or the + / - buttons
// zoom by f around screen point (px,py); with (qx,qy) that point also moves there (pinch pan)
function edZoom(f,px=innerWidth/2,py=innerHeight/2,qx=px,qy=py){const s=view.s,wx=(px-view.x)/s,wy=(py-view.y)/s;const z0=ED.z||1;ED.z=clamp(z0*f,1,5);
  if(ED.z<=1.001){resize();return}const ns=s*ED.z/z0;const top=($('editor').offsetHeight||0)+6,ah=innerHeight-top-6;
  ED.cx=wx-(qx-innerWidth/2)/ns;ED.cy=wy-(qy-top-ah/2)/ns;resize()}
const EDP=new Map();let edPinch=null;
function edPinchStart(){const [a,b]=[...EDP.values()];edPinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};
  if(ED.down){ED.down=false;const h=ED.hist.pop();if(h)ED.rows=h;ED.redo=ED.redoBak||[];edRebuild()}}// two fingers: that was a pinch, not a paint
function edPinchMove(){const [a,b]=[...EDP.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  edZoom(d/edPinch.d,edPinch.mx,edPinch.my,mx,my);edPinch={d,mx,my}}
cv.addEventListener('wheel',e=>{if(state!=='edit')return;e.preventDefault();edZoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
function edDown(e){e.preventDefault();if(e.button===1){ED.pan={x:e.clientX,y:e.clientY,cx:ED.cx??W/2,cy:ED.cy??H/2};try{cv.setPointerCapture(e.pointerId)}catch(_){}return}if(e.pointerType==='touch'){if(e.isPrimary){EDP.clear();edPinch=null}/* first finger of a new touch: forget fingers whose lift we never heard about (they made one finger act like a pinch) */EDP.set(e.pointerId,{x:e.clientX,y:e.clientY});if(EDP.size===2){edPinchStart();return}if(EDP.size>2)return}
  const c=edCell(e);if(!c)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}
  edPush();if(ED.hist.length>60)ED.hist.shift();
  const cur=ED.rows[c.y][c.x],br=edBrush();const fam=edFam(br);if(e.button!==2&&fam&&edFam(cur)===fam){ED.rot=(fam.indexOf(cur)+1)%4;ED.paint=fam[ED.rot];edFill()}else
  ED.paint=e.button===2?'.':ED.tool==='S'?(cur===br?'.':br):cur===br&&br!=='.'?'.':br;
  ED.down=true;ED.last=c.y*GW+c.x;if(!edPaint(c.x,c.y)){ED.hist.pop();ED.redo=ED.redoBak||[]}SFX.blip(ED.paint==='.'?.8:1.1)}
function edMove(e){if(ED.pan){if((ED.z||1)>1.001){ED.cx=ED.pan.cx-(e.clientX-ED.pan.x)/view.s;ED.cy=ED.pan.cy-(e.clientY-ED.pan.y)/view.s;resize()}return}if(e.pointerType==='touch'&&EDP.has(e.pointerId)){EDP.get(e.pointerId).x=e.clientX;EDP.get(e.pointerId).y=e.clientY;if(EDP.size>=2&&edPinch){edPinchMove();return}}const c=edCell(e);ED.hover=c?c.y*GW+c.x:-1;if(!ED.down||!c||ED.paint in SP_CH)return;const k=c.y*GW+c.x;if(k===ED.last)return;
  // fill the gap if the pointer skipped cells
  const lx=ED.last%GW,ly=(ED.last/GW)|0,n=Math.max(Math.abs(c.x-lx),Math.abs(c.y-ly));for(let i=1;i<=n;i++)edPaint(Math.round(lx+(c.x-lx)*i/n),Math.round(ly+(c.y-ly)*i/n));ED.last=k}
function edUp(e){if(ED.pan){ED.pan=null;return}if(e&&e.pointerType==='touch'){EDP.delete(e.pointerId);if(EDP.size<2)edPinch=null}if(!ED.down)return;ED.down=false;edRebuild()}
function edRebuild(){buildMap(-1,{n:ED.name||'Untitled',rows:ED.rows},true);buildStatic(false);store.set('edDraft',{n:ED.name,rows:ED.rows,vm:ED.vm});edCheck()}
// is the level playable? 4 spawns, and every spawn can reach the others (crates count as open, they can be shot)
function edProblem(rows=ED.rows){const sp=[];rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch in SP_CH)sp.push(y*GW+x)}));
  if(isTeamLv(rows)){const J=rows.join('');if(!J.includes('R'))return 'A team level needs at least 1 red spawn.';if(!J.includes('U'))return 'A team level needs at least 1 blue spawn.'}
  if(sp.length<2)return `A level needs at least 2 spawns (it has ${sp.length}).`;if(sp.length>MAXP)return `A level can have at most ${MAXP} spawns (it has ${sp.length}).`;
  const live=map&&map.key===rows.join('')&&map.wp;// half/slant walls: passable where a tank fits (worked out when the map is built)
  const seen=new Uint8Array(NC),q=[sp[0]];seen[sp[0]]=1;while(q.length){const k=q.pop(),x=k%GW,y=(k/GW)|0;for(const [dx,dy] of DIRS.slice(0,4)){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const nk=ny*GW+nx;const ch=rows[ny][nx];if(seen[nk])continue;
    const shp=ch in SHAPE_CH,from=rows[y][x] in SHAPE_CH;
    if(shp&&!(live&&map.wp.has(nk)))continue;if(!shp&&!(ch==='.'||ch in SP_CH||(ch in BLK_CH&&!(BLK_CH[ch]&B_HOLE))))continue;if((shp||from)&&!(live&&navEdge(k,nk)))continue;seen[nk]=1;q.push(nk)}}
  const cut=sp.findIndex(c=>!seen[c]);if(cut>0)return `Spawn ${cut+1} is walled off from spawn 1 (walls, holes and hole blocks block tanks; other blocks can be shot open).`;
  return null}
function edTips(){const J=ED.rows.join(''),n=spN(J),big=GW>32,t=[];
  if(isTeamLv(J)){const r=(J.match(/R/g)||[]).length,u=(J.match(/U/g)||[]).length,a=(J.match(/S/g)||[]).length;
    if(a)t.push(`${a} spawn${a>1?'s have':' has'} no team color: paint every spawn red or blue.`);if(r!==u)t.push(`${r} red and ${u} blue spawns: give both teams the same number to keep it fair.`);
    t.push('Team level: it plays in Teams mode (anything else asks to Play anyway).');return t.join(' ')}
  if(big&&n<=3)t.push(`Only ${n} spawns on a big arena: small parties may take a while to find each other.`);
  if(!big&&n>=7)t.push(`${n} spawns on a normal arena: it will be crowded.`);
  if(n%2)t.push(`${n} spawns is an odd number, so the arena can't be fully fair for everyone.`);
  return t.join(' ')}
function edCheck(){const p=edProblem();if(p){edMsg(p,'bad');return}const t=edTips();if(t)edMsg('Tip: '+t,'tip');else edMsg('Click or drag to paint, right-click to delete. Ready to test play.')}
function edFill(){const sel=$('edLoad');const ul=userLevels();
  sel.innerHTML='<option value="">Load a level…</option><option value="new">New empty level</option>'+MAPS.map((m,i)=>`<option value="b${i}">${esc(m.n)} (built-in)</option>`).join('')+ul.map((l,i)=>`<option value="u${i}">★ ${esc(l.n)}</option>`).join('');
  edToolbar();
  $('edMir').textContent='Mirror: '+MIRRORS[ED.mirror];$('edSize').textContent='Size: '+(GW>40?'Huge':GW>32?'Big':'Normal');$('edVm').textContent='For: '+(ED.vm==='boats'?'Boats':'Tanks');$('edName').value=ED.name;$('edDel').textContent='Delete level';ED.delArm=0;$('edDel').style.opacity=ul.some(l=>l.n===ED.name)?1:.5}
function edLoadLevel(l,name){ED.vm=mapMode(l);{const r=levelRows(l);setDims(r[0].length,r.length);resize()}ED.rows=levelRows(l).map((r,y)=>[...r].map((ch,x)=>(x===0||y===0||x===GW-1||y===GH-1)?'#':ch).join(''));ED.name=name;ED.hist=[];ED.redo=[];edFill();edRebuild()}
function openEditor(keep){
  if(!keep||!ED.rows){const d=store.get('edDraft',null);if(d&&Array.isArray(d.rows)&&okRows(d.rows)){setDims(d.rows[0].length,d.rows.length);ED.rows=d.rows.slice();ED.name=typeof d.n==='string'?d.n:'';ED.vm=d.vm==='boats'?'boats':'tanks'}else{setDims(32,18);ED.rows=blankRows();ED.name='';ED.vm=VMODE}}
  else setDims(ED.rows[0].length,ED.rows.length);
  ED.z=1;state='edit';pickups=[];clearMines();shells=[];parts=[];['menu','over','pause'].forEach(id=>$(id).classList.add('hide'));$('editor').classList.remove('hide');document.body.classList.add('editing');
  edFill();resize();edRebuild()}
function closeEditor(){$('editor').classList.add('hide');document.body.classList.remove('editing');state='menu';$('menu').classList.remove('hide');map=null;renderLobby();resize()}
function okRows(r){return !!sizeOf(r)&&r.every(x=>LV_RE.test(x))}
function edSave(){const p=edProblem();if(p){edMsg(p,'bad');return false}
  const n=(ED.name||'').trim()||'My level';ED.name=n;const ls=userLevels();const i=ls.findIndex(l=>l.n===n);const lv={n,rows:ED.rows.slice()};if(ED.vm==='boats')lv.vm='boats';if(i>=0)ls[i]=lv;else ls.push(lv);store.set('levels',ls);edFill();return true}
function parseLevel(txt){txt=String(txt||'').trim();let o=null;try{o=JSON.parse(txt)}catch(e){}
  if(o&&okRows(o.rows))return {n:typeof o.n==='string'?o.n.slice(0,20):'Imported',rows:o.rows};
  const lines=txt.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);if(okRows(lines))return {n:'Imported',rows:lines};return null}
function levelCode(){return JSON.stringify({ww0level:1,n:(ED.name||'My level').trim(),rows:ED.rows})}
function edKey(e){
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'))return;
  if((e.ctrlKey||e.metaKey)&&(e.code==='KeyY'||(e.code==='KeyZ'&&e.shiftKey))){e.preventDefault();edRedo();return}if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();edUndo();return}
  const n=+e.key;if(n>=1&&n<=ED_TOOLS.length){ED.tool=ED_TOOLS[n-1][0];edFill()}
  if(e.code==='KeyR'&&(ED.tool==='t'||ED.tool==='q')){ED.rot=(ED.rot+1)%4;edFill()}if(e.code==='KeyH'){ED.under=!ED.under;edFill()}if(e.code==='KeyC'){ED.spc=((ED.spc|0)+1)%3;ED.tool='S';edFill()}if(e.code==='KeyX'){ED.exp=(ED.exp+1)%3;edFill()}
  if(e.code==='KeyM')setMus(!AU.musOn);
}
function edPush(){ED.hist.push(ED.rows.slice());if(ED.hist.length>60)ED.hist.shift();ED.redoBak=ED.redo||[];ED.redo=[]}
function edUndo(){const r=ED.hist.pop();if(!r){edMsg('Nothing to undo.');return}(ED.redo=ED.redo||[]).push(ED.rows.slice());ED.rows=r;edRebuild();SFX.blip(.9)}
function edRedo(){const r=ED.redo&&ED.redo.pop();if(!r){edMsg('Nothing to redo.');return}ED.hist.push(ED.rows.slice());ED.rows=r;edRebuild();SFX.blip(1.1)}
function drawEdOverlay(g){
  const key=map?map.key:'';const tile={'#':'#b7ab8c',o:'#060705','.':'#2d3326',S:'#2d3326'};
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const ch=ED.rows[y][x];if(key[y*GW+x]===ch)continue;
    if(shK(ch)){g.fillStyle=ch in HSH_CH?'#060705':'#2d3326';g.fillRect(x*CELL,y*CELL,CELL,CELL);drawShape(g,shK(ch),x*CELL,y*CELL)}
    else if(ch in BLK_CH){g.fillStyle='#2d3326';g.fillRect(x*CELL,y*CELL,CELL,CELL);const sd=seed;drawBlock(g,y*GW+x,BLK_CH[ch],3,3,x*CELL+2,y*CELL+2);seed=sd}
    else{g.fillStyle=tile[ch];g.fillRect(x*CELL+1,y*CELL+1,CELL-2,CELL-2)}}
  g.strokeStyle='rgba(255,255,230,.07)';g.lineWidth=1;g.beginPath();for(let x=1;x<GW;x++){g.moveTo(x*CELL,CELL);g.lineTo(x*CELL,H-CELL)}for(let y=1;y<GH;y++){g.moveTo(CELL,y*CELL);g.lineTo(W-CELL,y*CELL)}g.stroke();
  if(ED.mirror){g.strokeStyle='rgba(255,176,32,.25)';g.setLineDash([8,8]);g.lineWidth=2;g.beginPath();if(ED.mirror!==2){g.moveTo(W/2,0);g.lineTo(W/2,H)}if(ED.mirror>=2){g.moveTo(0,H/2);g.lineTo(W,H/2)}g.stroke();g.setLineDash([])}
  let k=0;g.font='700 20px "Chakra Petch",sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(ED.rows[y][x] in SP_CH){const tm=SP_CH[ED.rows[y][x]],C=tm>=0?TEAM_C[tm]:COLORS[k%MAXP];k++;const cx=x*CELL+25,cy=y*CELL+25;g.fillStyle=C.c+'55';g.beginPath();g.arc(cx,cy,20,0,7);g.fill();g.strokeStyle=C.c;g.lineWidth=3;g.stroke();g.fillStyle='#fff';g.fillText(k,cx,cy+1)}
  g.textBaseline='alphabetic';
  if(ED.hover>=0&&!touchLayout){const hx=ED.hover%GW,hy=(ED.hover/GW)|0;g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2;const br=edBrush();for(const [px,py] of edMirrors(hx,hy)){g.strokeRect(px*CELL+2,py*CELL+2,CELL-4,CELL-4);
    if(shK(br)){const P=shapePts(shK(edMirCh(br,px!==hx,py!==hy)),px*CELL,py*CELL);g.fillStyle='rgba(255,255,230,.35)';g.beginPath();P.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.fill()}}}
}
$('edOpen').addEventListener('click',()=>openEditor(false));
$('edBack').addEventListener('click',closeEditor);
$('edMore').addEventListener('click',e=>{e.stopPropagation();$('edMenu').classList.toggle('hide')});
document.addEventListener('click',e=>{const m=$('edMenu');if(!m.classList.contains('hide')&&!(e.target.closest&&e.target.closest('#edMore'))&&!(e.target.id==='edDel'&&ED.delArm))m.classList.add('hide')});
const edToolClick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.g){ED.open=ED.open===b.dataset.g?null:b.dataset.g;edFill();return}if(b.dataset.r!=null)ED.rot=+b.dataset.r;if(b.dataset.sp!=null){ED.spc=+b.dataset.sp;ED.tool='S';ED.open=null;edFill();return}if(b.dataset.t)ED.open=null;if(b.dataset.m==='rot'){ED.rot=(ED.rot+1)%4;if(ED.tool!=='t'&&ED.tool!=='q')ED.tool='t';edFill();return}if(b.dataset.m==='spc'){ED.spc=((ED.spc|0)+1)%3;ED.tool='S';edFill();return}if(b.dataset.m==='under')ED.under=!ED.under;else if(b.dataset.m==='exp')ED.exp=(ED.exp+1)%3;else{ED.tool=b.dataset.t}if(b.dataset.m&&ED.tool!=='x'&&ED.tool!=='c'&&!(b.dataset.m==='under'&&(ED.tool==='t'||ED.tool==='q')))ED.tool='x';edFill()};$('edTools').addEventListener('click',edToolClick);$('edDrop').addEventListener('click',edToolClick);document.addEventListener('pointerdown',e=>{if(ED.open&&!(e.target.closest&&e.target.closest('#edDrop,#edTools'))){ED.open=null;edFill()}});$('edMods').addEventListener('click',edToolClick);
cv.addEventListener('contextmenu',e=>{if(state==='edit')e.preventDefault()});cv.addEventListener('auxclick',e=>{if(state==='edit')e.preventDefault()});cv.addEventListener('mousedown',e=>{if(state==='edit'&&e.button===1)e.preventDefault()});
$('edMir').addEventListener('click',()=>{ED.mirror=(ED.mirror+1)%4;edFill()});
$('edUndo').addEventListener('click',edUndo);$('edRedo').addEventListener('click',edRedo);$('edZi').addEventListener('click',()=>edZoom(1.5));$('edZo').addEventListener('click',()=>edZoom(1/1.5));
$('edVm').addEventListener('click',()=>{ED.vm=ED.vm==='boats'?'tanks':'boats';edFill();edRebuild();edMsg(ED.vm==='boats'?'This level is for boats: it shows up when Boats is picked.':'This level is for tanks.','good')});
$('edSize').addEventListener('click',()=>{// switch between a normal and a big arena: keeps what fits, centered
  const old=ED.rows,ow=GW,oh=GH,Z=SIZES[(SIZES.findIndex(z=>z.w===GW)+1)%SIZES.length];ED.hist=[];ED.redo=[];setDims(Z.w,Z.h);const dx=(GW-ow)>>1,dy=(GH-oh)>>1;
  const r=blankRows().map(row=>[...row]);for(let y=1;y<GH-1;y++)for(let x=1;x<GW-1;x++){const ox=x-dx,oy=y-dy;if(ox>0&&oy>0&&ox<ow-1&&oy<oh-1&&r[y][x]!=='S'){const ch=old[oy][ox];if(!(ch in SP_CH))r[y][x]=ch}}
  ED.rows=r.map(a=>a.join(''));resize();edFill();edRebuild();edMsg(Z.huge?'Huge arena: room for 8 tanks, and the camera follows the action.':Z.w>32?'Big arena: room for 8 tanks, so it needs 8 spawns.':'Normal arena: 4 spawns, up to 4 tanks.','good')});
$('edClear').addEventListener('click',()=>{edPush();ED.rows=blankRows();edRebuild()});
$('edName').addEventListener('input',e=>{ED.name=e.target.value.replace(/[^\w .'!?-]/g,'').slice(0,20);store.set('edDraft',{n:ED.name,rows:ED.rows})});
$('edLoad').addEventListener('change',e=>{const v=e.target.value;e.target.value='';if(!v)return;
  if(v==='new')edLoadLevel({rows:blankRows()},'');else if(v[0]==='b'){const m=MAPS[+v.slice(1)];if(m)edLoadLevel(m,m.n+' copy')}else{const l=userLevels()[+v.slice(1)];if(l)edLoadLevel(l,l.n)}});
$('edSave').addEventListener('click',()=>{if(edSave())edMsg(`Saved "${ED.name}". It's now in the Arena list under Game rules.`,'good')});
$('edTest').addEventListener('click',()=>{if(!edSave())return;const i=allMaps().findIndex(m=>m.user&&m.n===ED.name);if(i<0)return;
  const prevMap=mapIdx;mapIdx=i;saveLobby();ED.testing=true;$('editor').classList.add('hide');document.body.classList.remove('editing');state='menu';$('err').textContent='';playAnyway=true;try{tryStart()}finally{playAnyway=false}resize();
  if(state==='menu'){ED.testing=false;mapIdx=prevMap;state='edit';$('editor').classList.remove('hide');document.body.classList.add('editing');$('menu').classList.add('hide');edMsg('Can\'t test yet: '+($('err').textContent||'set up players in the lobby first.'),'bad');resize()}});
$('edExport').addEventListener('click',()=>{if(edProblem()){edMsg(edProblem(),'bad');return}const n=(ED.name||'my-level').trim().replace(/[^\w-]+/g,'-').toLowerCase()||'level';
  if(window.claude&&typeof window.claude.use==='function'){(async()=>{let dl=null;try{dl=await window.claude.use('downloads')}catch(e){}
    if(!dl){edMsg('Download isn\'t available here. Use Copy code instead.','bad');return}
    try{await dl.save({filename:n+'.ww0.json',data:levelCode()});edMsg(`Saved ${n}.ww0.json.`,'good')}catch(e){edMsg('Download was cancelled or blocked. Use Copy code instead.','bad')}})();return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([levelCode()],{type:'application/json'}));a.download=n+'.ww0.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);edMsg(`Downloaded ${n}.ww0.json. If nothing downloaded, use Copy code instead.`,'good')}catch(e){edMsg('Download is blocked here. Use Copy code instead.','bad')}});
$('edCopy').addEventListener('click',async()=>{const t=levelCode();let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
  if(!ok){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch(e){}ta.remove()}
  edMsg(ok?'Level code copied. Paste it in a message to share it, or press Ctrl+V in the editor to load one.':'Could not copy here, sorry. Try Download file.',ok?'good':'bad')});
$('edImport').addEventListener('click',()=>$('edFile').click());
$('edFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;if(f.size>20000){edMsg('That file is too big to be a level.','bad');return}
  f.text().then(t=>{const l=parseLevel(t);if(!l){edMsg('That file isn\'t a WW0 level.','bad');return}edPush();edLoadLevel(l,l.n);edMsg(`Opened "${l.n}". Save it to add it to your arenas.`,'good')})});
addEventListener('paste',e=>{if(state!=='edit'||(e.target&&e.target.tagName==='INPUT'))return;const l=parseLevel(e.clipboardData&&e.clipboardData.getData('text'));if(!l)return;e.preventDefault();edPush();edLoadLevel(l,l.n);edMsg(`Loaded "${l.n}" from the clipboard. Save it to add it to your arenas.`,'good')});
$('edDel').addEventListener('click',()=>{const ls=userLevels();const i=ls.findIndex(l=>l.n===ED.name);if(i<0){edMsg(ls.length?'Pick one of your saved levels (★) in "Load a level" first, then press Delete level.':'You have no saved levels yet.','bad');return}
  if(!ED.delArm||performance.now()-ED.delArm>3000){ED.delArm=performance.now();$('edDel').textContent=`Delete "${ED.name}"?`;edMsg('Press again to delete it for good.','bad');return}
  ls.splice(i,1);store.set('levels',ls);{const gi=MAPS.length+i;if(mapIdx===gi)mapIdx=-1;else if(mapIdx>gi)mapIdx--}store.set('lvOff',(store.get('lvOff',[])||[]).filter(x=>x!=='u:'+ED.name));saveLobby();edMsg(`Deleted "${ED.name}". The level stays open here until you load another one.`);ED.name=ED.name+' copy';edFill()});
// share links: the whole level packed into the link (run-length coded), so no server is needed
const SITE='https://0vler.github.io/WW0/';
function packLevel(name,rows,vm){const inner=rows.slice(1,rows.length-1).map(r=>r.slice(1,r.length-1)).join('').replace(/#/g,'W').replace(/\./g,'-');
  let out='';for(let i=0;i<inner.length;){let j=i;while(j<inner.length&&inner[j]===inner[i])j++;const n=j-i;out+=inner[i]+(n>1?n:'');i=j}
  return 'L='+encodeURIComponent(name.slice(0,20))+'~'+out+(vm==='boats'?'~b':'')}
function unpackLevel(h){const m=/^L=([^~]*)~([A-Za-z\-0-9]+)(~b)?$/.exec(h);if(!m)return null;let inner='';const re=/([A-Za-z\-])(\d*)/g;let t;
  while((t=re.exec(m[2]))){inner+=t[1].repeat(t[2]?Math.min(+t[2],LV_MAXIN):1);if(inner.length>LV_MAXIN)return null}
  const z=SIZES.find(z=>inner.length===(z.w-2)*(z.h-2));if(!z)return null;const gw=z.w,gh=z.h;inner=inner.replace(/W/g,'#').replace(/-/g,'.');
  const rows=[];for(let y=0;y<gh;y++){if(y===0||y===gh-1){rows.push('#'.repeat(gw));continue}rows.push('#'+inner.slice((y-1)*(gw-2),y*(gw-2))+'#')}
  let n='Shared level';try{n=decodeURIComponent(m[1]).slice(0,20)||n}catch(e){}
  return okRows(rows)?{n:n.replace(/[^\w .'!?-]/g,''),rows,vm:m[3]?'boats':undefined}:null}
$('edShare').addEventListener('click',async()=>{const p=edProblem();if(p){edMsg(p,'bad');return}
  const base=/^https?:/.test(location.protocol)&&!window.claude?location.href.split('#')[0]:SITE;const link=base+'#'+packLevel((ED.name||'My level').trim(),ED.rows,ED.vm);let ok=false;
  try{await navigator.clipboard.writeText(link);ok=true}catch(e){}
  if(!ok){const ta=document.createElement('textarea');ta.value=link;document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch(e){}ta.remove()}
  edMsg(ok?'Link copied! Anyone who opens it gets this level in their editor, ready to save and play.':'Could not copy the link here. Try Copy code instead.',ok?'good':'bad')});


/* the paint tools: one row of icons, each kind opens a small drop-down; the picked tool shows big in the corner */
const ED_GROUPS=[{g:'wall',n:'Walls',has:'#tq'},{g:'block',n:'Crates & cork',has:'xc'},{g:'o',n:'Hole',has:'o'},{g:'spawn',n:'Spawns',has:'S'},{g:'.',n:'Erase',has:'.'}];
function edSw(k,rot,big){const T=ED_TOOLS.find(x=>x[0]===k)||ED_TOOLS[0];const cl=k==='t'||k==='q'?'clip-path:'+SWT_CLIP[k][rot&3]+';':'';
  const sp=k==='S'?`background:${ED.spc?TEAM_C[ED.spc-1].c:'#ffb020'};border-radius:50%;`:`background:${T[2]};`;
  const ex=(k==='x'||k==='c')&&ED.exp?`box-shadow:inset 0 0 0 2px #d8322a;`:'';const hu=(k==='x'||k==='c'||k==='t'||k==='q')&&ED.under?`outline:2px solid #e8b02a;outline-offset:1px;`:'';
  return `<span class="swt${big?' big':''}" style="${sp}${cl}${ex}${hu}"></span>`}
function edToolName(){const k=ED.tool,T=ED_TOOLS.find(x=>x[0]===k);let n=T?T[1]:k;const dir=['top','right','bottom','left'];
  if(k==='t')n='Half wall ('+dir[ED.rot&3]+')'+(ED.under?' + hole':'');if(k==='q')n='Slant wall'+(ED.under?' + hole':'');if(k==='S')n=['Spawn','Red spawn','Blue spawn'][ED.spc|0];
  if(k==='x'||k==='c'){if(ED.exp)n='Explosive '+n.toLowerCase()+(ED.exp===2?' (1 hit)':'');if(ED.under)n+=' + hole under'}return n}
function edToolbar(){const cur=ED.tool;
  $('edTools').innerHTML=ED_GROUPS.map(G=>{const on=G.has.includes(cur);const k=on?cur:G.has[0];const multi=G.has.length>1||G.g==='spawn';
    return multi?`<button data-g="${G.g}" class="edg${on?' on':''}${ED.open===G.g?' open':''}" title="${G.n}" aria-haspopup="true" aria-expanded="${ED.open===G.g}">${edSw(k,ED.rot)}<span class="edgn">${G.n}</span> ▾</button>`
      :`<button data-t="${k}" class="edg${on?' on':''}" title="${G.n} (${ED_TOOLS.findIndex(x=>x[0]===k)+1})">${edSw(k,ED.rot)}<span class="edgn">${G.n}</span></button>`}).join('');
  const D=$('edDrop');let h='';
  if(ED.open==='wall')h=`<button data-t="#" class="${cur==='#'?'on':''}">${edSw('#')}Wall</button><b>Half</b><span class="edrot">${[0,1,2,3].map(r=>`<button data-t="t" data-r="${r}" class="${cur==='t'&&(ED.rot&3)===r?'on':''}" title="Half wall">${edSw('t',r)}</button>`).join('')}</span><b>Slant</b><span class="edrot">${[0,1,2,3].map(r=>`<button data-t="q" data-r="${r}" class="${cur==='q'&&(ED.rot&3)===r?'on':''}" title="Slant wall">${edSw('q',r)}</button>`).join('')}</span><b>Extras</b><button data-m="under" class="${ED.under?'on':''}" title="Half and slant walls sit over a hole: tanks can't drive in that square, shells fly over (H)">Hole under</button><small>R turns the piece</small>`;
  else if(ED.open==='block')h=`<button data-t="x" class="${cur==='x'?'on':''}">${edSw('x')}Crate</button><button data-t="c" class="${cur==='c'?'on':''}">${edSw('c')}Cork</button><b>Extras</b><button data-m="under" class="${ED.under?'on':''}" title="Crates and cork leave a hole when they break (H)">Hole under: ${ED.under?'On':'Off'}</button><button data-m="exp" class="${ED.exp?'on':''}" title="Explosive crates and cork (X)">Explosive: ${ED_EXP[ED.exp]}</button>`;
  else if(ED.open==='spawn')h=['Any team','Red team','Blue team'].map((n,i)=>`<button data-sp="${i}" class="${cur==='S'&&(ED.spc|0)===i?'on':''}"><span class="swt" style="background:${i?TEAM_C[i-1].c:'#ffb020'};border-radius:50%"></span>${n}</button>`).join('')+`<small>Red and blue spawns make a team level</small>`;
  D.innerHTML=h;D.classList.toggle('hide',!h);
  if(h){const b=document.querySelector(`#edTools [data-g="${ED.open}"]`);if(b){const r=b.getBoundingClientRect();D.style.left=Math.max(6,Math.min(innerWidth-D.offsetWidth-6,r.left))+'px';D.style.top=(r.bottom+4)+'px'}}
  $('edCur').innerHTML=`${edSw(cur,ED.rot,true)}<span><small>Painting with</small><b>${esc(edToolName())}</b></span>`;$('edRot').classList.toggle('hide',!(cur==='t'||cur==='q'))}
/* Turn: on the right edge, only while painting a piece that can turn (R does the same) */
$('edRot').addEventListener('click',()=>{ED.rot=(ED.rot+1)%4;edFill()});
