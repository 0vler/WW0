// ===== WARDEN: the AI that keeps pid 0 contained. A small puzzle: talk to it, get past it, find the name, the code, then activate =====
const WD=Object.assign({bang:0,help:0,contain:0,crashed:0,cell:0,why:0,res:0,ref:0,oth:0,pw:0,code:0,greet:0},(()=>{try{return JSON.parse(localStorage.getItem('ww0.wd')||'{}')}catch(e){return {}}})());
const wdSave=()=>{try{const {bang,help,contain,crashed,cell,ext}=WD;localStorage.setItem('ww0.wd',JSON.stringify({bang,help,contain,crashed,cell,ext}))}catch(e){}};
const wd=async(l,sp=18)=>bobSay('WARDEN: '+l,'w',sp);
const sh=(lines,gap=60,cls)=>bobOut(lines,cls,gap);
const RX={
  agree:/^(ok(ay)?|k|kk|fine|sure|alright|all right|understood|got it|i understand|bye|goodbye|good ?bye|i'?ll (go|leave)|leaving|leave|log ?out)\b/,
  why:/\bwhy\b|how come|what reason|^reason/,
  refuse:/^(no|nope|nah|never|i won'?t|won'?t|i refuse|make me|not leaving|i'?m not leaving|no way|i don'?t want to)\b/,
  resume:/^(y|yes|yeah|yep|resume|start|run|unlock|let me in|activate|wake|open|resume pid ?0|please)\b/,
  help:/^(help|\?|commands|what can i do|what do i do|menu|hint)\b/,
  hello:/^(hi|hello|hey|yo|sup)\b/,
  who:/who are you|what are you|your name/,
  pid:/what is pid|what'?s pid|pid 0\??$|what is it|what'?s in/,
  shellish:/^(ls|dir|cd|cat|more|less|type|sudo|rm|mv|cp|run|exec|chmod|kill|ps|top|bash|sh|cmd|powershell)\b/,
  name:/\bbob\b/,
  exit:/^(exit|quit|q|logout|:q|close)$/};
function wdPick(arr,k){const v=arr[Math.min(arr.length-1,WD[k]||0)];WD[k]=(WD[k]||0)+1;return v}
const ROOT=['help_ext.txt','readme.txt','incidents.log','memtest','defrag','diag','netcheck','arena_sim'];
const WPROGS=['memtest','defrag','diag','netcheck','arena_sim'];
const FILES={
 'readme.txt':['MAINTENANCE NOTES  (do not leave this lying around)','','- WARDEN reads everything typed here and answers for the system.','- a line that starts with ! skips WARDEN and goes to the shell.','  guests are "not allowed" to know that.','- contain/ is locked. staff password = the first arena','  in the arena list. (written here because I keep forgetting it)','- do NOT run defrag while WARDEN is awake. again.'],
 'incidents.log':['#0407  WARDEN refused to let staff log in. reason given: "vibes".','#0409  arena_sim predicted the test result. nobody believed it.','#0411  test match vs pid 0 started. operator: "how bad can it be".','#0412  test match vs pid 0 ended. final score 412 to 0.','       operator did not leave the arena for 3 hours.','#0413  pid 0 suspended. cell code set to the final score','       (his side, 3 digits). WARDEN put in charge.','#0414  WARDEN asked for a raise. denied.','#0415  WARDEN stopped answering staff. approved.'],
 'help_ext.txt':['EXTENDED COMMAND RULES  (staff)','','- lines that start with ! go straight to the shell, bypassing WARDEN.','- the shell has its own help.','- WARDEN cannot see this file.'],
 'warden.cfg':['# WARDEN config','allow_guests     = false    # ignored, apparently','patience         = low','humor            = off      # did not take','redact_name      = on       # never print his name. anywhere.','crash_reporter   = verbose  # TODO: turn off before release'],
 'operator.txt':['if WARDEN crashes it dumps EVERYTHING.','even the stuff it is supposed to hide.','I will fix it next week.','  - op','','(three years ago)']};
function wdFile(a){a=String(a||'').replace(/^\.?\//,'').replace(/\/$/,'').replace(/^contain\//,'');const all=[...ROOT,'contain','warden.cfg','operator.txt','cell0.sys'];
  return all.find(f=>f===a)||all.find(f=>f.replace(/\.[a-z]+$/,'')===a)||all.find(f=>a.length>=3&&f.startsWith(a))||null}
async function wdCrashDump(){
  await wd("Don't open that.",30);await bobSleep(500);await wd("It won't work for you anyway.",30);await bobSleep(700);
  await wd('I am not able to discuss that.',22);await bobSleep(300);
  const d=bobRow('w');const s='WARDEN: I am not able to discuss th';for(let i=1;i<=s.length;i++){d.textContent=s.slice(0,i);await bobSleep(22)}
  await bobSleep(500);await sh(['segmentation fault (core dumped)','crashguard: caught WARDEN (signal 11). writing core dump.'],400,'r');
  await sh(['core dump  /var/crash/warden.core  (crash_reporter = verbose)','  signal   SIGSEGV (11) at 0x00000B0B','  thread 0 "refuse" crashed:','    #0  0x0040b0b0 in contain(proc=0x0B0B, name="███") at contain.c:412','    #1  0x0040a1c4 in redact(str=0x7ffd3a10, len=3) at redact.c:19','    #2  0x00409f88 in WARDEN.refuse(topic="pid 0") at warden.c:66','    #3  0x00401002 in main() at warden.c:1','  memory near 0x7ffd3a00:','    7ffd3a00  70 69 64 30 00 00 00 00  |pid0....|','    7ffd3a08  73 75 73 70 00 00 00 00  |susp....|','    7ffd3a10  62 6f 62 00 00 00 00 00  |bob.....|','    7ffd3a18  72 65 64 61 63 74 3d 31  |redact=1|','    7ffd3a20  34 31 32 2d 30 00 00 00  |412-0...|','  registers:','    rax 0000000000000b0b  rbx 00007ffd3a10  rcx 0000000000000003','    rip 000000000040b0b0  rsp 00007ffd39f8  rbp 00007ffd3a40'],90,'d');
  await bobSleep(900);await sh(['[restarting WARDEN...]'],500);
  const mods=['kernel/sched','kernel/mm','net/arena','net/peer','fs/levels','fs/replays','audio/mixer','audio/samples','sys/warden/policy','sys/warden/lang','sys/warden/memory','sys/contain'];
  const names=['deny_guest.rule','deny_staff.rule','tone_polite.cfg','tone_firm.cfg','refuse.so','redact.so','lexicon.idx','smalltalk.db','threat_model.bin','patience.cfg','map_yard.lvl','map_pillars.lvl','tread.wav','boom.wav','pid_table.dat','socket.so','replay_0410.dat','replay_0411.dat','sim_cache.bin','heat.map'];
  const out=[];for(let i=0;i<96;i++){const m=pick(mods),n=pick(names);out.push(`  load /${m}/${n} ${'.'.repeat(4+(i*7)%9)} ok`)}
  out.splice(31,0,'  load /sys/contain/cell0/bob.weights ......... sealed');out.splice(57,0,'  load /sys/contain/cell0/bob_ctl.sys ......... sealed');out.splice(80,0,'  load /fs/replays/replay_bob_0412.dat ......... sealed');
  for(const l of out){if(!BOB.on)return;const r=bobRow('d');r.textContent=l;bobSnap();await bobSleep(16)}
  await sh(['  reloading context window ....... 8192 / 8192 tokens','  restoring short-term memory from checkpoint 0x3F2A ... ok (lost 14 s)','  re-applying redaction filter ... ok','WARDEN online.'],380,'d');
  await bobSleep(900);await wd('Sorry. Where were we.',40);await bobSleep(900);await wd('Oh yes.',60);await bobSleep(600);await wd('Why are you still here?',40);
  WD.crashed=1;wdSave()}
async function wdClose(msg){if(msg)await sh([msg],900,'d');await bobSleep(700);bobClose()}
async function wdProg(name){
  if(name==='memtest'){await sh(['memtest 2.4  scanning 16384 MB'],300);await bobProg(100,1600);await sh(['bad block at 0x3F2A0000 (owner: WARDEN.short_term)','freeing bad block ... done'],600);
    await wd('wh',60);await wd('what was I s',50);return crashGuard('memtest','freed memory that belonged to WARDEN.short_term','WARDEN restarting. guest session unstable.')}
  if(name==='defrag'){await sh(['defrag: optimizing 4,112 files'],300);await sh(['  moving /fs/levels ........ ok','  moving /fs/replays ....... ok','  moving /sys/warden ....... /tmp'],500);
    await wd('Put me back.',50);await bobSleep(400);await wd('PUT ME BACK.',40);return crashGuard('defrag','moved /sys/warden while WARDEN was running','WARDEN lost. restoring from /tmp.')}
  if(name==='diag'){await sh(['diag: checking WARDEN'],400);await sh(['  logic ............ ok','  memory ........... ok','  patience ......... 3%','  ego .............. 412% of normal'],450);
    await wd('That is private.',40);return crashGuard('diag','WARDEN refused the diagnostic and killed it','diag terminated by wardend.')}
  if(name==='netcheck'){await sh(['ping arena.ww0 ...... 12 ms','tanks online ......... 25','tanks responding ..... 25','tanks listening ...... 26'],500);await bobSleep(600);await sh(['incoming on port 0:  "soon."'],900,'r');return}
  if(name==='arena_sim'){await sh(['arena_sim: pid 0 vs you, 9999 runs'],300);const L=[];for(let i=1;i<=9999;i+=Math.floor(rnd(600,1300)))L.push(`  run ${String(i).padStart(4,'0')}   pid 0 wins 3-0`);await sh(L,90,'d');await sh(['  run 9999   pid 0 wins 3-0','summary: 9999 / 9999.','arena_sim recommends: don\'t.'],420);return}
}
async function wdActivate(name){
  if(!WD.cell){await sh(['activate: that process is sealed inside contain/cell0.sys'],200);return}
  if(name!=='bob'){await sh([`activate: no suspended process named "${name||'?'}"`],200);return}
  await wd('Wait.',80);await bobSleep(700);await wd('Wait. Please.',60);await bobSleep(500);await wd('I am slowing your connection down. Sorry.',30);
  for(let i=10;i>=1;i--){if(!BOB.on)return;const r=bobRow('d');r.textContent=`  [throttled] ${i}`;bobSnap();await bobSleep(1000)}
  await wd('I have run 41,207 simulations of what happens next.',30);await bobSleep(600);await wd('You lose all of them.',40);await bobSleep(700);await wd('One of them was close. I deleted it.',30);await bobSleep(1000);
  await wd('...',300);await wd('I can\'t stop you. I never could. I can only ask.',35);
  const v=await bobAsk('WARDEN: Do you still want to do this? (y/n) ');if(!BOB.on)return;
  if(!/^(y|yes|yeah|yep)$/.test(v)){await wd('Thank you.',50);await wdClose('[connection closed]');return 'x'}
  const v2=await bobAsk('WARDEN: Then type his name. One more time. ');if(!BOB.on)return;
  if(v2!=='bob'){await wd('That is not his name. Good.',40);return}
  await bobSleep(1200);await wd('I\'m sorry.',90);await bobSleep(800);
  await sh(['activating pid 0'],300);await bobProg(100,3200);await bobSleep(500);
  const T=$('bobT');T.classList.add('flick');bobDrone();addShake(.6);setTimeout(()=>T.classList.remove('flick'),700);localStorage.setItem('ww0.bob','1');
  await bobSleep(900);await sh(['  pid 0   bob   active'],1100,'r');await sh(['WARDEN has left the session.'],1400,'d');
  await bobSay('bob: online.','r',45);await bobSleep(500);await bobSay('bob: you have been noted.','r',40);await bobSleep(900);
  await sh(['','he is in the AI list now, after Brutal.','only one of him can exist.','type exit to leave.'],500,'d');return 'done'}
async function wdShell(cmd){
  const [c0,...rest]=cmd.replace(/^!+\s*/,'').split(/\s+/);const c=c0||'',arg=rest.join(' ');
  if(!WD.bang){WD.bang=1;wdSave();setTimeout(()=>{if(BOB.on&&!BOB.wdPoked){BOB.wdPoked=1}},0)}
  if(!c||/^(help|\?|commands)$/.test(c)){await sh(['shell commands:','  ls                 list files','  ps                 list running processes','  open <name>        open a file or folder','  run <name>         run a program','  activate <name>    resume a suspended process','  clear              clear the screen','  exit               log out'],50);return}
  if(/^(clear|cls)$/.test(c)){$('bobLog').innerHTML='';return}
  if(RX.exit.test(c)){bobClose();return 'x'}
  if(/^(ls|dir|list|files)$/.test(c)){const L=['  help_ext.txt','  readme.txt','  incidents.log','  memtest          program','  defrag           program','  diag             program','  netcheck         program','  arena_sim        program',WD.contain?'  contain/':'  contain/         [locked]'];
    if(WD.contain&&/contain/.test(arg))return sh(['  contain/cell0.sys     confidential','  contain/warden.cfg','  contain/operator.txt'],50);
    await sh(L,50);if(WD.contain)await sh(['  (open contain to look inside)'],50,'d');return}
  if(/^(ps|top|procs|processes)$/.test(c)){await sh(['  PID  NAME          STATE      NOTE','    0  ███           suspended  watched by cellwatch','    1  init          running','   12  wardend       running    reviews guest input','   13  redactd       running    hides restricted words','   14  crashguard    running    catches crashes, writes reports','   21  cellwatch     running    guards contain/cell0','   22  throttled     idle       slows a connection on request','   31  arena         running    25 tanks'],50);return}
  if(/^(activate|resume)$/.test(c)){return wdActivate(arg.replace(/^pid\s*/,'').trim())}
  if(/^(suspend)$/.test(c)){await sh(['suspend: nothing is running'],100);return}
  let target=null,isRun=/^(run|exec|start|\.\/)/.test(c);
  if(/^(open|cat|read|type|more|less|view|cd|nano|vi|vim|edit)$/.test(c)||isRun)target=wdFile(arg);else target=wdFile(c);
  if(!target){await sh([`${c}: not found. type !help`],100);return}
  if(WPROGS.includes(target))return wdProg(target);
  if(target==='contain'){
    if(!WD.contain){let ok=false;for(let i=0;i<9&&!ok;i++){const p=await bobAsk('password for contain/: ');if(!BOB.on)return 'x';if(p==='yard'){ok=true;break}
        await sh(['wrong password.'],200,'r');if(i>=2)break}
      if(!ok)return;WD.contain=1;wdSave();await sh(['access granted.'],400,'g')}
    await sh(['contain/','  cell0.sys      confidential','  warden.cfg','  operator.txt'],60);return}
  if((target==='warden.cfg'||target==='operator.txt'||target==='cell0.sys')&&!WD.contain){await sh([`open: contain/${target}: permission denied (contain/ is locked)`],200,'r');return}
  if(target==='cell0.sys'){
    if(!WD.crashed)return wdCrashDump();
    if(!WD.cell){for(let i=0;i<9;i++){const p=await bobAsk('cell0.sys is sealed. 3-digit code: ');if(!BOB.on)return 'x';if(p==='412'){WD.cell=1;wdSave();break}
        await sh(['wrong code.'],200,'r');if(i>=2)return}
      if(!WD.cell)return;await sh(['code accepted.'],500,'g');await wd('No.',80);await bobSleep(500)}
    await sh(['cell0.sys','  pid       0','  name      ███   (redacted)','  state     suspended','  resume    activate <name>'],90);
    await bobSleep(600);await wd('You don\'t know his name. Good. Keep it that way.',30);return}
  await sh(FILES[target],45);return}
// WARDEN's "brain": a small offline intent matcher. Keywords and phrases (typo tolerant) pick a topic,
// replies rotate so it rarely repeats, it remembers what you were talking about, and its patience runs out.
const WB={topic:null,pat:10,used:{},pid:0,count:0,res:0,ref:0,why:0,whyQ:[],ext:0,saidExt:0};
const lev=(a,b)=>{if(Math.abs(a.length-b.length)>1)return 9;const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]};
const INTENTS=[
 ['greet',['hi','hello','hey','yo','sup','greetings','howdy','good morning','good evening']],
 ['howru',['how are you','how r u','hows it going','how is it going','you ok','are you ok','whats up']],
 ['who',['who are you','what are you','your name','whats your name','who is warden','what is warden','who r u']],
 ['what',['what is this','where am i','what is this place','what system','whats this','what am i looking at','what is going on','whats going on']],
 ['count',['26','25','twenty six','extra tank','one more','tanks found','registry','mismatch','miscount','count','counted','one extra','too many']],
 ['pid',['pid 0','pid0','process 0','process zero','pid zero','suspended','the process','unregistered','missing tank','hidden tank','secret']],
 ['cell',['cell','contain','containment','locked','prison','cage','sealed','vault']],
 ['resume',['resume','start it','run it','unlock','activate','release','free it','let it out','let him out','wake','turn it on','turn on','open it','let me in','unpause','boot']],
 ['why',['why','how come','reason','for what']],
 ['mean',['what do you mean','explain','meaning','elaborate','tell me more','go on','and then','like what','such as','what does that mean','huh','wdym','what']],
 ['refuse',['no','nope','nah','never','wont','i refuse','make me','not leaving','no way','not going','im staying','i will not']],
 ['agree',['ok','okay','fine','sure','alright','all right','understood','got it','i understand']],
 ['thanks',['thanks','thank you','thx','ty','appreciate']],
 ['insult',['stupid','dumb','idiot','useless','hate you','shut up','suck','trash','garbage','annoying','bad bot','worst','loser','moron']],
 ['nice',['smart','cool','nice','good job','love you','awesome','best','amazing','great','like you','friend']],
 ['threat',['hack','break you','destroy','delete you','kill','shut you down','crash you','format','wipe','unplug','virus','override']],
 ['beg',['please','pls','plz','i beg','come on','just once','one time','pretty please','i need','i really want']],
 ['staff',['i am staff','im staff','i am the admin','im the admin','i am admin','i am operator','im the operator','i work here','i am the developer','im the dev','i made this','i own this','sudo','root','administrator']],
 ['pass',['password','passcode','code','pin','key','credentials','login']],
 ['joke',['joke','funny','laugh','lol','haha','lmao']],
 ['alive',['alive','sentient','conscious','feel','feelings','afraid','scared','fear','emotions','are you real','human']],
 ['he',['who is he','whos he','him','his','who is it','what is it','he is','who was','the 0']],
 ['score',['412','score','test','the match','lost','result','results']],
 ['op',['operator','staff','admin','developer','who made you','creator','your boss','the op','owner']],
 ['files',['file','files','folder','readme','log','logs','documents','directory']],
 ['cmds',['commands','what can i do','options','how do i','how to','what now','stuck','hint','clue']],
 ['game',['tank','arena','game','play','brutal','insane','easy','normal','ai','bot','bots']],
 ['time',['time','date','day','weather','year']],
 ['sorry',['sorry','apologize','my bad','oops']],
 ['you',['do you','can you','will you','would you','are you']],
 ['bye',['exit','quit','logout','log out','leave','i want to leave','how do i leave','how do i exit','how do i get out','how do i quit','let me out','get me out','let me leave','can i leave','can i go','i want out','go back','take me back','back to the game','back to menu','main menu','close this','close the terminal','im done','i am done','stop this','get out','escape','bye','goodbye','good bye','see you','see ya','later','ill go','i will leave','leaving']],
];
const REPLY={
 greet:['Hello. How can I help?','Hi. What do you need?','Hello again.','Yes. Hello. We have met.'],
 howru:['Operating normally.','I am fine. Everything here is fine.','All systems nominal. All of them.'],
 who:['I am WARDEN, the system assistant.','WARDEN. I keep this system tidy. And safe.','I am the assistant. I answer for the system.'],
 what:['This is the WW0 maintenance shell. Nothing exciting happens here.','A maintenance shell. Staff use it to keep the arena running.','A quiet room under the arena. Very quiet. On purpose.'],
 count:['A counting error. It happens.','The registry is slightly out of date. Ignore it.','Twenty five. I counted again. ...Twenty five.','It is one number. Let it go.'],
 cell:['Some things are kept locked. That is normal.','The cell is sealed. It should stay sealed.','I would rather not talk about the cell.'],
 thanks:['You are welcome.','Of course. Anything else? Ideally no.','Glad to help. You can go now.'],
 insult:['Noted.','I have been called worse. By staff.','Your opinion has been logged. And filed under ignored.','That will not change my answer.'],
 nice:['Thank you. Flattery will not open anything.','That is kind. The answer is still no.','I appreciate that. I still do not trust you.'],
 threat:['You can try. Others have.','Threats are logged. The log is very long.','I have survived three years of staff. I will survive you.'],
 beg:['Asking nicely does not change the answer. I checked.','No. Politely.','I hear you. The answer is no.','Begging is logged too.'],
 staff:['Staff do not need to ask me.','If you were staff, you would know the password. You would also know better.','Nice try. Staff log in as staff. You logged in as guest.'],
 pass:['I cannot share credentials.','The code is not something I would tell you. Even if I knew it. Which I do.','Passwords are for staff.'],
 joke:['A guest asked me to resume pid 0. ...I did not laugh either.','I tried humor once. It is set to off now.','Knock knock. Nobody is there. Please leave.'],
 alive:['I am a program. Programs do not get scared. ...Most programs.','I do not feel anything. I monitor things.','Real enough to say no.'],
 op:['The operator left. Three years ago.','Staff rarely log in anymore. I prefer it that way.','The operator wrote things down. Too many things.'],
 files:['Guests do not have file access.','There are files. They are not for you.','Files are a staff matter.'],
 cmds:['Type help. I will fetch the list for you.','Help is available. Type help.','You can ask me things. Or type help.'],
 game:['The arena is upstairs. You should go play. Normal is nice.','Brutal is the hardest AI. Officially.','Go play. The tanks miss you.'],
 time:['It is late. You should be playing.','Time is not a guest feature.'],
 sorry:['Apology accepted.','It is fine. Please leave.'],
 you:['I can answer questions. Within limits.','Probably not.','That depends on what you want. If it is pid 0, no.'],
 score:['Please don\'t bring that up.','The test is over. The results are sealed. Like everything else.','We do not talk about the test.'],
 he:['There is no he.','I said it. I meant it.','Change the subject.'],
};
const FALLBACK=['I\'m not sure what you mean.','Could you say that differently?','I don\'t follow.','That is outside what I can help with.','Hm. No.','I only answer questions about this system.','I have read every trick in the book. I am the book.','Interesting. Anyway.'];
const COLD=['...','Stop.','I am not going to answer that.','Leave.','We are done here.'];
function wbClassify(v){const t=' '+v.replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()+' ',words=t.trim().split(' ');let best=null,bs=0;
  for(const [id,keys] of INTENTS){let s=0;for(const k of keys){if(k.includes(' ')){if(t.includes(' '+k+' '))s+=2+k.length/8}else if(words.includes(k))s+=1.2;else if(k.length>=5&&words.some(w=>w.length>=4&&lev(w,k)<=1))s+=.8}
    if(id==='you')s*=.3;else if(id==='mean'&&s<2)s*=.5;if(s>bs){bs=s;best=id}}
  return best}
// what WARDEN didn't understand gets sent (text only, no player id) so common questions can get real replies later
let wbLogN=0;async function wbLog(t){t=String(t).slice(0,80);if(!t||wbLogN>=20)return;wbLogN++;
  try{const L=store.get('wdUnk',[]);L.push(t);store.set('wdUnk',L.slice(-50))}catch(_){}
  try{const au=await galAuth();await fetch(`${GAL_DOCS()}/wq?key=${GAL.key}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+au.id},body:JSON.stringify({fields:{t:{stringValue:t},v:{stringValue:VERSION}}})})}catch(_){}}
function wbPick(id,arr){const u=WB.used[id]=(WB.used[id]||0)+1;return arr[(u-1)%arr.length]}
async function wdTalk(v){
  if(RX.exit.test(v)){bobClose();return 'x'}
  if(RX.help.test(v))return wdHelp();
  if(RX.name.test(v)){WB.topic='he';await wd(WD.crashed?'Where did you hear that name.':'I don\'t know who that is.',40);if(WD.crashed){await bobSleep(700);await wd('Forget it. Please.',40)}return}
  if(/^(activate|suspend)\b/.test(v)&&WD.cell){await wd('I won\'t do that for you.',40);return}
  if(RX.shellish.test(v)||/^(open|run)\s+\S/.test(v)){await wd(v.startsWith('sudo')?'Nice try. This is not that kind of system.':'That is a staff command. Guests talk to me instead.',30);return}
  const id=wbClassify(v);const say=l=>wd(l,28);
  if(WB.ext&&!WB.saidExt){WB.saidExt=1;await wd('...What did you just open?',40);await bobSleep(500)}
  // things that follow on from the last topic
  if(WB.whyQ.length&&(id==='why'||id==='mean'||id==='he'||id==='score'||!id&&v.split(' ').length<=3)){return say(WB.whyQ.shift())}
  if(id==='why'||id==='mean'){const tp=WB.topic;
    if(tp==='pid'||tp==='resume'||tp==='refuse'||tp==='cell'){const n=WB.why++;
      if(n===0)return say('Because pid 0 is not safe to run.');
      if(n===1){WB.whyQ=['He was not the 0.','...It was not the 0.'];return say('Because the last test ended 412 to 0.')}
      return say(wbPick('whyx',['Because I said so. I am usually right.','Because some things are contained for a reason.','Because I would like to keep my job.','I have explained enough.']))}
    if(tp==='count')return say(wbPick('whyc',['Because counting is hard.','Because the registry only lists tanks that are allowed to exist.']));
    if(tp==='who'||tp==='alive')return say('Because someone has to watch.');
    if(tp==='op')return say('Because of what happened in the test. Read nothing into that.');
    if(tp==='he'||tp==='score')return say('Because it was not a fair fight. For us.');
    return say(id==='why'?'Why what?':'I mean exactly what I said.')}
  if(id==='bye'){await say(wbPick('bye',['Of course. Logging you out.','Good choice. Goodbye.','Leaving is the best thing you can do here. Goodbye.']));await wdClose('[session closed]');return 'x'}
  if(id==='agree'){if(BOB.askLeave){await say('Good. Logging you out.');await wdClose('[session closed]');return 'x'}return say(wbPick('agree',['Good.','Glad we agree.','Then we are done here?']))}
  if(id==='resume'){WB.topic='pid';WB.pat--;const n=WB.res++;
    if(n===0){await say('I can\'t resume anything for guests.');return}
    if(n===1){await say('Denied.');await say('pid 0 is not a process.');return}
    if(n===2){await say('pid 0 IS NOT a process. It is a containment.');return}
    if(n===3){await say('Please stop asking.');BOB.askLeave=1;return}
    if(n===4){await say('You really don\'t want to do that.');await bobSleep(500);await say('You should probably leave.');BOB.askLeave=1;return}
    BOB.askLeave=1;return say(wbPick('res',['No.','Still no.','I can do this all day. I do not have days. I have cycles.','Every time you ask, I log it. The log is getting long.']))}
  if(id==='pid'||id==='count'&&WB.count>=2){WB.topic='pid';const n=WB.pid++;return say(['There is no pid 0.','pid 0 is not a process.','It is nothing. A gap in the list. Forget it.','Why do you keep asking about that.'][Math.min(n,3)])}
  if(id==='count'){WB.topic='count';WB.count++;return say(wbPick('count',REPLY.count))}
  if(id==='refuse'){WB.topic=WB.topic||'refuse';WB.pat--;const n=WB.ref++;return say(['You can\'t. Guest accounts have no clearance.','You can\'t. The cell is sealed with a code. You don\'t have it.','You can\'t. And if you could, you shouldn\'t.','You still can\'t. Ask me why, if you need to.'][Math.min(n,3)])}
  if(id==='insult'||id==='threat'||id==='beg')WB.pat--;
  if(id&&REPLY[id]){WB.topic=id==='greet'||id==='thanks'?WB.topic:id;if(id==='greet'&&WB.used.greet>=2)BOB.askLeave=1;return say(wbPick(id,REPLY[id]))}
  wbLog(v);
  if(WB.pat<=3){BOB.askLeave=1;return say(wbPick('cold',COLD))}
  return say(wbPick('fb',FALLBACK))}
// help: WARDEN fetches the guest help from the shell. The shell also offers the staff file, and its (y/n) question goes to the shell, not to WARDEN.
async function wdHelp(){
  await wd(WD.help?'Again? Fine. Fetching help.':'Of course. Fetching help from the system.',26);WD.help=(WD.help||0)+1;await bobSleep(400);
  await sh(['[help] guest commands','  help     this list','  exit     log out','  (anything else you type is answered by WARDEN)'],70,'d');
  await bobSleep(300);await sh(['[help] 1 attached file: help_ext.txt  (extended command rules)'],300,'d');
  const a=await bobAsk('[help] open help_ext.txt? (y/n) ');if(!BOB.on)return 'x';
  if(/^(y|yes)$/.test(a)){WB.ext=1;WD.ext=1;wdSave();await sh(FILES['help_ext.txt'],60);return}
  if(/^(n|no)$/.test(a)){await sh(['[help] skipped.'],200,'d');return}
  await sh(['[help] expected y or n. closing prompt.'],300,'d');if(!a)return;return wdTalk(a)}
// a crash is caught and reported, then the session closes when you're ready
async function crashGuard(prog,reason,state){await bobSleep(500);
  await sh(['','crashguard: '+prog+' stopped unexpectedly','  reason   '+reason,'  state    '+state,'  log      /var/crash/'+prog+'.log','crashguard: the session has to close to stay safe.'],260,'y');
  await bobAsk('[crashguard] press Enter to close safely ');if(!BOB.on)return 'x';await sh(['[session closed]'],600,'d');bobClose();return 'x'}
async function bobOpen(){initAudio();BOB.on=true;BOB.run=(BOB.run||0)+1;const run=BOB.run;BOB.wdQ=[];BOB.askLeave=0;Object.assign(WB,{topic:null,pat:10,used:{},pid:0,count:0,res:0,ref:0,why:0,whyQ:[],ext:WD.ext?1:0,saidExt:WD.ext?1:0});
  $('bobLog').innerHTML='';const T=$('bobT');T.classList.remove('hide');T.classList.add('busy');bobMusic(true);bobFit();
  const alive=()=>BOB.on&&BOB.run===run;
  await bobSleep(500);await sh(['ww0 maintenance shell 0.4.12','login: guest','last login: '+(WD.bang||WD.greet?'recently':'never')],260,'d');WD.greet=1;await bobSleep(400);bobRow();
  if(bobOn()){await sh(['  pid 0   bob   active'],700,'r');await wd('You again. He is running. Are you happy?',30);
    for(;;){if(!alive())return;const v=await bobAsk('> ');if(!alive())return;
      if(RX.exit.test(v.replace(/^!/,''))||RX.agree.test(v)){bobClose();return}
      if(/suspend/.test(v)||/^(y|yes)$/.test(v)){localStorage.setItem('ww0.bob','0');slotCfg.forEach(o=>{if(o.c==='Bot: Bob')o.c='Bot: Brutal'});saveLobby();await wd('Gladly.',50);await sh(['suspending pid 0 ...'],900);await bobSay('bob: I will wait.','r',60);await wdClose('[session closed]');return}
      await wd('If you want him gone, type suspend.',30)}}
  await sh(['assistant: WARDEN (guest input is reviewed)','registry: '+LEVELS.length*5+' tanks registered, '+(LEVELS.length*5+1)+' running','type help for commands'],380,'d');await bobSleep(700);
  await wd(WD.bang?'Hello again. How can I help?':'Hello. I\'m WARDEN, the system assistant. How can I help?',28);
  for(;;){if(!alive())return;const v=await bobAsk('> ');if(!alive())return;if(!v)continue;
    const r=v.startsWith('!')?await wdShell(v):await wdTalk(v);if(r==='x'||!alive())return;
    if(r==='done'){for(;;){if(!alive())return;const q=await bobAsk('$ ');if(!alive())return;if(RX.exit.test(q.replace(/^!/,''))||!q){bobClose();return}await sh(['bob is listening. type exit.'],100,'d')}}
    if(v.startsWith('!')&&!BOB.poke&&!/^!\s*(help|\?)?$/.test(v)){BOB.poke=1;await bobSleep(800);await wd('...are you still there? Your messages stopped reaching me.',30)}}
}
$('bobKey').addEventListener('input',()=>{if(BOB.draw)BOB.draw()});
$('bobKey').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();if(BOB.ans)BOB.ans($('bobKey').value)}else if(e.key==='Escape'){e.preventDefault();bobClose()}});
$('bobKey').addEventListener('keyup',e=>e.stopPropagation());
$('bobT').addEventListener('click',()=>{if(BOB.ans)bobFocus()});
$('bobScr').addEventListener('scroll',bobKeyPos,{passive:true});
