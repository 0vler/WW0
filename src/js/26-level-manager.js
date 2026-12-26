// ---- level manager: every level on this device
function lmList(){const ul=userLevels();return allMaps().map((m,i)=>({m,i,user:!!m.user,rows:levelRows(m)}))}
function lmUnique(n){const ls=userLevels();let k=2,b=n.slice(0,17),o=n.slice(0,20);while(ls.some(x=>x.n===o)||MAPS.some(m=>m.n===o))o=b+' '+k++;return o}
function lmRender(){const q=$('lmQ').value.trim().toLowerCase(),f=$('lmF').value,off=store.get('lvOff',[])||[];
  const L=lmList().filter(o=>(!q||o.m.n.toLowerCase().includes(q))&&(!f||(f==='b')!==o.user));
  $('lmGrid').innerHTML=L.map(o=>{const n=spN(o.rows.join('')),inS=!off.includes(lvKey(o.m)),sel=mapIdx===o.i;
    return `<div class="gcard${sel?' sel':''}" data-i="${o.i}"><canvas width="320" height="180"></canvas><div class="gt"><b title="${esc(o.m.n)}">${esc(o.m.n)}</b></div><small>${mapMode(o.m)==='boats'?'⛵ Boats · ':''}${o.user?'':'Built-in · '}${o.rows.length>22?'Huge':o.rows.length>18?'Big':'Normal'} · ${n} spawns${isTeamLv(o.rows)?' · Teams':''}</small>
    <div class="gb"><button data-l="play">${sel?'✓ Selected':'▶ Play'}</button><button data-l="shuf" class="${inS?'done':''}" title="Can come up when the arena is Random">${inS?'In Random ✓':'Not in Random'}</button><button data-l="pl" title="Add to a playlist">＋ Playlist</button><button data-l="edit">Edit</button><button data-l="dup">Duplicate</button><button data-l="link">Copy link</button>${o.user?`<button data-l="up">Upload</button><button data-l="del" class="del">Delete</button>`:''}</div></div>`}).join('');
  $('lmGrid').querySelectorAll('.gcard').forEach(el=>{const o=L.find(x=>x.i===+el.dataset.i);if(o)drawMini(el.querySelector('canvas'),o.rows)});
  if(!$('lmMsg').dataset.keep)$('lmMsg').textContent=`${L.length} level${L.length===1?'':'s'}.`;$('lmMsg').dataset.keep=''}
function lmSay(t){$('lmMsg').textContent=t;$('lmMsg').dataset.keep='1'}
function openLevels(){initAudio();$('menu').classList.add('hide');$('lvMgr').classList.remove('hide');lmTab(LM_TAB)}
function closeLevels(){$('lvMgr').classList.add('hide');$('menu').classList.remove('hide');renderLobby()}
$('lmOpen').addEventListener('click',openLevels);$('lmBack').addEventListener('click',closeLevels);
$('lmQ').addEventListener('input',lmRender);$('lmF').addEventListener('change',lmRender);
$('lmNew').addEventListener('click',()=>{$('lvMgr').classList.add('hide');openEditor(false);setDims(32,18);edLoadLevel({rows:blankRows()},'')});
$('lmGrid').addEventListener('click',async e=>{const b=e.target.closest('button[data-l]');if(!b)return;const i=+b.closest('.gcard').dataset.i,m=allMaps()[i];if(!m)return;const a=b.dataset.l,rows=levelRows(m);
  if(a==='play'){if(mapMode(m)!==VMODE)setVMode(mapMode(m));mapIdx=i;saveLobby();closeLevels();$('rulesBox').open=true;rulesTab('a');showNotice(`Arena set to "${m.n}". Press Play!`,-1);hostSend(performance.now(),true)}
  else if(a==='pl'){plPop(b,i);return}
  else if(a==='shuf'){let off=store.get('lvOff',[])||[];const k=lvKey(m);off=off.includes(k)?off.filter(x=>x!==k):[...off,k];store.set('lvOff',off);lmRender()}
  else if(a==='edit'){$('lvMgr').classList.add('hide');openEditor(false);edLoadLevel(m,m.user?m.n:lmUnique(m.n+' edit'));edMsg(m.user?`Editing "${m.n}". Save keeps your changes.`:`Editing a copy of "${m.n}". Save it to keep it.`,'good')}
  else if(a==='dup'){const ls=userLevels(),n=lmUnique(m.n+' copy');ls.push(mapMode(m)==='boats'?{n,rows,vm:'boats'}:{n,rows});store.set('levels',ls);lmSay(`Made "${n}".`);lmRender()}
  else if(a==='link'){const base=/^https?:/.test(location.protocol)&&!window.claude?location.href.split('#')[0]:SITE;const link=base+'#'+packLevel(m.n,rows,mapMode(m));let ok=false;try{await navigator.clipboard.writeText(link);ok=true}catch(_){}
    if(!ok){const ta=document.createElement('textarea');ta.value=link;document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch(_){}ta.remove()}lmSay(ok?`Link to "${m.n}" copied. Anyone who opens it gets the level in their editor.`:link)}
  else if(a==='up')openUpload(rows,m.n,'mgr');
  else if(a==='del'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Delete for good?';setTimeout(()=>{if(b.isConnected){b.dataset.arm='';b.textContent='Delete'}},3500);return}
    const ls=userLevels(),k=ls.findIndex(l=>l.n===m.n);if(k<0)return;ls.splice(k,1);store.set('levels',ls);store.set('lvOff',(store.get('lvOff',[])||[]).filter(x=>x!==lvKey(m)));
    if(mapIdx===i)mapIdx=-1;else if(mapIdx>i)mapIdx--;saveLobby();lmSay(`Deleted "${m.n}" from this device.`);lmRender()}});
function openGallery(){initAudio();$('menu').classList.add('hide');$('gallery').classList.remove('hide');galLoad(false)}
function closeGallery(){$('gallery').classList.add('hide');$('menu').classList.remove('hide');renderLobby()}
$('galOpen').addEventListener('click',openGallery);$('galBack').addEventListener('click',closeGallery);
$('galRef').addEventListener('click',()=>galLoad(false));$('galMore').addEventListener('click',()=>galLoad(true));
$('galSelfLk').addEventListener('click',e=>galClearSelfLikes(e.currentTarget));
$('galIdB').addEventListener('click',async()=>{const o=$('galId');o.textContent='…';try{const au=await galAuth();o.textContent=au.uid+(GAL.admins.includes(au.uid)?' (admin)':'');try{await navigator.clipboard.writeText(au.uid);o.textContent+=' copied'}catch(e){}}catch(e){o.textContent='Couldn\'t reach the gallery.'}});
$('galQ').addEventListener('input',galRender);$('galRev').addEventListener('click',()=>{GAL.rev=!GAL.rev;galRender()});
$('galIdsGo').addEventListener('click',()=>{const ids=$('galIds').value.split(/[\s,]+/).filter(Boolean);const L=GAL.list.filter(l=>ids.includes(l.id));if(!L.length){showNotice('None of those IDs are loaded. Press Load more first, or check the IDs.',-1);return}galHide(L,true);$('galIds').value=''});$('galSort').addEventListener('change',()=>{galSort();galRender()});$('galSize').addEventListener('change',galRender);$('galMine').addEventListener('click',()=>{GAL.mine=!GAL.mine;galRender()});
$('galGrid').addEventListener('click',async e=>{const b=e.target.closest('button[data-g]');if(!b)return;const id=b.closest('.gcard').dataset.id,l=GAL.list.find(x=>x.id===id);if(!l)return;const a=b.dataset.g;
  if(a==='like'){galLike(l,b);return}
  if(a==='hide'){galHide([l],!l.hd);return}
  if(a==='unrep'){galClearRep(l);return}
  if(a==='rep'){if(new Set(store.get('galRep',[])).has(l.id))return;if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Report it?';setTimeout(()=>{if(b.isConnected&&b.textContent==='Report it?'){b.dataset.arm='';b.textContent='🚩'}},3500);return}galReport(l,b);return}
  if(a==='save'){galSave(l);galRender()}
  else if(a==='play'){const gi=galSave(l);if(mapMode(l)!==VMODE)setVMode(mapMode(l));mapIdx=gi;saveLobby();closeGallery();$('rulesBox').open=true;$('err').textContent='';showNotice(`Arena set to "${allMaps()[mapIdx].n}". Press Play!`,-1);hostSend(performance.now(),true)}
  else if(a==='edit'){$('gallery').classList.add('hide');openEditor(false);edLoadLevel({rows:l.rows,vm:l.vm},l.n+' remix'.slice(0,Math.max(0,20-l.n.length)));edMsg(`Opened "${l.n}". Change it and save it as your own.`,'good')}
  else if(a==='del'){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Delete for good?';setTimeout(()=>{if(b.isConnected){b.dataset.arm='';b.textContent='Delete'}},3500);return}
    b.textContent='Deleting…';try{const au=await galAuth();const r=await fetch(`https://firestore.googleapis.com/v1/projects/${GAL.pid}/databases/(default)/documents/levels/${encodeURIComponent(id)}?key=${GAL.key}`,{method:'DELETE',headers:{Authorization:'Bearer '+au.id}});
      if(!r.ok)throw 0;GAL.list=GAL.list.filter(x=>x.id!==id);galRender();showNotice(`Deleted "${l.n}" from the gallery.`,-1)}catch(err){b.textContent='Couldn\'t delete';}}});
// upload from the editor
const isBuiltin=rows=>MAPS.some(m=>levelRows(m).join()===rows.join());
async function galExists(pack){try{const r=await fetch(GAL_DOCS()+':runQuery?key='+GAL.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'levels'}],where:{fieldFilter:{field:{fieldPath:'p'},op:'EQUAL',value:{stringValue:pack}}},limit:1}})});
  const j=await r.json();const d=Array.isArray(j)&&j.find(x=>x.document);return d?((d.document.fields.n||{}).stringValue||'a level'):null}catch(e){return null}}
function openUpload(rows,name,from){$('edMenu').classList.add('hide');
  if(!Array.isArray(rows)){const p=edProblem();if(p){edMsg('Fix this before uploading: '+p,'bad');return}rows=ED.rows;name=ED.name;from='ed'}
  const say=(t)=>from==='ed'?edMsg(t,'bad'):($('lmMsg').textContent=t);
  if(isBuiltin(rows)){say('Built-in levels come with every copy of WW0, so they can\'t be uploaded. Change something first to make it your own.');return}
  GAL.up={rows:rows.slice(),from,vm:from==='ed'?ED.vm:(rows.vm||(allMaps().find(m=>m.user&&m.rows.join()===rows.join())||{}).vm)};
  $('guName').value=galNameOk(name)?name:'';$('guBy').value=store.get('galBy','')||'';$('guOk').checked=false;$('guErr').textContent='';drawMini($('galUpPrev'),rows);guCheck();$('galUp').classList.remove('hide');
  galExists(lvPack(rows,GAL.up.vm)).then(n=>{if(n&&GAL.up&&GAL.up.rows===GAL.up.rows){GAL.up.dupe=n;guCheck()}})}
function guCheck(){const n=$('guName').value.trim(),dupe=GAL.up&&GAL.up.dupe;const ok=galNameOk(n)&&$('guOk').checked&&!dupe;$('guGo').disabled=!ok;$('guGo').style.opacity=ok?1:.5;
  $('guErr').textContent=dupe?`This exact level is already in the gallery (as "${dupe}").`:!n?'Give your level a name first.':rudeName(n)?'That name isn\'t allowed in the gallery. Pick another one.':!galNameOk(n)?'Pick a real name (3 to 20 letters), not "My level" or "Untitled".':!$('guOk').checked?'Tick the box to confirm.':''}
['guName','guBy'].forEach(id=>$(id).addEventListener('input',e=>{e.target.value=id==='guName'?e.target.value.replace(/[^\w .'!?-]/g,'').slice(0,20):cleanName(e.target.value);guCheck()}));
$('guOk').addEventListener('change',guCheck);$('guCancel').addEventListener('click',()=>$('galUp').classList.add('hide'));
$('edUpload').addEventListener('click',()=>openUpload());
$('guGo').addEventListener('click',async()=>{guCheck();if($('guGo').disabled)return;const n=$('guName').value.trim(),by=cleanName($('guBy').value).trim();store.set('galBy',by);
  $('guGo').disabled=true;$('guGo').textContent='Uploading…';
  try{const au=await galAuth();const body={fields:{n:{stringValue:n},by:{stringValue:by},p:{stringValue:lvPack(GAL.up.rows,GAL.up.vm)},w:{integerValue:String(GAL.up.rows[0].length)},uid:{stringValue:au.uid}}};
    const r=await fetch(GAL_DOCS()+'/levels?key='+GAL.key,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+au.id},body:JSON.stringify(body)});const j=await r.json();
    if(!r.ok)throw new Error(j.error&&j.error.message||'upload');const id=j.name.split('/').pop();store.set('galMine',[...store.get('galMine',[]),id].slice(-200));
    $('galUp').classList.add('hide');if(GAL.up.from==='ed'){ED.name=n;edSave();edMsg(`Uploaded "${n}" to the gallery. Anyone can find it in Level gallery now.`,'good')}else{$('lmMsg').textContent=`Uploaded "${n}" to the gallery.`;lmRender()}}
  catch(e){$('guErr').textContent=/permission/i.test(e.message)?'The gallery said no. Check the name, or the level may be too big.':location.hostname.endsWith('github.io')||location.hostname==='localhost'?'Upload failed. Check your internet and try again.':'Uploading works on the WW0 website (0vler.github.io/WW0), not here.'}
  $('guGo').textContent='Upload';guCheck()});
function renderOnline(){
  const el=$('online');let h='<b>Play online</b>';
  if(NET.ok===null)h+='<span class="note"><i class="spin"></i>Connecting…</span>';
  else if(!NET.ok)h+='<span class="note">Online play works when WW0 is open on claude.ai or on its website.</span>';
  else if(NET.mode==='host'){const n=NET.presentNow?NET.presentNow.size:0;const link=gameLink();
    h+=`<div class="hcode"><div class="hcl"><small>Game code</small><span class="code bigc">${esc(NET.code.slice(4).toUpperCase())}</span><span class="hcb"><button class="ghost" data-a="link">📋 Copy link</button><button class="ghost" data-a="stop">Stop hosting</button></span></div><div class="qrw" title="Scan with a phone camera to join">${qrSVG(link,104)}<small>Scan to join</small></div></div>
      ${friendList()}<span class="note">${n?`${n} friend${n>1?'s':''} connected.`:'Waiting for friends.'} They open WW0 and enter the code, or open <span style="user-select:text;-webkit-user-select:text;color:var(--ink)">${esc(link)}</span>.${NET.p2p?' Anyone with the link can join, no account needed.':' Share WW0 with them first (Share menu at the top of the page on claude.ai).'}</span>`}
  else{const lg=store.get('lastGame',null);if(lg&&/^ww0-[a-z0-9]{4}$/.test(lg.c)&&Date.now()-lg.t<900000)h+=`<button class="go" data-a="rejoin" data-c="${lg.c}" style="margin:0;padding:8px 14px">Rejoin ${esc(lg.c.slice(4).toUpperCase())}</button>`;
    h+=`<div class="otiles"><button class="otile" data-a="qp" title="Play online with anyone who is looking for a match"><b class="obolt">⚡</b><span>Quick play</span><small>Play with anyone online</small></button><button class="otile" data-a="host"><span>Host a game</span><small>Friends join with a code</small></button><div class="otile ojoin"><b>🔑</b><span>Join a game</span><div class="ojr"><input id="jcode" maxlength="8" placeholder="CODE" autocomplete="off" spellcheck="false" aria-label="Game code"><button class="ghost" data-a="join">Join</button></div></div></div>`}
  el.innerHTML=h;renderShare();
}
$('online').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;initAudio();SFX.blip(1.2);const a=b.dataset.a;
  if(a==='qp')qpFind();else if(a==='host')hostGame();else if(a==='join')joinGame($('jcode').value);else if(a==='rejoin')joinGame(b.dataset.c);else if(a==='stop')leaveGame();
  else if(a==='link'){const link=gameLink();try{navigator.clipboard.writeText(link).then(()=>{b.textContent='Copied'},()=>{b.textContent='Copy failed'})}catch(_){b.textContent='Copy failed'}}});
$('online').addEventListener('keydown',e=>{if(e.target.id==='jcode'&&e.key==='Enter')joinGame(e.target.value)});

/* gallery: tap a preview to see the level full screen */
$('galGrid').addEventListener('click',e=>{const c=e.target.closest('.gpv canvas');if(!c)return;const id=c.closest('.gcard').dataset.id,l=GAL.list.find(x=>x.id===id);if(!l)return;galFull(l)});
function galFull(l){let el=$('galFull');if(!el){el=document.createElement('div');el.id='galFull';el.setAttribute('role','dialog');el.addEventListener('click',galFullClose);document.body.appendChild(el)}
  el.innerHTML=`<canvas width="1600" height="900"></canvas><b>${esc(l.n||'Level')}</b><small>${l.by?'by '+esc(l.by)+' · ':''}tap anywhere to close</small>`;el.classList.remove('hide');drawMini(el.querySelector('canvas'),l.rows);SFX.blip&&SFX.blip(1.3)}
function galFullClose(){const el=$('galFull');if(el&&!el.classList.contains('hide')){el.classList.add('hide');return true}return false}
addEventListener('keydown',e=>{if(e.key==='Escape'&&galFullClose())e.stopImmediatePropagation()},true);
