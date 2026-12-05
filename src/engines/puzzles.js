(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
function mineCreate(opts={}){const timed=opts.variant==='jawaker-timed-practice',versus=opts.variant==='jawaker-competitive'||timed;const now=timed?(opts.now??Date.now()):null;if(timed&&!Number.isFinite(now))throw Error('وقت بداية كاسحة الألغام غير صالح');const width=versus?10:9,height=versus?25:9,bombs=versus?40:10;return {kind:'mines',variant:timed?'jawaker-timed-practice':versus?'jawaker-competitive':'classic',phase:'play',width,height,bombs,started:false,cells:Array.from({length:width*height},()=>({mine:false,open:false,flag:false,n:0})),turn:0,...(versus?{lives:3,score:0,hits:0,opened:0}:{}),...(timed?{deadlineAt:now+300000,timeRemaining:300,timeBonus:0,totalScore:0,timedOut:false,finishedEarly:false}:{})};}
function neighbors(s,i){const x=i%s.width,y=Math.floor(i/s.width),out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if((dx||dy)&&nx>=0&&nx<s.width&&ny>=0&&ny<s.height)out.push(ny*s.width+nx);}return out;}
function mineTick(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice'||s.phase!=='play')return s;if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('وقت كاسحة الألغام غير صالح');const remaining=Math.max(0,Math.min(300,Math.ceil((s.deadlineAt-now)/1000)));s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(300,s.timeRemaining)):300,remaining);if(s.timeRemaining===0){s.phase='over';s.winners=[];s.timedOut=true;s.timeBonus=0;s.totalScore=s.score;}return s;}
function mineEnd(s,winners,now=Date.now()){mineTick(s,now);if(s.phase!=='play')return s;s.phase='over';s.winners=winners;if(s.variant==='jawaker-timed-practice'){s.timeBonus=s.timeRemaining;s.totalScore=s.score+s.timeBonus;}return s;}
function mineFinish(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice')return s;mineTick(s,now);if(s.phase!=='play')return s;mineEnd(s,[],now);s.finishedEarly=true;return s;}
function mineOpen(s,i,now=Date.now()){if(s.phase!=='play'||!Number.isInteger(i)||!s.cells[i])return s;mineTick(s,now);if(s.phase!=='play'||s.cells[i].flag)return s;if(!s.started){const safe=new Set([i,...neighbors(s,i)]);const candidates=C.shuffle(s.cells.map((_,j)=>j).filter(j=>!safe.has(j)));candidates.slice(0,s.bombs).forEach(j=>s.cells[j].mine=true);s.cells.forEach((c,j)=>c.n=neighbors(s,j).filter(k=>s.cells[k].mine).length);s.started=true;}if(s.cells[i].open)return s;if(s.cells[i].mine){s.cells[i].open=true;if(s.variant==='jawaker-competitive'||s.variant==='jawaker-timed-practice'){s.lives--;s.hits++;s.score-=100;if(s.lives<=0)mineEnd(s,[],now);return s;}return mineEnd(s,[],now);}const queue=[i];while(queue.length){const j=queue.pop(),c=s.cells[j];if(c.open||c.flag||c.mine)continue;c.open=true;if(s.variant==='jawaker-competitive'||s.variant==='jawaker-timed-practice'){s.opened++;s.score+=10;}if(!c.n)queue.push(...neighbors(s,j));}if(s.cells.filter(c=>!c.mine&&!c.open).length===0)mineEnd(s,[0],now);return s;}
function mineFlag(s,i,now=Date.now()){if(s.phase!=='play'||!Number.isInteger(i)||!s.cells[i])return s;mineTick(s,now);if(s.phase==='play'&&!s.cells[i].open)s.cells[i].flag=!s.cells[i].flag;return s;}
function mineChord(s,i,now=Date.now()){if(s.phase!=='play'||!s.started||!Number.isInteger(i)||!s.cells[i]?.open||s.cells[i].mine||!s.cells[i].n)return s;mineTick(s,now);if(s.phase!=='play')return s;const adjacent=neighbors(s,i);if(adjacent.filter(j=>s.cells[j].flag).length!==s.cells[i].n)return s;for(const j of adjacent){if(s.phase!=='play')break;if(!s.cells[j].flag&&!s.cells[j].open)mineOpen(s,j,now);}return s;}
const jumps={1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:100,16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78};
const snakePracticeObstacles={13:'thorn',27:'trap',39:'push',58:'thorn',74:'trap',89:'push'};
const snakePracticePowers={7:'advance',18:'shield',32:'double',45:'storm',53:'reverse',69:'swap',83:'red'};
const snakePowerNames={advance:'تقدّم',shield:'درع',double:'مضاعفة',storm:'عاصفة',reverse:'عكس الاتجاه',swap:'تبديل',red:'الزر الأحمر'};
// The opening starter is chosen with genuine dice only. Never select a
// random/undefined player when an injected RNG returns NaN or out-of-range.
function snakeRandomDie(rand){if(typeof rand!=='function')throw Error('مولد النرد غير صالح');const value=rand();if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('نتيجة النرد العشوائية غير صالحة');return 1+Math.floor(value*6);}
function snakeFirstPlayer(count,rand=Math.random){
 // Local dice-draw approximation; Jawaker publishes dice-determined start but
 // not a precise tie-break specification. Always terminate on pathological RNG.
 let candidates=Array.from({length:count},(_,i)=>i),rounds=[];
 for(let attempt=0;attempt<24&&candidates.length>1;attempt++){
  const throws=candidates.map(p=>({p,dice:snakeRandomDie(rand)}));
  rounds.push(throws);
  const top=Math.max(...throws.map(t=>t.dice));
  candidates=throws.filter(t=>t.dice===top).map(t=>t.p);
 }
 return {starter:candidates[0],rounds,localTieFallback:candidates.length>1};
}
function snakeCreate(o={}){const practice=o.variant==='jawaker-practice',count=practice&&o.players===2?2:4,draw=practice&&o.randomStarter===true?snakeFirstPlayer(count,o.rand):null;return {kind:'snakes',variant:practice?'jawaker-practice':'classic',phase:'play',turn:draw?draw.starter:0,...(draw?{startingPlayer:draw.starter,startDiceRounds:draw.rounds,localTieFallback:draw.localTieFallback}:{}),positions:Array(count).fill(0),names:['أنت','عمر','ليان','سامي'].slice(0,count),dice:null,moves:[],...(practice?{obstacles:{...snakePracticeObstacles},powerSpots:{...snakePracticePowers},held:Array(count).fill(null),usedPower:false,activePower:null,shield:false,storm:false,reverse:false,direction:1}:{} )};}
function snakeResolve(s,p,land){let to=land,obstacle=null,card=null;
 if(s.variant==='jawaker-practice'){
   if(!s.storm&&jumps[land]>land)to=jumps[land];
   else if(jumps[land]<land&&!s.shield)to=jumps[land];
   const kind=s.obstacles?.[to];
   if(kind&&(!s.shield||kind==='push')){obstacle=kind;to=kind==='thorn'?Math.max(1,to-1):kind==='push'?Math.min(100,to+1):Math.max(1,to-5);}
   if(s.powerSpots?.[to]&&!s.held[p]){card=s.powerSpots[to];s.held[p]=card;}
 }
 else to=jumps[land]||land;
 return {to,obstacle,card};
}
function snakeActivate(s,p,power,steps=1,rand=Math.random){
 if(s.variant!=='jawaker-practice'||s.phase!=='play'||s.turn!==p||s.usedPower||s.held[p]!==power||!Object.hasOwn(snakePowerNames,power))throw Error('لا يمكن تفعيل هذه البطاقة الآن');
 if(power==='advance'&&(!Number.isInteger(steps)||steps<1||steps>3))throw Error('التقدم من ١ إلى ٣ خطوات فقط');
 // Shuffle a separate array, validating each sample *before* consuming the
 // card or changing any turn/power state. Invalid RNG must be fully atomic.
 let swapPositions;
 if(power==='swap'){
  if(typeof rand!=='function')throw Error('مولد النرد غير صالح');
  swapPositions=C.shuffle(s.positions,()=>{const v=rand();if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>=1)throw Error('نتيجة النرد العشوائية غير صالحة');return v;});
 }
 s.held[p]=null;s.usedPower=true;s.activePower=power;
 if(power==='shield')s.shield=true;
 else if(power==='storm')s.storm=true;
 else if(power==='reverse')s.reverse=true;
 else if(power==='red')s.held=s.held.map(()=>null);
 else if(power==='swap'){s.positions=swapPositions;}
 else if(power==='advance'){const from=s.positions[p],land=from+steps;const result=land<=100?snakeResolve(s,p,land):{to:from,obstacle:null,card:null};s.positions[p]=result.to;s.moves.push({p,n:0,from,land,to:result.to,power:'advance',obstacle:result.obstacle,card:result.card});if(result.to===100){s.phase='over';s.winners=[p];}}
 return s;
}
function snakeRoll(s,p,n=1+Math.floor(Math.random()*6)){
 if(s.phase!=='play'||s.turn!==p||n<1||n>6||!Number.isInteger(n))throw Error('رمية غير صالحة');
 const from=s.positions[p],rolled=s.activePower==='double'?n*2:n,land=from+rolled;
 const resolved=land<=100?snakeResolve(s,p,land):{to:from,obstacle:null,card:null};
 s.positions[p]=resolved.to;s.dice=n;s.moves.push({p,n,from,land,to:resolved.to,obstacle:resolved.obstacle,card:resolved.card,power:s.activePower??null});
 if(resolved.to===100){s.phase='over';s.winners=[p];}
 else if(s.variant==='jawaker-practice'){
  s.turn=(p+(s.reverse?-1:s.direction)+s.positions.length)%s.positions.length;
  s.usedPower=false;s.activePower=null;s.shield=false;s.storm=false;s.reverse=false;
 }else s.turn=(p+1)%4;
 return s;
}
function snakeBot(s){const p=s.turn;if(s.variant==='jawaker-practice'&&s.held[p]&&!s.usedPower){const power=s.held[p];if(power==='advance')snakeActivate(s,p,power,Math.min(3,Math.max(1,100-s.positions[p])));else snakeActivate(s,p,power);}if(s.phase==='play')snakeRoll(s,p);return s;}
function solitaireCreate(o={}){const timed=o.variant==='jawaker-timed-practice',now=timed?(o.now??Date.now()):null;if(timed&&!Number.isFinite(now))throw Error('وقت بداية السوليتير غير صالح');let d=C.shuffle(C.deck(),o.rand),tableau=[];for(let i=0;i<7;i++)tableau.push(d.splice(0,i+1).map((c,j)=>({...c,up:j===i})));return {kind:'solitaire',phase:'play',stock:d,waste:[],foundations:C.suits.map(()=>[]),tableau,moves:0,turn:0,undos:[],recycles:0,penalty:0,...(timed?{variant:'jawaker-timed-practice',deadlineAt:now+240000,timeRemaining:240,timedOut:false,finishedEarly:false}:{} )};}
const red=c=>c.s==='H'||c.s==='D';const solRank=c=>c.r===14?1:c.r;
function snapshot(s){const {undos,...rest}=s;return JSON.stringify(rest);}
function getPile(s,loc){if(!loc||typeof loc!=='object'||Array.isArray(loc))return null;return loc.type==='waste'?s.waste:loc.type==='foundation'?s.foundations[loc.index]:loc.type==='tableau'?s.tableau[loc.index]:null;}
function canMove(s,from,to){const a=getPile(s,from),b=getPile(s,to);if(!a||!b||a===b||!a.length||!['tableau','foundation'].includes(to.type))return false;const start=from.type==='tableau'?(from.cardIndex??a.length-1):a.length-1,c=a[start];if(!c||(from.type==='tableau'&&!c.up))return false;const stack=a.slice(start);if(to.type==='foundation')return stack.length===1&&C.suits[to.index]===c.s&&solRank(c)===b.length+1;for(let j=1;j<stack.length;j++)if(!stack[j].up||red(stack[j])===red(stack[j-1])||solRank(stack[j])!==solRank(stack[j-1])-1)return false;return b.length?red(b.at(-1))!==red(c)&&solRank(b.at(-1))===solRank(c)+1:c.r===13;}
function solMove(s,from,to,now=Date.now()){if(s.phase!=='play'||!canMove(s,from,to))throw Error('رتب تنازليًا بألوان متعاكسة، أو تصاعديًا في الأساسات');solTick(s,now);if(s.phase!=='play')throw Error('انتهى وقت السوليتير');s.undos.push(snapshot(s));const a=getPile(s,from),b=getPile(s,to),start=from.type==='tableau'?(from.cardIndex??a.length-1):a.length-1;b.push(...a.splice(start).map(c=>({...c,up:true})));if(from.type==='tableau'&&a.length)a.at(-1).up=true;s.moves++;if(s.foundations.every(p=>p.length===13)){solFinish(s,now);s.winners=[0];}return s;}
function solDraw(s,now=Date.now()){solTick(s,now);if(s.phase!=='play')return s;s.undos.push(snapshot(s));if(s.stock.length){for(let i=0;i<3&&s.stock.length;i++)s.waste.push({...s.stock.pop(),up:true});}else if(s.waste.length){s.stock=s.waste.reverse().map(c=>({...c,up:false}));s.waste=[];s.recycles=(s.recycles||0)+1;if(s.recycles>3)s.penalty=(s.penalty||0)+20;}else{s.undos.pop();return s;}s.moves++;return s;}
function solUndo(s,now=Date.now()){
 if(s.phase!=='play'||!Array.isArray(s.undos)||!s.undos.length)return s;
 // A corrupted localStorage undo entry must not consume the last snapshot
 // or advance the saved four-minute clock before reporting the error.
 let old;
 try{old=JSON.parse(s.undos.at(-1));}
 catch{throw Error('سجل تراجع السوليتير غير صالح');}
 if(!old||typeof old!=='object'||Array.isArray(old)||
    Object.prototype.hasOwnProperty.call(old,'__proto__')||
    old.kind!=='solitaire'||old.phase!=='play'||old.variant!==s.variant||
    !Array.isArray(old.stock)||!Array.isArray(old.waste)||
    !Array.isArray(old.tableau)||old.tableau.length!==7||old.tableau.some(p=>!Array.isArray(p))||
    !Array.isArray(old.foundations)||old.foundations.length!==4||old.foundations.some(p=>!Array.isArray(p))||
    !Number.isSafeInteger(old.moves)||old.moves<0||
    !Number.isSafeInteger(old.recycles)||old.recycles<0||
    !Number.isFinite(old.penalty))throw Error('سجل تراجع السوليتير غير صالح');
 // A shape-valid JSON undo record can still fabricate, duplicate or delete
 // cards. Never restore a deck unless all 52 physically unique cards survive.
 const cards=[...old.stock,...old.waste,...old.tableau.flat(),...old.foundations.flat()];
 if(cards.length!==52||cards.some(c=>!c||typeof c!=='object'||Array.isArray(c)||
    !C.suits.includes(c.s)||!Number.isInteger(c.r)||c.r<2||c.r>14||
    c.id!==c.s+c.r||(c.up!==undefined&&typeof c.up!=='boolean'))||
    new Set(cards.map(c=>c.id)).size!==52)throw Error('سجل تراجع السوليتير غير صالح');
 // A complete 52-card deck may still hide an impossible saved layout.
 // Stock cards are face down, waste cards face up, and foundation piles must
 // ascend Ace-to-King in the corresponding suit. Tableau must have zero or
 // more face-down cards followed by a legal alternating descending face-up run.
 const layoutValid=
   old.stock.every(c=>c.up===undefined||c.up===false) &&
   old.waste.every(c=>c.up===true) &&
   old.foundations.every((pile,i)=>pile.length<=13&&pile.every((c,j)=>
     c.up===true&&c.s===C.suits[i]&&solRank(c)===j+1)) &&
   old.tableau.every(pile=>{
    if(!pile.length)return true;
    if(pile.at(-1).up!==true)return false;
    let exposed=false;
    for(let j=0;j<pile.length;j++){
     const c=pile[j];
     if(typeof c.up!=='boolean')return false;
     if(!c.up){if(exposed)return false;continue;}
     if(exposed&&(red(c)===red(pile[j-1])||solRank(c)!==solRank(pile[j-1])-1))return false;
     exposed=true;
    }
    return true;
   });
 if(!layoutValid)throw Error('سجل تراجع السوليتير غير صالح');
 solTick(s,now);
 if(s.phase!=='play')return s;
 const remaining=s.timeRemaining,deadline=s.deadlineAt,undos=s.undos.slice(0,-1);
 Object.assign(s,old,{undos});
 if(s.variant==='jawaker-timed-practice'){s.timeRemaining=remaining;s.deadlineAt=deadline;}
 return s;
}
function solTick(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice'||s.phase!=='play')return s;if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('وقت السوليتير غير صالح');const remaining=Math.max(0,Math.min(240,Math.ceil((s.deadlineAt-now)/1000)));s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(240,s.timeRemaining)):240,remaining);if(s.timeRemaining===0){s.phase='over';s.winners=[];s.timedOut=true;}return s;}
function solFinish(s,now=Date.now()){solTick(s,now);if(s.phase!=='play')return s;s.phase='over';s.winners=s.foundations.every(p=>p.length===13)?[0]:[];if(s.variant==='jawaker-timed-practice'){s.finishedEarly=true;s.remainingAtFinish=s.timeRemaining;}return s;}
const Mines={create:mineCreate,open:mineOpen,flag:mineFlag,chord:mineChord,neighbors,tick:mineTick,finish:mineFinish};
const Snakes={create:snakeCreate,roll:snakeRoll,bot:snakeBot,activate:snakeActivate,resolve:snakeResolve,jumps,powerNames:snakePowerNames};
const Solitaire={create:solitaireCreate,move:solMove,canMove,draw:solDraw,undo:solUndo,tick:solTick,finish:solFinish};
Object.assign(root,{Mines,Snakes,Solitaire});if(typeof module!=='undefined')module.exports={Mines,Snakes,Solitaire};
})(globalThis);
