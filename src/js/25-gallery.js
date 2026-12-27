// ================= level gallery (website): Firebase Firestore over plain REST; players get an invisible anonymous sign-in so they can delete their own uploads =================
// admins: gallery IDs (anonymous uids) that may remove ANY level; the Firestore rules hold the same list
const GAL={admins:['65qnED2667hwZeJHcXCDs5cCqa92','KZdAulZBfHSOGJV47pg0sG8QSWI2'],key:'AIzaSyBJ4C7ktzYWTuoUp1MiHEkFgr6yuCcygN8',pid:'ww0-levels',list:[],next:null,mine:false,busy:false};
const GAL_DOCS=()=>`https://firestore.googleapis.com/v1/projects/${GAL.pid}/databases/(default)/documents`;
const BAD_NAMES=['my level','untitled','level','imported','new level','my level copy'];
const galNameOk=n=>{n=String(n||'').trim();return n.length>=3&&n.length<=20&&!BAD_NAMES.includes(n.toLowerCase())&&!/ copy$/i.test(n)&&!rudeName(n)};
// rude-name check (runs on this device, free): spots common swears and slurs, also with numbers or symbols for letters
const RUDE=atob('ZnVjayxmdWssZnVjLHNoaXQsc2hpdCxiaXRjaCxjdW50LGRpY2ssY29jayxwdXNzeSxhc3Nob2xlLGJhc3RhcmQsc2x1dCx3aG9yZSxmYWcsbmlnZyxuaWdhLHJldGFyZCxwZW5pcyx2YWdpbmEsYm9vYixkaWxkbyxwb3JuLHNleHksaG9ybnkscmFwZSxuYXppLGhpdGxlcixraWxsIHlvdXJzZWxmLGt5cyx3YW5rLHR3YXQscHJpY2ssZG91Y2hlLGphY2thc3MsY3VtLGN1bW1pbmcsdGl0cyxzcGVybSxkb3VjaGViYWcsbW90aGVyZixzdGZ1LHd0ZixmdWNrZXIsa2lrZSxjaGluayxzcGljLHdldGJhY2ssdHJhbm55LGR5a2UsY29vbg==').split(',');
const RUDE_WORD=new Set(['ass','arse','cum','tit','tits','fag','fags','coon','kys','wtf','stfu','dyke','spic','kike','prick','sexy','dick','dicks','cock','cocks','rape','raped','retard','retarded','chink','fuk','fuc','cunt']);
function rudeName(n){const low=String(n||'').toLowerCase();const k=low.replace(/0/g,'o').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/[4@]/g,'a').replace(/[5$]/g,'s').replace(/7/g,'t');
  const flat=k.replace(/[^a-z]/g,''),words=k.split(/[^a-z]+/).filter(Boolean);
  return RUDE.some(w=>w.includes(' ')?k.includes(w):RUDE_WORD.has(w)?words.includes(w):flat.includes(w))||words.some(w=>RUDE_WORD.has(w))}
async function galAuth(){let a=store.get('galAuth',null);
  if(a&&a.id&&a.exp>Date.now()+60000)return a;
  if(a&&a.rt){try{const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+GAL.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.rt)});const j=await r.json();
    if(j.id_token){a={uid:j.user_id,id:j.id_token,rt:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000};store.set('galAuth',a);return a}}catch(e){}}
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+GAL.key,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"returnSecureToken":true}'});const j=await r.json();
  if(!j.idToken)throw new Error('signin');a={uid:j.localId,id:j.idToken,rt:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000};store.set('galAuth',a);return a}
const galMyUid=()=>(store.get('galAuth',null)||{}).uid||'';
function galDoc(d){const f=d.fields||{},S=k=>f[k]&&f[k].stringValue||'';const rows=lvUnpack(S('p'));if(!rows)return null;
  return {id:d.name.split('/').pop(),n:cleanLvName(S('n')),by:cleanName(S('by')),rows,vm:rows.vm,w:rows[0].length,uid:S('uid'),t:Date.parse(d.createTime)||0,lk:Math.max(0,+(f.lk&&f.lk.integerValue)||0),rp:Math.max(0,+(f.rp&&f.rp.integerValue)||0),hd:!!(f.hd&&f.hd.booleanValue)}}
async function galLoad(more){if(GAL.busy)return;GAL.busy=true;$('galMsg').innerHTML='<i class="spin"></i>Loading…';
  try{const u=GAL_DOCS()+'/levels?pageSize=100&key='+GAL.key+(more&&GAL.next?'&pageToken='+encodeURIComponent(GAL.next):'');const r=await fetch(u);const j=await r.json();
    if(!r.ok)throw new Error(j.error&&j.error.message||'load');const add=(j.documents||[]).map(galDoc).filter(Boolean);
    GAL.list=more?GAL.list.concat(add):add;galSort();GAL.next=j.nextPageToken||null;galRender()}
  catch(e){$('galMsg').textContent=location.hostname.endsWith('github.io')||location.hostname==='localhost'?'Couldn\'t reach the gallery. Check your internet and press Refresh.':'The gallery works on the WW0 website (0vler.github.io/WW0), not here.';$('galGrid').innerHTML=''}
  GAL.busy=false}
// a small top-down picture of a level, drawn with the game's own block art
const MINI=document.createElement('canvas');
function drawMini(cv,rows){const gh=rows.length,gw=rows[0].length;MINI.width=gw*CELL;MINI.height=gh*CELL;const g=MINI.getContext('2d');const sd=seed;
  g.fillStyle='#3b4430';g.fillRect(0,0,MINI.width,MINI.height);g.fillStyle='rgba(255,255,230,.05)';for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)if((x+y)%2)g.fillRect(x*CELL,y*CELL,CELL,CELL);
  let k=0;for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const ch=rows[y][x],X=x*CELL,Y=y*CELL;
    if(ch==='#'){g.fillStyle='#8f8670';g.fillRect(X,Y,CELL,CELL);g.fillStyle='#b7ab8c';g.fillRect(X+2,Y+2,CELL-4,CELL-12)}
    else if(shK(ch)){if(ch in HSH_CH){g.fillStyle='#060705';g.fillRect(X+4,Y+4,CELL-8,CELL-8)}const P=shapePts(shK(ch),X,Y);g.fillStyle='#b7ab8c';g.strokeStyle='#8f8670';g.lineWidth=3;g.beginPath();P.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fill();g.stroke()}
    else if(ch==='o'){g.fillStyle='#060705';g.beginPath();g.arc(X+25,Y+25,21,0,7);g.fill()}
    else if(ch in BLK_CH){const f=BLK_CH[ch];drawBlock(g,y*gw+x,f,f&B_ONE?1:3,3,X+2,Y+2);if(f&B_EXP){g.strokeStyle='#d8322a';g.lineWidth=5;g.beginPath();g.moveTo(X+10,Y+8);g.lineTo(X+40,Y+34);g.moveTo(X+40,Y+8);g.lineTo(X+10,Y+34);g.stroke()}}
    else if(ch in SP_CH){const tm=SP_CH[ch],C=tm>=0?TEAM_C[tm]:COLORS[k++%MAXP];g.fillStyle=C.c;g.beginPath();g.arc(X+25,Y+25,16,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke()}}
  seed=sd;const c=cv.getContext('2d');c.imageSmoothingQuality='high';c.clearRect(0,0,cv.width,cv.height);
  const sc=Math.min(cv.width/MINI.width,cv.height/MINI.height),w=MINI.width*sc,h=MINI.height*sc;c.drawImage(MINI,(cv.width-w)/2,(cv.height-h)/2,w,h)}
function galSort(){const by=$('galSort').value;GAL.list.sort((a,b)=>by==='lk'?(b.lk-a.lk)||(b.t-a.t):by==='old'?a.t-b.t:b.t-a.t)}
// admins: find likes that a level's own maker gave it, and take them back (count and like record together)
async function galClearSelfLikes(btn){btn.disabled=true;btn.textContent='Checking…';let n=0,bad=0;
  try{const au=await galAuth(),H={Authorization:'Bearer '+au.id},root=`https://firestore.googleapis.com/v1/projects/${GAL.pid}/databases/(default)/documents`;
    for(const l of GAL.list){if(!l.lk||!l.uid)continue;const base=`projects/${GAL.pid}/databases/(default)/documents/levels/${l.id}`;
      const g=await fetch(`${root}/levels/${l.id}/likes/${l.uid}?key=${GAL.key}`,{headers:H});if(g.status!==200)continue;
      const r=await fetch(`${root}:commit?key=${GAL.key}`,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({writes:[{transform:{document:base,fieldTransforms:[{fieldPath:'lk',increment:{integerValue:'-1'}}]}},{delete:base+'/likes/'+l.uid,currentDocument:{exists:true}}]})});
      if(r.ok){n++;l.lk=Math.max(0,l.lk-1)}else bad++}
    btn.textContent=bad?`Removed ${n}, ${bad} failed (paste the new rules file?)`:`Removed ${n} self-like${n===1?'':'s'}`;galRender()}
  catch(e){btn.textContent='Couldn\'t check likes'}setTimeout(()=>{btn.disabled=false;btn.textContent='Clear self-likes'},6000)}
// likes: one per browser (anonymous id); the level's count and your like are written together so they always match
async function galLike(l,btn){const liked=new Set(store.get('galLiked',[])),on=!liked.has(l.id);btn.disabled=true;
  try{const au=await galAuth(),base=`projects/${GAL.pid}/databases/(default)/documents/levels/${l.id}`;
    const writes=[{transform:{document:base,fieldTransforms:[{fieldPath:'lk',increment:{integerValue:on?'1':'-1'}}]}},on?{update:{name:base+'/likes/'+au.uid,fields:{}},currentDocument:{exists:false}}:{delete:base+'/likes/'+au.uid,currentDocument:{exists:true}}];
    const r=await fetch(`https://firestore.googleapis.com/v1/projects/${GAL.pid}/databases/(default)/documents:commit?key=${GAL.key}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+au.id},body:JSON.stringify({writes})});
    if(!r.ok){const j=await r.json().catch(()=>({}));if(/ALREADY_EXISTS|NOT_FOUND|FAILED_PRECONDITION/.test(JSON.stringify(j))){if(on)liked.add(l.id);else liked.delete(l.id);store.set('galLiked',[...liked]);galRender();return}throw 0}
    l.lk=Math.max(0,l.lk+(on?1:-1));if(on)liked.add(l.id);else liked.delete(l.id);store.set('galLiked',[...liked].slice(-1000));galRender()}
  catch(e){btn.textContent='Couldn\'t like';btn.disabled=false}}
// admins hide levels (undoable: Unhide brings them back); players report levels once each
async function galHide(L,on){const au=await galAuth().catch(()=>null);if(!au){showNotice('Couldn\'t reach the gallery.',-1);return}let ok=0;
  for(const l of L){try{const r=await fetch(`${GAL_DOCS()}/levels/${encodeURIComponent(l.id)}?updateMask.fieldPaths=hd&key=${GAL.key}`,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+au.id},body:JSON.stringify({fields:{hd:{booleanValue:on}}})});if(r.ok){l.hd=on;ok++}}catch(e){}}
  showNotice(ok===L.length?`${on?'Hid':'Unhid'} ${ok} level${ok===1?'':'s'}.`:`${on?'Hid':'Unhid'} ${ok} of ${L.length}. Paste the latest gallery rules into Firebase if this keeps failing.`,-1);galRender()}
async function galClearRep(l){try{const au=await galAuth();const r=await fetch(`${GAL_DOCS()}/levels/${encodeURIComponent(l.id)}?updateMask.fieldPaths=rp&key=${GAL.key}`,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+au.id},body:JSON.stringify({fields:{rp:{integerValue:'0'}}})});
  if(!r.ok)throw 0;l.rp=0;showNotice(`Cleared the reports on "${l.n}".`,-1);galRender()}catch(e){showNotice('Couldn\'t clear the reports. Paste the latest gallery rules into Firebase.',-1)}}
async function galReport(l,btn){btn.disabled=true;btn.textContent='…';
  try{const au=await galAuth(),base=`projects/${GAL.pid}/databases/(default)/documents/levels/${l.id}`;
    const writes=[{transform:{document:base,fieldTransforms:[{fieldPath:'rp',increment:{integerValue:'1'}}]}},{update:{name:base+'/reports/'+au.uid,fields:{}},currentDocument:{exists:false}}];
    const r=await fetch(`https://firestore.googleapis.com/v1/projects/${GAL.pid}/databases/(default)/documents:commit?key=${GAL.key}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+au.id},body:JSON.stringify({writes})});
    const dup=!r.ok&&/ALREADY_EXISTS/.test(await r.text().catch(()=>''));if(!r.ok&&!dup)throw 0;if(r.ok)l.rp++;
    const S=new Set(store.get('galRep',[]));S.add(l.id);store.set('galRep',[...S].slice(-500));showNotice('Thanks. The gallery admins will take a look.',-1);galRender()}
  catch(e){btn.disabled=false;btn.textContent='Couldn\'t report'}}
function galRender(){const q=$('galQ').value.trim().toLowerCase(),sz=+$('galSize').value||0,me=galMyUid();const mineIds=new Set(store.get('galMine',[]));const adm=!!me&&GAL.admins.includes(me);const liked=new Set(store.get('galLiked',[]));
  const why=l=>[l.hd?'hidden':'',l.rp?`🚩 ${l.rp} report${l.rp>1?'s':''}`:'',rudeName(l.n)?'rude name?':'',rudeName(l.by)?'rude author name?':''].filter(Boolean);
  $('galRev').classList.toggle('hide',!adm);$('galSelfLk').classList.toggle('hide',!adm);if(adm)$('galRev').textContent=GAL.rev?'Review ✓':`Review (${GAL.list.filter(l=>why(l).length).length})`;$('galRevBox').classList.toggle('hide',!(adm&&GAL.rev));
  const L=GAL.list.filter(l=>(adm?(!GAL.rev||why(l).length):!l.hd)&&(!q||l.n.toLowerCase().includes(q)||l.by.toLowerCase().includes(q)||(adm&&l.id===q))&&(!sz||l.w===sz)&&(!GAL.mine||(me&&l.uid===me)||mineIds.has(l.id)));
  $('galMine').classList.toggle('on',GAL.mine);$('galMine').textContent=GAL.mine?'Mine ✓':'Mine';
  $('galMsg').textContent=adm&&GAL.rev&&!L.length?'Nothing to review right now.':GAL.list.length?`${L.length} level${L.length===1?'':'s'}${GAL.next?' so far':''}.`:'No levels yet. Make one in the Level editor and upload it from its Share menu.';
  const have=new Set(userLevels().map(l=>l.rows.join()));
  $('galGrid').innerHTML=L.slice(0,120).map(l=>`<div class="gcard${l.lk>0?' liked':''}${l.hd?' hid':''}" data-id="${l.id}">${adm&&why(l).length?`<div class="why">${why(l).map(esc).join(' · ')}</div>`:''}<div class="gpv"><canvas width="480" height="270" title="Tap to see it big"></canvas>${l.lk>0?`<span class="lkb">♥ ${l.lk}</span>`:''}</div><div class="gt"><b title="${esc(l.n)}">${esc(l.n)}</b>${adm||(me&&l.uid===me)?'':`<button data-g="rep" class="rep" title="Report this level to the gallery admins">${new Set(store.get('galRep',[])).has(l.id)?'Reported':'🚩'}</button>`}</div><small>${l.vm==='boats'?'⛵ Boats · ':''}${l.w>32?'Big':'Normal'} · ${spN(l.rows.join(''))} spawns${isTeamLv(l.rows)?' · Teams':''} · ${l.by?'by '+esc(l.by):'anonymous'} · ${new Date(l.t).toLocaleDateString()}</small>
    <div class="gb">${(me&&l.uid===me)||mineIds.has(l.id)?`<button class="like own" disabled title="Your level: others can like it">♥ ${l.lk}</button>`:`<button data-g="like" class="like${liked.has(l.id)?' on':''}" title="${liked.has(l.id)?'Unlike':'Like'}">${liked.has(l.id)?'♥':'♡'} ${l.lk}</button>`}<button data-g="play">▶ Play</button><button data-g="save" class="${have.has(l.rows.join())?'done':''}">${have.has(l.rows.join())?'Saved ✓':'Save'}</button><button data-g="edit">Edit</button>${adm?`<button data-g="hide" class="hidb">${l.hd?'Unhide':'Hide'}</button>${l.rp?`<button data-g="unrep" class="hidb" title="Remove all reports on this level">Clear 🚩${l.rp}</button>`:''}`:''}${(me&&l.uid===me)||adm?`<button data-g="del" class="del">Delete</button>`:''}</div>${adm?`<small class="gid">ID ${esc(l.id)}</small>`:''}</div>`).join('');
  $('galGrid').querySelectorAll('.gcard').forEach(el=>{const l=GAL.list.find(x=>x.id===el.dataset.id);if(l)drawMini(el.querySelector('canvas'),l.rows)});
  $('galMore').classList.toggle('hide',!GAL.next)}
function galSave(l){const ls=userLevels();let i=ls.findIndex(x=>x.rows.join()===l.rows.join());
  if(i<0){let n=l.n,k=2;while(ls.some(x=>x.n===n)||MAPS.some(m=>m.n===n))n=l.n.slice(0,17)+' '+k++;ls.push(l.vm==='boats'?{n,rows:l.rows.slice(),vm:'boats'}:{n,rows:l.rows.slice()});store.set('levels',ls);i=ls.length-1}return MAPS.length+i}
