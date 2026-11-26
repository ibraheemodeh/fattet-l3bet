(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
function mineCreate(){return {kind:'mines',phase:'play',width:9,height:9,bombs:10,started:false,cells:Array.from({length:81},()=>({mine:false,open:false,flag:false,n:0})),turn:0};}
function neighbors(s,i){const x=i%s.width,y=Math.floor(i/s.width),out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if((dx||dy)&&nx>=0&&nx<s.width&&ny>=0&&ny<s.height)out.push(ny*s.width+nx);}return out;}
function mineOpen(s,i){if(s.phase!=='play'||!Number.isInteger(i)||!s.cells[i]||s.cells[i].flag)return s;if(!s.started){const safe=new Set([i,...neighbors(s,i)]);const candidates=C.shuffle(s.cells.map((_,j)=>j).filter(j=>!safe.has(j)));candidates.slice(0,s.bombs).forEach(j=>s.cells[j].mine=true);s.cells.forEach((c,j)=>c.n=neighbors(s,j).filter(k=>s.cells[k].mine).length);s.started=true;}if(s.cells[i].mine){s.cells[i].open=true;s.phase='over';s.winners=[];return s;}const queue=[i];while(queue.length){const j=queue.pop(),c=s.cells[j];if(c.open||c.flag||c.mine)continue;c.open=true;if(!c.n)queue.push(...neighbors(s,j));}if(s.cells.filter(c=>!c.mine&&!c.open).length===0){s.phase='over';s.winners=[0];}return s;}
function mineFlag(s,i){if(s.phase==='play'&&s.cells[i]&&!s.cells[i].open)s.cells[i].flag=!s.cells[i].flag;return s;}
const raceDuration=300000;
const mineBotDelay=2200;

function mineRaceCreate(now=Date.now(),rand=Math.random){
 const s={kind:'mines',mode:'race',phase:'play',width:10,height:25,bombs:40,
  started:true,turn:0,deadline:now+raceDuration,botAt:now+mineBotDelay,
  scores:[0,0],players:[]};
 const cells=Array.from({length:250},()=>({mine:false,n:0}));
 const start=245;
 const safe=new Set([start,...neighbors(s,start)]);
 C.shuffle(cells.flatMap((_,i)=>safe.has(i)?[]:[i]),rand)
  .slice(0,s.bombs).forEach(i=>cells[i].mine=true);
 cells.forEach((c,i)=>{c.n=neighbors(s,i).filter(j=>cells[j].mine).length;});
 s.players=Array.from({length:2},()=>({
  cells:cells.map(c=>({...c,open:false,flag:false})),lives:3,revealed:0
 }));
 for(let p=0;p<2;p++)raceReveal(s,p,[start],false);
 return s;
}

function raceReveal(s,p,indices,score=true){
 const player=s.players[p];
 const queue=[...indices];
 while(queue.length&&player.lives){
  const i=queue.pop(),cell=player.cells[i];
  if(cell.open||cell.flag)continue;
  cell.open=true;
  if(cell.mine){player.lives--;s.scores[p]-=100;continue;}
  player.revealed++;
  if(score)s.scores[p]+=10;
  if(!cell.n)queue.push(...neighbors(s,i));
 }
}

function raceFinish(s,now,completed){
 if(completed!==undefined){
  s.scores[completed]+=Math.max(0,Math.floor((s.deadline-now)/1000));
  s.winners=[completed];
 }else{
  if(now<s.deadline&&s.players.some(player=>player.lives))return;
  s.winners=s.scores[0]===s.scores[1]?[]:[s.scores[0]>s.scores[1]?0:1];
  s.draw=!s.winners.length;
 }
 s.phase='over';
}

function mineRaceOpen(s,p,i,now=Date.now()){
 const player=s.players[p],cell=player?.cells[i];
 if(s.phase!=='play'||!cell||!player.lives||cell.flag)return s;
 if(now>=s.deadline){raceFinish(s,now);return s;}
 const adjacent=neighbors(s,i);
 const marked=adjacent.filter(j=>player.cells[j].flag||player.cells[j].open&&player.cells[j].mine).length;
 if(!cell.open)raceReveal(s,p,[i]);
 else if(!cell.mine&&cell.n&&marked===cell.n)raceReveal(s,p,adjacent);
 if(player.revealed===s.width*s.height-s.bombs)raceFinish(s,now,p);
 else raceFinish(s,now);
 return s;
}

function mineRaceFlag(s,p,i,now=Date.now()){
 if(s.phase!=='play')return s;
 if(now>=s.deadline){raceFinish(s,now);return s;}
 const player=s.players[p],cell=player?.cells[i];
 if(player?.lives&&cell&&!cell.open)cell.flag=!cell.flag;
 return s;
}

function mineRaceBot(s,now){
 const cells=s.players[1].cells;
 let safest=null,lowestRisk=Infinity;
 for(let i=0;i<cells.length;i++){
  const clue=cells[i];
  if(!clue.open||clue.mine||!clue.n)continue;
  const adjacent=neighbors(s,i);
  const hidden=adjacent.filter(j=>!cells[j].open&&!cells[j].flag);
  if(!hidden.length)continue;
  const known=adjacent.filter(j=>cells[j].flag||cells[j].open&&cells[j].mine).length;
  const risk=(clue.n-known)/hidden.length;
  if(risk===0)return mineRaceOpen(s,1,hidden[0],now);
  if(risk===1){for(const j of hidden)cells[j].flag=true;continue;}
  if(risk<lowestRisk){lowestRisk=risk;safest=hidden[0];}
 }
 if(safest===null||cells[safest].flag)safest=cells.findIndex(c=>!c.open&&!c.flag);
 if(safest>=0)mineRaceOpen(s,1,safest,now);
}

function mineRaceTick(s,now=Date.now()){
 // Replay the opponent's scheduled moves in order when returning to the board.
 while(s.phase==='play'&&s.players[1].lives&&s.botAt<=now&&s.botAt<s.deadline){
  const at=s.botAt;
  s.botAt+=mineBotDelay;
  mineRaceBot(s,at);
 }
 if(s.phase==='play')raceFinish(s,now);
 return s;
}

const jumps={1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:100,16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78};
function snakeCreate(){return {kind:'snakes',phase:'play',turn:0,positions:[0,0,0,0],names:['أنت','عمر','ليان','سامي'],dice:null,moves:[]};}
function snakeRoll(s,p,n=1+Math.floor(Math.random()*6)){if(s.phase!=='play'||s.turn!==p||n<1||n>6||!Number.isInteger(n))throw Error('رمية غير صالحة');let from=s.positions[p],land=from+n,to=land<=100?(jumps[land]||land):from;s.positions[p]=to;s.dice=n;s.moves.push({p,n,from,land,to});if(to===100){s.phase='over';s.winners=[p];}else s.turn=(p+1)%4;return s;}
function solitaireCreate(){let d=C.shuffle(C.deck()),tableau=[];for(let i=0;i<7;i++)tableau.push(d.splice(0,i+1).map((c,j)=>({...c,up:j===i})));return {kind:'solitaire',phase:'play',stock:d,waste:[],foundations:C.suits.map(()=>[]),tableau,moves:0,turn:0,undos:[]};}
const red=c=>c.s==='H'||c.s==='D';const solRank=c=>c.r===14?1:c.r;
function snapshot(s){const {undos,...rest}=s;return JSON.stringify(rest);}
function getPile(s,loc){return loc.type==='waste'?s.waste:loc.type==='foundation'?s.foundations[loc.index]:loc.type==='tableau'?s.tableau[loc.index]:null;}
function canMove(s,from,to){const a=getPile(s,from),b=getPile(s,to);if(!a||!b||a===b||!a.length||!['tableau','foundation'].includes(to.type))return false;const start=from.type==='tableau'?(from.cardIndex??a.length-1):a.length-1,c=a[start];if(!c||(from.type==='tableau'&&!c.up))return false;const stack=a.slice(start);if(to.type==='foundation')return stack.length===1&&C.suits[to.index]===c.s&&solRank(c)===b.length+1;for(let j=1;j<stack.length;j++)if(!stack[j].up||red(stack[j])===red(stack[j-1])||solRank(stack[j])!==solRank(stack[j-1])-1)return false;return b.length?red(b.at(-1))!==red(c)&&solRank(b.at(-1))===solRank(c)+1:c.r===13;}
function solMove(s,from,to){if(s.phase!=='play'||!canMove(s,from,to))throw Error('رتب تنازليًا بألوان متعاكسة، أو تصاعديًا في الأساسات');s.undos.push(snapshot(s));if(s.undos.length>100)s.undos.shift();const a=getPile(s,from),b=getPile(s,to),start=from.type==='tableau'?(from.cardIndex??a.length-1):a.length-1;b.push(...a.splice(start).map(c=>({...c,up:true})));if(from.type==='tableau'&&a.length)a.at(-1).up=true;s.moves++;if(s.foundations.every(p=>p.length===13)){s.phase='over';s.winners=[0];}return s;}
function solDraw(s){if(s.phase!=='play')return s;s.undos.push(snapshot(s));if(s.stock.length){for(let i=0;i<3&&s.stock.length;i++)s.waste.push({...s.stock.pop(),up:true});}else{s.stock=s.waste.reverse().map(c=>({...c,up:false}));s.waste=[];}s.moves++;return s;}
function solUndo(s){if(!s.undos.length)return s;const old=JSON.parse(s.undos.pop()),undos=s.undos;Object.assign(s,old,{undos});return s;}
const Mines={create:mineCreate,open:mineOpen,flag:mineFlag,neighbors,createRace:mineRaceCreate,raceOpen:mineRaceOpen,raceFlag:mineRaceFlag,raceTick:mineRaceTick};
const Snakes={create:snakeCreate,roll:snakeRoll,bot:s=>snakeRoll(s,s.turn),jumps};
const Solitaire={create:solitaireCreate,move:solMove,canMove,draw:solDraw,undo:solUndo};
Object.assign(root,{Mines,Snakes,Solitaire});if(typeof module!=='undefined')module.exports={Mines,Snakes,Solitaire};
})(globalThis);
