(function(root){
'use strict';
// Local two-seat rules prototype, NOT an exact Jawaker hosted multiplayer client.
// Both competitors receive the same 250-cell board and pre-opened start region.
// No hidden-information separation is claimed: all data is in one local browser.
const W=10,H=25,LENGTH=W*H,MINES=40,DURATION=300000;
function adjacent(i){
 const x=i%W,y=Math.floor(i/W),out=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const nx=x+dx,ny=y+dy;
  if((dx||dy)&&nx>=0&&nx<W&&ny>=0&&ny<H)out.push(ny*W+nx);
 }
 return out;
}
function revealed(board,i){
 const todo=[i],changed=[];
 while(todo.length){
  const j=todo.pop(),c=board[j];
  if(!c||c.open||c.flag||c.mine)continue;
  c.open=true;changed.push(j);
  if(c.n===0)todo.push(...adjacent(j));
 }
 return changed;
}
function makeBoard(random=Math.random){
 if(typeof random!=='function')throw Error('Invalid random source');
 const start=124; // documented local choice, not a verified Jawaker opening coordinate
 const safe=new Set([start,...adjacent(start)]);
 const candidates=Array.from({length:LENGTH},(_,i)=>i).filter(i=>!safe.has(i));
 for(let i=candidates.length-1;i>0;i--){
  const r=random();
  if(!Number.isFinite(r)||r<0||r>=1)throw Error('Invalid RNG');
  const j=Math.floor(r*(i+1));
  [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
 }
 const bombs=new Set(candidates.slice(0,MINES));
 const board=Array.from({length:LENGTH},(_,i)=>({mine:bombs.has(i),open:false,flag:false,n:0}));
 board.forEach((c,i)=>c.n=adjacent(i).filter(j=>bombs.has(j)).length);
 const initial=revealed(board,start);
 return {board,initial};
}
function create(opts={}){
 const now=opts.now??Date.now();
 if(!Number.isFinite(now))throw Error('Invalid start time');
 const {board,initial}=makeBoard(opts.rand);
 const boards=[0,1].map(()=>({
  cells:board.map(c=>({...c})),lives:3,score:0,hits:0,
  opened:initial.length,initialOpened:initial.length,
  done:false,reason:null,bonus:0,totalScore:0
 }));
 const s={kind:'mines',variant:'jawaker-duel-local',phase:'play',width:W,height:H,bombs:MINES,
  started:true,turn:0,deadlineAt:now+DURATION,timeRemaining:300,
  sharedOpening:initial,boards,winners:[],draw:false,botActions:0,
  scope:'local two-seat training, NOT network or full Jawaker parity'};
 sync(s);return s;
}
function sync(s){
 const self=s.boards[0];s.cells=self.cells;s.score=self.score;s.lives=self.lives;
 s.opened=self.opened;s.hits=self.hits;s.scores=s.boards.map(p=>p.done?p.totalScore:p.score);return s;
}
function decide(s){
 if(s.phase==='over')return s;
 const p0=s.boards[0],p1=s.boards[1];
 const a=p0.done?p0.totalScore:p0.score,b=p1.done?p1.totalScore:p1.score;
 const finished=p0.done&&p1.done;
 const hitDeadline=s.timeRemaining===0;
 const surpassed=(p0.done&&!p1.done&&b>a)||(p1.done&&!p0.done&&a>b);
 if(!(finished||hitDeadline||surpassed))return s;
 if(hitDeadline){
  for(const p of s.boards)if(!p.done){p.done=true;p.reason='timeout';p.totalScore=p.score;}
 }
 s.phase='over';s.scores=s.boards.map(p=>p.done?p.totalScore:p.score);
 s.draw=s.scores[0]===s.scores[1];
 s.winners=s.draw?[]:[s.scores[0]>s.scores[1]?0:1];
 return sync(s);
}
function tick(s,now=Date.now()){
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play')return s;
 if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('Invalid game clock');
 // A device-clock rollback or out-of-order event must never restore lost seconds.
 const remaining=Math.max(0,Math.min(300,Math.ceil((s.deadlineAt-now)/1000)));
 s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(300,s.timeRemaining)):300,remaining);
 return decide(s);
}
function stop(s,p,reason,now){
 const player=s.boards[p];if(player.done)return s;
 player.done=true;player.reason=reason;
 // The published rule awards one point per second still available.
 // Freeze the bonus when this participant's run ends (solved or out of lives).
 player.bonus=s.timeRemaining;
 player.totalScore=player.score+player.bonus;
 // Keep the persisted aggregate scoreboard in sync even if the opponent continues.
 return decide(sync(s));
}
function open(s,p,i,now=Date.now()){
 // Ignore invalid client actions before touching the persisted match clock.
 if(s.phase!=='play'||![0,1].includes(p)||!Number.isInteger(i)||i<0||i>=LENGTH)return s;
 tick(s,now);
 if(s.phase!=='play')return s;
 const player=s.boards[p],cells=player.cells,c=cells[i];
 if(player.done||c.open||c.flag)return s;
 if(c.mine){
  c.open=true;player.hits++;player.lives--;player.score-=100;
  if(player.lives===0)stop(s,p,'lives',now);
 }else{
  player.opened+=revealed(cells,i).length;
  player.score=(player.opened-player.initialOpened)*10-player.hits*100;
  if(player.opened===LENGTH-MINES)stop(s,p,'solved',now);
 }
 // A finished opponent's saved score can be overtaken by this very move.
 // Resolve immediately rather than waiting for the next one-second clock tick.
 return decide(sync(s));
}
function flag(s,p,i,now=Date.now()){
 if(s.phase!=='play'||![0,1].includes(p)||!Number.isInteger(i)||i<0||i>=LENGTH)return s;
 tick(s,now);
 if(s.phase!=='play')return s;
 const player=s.boards[p],c=player.cells[i];
 if(!player.done&&!c.open)c.flag=!c.flag;
 return sync(s);
}
function chord(s,p,i,now=Date.now()){
 if(s.phase!=='play'||![0,1].includes(p)||!Number.isInteger(i)||i<0||i>=LENGTH)return s;
 tick(s,now);
 if(s.phase!=='play')return s;
 const player=s.boards[p],c=player.cells[i];
 if(player.done||!c.open||c.mine||!c.n)return s;
 const around=adjacent(i);
 if(around.filter(j=>player.cells[j].flag).length!==c.n)return s;
 for(const j of around){
  if(s.phase!=='play'||player.done)break;
  if(!player.cells[j].open&&!player.cells[j].flag)open(s,p,j,now);
 }
 return sync(s);
}
function bot(s,now=Date.now(),random=Math.random){
 // A rejected random sample must not silently advance the saved game clock.
 // Decide which square to reveal before calling tick(), then commit both
 // time and move together only after the random source passes validation.
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play')return s;
 if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('Invalid game clock');
 // An expired game must end on time, without consulting the random source.
 if(s.boards[1].done||now>=s.deadlineAt)return tick(s,now);
 const choices=[];
 s.boards[1].cells.forEach((c,i)=>{if(!c.open&&!c.flag)choices.push(i);});
 let target=null;
 if(choices.length){
  if(typeof random!=='function')throw Error('Invalid bot RNG');
  const value=random();
  if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('Invalid bot RNG');
  target=choices[Math.floor(value*choices.length)];
 }
 tick(s,now);
 if(target!==null&&s.phase==='play'){
  open(s,1,target,now);
  s.botActions++;
 }
 return sync(s);
}
const MinesDuel={create,open,flag,chord,tick,bot,adjacent};
root.MinesDuel=MinesDuel;
if(typeof module!=='undefined')module.exports=MinesDuel;
})(typeof globalThis!=='undefined'?globalThis:this);
