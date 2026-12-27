// ================= constants & tuning =================
const CELL=50,MAXP=8;
let W=1600,H=900,GW=32,GH=18,NC=GW*GH;// normal arenas are 32x18 cells (4 spawns), big ones 40x22 (8 spawns), huge ones 56x32 (8 spawns)
// the camera window: how much of the arena fits on screen at zoom 1. Normal and big arenas fit whole; huge ones show a big-arena-sized part
const VWMAX=2000,VHMAX=1100;let VW=W,VH=H,ZFULL=1;
const SIZES=[{w:32,h:18,sp:4},{w:40,h:22,sp:8},{w:56,h:32,sp:8,huge:1}];
function setDims(w,h){if(w===GW&&h===GH)return false;GW=w;GH=h;NC=w*h;W=w*CELL;H=h*CELL;VW=Math.min(W,VWMAX);VH=Math.min(H,VHMAX);ZFULL=Math.min(1,VW/W,VH/H);return true}
const isHuge=()=>W>VWMAX||H>VHMAX,LV_MAXIN=Math.max(...SIZES.map(z=>(z.w-2)*(z.h-2)));
// the camera window in the editor is the whole arena (it has its own zoom)
const vW=()=>state==='edit'?W:VW,vH=()=>state==='edit'?H:VH;
const sizeOf=rows=>Array.isArray(rows)?SIZES.find(z=>rows.length===z.h&&rows.every(r=>typeof r==='string'&&r.length===z.w))||null:null;
const isBigLv=m=>!!(m&&(m.big||m.huge||(Array.isArray(m.rows)&&m.rows.length>18)));
const sizeName=m=>isHugeLv(m)?'Huge':isBigLv(m)?'Big':'Normal';
const isHugeLv=m=>!!(m&&(m.huge||(Array.isArray(m.rows)&&m.rows.length===32)));
const TUNE={speed:190,accel:8.5,turn:8,turretTurn:11,radius:21,hp:3,cooldown:.42,maxShells:4,shellSpeed:560,shellR:5,bounces:1,shellLife:3.2,recoil:70,knock:190};
const SPEEDS=[{n:'Slow',v:150},{n:'Normal',v:190},{n:'Fast',v:235}];
const HPS=[{n:'One shot',v:1},{n:'2 hits',v:2},{n:'3 hits',v:3},{n:'5 hits',v:5}];
const WINS=[3,5,7,10];
const COLORS=[{n:'Orange',c:'#ff7a2f',d:'#a8410f',l:'#ffb27f'},{n:'Cyan',c:'#2fc8ff',d:'#0f6f97',l:'#98e5ff'},{n:'Lime',c:'#a9e83a',d:'#5d8a12',l:'#d6ff8f'},{n:'Pink',c:'#ff4fa3',d:'#9c1d5c',l:'#ffa3cf'},{n:'Violet',c:'#a274ff',d:'#5a2fb0',l:'#d2bcff'},{n:'Yellow',c:'#ffdb3a',d:'#a8860c',l:'#fff0a0'},{n:'Mint',c:'#3ae6a6',d:'#11865c',l:'#a6f7d6'},{n:'Silver',c:'#d8dde4',d:'#7d8692',l:'#ffffff'}];
const LEVELS=['Easy','Normal','Hard','Insane','Brutal'];
const PLAYER_CTL=['WASD','Arrows','Custom keys','Gamepad','Touch'];
// keyboard-only players: the turret follows where you drive; hold the aim key to keep it pointed while you move
const KEYSETS={'WASD':{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',fire:'Space',hold:'ShiftLeft'},'Arrows':{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',fire:'Enter',hold:'ShiftRight'}};
const KEY_ACTS=[['up','Up'],['down','Down'],['left','Left'],['right','Right'],['fire','Fire'],['hold','Lock turret']];
const DEF_KEYS={up:'KeyI',down:'KeyK',left:'KeyJ',right:'KeyL',fire:'KeyO',hold:'KeyU'};
const isKeysOnly=c=>c==='WASD'||c==='Arrows'||c==='Custom keys';
const AIMS=[{n:'On',v:true},{n:'Off',v:false}];
const PZS=[{n:'Host only',v:0},{n:'Anyone',v:1}];let pzIdx=0;
const MODES=[{n:'Free for all',v:false},{n:'Teams',v:true}],BOUNCES=[0,1,2,3],ONOFF=[{n:'On',v:true},{n:'Off',v:false}];
const TEAM_C=[{n:'Red',c:'#ff4d3d',l:'#ff9a8f'},{n:'Blue',c:'#3d8bff',l:'#9cc4ff'}];
const isFoe=(a,b)=>a!==b&&!(cfg&&cfg.teams&&a.team===b.team);
// can this shell hurt this tank? (self-hits and friendly fire can be switched off: the shell just disappears)
function canHurt(s,t){if(!cfg)return true;if(s.owner===t)return cfg.self!==false;if(cfg.teams&&cfg.ff===false&&s.owner.team===t.team)return false;return true}
const tspan=k=>TEAM_C[k]?`<span style="color:${TEAM_C[k].c}">${TEAM_C[k].n} team</span>`:'';
function aimOn(){return NET.mode==='guest'?NET.aim!==false:cfg&&state!=='menu'?cfg.aim!==false:AIMS[aimIdx].v}
function keyName(code){code=String(code||'');return {ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Space',Enter:'Enter',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt',Backspace:'Bksp',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'='}[code]||code.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Num ')}
function keysOf(c,custom){return c==='Custom keys'?Object.assign({},DEF_KEYS,custom||{}):KEYSETS[c]||null}
const CTRL=['Off',...PLAYER_CTL,...LEVELS.map(l=>'Bot: '+l),'Bot: Bob'];
const NAMES=Array(MAXP).fill('');// player names for the current match
const BOB_STYLE={aggro:.4,keep:380,cover:.7,bankLove:1,strafe:1,patience:.8};// picked by bot-vs-bot tests: patient Bob wins most
const BOB_COL={n:'Bob',c:'#ff3b30',d:'#5a0a06',l:'#ff9b90'};
const bobOn=()=>localStorage.getItem('ww0.bob')==='1';
// Bob talks rarely, in a small command window, a couple of seconds at a time
const BOBT={last:-99,n:0,learned:0,t:0};
const BOB_LINES={start:['target list loaded.','you are on it.','begin.','no mercy setting found.','resuming.'],kill:['deleted.','predictable.','next.','0 errors.','as calculated.'],hit:['noted.','that will not happen again.','adjusting.','lucky.'],dead:['recalibrating.','logged.','this changes nothing.']};
function bobTalk(lines,err){const el=$('bobWin');if(!el)return;el.innerHTML='<div class="h">pid 0</div>'+(err||[]).map(l=>`<div class="e">${esc(l)}</div>`).join('')+lines.map(l=>`<div>&gt; ${esc(l)}</div>`).join('');el.classList.remove('off');clearTimeout(BOBT.t);BOBT.t=setTimeout(()=>el.classList.add('off'),err?4500:2300);try{SFX.blip(.5)}catch(_){}}
function bobChat(kind,txt){if(!tanks.some(t=>t.bob))return;if(SIMT-BOBT.last<25||BOBT.n>=3)return;const P={kill:.3,hit:.15,dead:.5,learn:1}[kind]||0;if(Math.random()>P)return;BOBT.last=SIMT;BOBT.n++;bobTalk([txt||pick(BOB_LINES[kind])])}
function bobMatchStart(){BOBT.n=0;BOBT.last=-99;BOBT.learned=0;if(!tanks.some(t=>t.bob)||!cfg)return;const E=[];
  if(cfg.hp<3)E.push(`ERR rules.health = ${cfg.hp}  (min 3)`);if(TUNE.speed>190)E.push(`ERR rules.speed = fast  (max normal)`);if(cfg.self===false)E.push('ERR rules.self_hits = off');if((cfg.bounces??1)>2)E.push(`ERR rules.ricochets = ${cfg.bounces}  (max 2)`);
  setTimeout(()=>{if(E.length)bobTalk(["this one won't count."],E);else if(Math.random()<.5)bobTalk([pick(BOB_LINES.start)])},1300)}
// the Beat Bob badge only counts with fair rules (no one-shot, sped-up or ricochet-spam matches)
const bobFair=()=>!!cfg&&cfg.hp>=3&&TUNE.speed<=190&&cfg.self!==false&&(cfg.bounces??1)<=2;
const pname=slot=>NAMES[slot]||(COLORS[slot]?COLORS[slot].n:'');
// skill = how well a bot plays. style = how it plays.
const SKILL={
  // Bob: no mistakes. Instant, perfect, always banks, always dodges
  Bob:   {react:.02,aimErr:0,   lead:1,  dodge:1,  fore:1,  bank:1,  bankN:128,bankEvery:.2,fireTol:.03,cover:.85,safe:true, choke:1,   preaim:true,aimV:16,selfCare:1,pre:1,smooth:0},
  // lead = how much they aim ahead of a moving target (people mostly aim where you ARE), selfCare = how often they remember their own shot can bounce back,
  // pre = how often they fire into the corner or lane where they last saw someone (people do this a lot)
  // aimV = how fast the turret swings (rad/s), smooth = how quickly driving changes direction: both a bit slower than a perfect machine
  Easy:  {react:.45,aimErr:.27, lead:.35,dodge:.09,fore:.3, bank:0,  bankN:0, bankEvery:9,  fireTol:.22,cover:.35,safe:false,choke:0.15,preaim:false,aimV:4.3,selfCare:.35,pre:.25,smooth:5.5},
  Normal:{react:.28,aimErr:.15, lead:.5,dodge:.32,fore:.42,bank:.2, bankN:16,bankEvery:2,  fireTol:.15,cover:.55,safe:true, choke:0.3, preaim:false,aimV:6,selfCare:.6,pre:.45,smooth:7},
  Hard:  {react:.2, aimErr:.095,lead:.65, dodge:.5, fore:.5, bank:.45,bankN:32,bankEvery:.9, fireTol:.11,cover:.75,safe:true, choke:0.5, preaim:false,aimV:7.5,selfCare:.8,pre:.6,smooth:8},
  Insane:{react:.1, aimErr:.036, lead:.8,  dodge:.85,fore:.7, bank:.8, bankN:64,bankEvery:.5, fireTol:.07,cover:.85,safe:true, choke:0.7, preaim:true,aimV:9,selfCare:.9,pre:.75,smooth:10},
  Brutal:{react:.06,aimErr:.014,lead:.9,  dodge:.97,fore:.9, bank:1,  bankN:96,bankEvery:.3, fireTol:.05,cover:.8, safe:true, choke:.8,  preaim:true,aimV:10.5,selfCare:.97,pre:.85,smooth:13}};
// Aiming off: people drive tank-style and swing the whole hull to shoot, which is slow and clumsy.
// Bots get the same kind of handicap (slower to react, sloppier aim, slower to turn), most of all on the easier levels.
const AIMOFF_NERF={Bob:[1,0,1,1,1],Easy:[1.8,.13,.35,.55,.55],Normal:[1.7,.1,.42,.62,.62],Hard:[1.6,.07,.5,.7,.7],Insane:[1.3,.035,.75,.85,.88],Brutal:[1.12,.015,.9,.95,1]};
// Boats: people take a while to master drifting and the slow gun, so bots get a handicap there too (slower to react, sloppier aim, less dodging, and they cruise below full speed)
const BOAT_NERF={Bob:[1,0,1,1,1],Easy:[1.8,.16,.4,.5,.7],Normal:[1.7,.13,.45,.55,.78],Hard:[1.5,.08,.55,.7,.86],Insane:[1.25,.04,.8,.85,.94],Brutal:[1.08,.015,.92,.95,1]};
function boatSkill(S,level){const [r,e,d,l,th]=BOAT_NERF[level]||BOAT_NERF.Normal;return {...S,react:S.react*r,aimErr:S.aimErr+e,dodge:S.dodge*d,lead:S.lead*l,bthr:th}}
function aimOffSkill(S,level){const [r,e,d,l,tk]=AIMOFF_NERF[level];return {...S,react:S.react*r,aimErr:S.aimErr+e,dodge:S.dodge*d,lead:S.lead*l,turnK:tk}}
const STYLES={
  Hunter:   {pf:.6,aggro:.9, keep:190,cover:.25,bankLove:.5,strafe:.6,patience:.2,d:'Rushes in and keeps pressure on'},
  Sniper:   {pf:1,aggro:.3, keep:470,cover:.6, bankLove:.6,strafe:.3,patience:.9,d:'Hangs back and lines up clean shots'},
  Turtle:   {pf:1,aggro:.15,keep:340,cover:1,  bankLove:.9,strafe:.4,patience:.7,d:'Hides behind cover and peeks'},
  Trickster:{pf:.9,aggro:.6, keep:300,cover:.5, bankLove:1, strafe:1, patience:.4,d:'Loves ricochets and erratic moves'},
  Duelist:  {pf:.7,aggro:.65,keep:270,cover:.5, bankLove:.4,strafe:.9,patience:.5,d:'Circles you and dodges a lot'}};
// Copycat: a style learned from how people play on this device (and their online friends). It copies habits, not skill.
const LEARN=Object.assign({n:0,cover:0,move:0,visN:0,dist:0,app:0,lat:0,visT:0,visShots:0,shots:0,blind:0},(()=>{try{return JSON.parse(localStorage.getItem('ww0.learn'))||{}}catch(e){return {}}})());
function learnedStyle(){const L=LEARN;if(L.n<240||L.visN<40)return null;const sp=190;
  return {aggro:clamp(.5+(L.app/L.visN)/(sp*.5),.1,.95),keep:clamp(L.dist/L.visN,160,520),cover:clamp(L.cover/L.n*1.6,.1,1),bankLove:clamp(L.blind/Math.max(1,L.shots)*4,.1,1),strafe:clamp((L.lat/L.visN)/(sp*.6),.2,1),patience:clamp(1-(L.visShots/Math.max(1,L.visT))/2.5,.1,.95),d:'Plays like the people who play WW0 on this device'}}
const STYLE_NAMES=['Random',...Object.keys(STYLES),'Copycat'];
const stylePool=()=>learnedStyle()?[...Object.keys(STYLES),'Copycat']:Object.keys(STYLES);
// arenas: top-left quadrant, mirrored both ways. S = spawn. Spawns sit in pockets with no line of fire to each other.
const MAPS=[
 {n:'Yard',q:["################","#.....#.........","#.S...#.........","#.....#...##....","###.......##....","#...............","#.....##........","#.....##........","#.............##"]},
 {n:'Pillars',q:["################","#........#......","#.S......#......","#........#..##..","#####.......##..","#...............","#...##....#.....","#...##....#.....","#.............##"]},
 {n:'Corridors',q:["################","#....#..........","#.S..#....####..","#....#..........","###.##....#.....","#.........#.....","#...##..........","#...##....###...","#.......#.....##"]},
 {n:'Crates',q:["################","#.....x.........","#.S...x.........","#.....x...xx....","##x.......xx....","#.........p.....","#....##.........","#....##.........","#..........x...o"]},
 {n:'Craters',q:["################","#.....#.........","#.S...#....oo...","#.....p....oo...","###p......x.....","#.......e.......","#..oo...........","#..oo.....##....","#.........##...x"]},
 {n:'Plaza',big:1,q:["####################","#...................","#.S......#..........","#........#....##....","#...##...#....##....","#...##..............","#............S......","###....##...........","#......##.....#.....","#.............#.....","#..........x........"]},
 {n:'Warehouse',big:1,q:["####################","#.....x.......x.....","#.S...x.......x.....","#.....x...xx........","#xx.x.....xx....##..","#..........c....##..","#....##.......S.....","#....##.............","#.........xxx.......","#..e......x.........","#...........#......."]},
 {n:'Bunkers',big:1,q:["####################","#.......#...........","#.S.....#.....oo....","#.......p.....oo....","#####.###...........","#.........S....##...","#..oo..........##...","#..oo.....c.........","#.........c....e....","#...##..............","#...##.......#......"]},
// boat arenas: open water with rocks, islands and piers (full rows, so slanted rocks mirror the right way)
 {n:"Harbor",vm:'boats',rows:["################################", "#..............................#", "#.S..........................S.#", "#......za..............za......#", "#......wq..............wq......#", "#..............................#", "####........................####", "#...........za....za...........#", "#...........##.za.##...........#", "#...........##.wq.##...........#", "#...........wq....wq...........#", "####........................####", "#..............................#", "#......za..............za......#", "#......wq..............wq......#", "#.S..........................S.#", "#..............................#", "################################"]},
 {n:"Archipelago",vm:'boats',rows:["################################", "#..............................#", "#.S.......za........za.......S.#", "#.........wq........wq.........#", "#...za....................za...#", "#...wq.....z#a....z#a.....wq...#", "#..........###....###..........#", "#......x...w#q....w#q...x......#", "#..............................#", "#..............................#", "#......x...z#a....z#a...x......#", "#..........###....###..........#", "#...za.....w#q....w#q.....za...#", "#...wq....................wq...#", "#.........za........za.........#", "#.S.......wq........wq.......S.#", "#..............................#", "################################"]},
 {n:"Docks",vm:'boats',rows:["################################", "#......#................#......#", "#.S....#................#....S.#", "#......#..x..........x..#......#", "#......t................t......#", "#..............................#", "##x##......................##x##", "#...........xx....xx...........#", "#..............................#", "#..............................#", "#...........xx....xx...........#", "##x##......................##x##", "#..............................#", "#......u................u......#", "#......#..x..........x..#......#", "#.S....#................#....S.#", "#......#................#......#", "################################"]},
 {n:"Lagoon",vm:'boats',big:1,rows:["########################################", "#......................................#", "#.S..................................S.#", "#.......za....................za.......#", "#.......wq.....za......za.....wq.......#", "#..............##......##..............#", "#...za.........wq......wq.........za...#", "#...wq............................wq...#", "#..........S...z#a....z#a...S..........#", "#..............###....###..............#", "#...........x..w#q....w#q..x...........#", "#...........x..z#a....z#a..x...........#", "#..............###....###..............#", "#..........S...w#q....w#q...S..........#", "#...za............................za...#", "#...wq.........za......za.........wq...#", "#..............##......##..............#", "#.......za.....wq......wq.....za.......#", "#.......wq....................wq.......#", "#.S..................................S.#", "#......................................#", "########################################"]}
,
// huge arenas (56x32): the camera follows the action
 {n:"Frontier",huge:1,rows:["########################################################", "#......................................................#", "#.S.........#..............................#.........S.#", "#...........#.......xx............xx.......#...........#", "#...####....#.......xx............xx.......#....####...#", "#......#........................................#......#", "#......#.........za..................za.........#......#", "#................wq.....##....##.....wq................#", "####.....x..............##....##..............x.....####", "#........x...S.........#........#.........S...x........#", "#........x...........#............#...........x........#", "#...za...............#............#...............za...#", "#...wq.......####....#....c..c....#....####.......wq...#", "#......................................................#", "#.........xx................................xx.........#", "#.........xx.......z#a............z#a.......xx.........#", "#.........xx.......w#q............w#q.......xx.........#", "#.........xx................................xx.........#", "#......................................................#", "#...za.......####....#....c..c....#....####.......za...#", "#...wq...............#............#...............wq...#", "#........x...........#............#...........x........#", "#........x...S.........#........#.........S...x........#", "####.....x..............##....##..............x.....####", "#................za.....##....##.....za................#", "#......#.........wq..................wq.........#......#", "#......#........................................#......#", "#...####....#.......xx............xx.......#....####...#", "#...........#.......xx............xx.......#...........#", "#.S.........#..............................#.........S.#", "#......................................................#", "########################################################"]},
 {n:"Citadel",huge:1,rows:["########################################################", "#.........#..................................#.........#", "#.S.......#..................................#.......S.#", "#.........#.....xxx..................xxx.....#.........#", "#.....x...e..................................e...x.....#", "#####.....#.........z####xx##xx####a.........#.....#####", "#...................#..............#...................#", "#...........S.......#..............#.......S...........#", "#..........za.......#..c........c..#.......za..........#", "#....xx....wq.......#..c........c..#.......wq....xx....#", "#....xx.............x..............x.............xx....#", "#...................x..............x...................#", "####..x...#####.....#..............#.....#####...x..####", "#.....x.............#....######....#.............x.....#", "#...................#..............#...................#", "#..........x........#..............#........x..........#", "#..........x........#..............#........x..........#", "#...................#..............#...................#", "#.....x.............#....######....#.............x.....#", "####..x...#####.....#..............#.....#####...x..####", "#...................x..............x...................#", "#....xx.............x..............x.............xx....#", "#....xx....za.......#..c........c..#.......za....xx....#", "#..........wq.......#..c........c..#.......wq..........#", "#...........S.......#..............#.......S...........#", "#...................#..............#...................#", "#####.....#.........w####xx##xx####q.........#.....#####", "#.....x...e..................................e...x.....#", "#.........#.....xxx..................xxx.....#.........#", "#.S.......#..................................#.......S.#", "#.........#..................................#.........#", "########################################################"]},
 {n:"Open Sea",vm:'boats',huge:1,rows:["########################################################", "#..........................##..........................#", "#.S........................##........................S.#", "#.....z#a.....za........................za.....z#a.....#", "#.....w#q.....wq........................wq.....w#q.....#", "#......................................................#", "#...za..............za............za..............za...#", "#...##.....za.......##............##.......za.....##...#", "#...wq.....##.......wq............wq.......##.....wq...#", "#..........##.S............##............S.##..........#", "##.........wq..............................wq.........##", "#z......................x......x......................a#", "#.........za............x......x............za.........#", "#.........wq........za............za........wq.........#", "#.....x.............wq............wq.............x.....#", "###.........z#a..........................z#a.........###", "###.........w#q..........................w#q.........###", "#.....x.............za............za.............x.....#", "#.........za........wq............wq........za.........#", "#.........wq............x......x............wq.........#", "#w......................x......x......................q#", "##.........za..............................za.........##", "#..........##.S............##............S.##..........#", "#...za.....##.......za............za.......##.....za...#", "#...##.....wq.......##............##.......wq.....##...#", "#...wq..............wq............wq..............wq...#", "#......................................................#", "#.....z#a.....za........................za.....z#a.....#", "#.....w#q.....wq........................wq.....w#q.....#", "#.S........................##........................S.#", "#..........................##..........................#", "########################################################"]}
];
const mapMode=m=>m&&m.vm==='boats'?'boats':'tanks';
/* does this map fit that vehicle? planes fly over the tank maps for now */
const mOk=(m,vm)=>mapMode(m)===(vm==='planes'?'tanks':vm||'tanks')&&(vm!=='planes'||planeFit(m));
/* planes are wide and can't stop: they only get tank maps where every spawn is joined by gaps at least 2 squares wide (crates count as open, they can be shot) */
const PFIT=new Map();
function planeFit(m){const rows=levelRows(m),key=rows.join('/');if(PFIT.has(key))return PFIT.get(key);const h=rows.length,w=rows[0].length,bad=(x,y)=>{const c=rows[y][x];return c==='#'||c in SHAPE_CH||c in HSH_CH};
  const ok=(x,y)=>x>=0&&y>=0&&x<w-1&&y<h-1&&!bad(x,y)&&!bad(x+1,y)&&!bad(x,y+1)&&!bad(x+1,y+1);
  const sp=[];rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(c in SP_CH)sp.push([x,y])}));
  const seen=new Set(),q=[];for(const [x,y] of [[0,0],[-1,0],[0,-1],[-1,-1]].map(([a,b])=>[sp[0][0]+a,sp[0][1]+b]))if(ok(x,y)){seen.add(y*w+x);q.push([x,y])}
  while(q.length){const [x,y]=q.pop();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(!ok(nx,ny)||seen.has(ny*w+nx))continue;seen.add(ny*w+nx);q.push([nx,ny])}}
  const r=sp.length>=2&&sp.every(([x,y])=>[[0,0],[-1,0],[0,-1],[-1,-1]].some(([a,b])=>seen.has((y+b)*w+x+a)));PFIT.set(key,r);return r}
// Level chars: # wall, x crate (breaks after 3 shots), p pit block (breaks into a hole), o hole (shells fly over, tanks can't cross), S spawn, . floor
const T_WALL=1,T_BLOCK=2,T_HOLE=4,T_SHAPE=5,BLOCK_HP=3;
// half walls (t r u l = top/right/bottom/left half) and slanted walls (q w z a = the solid corner is top-left/top-right/bottom-right/bottom-left)
const SHAPE_CH={t:1,r:2,u:3,l:4,q:5,w:6,z:7,a:8},HALF_CH=['t','r','u','l'],SLANT_CH=['q','w','z','a'];
/* half and slanted walls with a hole in the open part of their square: g i j k = half top/right/bottom/left, m n s v = slants */
const HSH_CH={g:'t',i:'r',j:'u',k:'l',m:'q',n:'w',s:'z',v:'a'},HSH_OF={t:'g',r:'i',u:'j',l:'k',q:'m',w:'n',z:'s',a:'v'};
const shK=ch=>SHAPE_CH[ch]||SHAPE_CH[HSH_CH[ch]]||0;/* shape number for any half/slant char, with or without a hole */
const SH_FLIPX=[0,1,4,3,2,6,5,8,7],SH_FLIPY=[0,3,2,1,4,8,7,6,5],SH_OF='.trulqwza';
function shapePts(k,X,Y,C=CELL){const h=C/2;switch(k){
  case 1:return [[X,Y],[X+C,Y],[X+C,Y+h],[X,Y+h]];case 2:return [[X+h,Y],[X+C,Y],[X+C,Y+C],[X+h,Y+C]];
  case 3:return [[X,Y+h],[X+C,Y+h],[X+C,Y+C],[X,Y+C]];case 4:return [[X,Y],[X+h,Y],[X+h,Y+C],[X,Y+C]];
  case 5:return [[X,Y],[X+C,Y],[X,Y+C]];case 6:return [[X,Y],[X+C,Y],[X+C,Y+C]];
  case 7:return [[X+C,Y],[X+C,Y+C],[X,Y+C]];default:return [[X,Y],[X+C,Y+C],[X,Y+C]]}}
// circle vs convex polygon (clockwise on screen): null, or the push-out normal and depth
function polyHit(px,py,r,P){let inside=true,best=1e9,bx=0,by=0,ox=0,oy=0,od=1e9;
  for(let i=0;i<P.length;i++){const [ax,ay]=P[i],[cx,cy]=P[(i+1)%P.length];const ex=cx-ax,ey=cy-ay,L=Math.hypot(ex,ey),nx=ey/L,ny=-ex/L;// outward normal
    const sd=(px-ax)*nx+(py-ay)*ny;if(sd>0)inside=false;if(-sd<od){od=-sd;ox=nx;oy=ny}
    const t=clamp(((px-ax)*ex+(py-ay)*ey)/(L*L),0,1),qx=ax+ex*t,qy=ay+ey*t,d=(px-qx)**2+(py-qy)**2;if(d<best){best=d;bx=qx;by=qy}}
  if(inside)return {nx:ox,ny:oy,pen:od+r};
  const d=Math.sqrt(best);if(d>=r)return null;return d<1e-6?null:{nx:(px-bx)/d,ny:(py-by)/d,pen:r-d}}
function shapeHit(x,y,r){if(!map||!map.nsh)return null;const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL);
  for(let cy=Math.max(0,y0);cy<=Math.min(GH-1,y1);cy++)for(let cx=Math.max(0,x0);cx<=Math.min(GW-1,x1);cx++){const c=cy*GW+cx;if(map.grid[c]!==T_SHAPE)continue;const h=polyHit(x,y,r,shapePts(map.shp[c],cx*CELL,cy*CELL));if(h)return h}
  return null}
// shells: bounce off a half/slanted wall (reflect along its face)
function shapeBounce(o,r){const h=shapeHit(o.x,o.y,r);if(!h)return false;o.x+=h.nx*h.pen;o.y+=h.ny*h.pen;const vn=o.vx*h.nx+o.vy*h.ny;if(vn<0){o.vx-=2*vn*h.nx;o.vy-=2*vn*h.ny;return true}return false}
function segSeg(ax,ay,bx,by,cx,cy,dx,dy){const r1=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax),r2=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax),r3=(dx-cx)*(ay-cy)-(dy-cy)*(ax-cx),r4=(dx-cx)*(by-cy)-(dy-cy)*(bx-cx);return r1*r2<=0&&r3*r4<=0}
function ptSeg(px,py,ax,ay,bx,by){const ex=bx-ax,ey=by-ay,L=ex*ex+ey*ey||1,t=clamp(((px-ax)*ex+(py-ay)*ey)/L,0,1);return Math.hypot(px-ax-ex*t,py-ay-ey*t)}
function segPoly(x1,y1,x2,y2,P,pad){if(polyHit(x1,y1,pad+.01,P)||polyHit(x2,y2,pad+.01,P))return true;
  for(let i=0;i<P.length;i++){const [ax,ay]=P[i],[bx,by]=P[(i+1)%P.length];if(segSeg(x1,y1,x2,y2,ax,ay,bx,by))return true;
    if(pad>0&&(ptSeg(ax,ay,x1,y1,x2,y2)<pad||ptSeg(x1,y1,ax,ay,bx,by)<pad||ptSeg(x2,y2,ax,ay,bx,by)<pad))return true}
  return false}
// ---- power ups: one held at a time, timed (dur) or a few special shots (ammo) ----
const PU={
  speed:{n:'Speed',c:'#ffd23a',dur:8,d:'Drive 30% faster for 8 seconds.'},
  big:{n:'Big shell',c:'#ff9a3a',ammo:3,d:'Your next 3 shots are big and do double damage, but fly slower.'},
  rapid:{n:'Rapid fire',c:'#ff5f9a',dur:6,d:'Reload twice as fast for 6 seconds. These shells don\'t bounce.'},
  repair:{n:'Repair',c:'#6ee07a',dur:3,d:'Win back 1 health over 3 seconds. Getting hit stops it.'},
  boom:{n:'Explosive shell',c:'#ff4a35',ammo:1,d:'One slow shell that blows up where it lands. It doesn\'t bounce, and the blast can hurt you too.'},
  laser:{n:'Aim laser',c:'#5ae6ff',dur:10,d:'See where your shot will go and bounce, for 10 seconds.'},
  shield:{n:'Shield',c:'#7fa8ff',dur:8,d:'Blocks the next hit, for up to 8 seconds.'},
  triple:{n:'Triple shot',c:'#c591ff',ammo:2,d:'Two shots of 3 shells at once. They don\'t bounce.'},
  mine:{n:'Mine',c:'#d9c07a',ammo:3,d:'Fire drops a mine instead of shooting (3 mines). It arms after a second, then any tank that drives over it sets it off, you too.'},
  dizzy:{n:'Bamboozled',c:'#e6e1cf',dur:6,trap:1,d:'A trap! Whoever grabs it drives the wrong way for 6 seconds. AI gets confused too.'}};
const MYS={n:'Mystery',c:'#e8c96a'};
const PU_KEYS=Object.keys(PU);
const PU_RATES=[{n:'Off',v:0},{n:'Few',v:1},{n:'Normal',v:2},{n:'Lots',v:3}];
const PU_RATE=[null,{every:15,max:2,first:9},{every:9,max:2,first:5},{every:5,max:4,first:3}];
// boat-only rules
const RAMS=[{n:'Off',v:0},{n:'On',v:1},{n:'Strong',v:2}],WAVES=[{n:'Off',v:0},{n:'Light',v:1},{n:'Strong',v:1.8}],GUNS=[{n:'Very slow',v:.16},{n:'Slow',v:.24},{n:'Medium',v:.4}];
/* reload choices per vehicle: tanks keep today's speed as default, boats default to the middle (their old speed is now Fast) */
const RLD={tanks:[{n:'Normal',v:1},{n:'Slow',v:1.15},{n:'Slower',v:1.3}],boats:[{n:'Fast',v:1},{n:'Normal',v:1.2},{n:'Slow',v:1.4}]},RLD_DEF={tanks:0,boats:1};
const rldN=vm=>RLD[vm==='boats'?'boats':'tanks'];
const BLASTS=[{n:'Small',v:1},{n:'Big',v:2},{n:'Huge',v:3}],CHAINS=[{n:'1 block',v:1},{n:'2 blocks',v:2},{n:'3 blocks',v:3}],PUMODES=[{n:'Fair',v:0},{n:'Random',v:1}],VISM=[{n:'Normal',v:0},{n:'Dark',v:1},{n:'Blind',v:2}],BIGRND=[{n:'Fit players',v:false},{n:'All sizes',v:true}];
// shell kinds: n normal, big, boom (explosive), triple, rapid
function shellSpec(k){const r=TUNE.shellR,v=TUNE.shellSpeed,b=TUNE.bounces;
  return k==='big'?{r:10,v:v*.72,mb:b,dmg:2}:k==='boom'?{r:8,v:v*.5,mb:0,dmg:1}:k==='triple'?{r,v,mb:0,dmg:1}:k==='rapid'?{r,v,mb:0,dmg:1}:k==='bul'?{r:2.2,v:900,mb:0,dmg:1}:{r,v,mb:b,dmg:1}}
const SH_K=['n','big','boom','triple','rapid','bul'];
let pickups=[],puId=0,puT=0;
const puOf=t=>t&&t.pu?t.pu.k:null;
const spdK=t=>puOf(t)==='speed'?1.3:1;
const maxSh=t=>TUNE.maxShells+(puOf(t)==='rapid'?2:0);
// breakable blocks: wood crate (shells ricochet) or cork (soaks shells up), optionally with a hole underneath and/or explosive (3 hits or 1 hit)
const B_CORK=1,B_HOLE=2,B_EXP=4,B_ONE=8;
const BLK_CH={x:0,h:2,e:4,E:12,f:6,F:14,c:1,p:3,b:5,B:13,d:7,D:15};
const CH_OF={};for(const k in BLK_CH)CH_OF[BLK_CH[k]]=k;
const LV_RE=/^[#.oSRUxhefEFcpbBdDtrulqwzagijkmnsv]+$/;
// spawns: S any team, R red team, U blue team. A level with R/U spawns is a team level
const SP_CH={S:-1,R:0,U:1},spN=str=>(String(str).match(/[SRU]/g)||[]).length,isTeamLv=rows=>/[RU]/.test(Array.isArray(rows)?rows.join(''):String(rows));
function okLevel(l){const z=l&&sizeOf(l.rows);return !!z&&typeof l.n==='string'&&l.rows.every(r=>LV_RE.test(r))&&spOk(spN(l.rows.join('')))}
const spOk=n=>n>=2&&n<=MAXP;
function userLevels(){const a=store.get('levels',[]);return Array.isArray(a)?a.filter(okLevel):[]}
function allMaps(){return [...MAPS,...userLevels().map(l=>({n:l.n,rows:l.rows,user:true,vm:l.vm==='boats'?'boats':undefined}))]}
function levelRows(m){if(m.rows)return m.rows.slice();const qw=m.big?20:16;const rows=m.q.map(r=>(r+'....................').slice(0,qw)).map(r=>r+[...r].reverse().join(''));return [...rows,...rows.slice().reverse()]}
