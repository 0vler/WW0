// settings: reachable from the menu, the pause menu and a friend's menu
let setFrom=null;
function openSettings(){recUI();const from=['menu','pause','gleave','guest'].find(id=>!$(id).classList.contains('hide'));setFrom=from||null;if(from)$(from).classList.add('hide');
  $('sMus').value=Math.round(VOLM*100);$('sSfx').value=Math.round(VOLS*100);renderSettings();{const b=$('sUp');b.textContent='Check now';delete b.dataset.ready;$('sUpInfo').textContent='v'+VERSIONS[0][0]}$('settings').classList.remove('hide')}
function renderSettings(){$('sShake').textContent=SHAKE_LV>=1?'Full':SHAKE_LV>0?'Low':'Off';$('sCam').textContent=cam.on?'On':'Off';$('sFlash').textContent=FLASH_LOW?'On':'Off';$('sSym').textContent=SYM_ON?'On':'Off';$('sPtr').textContent=PTR_ON?'On':'Off'}
$('sFlash').addEventListener('click',()=>{FLASH_LOW=!FLASH_LOW;localStorage.setItem('ww0.flash',FLASH_LOW?'1':'0');renderSettings()});
$('sPtr').addEventListener('click',()=>{PTR_ON=!PTR_ON;localStorage.setItem('ww0.tptr',PTR_ON?'1':'0');renderSettings()});
$('sSym').addEventListener('click',()=>{SYM_ON=!SYM_ON;localStorage.setItem('ww0.sym',SYM_ON?'1':'0');renderSettings();if(tanks.length)hud()});
let howFrom=null;
// ---- version log: newest first. Add a line here with every update ----
const VERSIONS=[
['0.65','Dec 20','Bug fixes',['The ground always matches the mode: no more tank ground with ripples, or water without them, after switching Tanks/Boats','Level editor on phones and iPads: one finger always places blocks (a lost touch could make it think two fingers were down and pan or zoom)','Menu music starts on your first tap anywhere, instead of waiting for a match']],
['0.64','Dec 20','Boat music and sounds',['Boats have their own music: Harbor on the menu, Tide, Squall and Reef in battle, and Storm when a round gets close. Rolling sea rhythm, squeezebox lead and waves washing underneath','Music follows the mode you pick, and online guests hear the host\'s mode','Boat sounds: water rushing past the hull, splashes as you cruise, wood and water when you hit walls, a heavy crunch when ramming, a big splash and bubbles when a boat sinks, and shells plop into the water','Removed the dot on the boat\'s nose']],
['0.63','Dec 20','Blind close-up fix',['Blind: name tags and effects fade out smoothly again, like before','Blind: a player right behind a thin wall stays hidden, even when very close']],
['0.62','Dec 20','Bow waves, ripples, sinking',['Boats throw a wispy V of spray out to the sides of the nose','The water has small rings that spread and fade, like real ripples','Boats blow up with a splash, then slowly sink','Blind: other players show the moment any part of them comes into view','Blind: bots can no longer see farther than your own screen shows, and guess less well where you are','Boat bots react slower, aim sloppier, dodge less and cruise below full speed (more so on easier levels)','Aim pointer and red gun line stay still while the game is paused']],
['0.61','Dec 20','Blind fixes and boat polish',['Blind: players behind walls stay hidden, and only the actual shape of half and slanted blocks lights up','Calmer water that shimmers in place instead of sliding','Reversing boats leave their wake from the front','Bow spray only shows when going forward, as two thin curls','Rapid fire kicks back less, boats much less','Slimmer plane picture on the Planes card']],
['0.60','Dec 20','Boat rules and fixes',['Each mode has its own rules box: Boat rules adds Ramming (Off/On/Strong), Waves and Gun speed, and remembers its own power up picks','Profile stats are kept separately for Tanks and Boats','Boat hitbox now matches the hull: longer and a little narrower','Pulling straight back on a boat brakes and reverses instead of spinning you around','Speed power up gives boats much quicker acceleration','The water ripples and moves, and boat wakes are smooth for everyone','Online: boats no longer look like they drive sideways for other players','Online: kicking one copy of a friend who joined twice no longer kicks both']],
['0.59','Dec 20','Boat levels online',['Boat levels stay boat levels when you upload them to the gallery or share them in a party','Gallery cards show which levels are for boats, and playing one switches to Boats','Boats no longer take damage from hitting walls or rocks','Ramming: hit a boat\'s side with your front and only they get hurt; front into front hurts both; side scrapes do nothing','Gamepad and touch players see a pointer where they are aiming while the gun is still turning','Cleaner Boats and Planes cards']],
['0.58','Dec 19','Smarter boat AI',['AI boats slow down for sharp turns and brake before walls, so they crash far less','Getting knocked into a wall by a shell no longer counts as a crash, and boats get pushed less when hit']],
['0.57','Dec 19','Boat arenas',['4 boat arenas: Harbor, Archipelago, Docks and Lagoon (big). Tanks and boats each have their own arena list','Level editor: a For: Tanks / Boats button, so your levels show up in the right mode. Share links remember it too','The level manager marks boat levels, and Play switches to the right mode']],
['0.56','Dec 19','Boats: crashes and waves',['Boats: hitting a wall fast costs 1 health (light bumps are free) and you bounce off','Ramming another boat hurts both of you, and the one that gets hit takes more when you come in fast. New ram icon in the kill feed','Fast boats leave a wake that pushes nearby boats around']],
['0.55','Dec 19','Boats (first try)',['New: pick Tanks or Boats at the top of the menu. Switching keeps every player, color, name and AI, and each mode remembers its own rules','Boats glide and drift, steer best when moving, and have half as much health again','Boat guns turn slowly and only fire once they line up with your aim. A red dotted line shows where the gun points until then','Water arenas for boats (the same maps for now; boat maps come later)','The touch aim pointer now shows up for friends playing online, and can be turned off in Settings']],
['0.54','Dec 19','Groundwork',['Under the hood: the game is now built from smaller pieces and has a vehicle system, ready for boats and planes. Tanks play exactly the same']],
['0.53','Dec 19','Aim before Go',['You can turn your turret during the countdown at the start of a round (no driving or shooting until Go!). Works the same for everyone online, and nothing moves while the game is paused']],
['0.52','Dec 19','More bug fixes',['Pausing during the countdown at the start of a round now starts that countdown over, instead of playing two countdowns','Switching to another window during the 3, 2, 1 after unpausing now pauses the game again']],
['0.51','Dec 19','Bug fixes',['Settings or How to play opened from the pause menu no longer stay on screen when the game starts again','Escape (and the gamepad back button) closes any open screen first','Deleting a level in the editor no longer changes which arena is picked in the lobby','When the AI takes over your tank, its shots no longer count in your profile stats','Lit explosive blocks go out once the round is decided, so they can\'t kill the winner','Phones: a Play button stays in reach while you scroll the menu, and Continue / Rematch stay at the bottom of the screen','Pause menu buttons line up on phones']],
['0.50','Dec 17','More human bots',['Bots now play more like people, based on a recording of real matches: they fire into corners and lanes where they last saw you, aim more at where you are than where you are going, and sometimes forget their own shot can bounce back','Each bot level is still as hard as before (checked with bot-vs-bot tests)','Bots shoot while moving more','Play recorder: round results now include the final kill']],
['0.49','Dec 17','Quick play hosting',['Quick play picks the player with the best connection to everyone as the host','If the quick play host leaves or drops, another player takes over and the match carries on with the same scores (the unfinished round starts again)','Players test their connection to each other in the quick play lobby','Rounds end cleanly: shells still flying disappear once the round is decided']],
['0.48','Dec 17','Small changes',['Typing on phones works better','Music tweaks','Smarter power up choices','WARDEN: nothing to report. please move along.','A few things got harder']],
['0.47','Dec 17','Phone fixes',['The keyboard stays open when you type in text boxes on phones','Text no longer hides under the top of the screen','You can scroll text up above the keyboard']],
['0.46','Dec 17','Sounds and fixes',['A sound for the crown landing on the winner','New round win and match win sounds','iPhone home screen app: menus stay below the status bar and scroll all the way up','process 0 patched','Menus stay clear of the corner buttons','Check for updates in Settings, so the app can update without closing it']],
['0.45','Dec 17','Crowns and split screen',['Quick play: after each round everyone presses Ready (or a 15 s timer runs out), the host has no Continue button','Glowing crown in the winner\'s color, with a little animation','Several players on one device: the screen splits, zoomed on each tank, then merges as it zooms out','added: "bob"','More than 4 players on one device: a ring in your color shrinks onto your tank','Online guests now get the zoom onto their own tank each round','Blind: blocks fade in and out smoothly with soft edges']],
['0.43','Dec 17','Who did what',['Exploding crate icon in kill and hit messages, credited to whoever set it off','Players who are out get a red glow and a crossed-out name','"N left" counter at the top (Red v Blue in Teams)','Screen shake is capped, softer on small screens, and big chains add less','Screen shake setting: Full / Low / Off','Names and buttons stay clear of phone notches and rounded corners']],
['0.42','Dec 17','Smarter play recorder',['Records bots too, so they can be compared with people in the same match','Records what each player can actually see','40 samples a second to catch quick turns','Every shot: where it went, bounces, and what it hit','Hits, power up grabs and crates breaking','Skill tag for each player (New, Casual, Good, Expert) in Settings']],
['0.41','Dec 17','Quick play fixes',['Lobby waits until everyone is ready, then counts down from 5','Anyone idle for 15 s counts as ready, and it starts after 2 minutes at the latest','Rules shown as a list: tap one to see its choices and ask for a change','Pick controls, color and profile right in the lobby','Two lobbies opened at the same time now join into one','Clear message and Try again when a game code can\'t connect','Extra connection helpers for tricky networks','Blind: the circle round your tank stops at walls','Blind: blocks you can see are lit up','Recordings now save every rule']],
['0.40','Dec 16','Quick play',['⚡ Quick play: find a match with anyone online','Lobby with a 30 second timer or ready-up','Vote on the game style and on AI filling empty spots','Ask to change any rule or the AI level, everyone can accept or decline','Built-in arenas and quick chat only, the host has no extra powers']],
['0.39','Dec 16','Gallery moderation',['Report button on gallery levels','Admins can hide and unhide levels (nothing is lost)','Review list: hidden, reported and rude-looking names','Rude level names can\'t be uploaded','Admins can clear reports']],
['0.38','Dec 16','Gallery sorting and likes',['Sort the gallery by oldest','Liked levels stand out with a heart badge']],
['0.37','Dec 16','Version log and live stats',['This version log (in How to play)','Version number on the menu','Profile stats count as they happen, even if you quit','Profiles show finished matches out of started']],
['0.36','Dec 16','Team levels, profiles, color requests',['Team levels: paint red and blue spawns in the editor','Ask for any of the 8 colors in a party, the owner can give it or keep it','Player profiles with name, favorite color, controls and stats','Bamboozled trap power up (off by default) and Mystery power ups','Host can quit from round results, guests can leave','Crosshair for touch players','Fix: after dying in Blind, every tank\'s vision now shows']],
['0.35','Dec 16','Likes and a clearer kill feed',['Like levels in the gallery and sort by most liked','Hits show in the kill feed, kills glow and stay longer','Skull on dead players\' names','Blind: explosions show through the dark, player list under the countdown','Round starts zoomed in on your tank when you play alone','Pause button for full screen']],
['0.34','Dec 16','Bot tuning and presets',['Bots tuned with a test bench: each level measured, Easy is easier','Rule presets (Classic, Chaos, One shot, Hide and seek)','Tidier menu buttons','Controller list only shows real controllers']],
['0.33','Dec 16','Level manager and Blind fixes',['Level manager: play, shuffle, edit, copy, upload and delete levels','Play anyway on levels with too few spawns','Blind mode: real darkness, see everyone after you die','Bots use gaps between half walls','Tense music stops after the round']],
['0.32','Dec 16','Blind mode and any player count',['Blind vision mode: only see what your turret faces','2 to 8 players on any arena (extra spawns get added)','Walls and shapes join with one texture','Editor zoom (pinch, wheel, buttons) and new layout','Game rules in tabs']],
['0.31','Dec 16','Half and slanted walls',['Half walls and slanted walls (shots bounce off their faces)','Crate chain reach rule','Random power up spots option','Fix: stray shot at the start of a round']],
['0.30','Dec 16','Gallery admin',['Gallery ID button','Admins can remove gallery levels']],
['0.29','Dec 16','Level gallery',['Upload levels from the editor','Browse everyone\'s levels with previews','Play, save, edit, or delete your own']],
['0.28','Dec 16','Play recorder',['Play recorder in Settings (records how people play, to make bots more human)','Records online friends too, with ping','Host can lock names while recording']],
['0.27','Dec 16','Five bot levels',['Bot levels: Easy, Normal, Hard, Insane, Brutal','Smoother, more human bot aim and driving']],
['0.26','Dec 16','Sharing and full screen',['Share your levels with the party','Full screen button','Install WW0 as an app']],
['0.25','Dec 16','Smoother online play',['Your own tank reacts instantly online','Smoother movement on bad connections','Triple shot and rapid fire fixes']],
['0.24','Dec 16','Power ups',['8 power ups: speed, big shell, rapid fire, repair, explosive shell, aim laser, shield, triple shot','New shell look','Intense music when a round is close','Crate blast size rule, big arena option','Tidier level editor']],
['0.23','Dec 16','Gamepad cursor',['Controllers move an on-screen cursor in menus','One Player/AI button per slot']],
['0.22','Dec 15','Full gamepad support',['Use every menu with a controller','Xbox, PlayStation and Switch button pictures']],
['0.21','Dec 15','Fix pass',['Shows who paused, they can resume','3-2-1 after unpausing','Phone layout fixes','Rules and How to play for friends']],
['0.20','Dec 15','Party polish',['Round stats with host Continue','Chat and quick messages','Auto rejoin, ready up, ping','Pause requests','Settings and How to play screens']],
['0.19','Dec 15','Up to 8 players',['8 tanks and 8 colors','Big arenas with 8 spawns','Camera zooms gently to fit everyone']],
['0.18','Dec 15','Multiplayer cleanup',['Rejoin your own tank','Kick confirm, join and leave notices','Swap colors','Player list in pause']],
['0.17','Dec 15','Online rejoin',['Friends get their own tank back after a drop','Dropped tanks stop instead of driving on']],
['0.16','Dec 15','Connection fix',['Friends survive short connection blips','Auto reconnect']],
['0.15','Dec 15','Move touch controls',['Drag your touch controls where you like them (Pause menu)']],
['0.14','Dec 15','Better holes and sharing',['Realistic holes','Faster chain explosions','Level share links']],
['0.13','Dec 15','Blocks v2',['Crates bounce shells, cork soaks them','Hole-under and explosive blocks with chain blasts','Round holes']],
['0.12','Dec 15','Level editor',['Crates, pits and holes','Two new arenas','Level editor with download']],
['0.11','Dec 15','Smarter bots',['Bots avoid choke points that are being shot at']],
['0.10','Dec 15','Game rules menu',['Game rules dropdown with Play under it','Round arrow pad','Bots easier with aiming off']],
['0.9','Dec 15','Teams',['Teams mode and friendly fire','Self-hits option','Ricochets 0 to 3']],
['0.8','Dec 15','Touch arrows',['Arrow buttons for tank controls on touch','AI strategy tags','Sound buttons next to pause']],
['0.7','Dec 15','Tank driving',['Tank-style driving when aiming is off','Reset button','Key binding fixes']],
['0.6','Dec 15','Aiming on/off',['Aiming setting','Fire button doubles as an aim stick','Name tags']],
['0.5','Dec 15','Feel and sound',['Spawn animation and control badge','Countdown with sounds','Big kill feed','New sounds and 3 battle tracks']],
['0.4','Dec 15','Custom keys',['Keyboard-only players with custom keys','Bigger touch sticks']],
['0.3','Dec 15','Menus and controls',['Player and AI boxes','Gamepad joining','Player names','Touch redesign','Fits phones to big screens']],
['0.2','Dec 14','Website and online',['WW0 website, play with no account','Online play with a code or link','Touch controls','Copycat bot']],
['0.1','Dec 14','First playable',['Top-down tank battles with bouncing shells','Bots with different styles','Particles, sounds and music']]];
const VERSION=VERSIONS[0][0];
function renderVlog(){const el=$('vlog');if(!el||el.childElementCount)return;el.innerHTML=VERSIONS.map(([v,d,t,L],i)=>`<div class="vl${i?'':' now'}"><div class="vh"><b>v${v}</b><span>${esc(t)}</span><small>${esc(d)}${i?'':' · current'}</small></div><ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}
function openHow(){howFrom=['menu','pause','gleave','guest'].find(id=>!$(id).classList.contains('hide'))||null;if(howFrom)$(howFrom).classList.add('hide');fillPuList();$('howto').classList.remove('hide')}
$('howOpen').addEventListener('click',openHow);$('hLog').addEventListener('click',()=>{renderVlog();const v=$('vlog');v.classList.toggle('hide');$('hLog').textContent=v.classList.contains('hide')?'📜 Version log':'Hide version log';if(!v.classList.contains('hide'))v.scrollIntoView({block:'start',behavior:'smooth'})});
$('verTag').textContent='v'+VERSION;$('verTag').addEventListener('click',()=>{openHow();renderVlog();$('vlog').classList.remove('hide');$('hLog').textContent='Hide version log';setTimeout(()=>$('vlog').scrollIntoView({block:'start'}),50)});document.querySelectorAll('[data-how]').forEach(b=>b.addEventListener('click',openHow));
$('hDone').addEventListener('click',()=>{$('howto').classList.add('hide');if(howFrom)$(howFrom).classList.remove('hide');howFrom=null});
function closeSettings(){$('settings').classList.add('hide');if(setFrom)$(setFrom).classList.remove('hide');setFrom=null}
document.querySelectorAll('[data-set]').forEach(b=>b.addEventListener('click',()=>{initAudio();openSettings()}));
$('setOpen').addEventListener('click',()=>{initAudio();openSettings()});
$('sDone').addEventListener('click',closeSettings);
$('sMus').addEventListener('input',e=>{VOLM=e.target.value/100;localStorage.setItem('ww0.musV',VOLM);if(VOLM>0&&!AU.musOn)setMus(true);else setMus(AU.musOn)});
$('sSfx').addEventListener('input',e=>{VOLS=e.target.value/100;localStorage.setItem('ww0.sfxV',VOLS);if(VOLS>0&&!AU.sfxOn)setSfx(true);else setSfx(AU.sfxOn)});
$('sSfx').addEventListener('change',()=>SFX.blip(1.2));
// updates: the home screen app on iPhone keeps the old page until it's fully closed. This fetches the newest page past the cache and reloads.
async function checkUpdate(){const b=$('sUp'),inf=$('sUpInfo');const cur=VERSIONS[0][0];
  if(b.dataset.ready){b.textContent='Updating…';try{await fetch(location.href.split('#')[0],{cache:'reload'})}catch(_){}location.reload();return}
  b.textContent='Checking…';b.disabled=true;let v=null;
  try{const r=await fetch(location.href.split('#')[0],{cache:'reload'});const t=await r.text();const m=t.match(/VERSIONS=\[\s*\['([\d.]+)'/);if(m)v=m[1]}catch(_){}
  b.disabled=false;
  if(v&&v!==cur){inf.textContent=`v${cur} → v${v} is out`;b.textContent='Update';b.dataset.ready='1';SFX.blip(1.3)}
  else if(v){inf.textContent=`v${cur}, up to date`;b.textContent='Reload anyway';b.dataset.ready='1'}
  else{inf.textContent=`v${cur}`;b.textContent='Reload';b.dataset.ready='1'}}
$('sUp').addEventListener('click',checkUpdate);
$('sShake').addEventListener('click',()=>{SHAKE_LV=SHAKE_LV>=1?.5:SHAKE_LV>0?0:1;SHAKE_ON=SHAKE_LV>0;localStorage.setItem('ww0.shake',SHAKE_LV>=1?'1':SHAKE_LV>0?'low':'0');if(!SHAKE_ON)shake=0;renderSettings()});
$('sCam').addEventListener('click',()=>{cam.on=!cam.on;localStorage.setItem('ww0.cam',cam.on?'1':'0');renderSettings()});
$('sTouch').addEventListener('click',()=>{$('settings').classList.add('hide');TS.fromSet=true;touchMoveMode(true)});
$('pList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.pa,sl=+b.dataset.s,k=b.dataset.k,d=+b.dataset.d||0;const t=tanks.find(q=>q.slot===sl);
  if(a==='ask'){pAsk=sl}else if(a==='askw'){pAsk=k}else if(a==='nok'){pAsk=-1}
  else if(a==='kick'&&t&&t.ctrl==='Online'){pAsk=-1;kickKey(t.peer)}
  else if(a==='kickw'&&k){pAsk=-1;kickKey(k)}
  else if(a==='ai'&&t&&!t.bot){const was=t.ctrl==='Online'?gName(t.peer):NAMES[t.slot];aiTakeover(t,false);notice(`AI took over ${COLORS[t.slot].n}${was?' from '+was:''}`,t.slot)}
  else if(a==='back'&&t&&t.back){const k2=t.back.key;giveBack(t);notice(`${k2?gName(k2):pname(t.slot)} is driving ${COLORS[t.slot].n} again`,t.slot)}
  else if(a==='give'&&t&&k)giveTo(t,k);
  else if(a==='lvl'&&t&&t.bot&&!t.bob){const L=LEVELS,j=(L.indexOf(t.bot.level)+d+L.length)%L.length;t.bot=newBrain(L[j],t.bot.style);t.label=t.bot.style;t.ctrl='Bot: '+L[j];if(cfg.slots[t.slot]){cfg.slots[t.slot].c='Bot: '+L[j];cfg.slots[t.slot].style=t.bot.style}hud()}
  renderPausePlayers()});
document.body.classList.toggle('istouch',isTouchDev);
