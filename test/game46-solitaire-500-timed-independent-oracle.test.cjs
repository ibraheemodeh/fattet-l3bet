'use strict';
// Game 46 Solitaire: 500 complete, deterministic four-minute OFFLINE training sessions.
// Jawaker published rules: https://blog.jawaker.com/solitaire-rules/
// Important: these are complete timed sessions (including timeouts), NOT 500 solved
// deals, nor any test of the unimplemented multiplayer scoring system.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const rank=c=>c.r===14?1:c.r;
const isRed=c=>c.s==='H'||c.s==='D';
const cards=s=>[...s.stock,...s.waste,...s.tableau.flat(),...s.foundations.flat()];
function validate(s,seed){
 const all=cards(s);
 assert.equal(all.length,52,'missing Solitaire cards seed '+seed);
 assert.equal(new Set(all.map(c=>c.id)).size,52,'duplicate Solitaire cards seed '+seed);
 assert.ok(all.every(c=>['S','H','D','C'].includes(c.s)&&c.r>=2&&c.r<=14));
 assert.equal(s.tableau.length,7);assert.equal(s.foundations.length,4);
 assert.ok(s.timeRemaining>=0&&s.timeRemaining<=240);
 assert.equal(s.deadlineAt,240000);
 for(let f=0;f<4;f++){
  const pile=s.foundations[f];
  assert.ok(pile.length<=13);
  for(let i=0;i<pile.length;i++){
   assert.equal(pile[i].s,['S','H','D','C'][f]);
   assert.equal(rank(pile[i]),i+1);
  }
 }
 for(const pile of s.tableau){
  let seenFaceUp=false;
  for(let i=0;i<pile.length;i++){
   if(pile[i].up)seenFaceUp=true;
   else assert.equal(seenFaceUp,false,'face-down card above face-up card');
   if(i&&pile[i].up&&pile[i-1].up){
    assert.notEqual(isRed(pile[i]),isRed(pile[i-1]));
    assert.equal(rank(pile[i-1]),rank(pile[i])+1);
   }
  }
 }
}
function pile(s,loc){
 if(loc.type==='waste')return s.waste;
 if(loc.type==='tableau')return s.tableau[loc.index];
 if(loc.type==='foundation')return s.foundations[loc.index];
 return null;
}
function independentLegal(s,from,to){
 const a=pile(s,from),b=pile(s,to);
 if(!a||!b||a===b||!a.length||!['tableau','foundation'].includes(to.type))return false;
 const i=from.type==='tableau'?(from.cardIndex??a.length-1):a.length-1;
 const c=a[i];if(!c||(from.type==='tableau'&&!c.up))return false;
 const stack=a.slice(i);
 if(to.type==='foundation')return stack.length===1&&c.s===['S','H','D','C'][to.index]&&rank(c)===b.length+1;
 for(let j=1;j<stack.length;j++){
  if(!stack[j].up||isRed(stack[j])===isRed(stack[j-1])||rank(stack[j-1])!==rank(stack[j])+1)return false;
 }
 return b.length?isRed(b.at(-1))!==isRed(c)&&rank(b.at(-1))===rank(c)+1:c.r===13;
}
function candidates(s){
 const from=[];
 if(s.waste.length)from.push({type:'waste'});
 for(let i=0;i<7;i++){
  const col=s.tableau[i];
  for(let j=0;j<col.length;j++)if(col[j].up)from.push({type:'tableau',index:i,cardIndex:j});
 }
 for(let i=0;i<4;i++)if(s.foundations[i].length)from.push({type:'foundation',index:i});
 const to=[...Array.from({length:4},(_,index)=>({type:'foundation',index})),
           ...Array.from({length:7},(_,index)=>({type:'tableau',index}))];
 const valid=[];
 for(const a of from)for(const b of to){
  const expected=independentLegal(s,a,b);
  assert.equal(Solitaire.canMove(s,a,b),expected,'independent move oracle '+JSON.stringify({a,b}));
  if(expected)valid.push({a,b});
 }
 return valid;
}
test('Game46: 500 complete four-minute offline sessions, independent moves, full cards and replay',{timeout:600000},()=>{
 let sessions=0,timeouts=0,solves=0,actions=0,undone=0,savedStates=0,recycles=0,legalComparisons=0;
 for(let seed=1;seed<=500;seed++){
  let s=Solitaire.create({variant:'jawaker-timed-practice',now:0,rand:seeded((Math.imul(seed,1000009)+46)>>>0)});
  assert.deepEqual(s.tableau.map(p=>p.length),[1,2,3,4,5,6,7]);
  assert.equal(s.stock.length,24);assert.equal(s.waste.length,0);
  assert.deepEqual(s.tableau.map(p=>p.filter(c=>c.up).length),Array(7).fill(1));
  validate(s,seed);
  for(let step=1;step<=160&&s.phase==='play';step++){
   const now=step*1400;
   const moves=candidates(s);legalComparisons+=moves.length;
   // Prefer foundation and face-down exposure over cycling an unproductive tableau.
   let choice=moves.find(({b})=>b.type==='foundation');
   choice??=moves.find(({a,b})=>a.type==='tableau'&&b.type==='tableau'
       &&a.cardIndex>0&&!s.tableau[a.index][a.cardIndex-1].up);
   choice??=moves.find(({a,b})=>a.type==='waste'&&b.type==='tableau');
   if(choice&&step%7!==0)Solitaire.move(s,choice.a,choice.b,now);
   else Solitaire.draw(s,now);
   actions++;validate(s,seed);
   if(step%17===0&&s.phase==='play'&&s.undos.length){
    const oldTime=s.timeRemaining,oldDeadline=s.deadlineAt;
    Solitaire.undo(s,now);
    assert.equal(s.deadlineAt,oldDeadline);
    assert.ok(s.timeRemaining<=oldTime,'undo must never rewind clock');
    undone++;validate(s,seed);
   }
   if(step%23===0){
    const encoded=JSON.stringify(s);
    s=JSON.parse(encoded);
    assert.equal(JSON.stringify(s),encoded);
    savedStates++;validate(s,seed);
   }
  }
  if(s.phase==='play')Solitaire.tick(s,240000);
  assert.equal(s.phase,'over','session never ended seed '+seed);
  if(s.timedOut){timeouts++;assert.equal(s.timeRemaining,0);assert.deepEqual(s.winners,[]);}
  else{solves++;assert.deepEqual(s.winners,[0]);assert.ok(s.foundations.every(p=>p.length===13));}
  recycles+=s.recycles;validate(s,seed);
  const old=JSON.stringify(s);
  Solitaire.draw(s,241000);Solitaire.undo(s,241000);
  assert.equal(JSON.stringify(s),old,'expired game resurrected seed '+seed);
  sessions++;
 }
 assert.equal(sessions,500);assert.equal(timeouts+solves,500);
 assert.ok(actions>10000&&savedStates>=500&&undone>500);
 console.log(JSON.stringify({game:46,completeTimedSessions:sessions,timeouts,solvedDeals:solves,actions,undone,savedStates,recycles,legalMovesSeen:legalComparisons}));
});
test('Game46: draw three, waste top only, 3 penalty-free recycles and fourth -20',()=>{
 const s=Solitaire.create({variant:'jawaker-timed-practice',now:0,rand:seeded(4601)});
 const ids=cards(s).map(c=>c.id).sort();
 for(let k=1;k<=4;k++){
  for(let i=0;i<8;i++)Solitaire.draw(s,1000*k);
  assert.equal(s.stock.length,0);assert.equal(s.waste.length,24);
  Solitaire.draw(s,1000*k);
  assert.equal(s.recycles,k);assert.equal(s.stock.length,24);assert.equal(s.waste.length,0);
  assert.equal(s.penalty,k>=4?20:0);
 }
 assert.deepEqual(cards(s).map(c=>c.id).sort(),ids);
 const before=JSON.stringify(s);
 Solitaire.undo(s,8000);
 assert.equal(s.recycles,3);assert.equal(s.penalty,0);
 assert.ok(s.timeRemaining<=JSON.parse(before).timeRemaining);
});
test('Game46: 240-second deadline and no phantom win or score after timeout',()=>{
 const s=Solitaire.create({variant:'jawaker-timed-practice',now:100000,rand:seeded(4602)});
 Solitaire.tick(s,339999);assert.equal(s.phase,'play');assert.equal(s.timeRemaining,1);
 Solitaire.tick(s,340000);assert.equal(s.phase,'over');assert.equal(s.timedOut,true);
 assert.deepEqual(s.winners,[]);
 assert.equal(s.remainingAtFinish,undefined);
 const frozen=JSON.stringify(s);
 Solitaire.finish(s,341000);Solitaire.undo(s,341000);Solitaire.draw(s,341000);
 assert.equal(JSON.stringify(s),frozen);
});
test('Game46: independent construction rules King-only empty tableau, alternating colors, Ace foundation',()=>{
 const s=Solitaire.create({rand:seeded(4603)});
 const c=(s,r)=>({id:s+r,s,r,up:true});
 s.tableau=[ [c('H',13)],[c('S',12)],[c('D',11)],[],[],[],[] ];
 s.waste=[c('S',14)];s.foundations=[[],[],[],[]];
 assert.equal(Solitaire.canMove(s,{type:'waste'},{type:'foundation',index:0}),true);
 assert.equal(Solitaire.canMove(s,{type:'waste'},{type:'foundation',index:1}),false);
 assert.equal(Solitaire.canMove(s,{type:'tableau',index:0},{type:'tableau',index:3}),true);
 assert.equal(Solitaire.canMove(s,{type:'tableau',index:1},{type:'tableau',index:3}),false);
 assert.equal(Solitaire.canMove(s,{type:'tableau',index:1},{type:'tableau',index:0}),true);
 assert.equal(Solitaire.canMove(s,{type:'tableau',index:2},{type:'tableau',index:1}),true);
});
