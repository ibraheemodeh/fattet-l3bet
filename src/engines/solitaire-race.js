(function(root){
'use strict';
// Two-seat local Solitaire race prototype; NOT Jawaker online multiplayer.
// Jawaker publishes 4 min / 52 cards per player and a time bonus, but not the
// complete point formula. Ten points per foundation card and one per remaining
// second are disclosed, provisional LOCAL comparison values.
const S=root.Solitaire||(typeof require==='function'?require('./puzzles.js').Solitaire:null);
if(!S)throw Error('Solitaire engine required before SolitaireRace');
const LIMIT=240;
function foundationCount(board){return board.foundations.reduce((n,p)=>n+p.length,0);}
function localScore(board){return foundationCount(board)*10-(board.penalty||0);}
// Provisional LOCAL rule only: no free time reward without foundation progress.
function localTimeBonus(board,remaining){return Math.floor(Math.max(0,remaining)*foundationCount(board)/52);}
function create(opts={}){
 const now=opts.now??Date.now();
 if(!Number.isFinite(now))throw Error('Invalid race start clock');
 const boards=[S.create({rand:opts.rand}),S.create({rand:opts.rand})];
 const state={kind:'solitaire',variant:'jawaker-duel-local',phase:'play',turn:0,deadlineAt:now+LIMIT*1000,
  timeRemaining:LIMIT,boards:boards.map(b=>({board:b,done:false,reason:null,
   score:localScore(b),timeBonus:0,totalScore:0})),
  scores:[0,0],winners:[],draw:false,botActions:0,
  scoringPolicy:'LOCAL_PROXY_FOUNDATION_10_EACH_RECYCLE_PENALTY_TIME_WEIGHTED_BY_PROGRESS',
  scope:'Local CPU versus human, not official Jawaker points or network'};
 return sync(state);
}
function sync(s){
 s.scores=s.boards.map(x=>x.done?x.totalScore:x.score);
 return s;
}
function finalize(s){
 if(s.phase==='over')return s;
 if(s.timeRemaining>0&&!s.boards.every(x=>x.done))return sync(s);
 if(s.timeRemaining===0){
  for(const x of s.boards)if(!x.done){x.done=true;x.reason='timeout';x.board.phase='over';
   x.score=localScore(x.board);x.timeBonus=0;x.totalScore=x.score;}
 }
 s.phase='over';
 sync(s);s.draw=s.scores[0]===s.scores[1];
 s.winners=s.draw?[]:[s.scores[0]>s.scores[1]?0:1];
 return s;
}
function tick(s,now=Date.now()){
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play')return s;
 if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('Invalid race clock');
 const remaining=Math.max(0,Math.min(LIMIT,Math.ceil((s.deadlineAt-now)/1000)));s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(LIMIT,s.timeRemaining)):LIMIT,remaining);
 return finalize(s);
}
function valid(s,seat,now){
 // Rejected seats must not tick or mutate the clock/state.
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play'||(seat!==0&&seat!==1)||s.boards[seat].done)return false;
 tick(s,now);
 return s.phase==='play'&&!s.boards[seat].done;
}
function stop(s,seat,reason,now=Date.now()){
 if(!valid(s,seat,now))return s;
 const x=s.boards[seat];x.score=localScore(x.board);
 x.done=true;x.reason=reason;x.board.phase='over';
 // Local proxy; Jawaker's official time-bonus formula is NOT published.
 x.timeBonus=localTimeBonus(x.board,s.timeRemaining);x.totalScore=x.score+x.timeBonus;
 return finalize(s);
}
function move(s,seat,from,to,now=Date.now()){
 if(!valid(s,seat,now))return s;
 const board=s.boards[seat].board;
 S.move(board,from,to,now);s.boards[seat].score=localScore(board);
 if(board.phase==='over')return stopAfterAutoSolve(s,seat);
 return sync(s);
}
function stopAfterAutoSolve(s,seat){
 const x=s.boards[seat];x.done=true;x.reason='solved';x.score=localScore(x.board);
 x.timeBonus=localTimeBonus(x.board,s.timeRemaining);x.totalScore=x.score+x.timeBonus;
 return finalize(s);
}
function draw(s,seat,now=Date.now()){
 if(!valid(s,seat,now))return s;
 const board=s.boards[seat].board;
 S.draw(board,now);s.boards[seat].score=localScore(board);
 return sync(s);
}
function undo(s,seat,now=Date.now()){
 if(!valid(s,seat,now))return s;
 S.undo(s.boards[seat].board,now);s.boards[seat].score=localScore(s.boards[seat].board);
 return sync(s);
}
function finish(s,seat,now=Date.now()){
 if(!valid(s,seat,now))return s;
 return stop(s,seat,'submitted',now);
}
function botMove(board){
 // No cheating: select only face-up cards visible on the bot's own board.
 const froms=[];
 if(board.waste.length)froms.push({type:'waste'});
 for(let i=0;i<7;i++)if(board.tableau[i].some(c=>c.up)){
  const last=board.tableau[i].length-1;
  froms.push({type:'tableau',index:i,cardIndex:last});
 }
 for(const from of froms)for(let i=0;i<4;i++){
  const to={type:'foundation',index:i};
  if(S.canMove(board,from,to))return {from,to};
 }
 // Reveal covered cards whenever possible.
 for(let i=0;i<7;i++){
  const pile=board.tableau[i];
  const first=pile.findIndex(c=>c.up);
  if(first<=0)continue;
  for(let j=0;j<7;j++){
   const to={type:'tableau',index:j},from={type:'tableau',index:i,cardIndex:first};
   if(S.canMove(board,from,to))return {from,to};
  }
 }
 // Otherwise move the exposed waste top to a legal tableau (local heuristic).
 if(board.waste.length)for(let j=0;j<7;j++){
  const from={type:'waste'},to={type:'tableau',index:j};
  if(S.canMove(board,from,to))return {from,to};
 }
 return null;
}
function bot(s,now=Date.now()){
 if(!valid(s,1,now))return s;
 const board=s.boards[1].board;
 const action=botMove(board);
 if(action)move(s,1,action.from,action.to,now);else draw(s,1,now);
 s.botActions++;
 return sync(s);
}
const SolitaireRace={create,move,draw,undo,finish,tick,bot,localScore,foundationCount,localTimeBonus};
root.SolitaireRace=SolitaireRace;
if(typeof module!=='undefined')module.exports=SolitaireRace;
})(typeof globalThis!=='undefined'?globalThis:this);
