'use strict';
/*
 * Game 27 Dama: independent Turkish-style 8x8 orthogonal rules oracle.
 * Official Jawaker references:
 * https://blog.jawaker.com/dama-rules/
 * https://blog.jawaker.com/en/dama-rules-en/
 *
 * 16 stones each; forward non-capture, orthogonal longest mandatory
 * capture, flying king, promotions at far row, no duplicate board pieces,
 * win by no legal moves / opponent loss; source-scoped draw checks.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const D=require('../src/engines/dama.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
const to=x=>[x%8,Math.floor(x/8)];
const index=(x,y)=>8*y+x;
const within=(x,y)=>x>=0&&y>=0&&x<8&&y<8;
function oracleCaptures(board,start,piece,path=[],taken=[],oldDir=null){
 const [x,y]=to(start),output=[];
 for(const [dx,dy] of directions){
  // Jawaker Dama man captures only forward or sideways; not backward.
  if(!piece.king&&dy===(piece.p===0?1:-1))continue;
  if(oldDir&&oldDir[0]===-dx&&oldDir[1]===-dy)continue;
  let enemy=null,k=1;
  while(within(x+dx*k,y+dy*k)){
   const pos=index(x+dx*k,y+dy*k);
   const occupied=board[pos];
   if(occupied){
    if(occupied.p===piece.p||enemy!==null)break;
    enemy=pos;
   }else if(enemy!==null){
    const after=[...board];after[start]=null;after[enemy]=null;after[pos]=piece;
    const next=oracleCaptures(after,pos,piece,[...path,pos],[...taken,enemy],[dx,dy]);
    if(next.length)output.push(...next);
    else output.push({path:[...path,pos],taken:[...taken,enemy]});
    if(!piece.king)break;
   }else if(!piece.king)break;
   k++;
  }
 }
 return output;
}
function oracleLegal(s,p=s.turn){
 if(s.phase!=='play')return [];
 let attacks=[],steps=[];
 for(let from=0;from<64;from++){
  const piece=s.board[from];if(!piece||piece.p!==p)continue;
  for(const move of oracleCaptures(s.board,from,piece))attacks.push({...move,from});
  const [x,y]=to(from);
  for(const [dx,dy] of directions){
   // Published Jawaker normal move: only one square forward for non-kings.
   // Sideways is permissible only on a capture (oracleCaptures above).
   if(!piece.king&&(dy===0||dy===(p===0?1:-1)))continue;
   for(let z=1;within(x+z*dx,y+z*dy);z++){
    const dest=index(x+z*dx,y+z*dy);
    if(s.board[dest])break;
    steps.push({from,path:[dest],taken:[]});
    if(!piece.king)break;
   }
  }
 }
 if(attacks.length){
  const max=Math.max(...attacks.map(x=>x.taken.length));
  return attacks.filter(x=>x.taken.length===max);
 }
 return steps;
}
const moveId=x=>x.from+':'+x.path.join(',');
const ordered=a=>[...a].sort();
function compareMoves(s,p=s.turn){
 const ours=oracleLegal(s,p),actual=D.legal(s,p);
 assert.deepEqual(ordered(ours.map(moveId)),ordered(actual.map(moveId)),
   'Independent mandatory max-capture legal moves mismatch');
 return ours;
}
function pieces(s){
 assert.equal(s.kind,'dama');assert.equal(s.board.length,64);
 const count=[0,0],kings=[0,0];
 for(const stone of s.board)if(stone){
  assert.ok(stone.p===0||stone.p===1);
  assert.equal(typeof stone.king,'boolean');
  count[stone.p]++;
  if(stone.king)kings[stone.p]++;
 }
 assert.ok(count[0]<=16&&count[1]<=16);
 return {count,kings};
}
test('Game27: official 64 squares, 16 pieces each and 8 initial forward steps',()=>{
 const s=D.create(),x=pieces(s);
 assert.deepEqual(x.count,[16,16]);
 assert.equal(x.kings[0]+x.kings[1],0);
 assert.equal(s.phase,'play');
 const options=compareMoves(s);
 assert.equal(options.length,8);
 assert.ok(options.every(m=>m.from>=40&&m.from<56&&m.path[0]<m.from));
});
test('Game27: maximum capture mandatory and multi-capture priority rejects taking fewer',()=>{
 const s=D.create();s.board=Array(64).fill(null);
 const put=(x,y,p,king=false)=>s.board[index(x,y)]={p,king};
 put(2,5,0);put(6,5,0);
 put(2,4,1);put(3,3,1);put(6,4,1);
 const legal=compareMoves(s);
 assert.ok(legal.length>0);
 assert.ok(legal.every(m=>m.taken.length===2&&m.from===index(2,5)));
 assert.throws(()=>D.act(s,0,index(6,5)+':'+index(6,3)),/قانونية|إلزامي/);
 const old=pieces(s).count;
 D.act(s,0,moveId(legal[0]));
 assert.deepEqual(pieces(s).count,[old[0],old[1]-2]);
 assert.equal(s.turn,1);
});
test('Game27: king flying orthogonally; regular stone only forward, upgrade on last rank',()=>{
 const s=D.create();s.board=Array(64).fill(null);s.turn=0;
 s.board[index(3,3)]={p:0,king:true};
 s.board[index(5,5)]={p:1,king:false};
 let legal=compareMoves(s);
 assert.ok(legal.some(m=>m.path.at(-1)===index(3,7)));
 assert.ok(legal.some(m=>m.path.at(-1)===index(3,0)));
 s.board=Array(64).fill(null);
 s.board[index(4,1)]={p:0,king:false};
 s.board[index(0,6)]={p:1,king:false};
 legal=compareMoves(s);
 assert.ok(legal.some(m=>m.path.at(-1)===index(4,0)));
 D.act(s,0,legal.find(m=>m.path.at(-1)===index(4,0)).from+':'+index(4,0));
 assert.equal(s.board[index(4,0)].king,true);
});
test('Game27: win when opponent has no legal move; one-king each draw',()=>{
 const s=D.create();s.board=Array(64).fill(null);s.turn=0;
 s.board[index(4,1)]={p:0,king:false};
 // Opponent has no remaining stones and therefore no legal moves.
 const opts=compareMoves(s);
 D.act(s,0,moveId(opts[0]));
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0]);
 const d=D.create();d.board=Array(64).fill(null);d.turn=0;
 d.board[index(4,1)]={p:0,king:true};
 d.board[index(7,7)]={p:1,king:true};
 D.act(d,0,moveId(compareMoves(d)[0]));
 assert.equal(d.phase,'over');assert.equal(d.draw,true);
 assert.deepEqual(d.winners,[]);
});
test('Game27: 500 complete seeded Dama games, orthogonal independent oracle each turn, no pieces spawned, save/restore', {timeout:450000},()=>{
 let matches=0,moves=0,captures=0,promotions=0,forced=0,draws=0,wins=0,maxMoves=0,reloads=0,skipped=0;
 for(let seed=1;seed<=500;seed++){
  const rng=seeded((seed*1000009+27)>>>0);
  let s=D.create(),count=pieces(s).count,seen=0;
  for(;seen<5000&&s.phase!=='over';seen++){
   const p=s.turn,options=compareMoves(s,p);
   assert.ok(options.length>0,'active player must have legal move');
   const max=Math.max(...options.map(x=>x.taken.length));
   if(max>0){forced++;assert.ok(options.every(x=>x.taken.length===max));}
   const old=JSON.parse(JSON.stringify(s)),oldCount=count.slice();
   D.bot(s,rng);moves++;
   assert.equal(s.moves,old.moves+1);
   assert.equal(s.turn,1-p);
   count=pieces(s).count;
   assert.equal(count[p],oldCount[p]);
   assert.equal(count[1-p],oldCount[1-p]-s.last.taken.length);
   assert.ok(options.some(x=>moveId(x)===moveId(s.last)),'bot must play independently verified legal move');
   captures+=s.last.taken.length;
   if(s.last.taken.length>0)assert.equal(s.quiet,0);
   for(let i=0;i<64;i++)if(s.board[i]?.king&&old.board[i]?.p!==s.board[i].p){
    if(s.board[i].p===p)promotions++;
   }
   if(seen%111===0){
    const ser=JSON.stringify(s);
    s=JSON.parse(ser);
    assert.equal(JSON.stringify(s),ser);reloads++;
   }
  }
  assert.equal(s.phase,'over','Dama match stalled at seed '+seed);
  assert.ok(s.winners?.length===1||s.draw===true);
  if(s.draw)draws++;else wins++;
  matches++;maxMoves=Math.max(maxMoves,seen);
 }
 assert.equal(matches,500);assert.ok(moves>matches*6,'every tested game must progress over several legal turns');
 console.log(JSON.stringify({game:27,matches,moves,captures,promotions,forced,draws,wins,maxMoves,reloads,skipped}));
});
