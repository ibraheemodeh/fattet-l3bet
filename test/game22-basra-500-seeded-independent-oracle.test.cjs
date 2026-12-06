'use strict';
/* Game22 Basra Jawaker official rules https://blog.jawaker.com/basra-rules/
   Two players; 4+4 hands +4 exposed; no initial J/D7;
   matches, exact subset sums, J or D7 sweeps, basra +10,
   30 majority for 27 cards, no score at 26:26 (carry +30),
   and target 121. Full 500-match independent score oracle.
*/
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../src/engines/basra.js'),C=require('../src/engines/cards.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const c=id=>C.deck().find(c=>c.id===id);
function val(c){return c.r===14?1:c.r;}
function pts(c){return c.r===14||c.r===11?1:c.s==='C'&&c.r===2?2:c.s==='D'&&c.r===10?3:0;}
function initial(s){
 assert.equal(s.kind,'basra');assert.equal(s.target,121);
 assert.deepEqual(s.hands.map(h=>h.length),[4,4]);
 assert.equal(s.table.length,4);
 assert.ok(s.table.every(c=>c.r!==11&&!(c.s==='D'&&c.r===7)));
 assert.equal(s.stock.length,40);
 const all=[...s.hands.flat(),...s.table,...s.stock];
 assert.equal(all.length,52);assert.equal(new Set(all.map(c=>c.id)).size,52);
}
function conserved(s){
 const all=[...s.hands.flat(),...s.stock,...s.table,...s.captured.flat()];
 assert.equal(all.length,52,'Basra physical deck conservation');
 assert.equal(new Set(all.map(c=>c.id)).size,52);
}
function handOracle(s,oldHistory,oldScores,oldCarry){
 assert.equal(s.history.length,oldHistory+1);
 const major=s.captured.findIndex(p=>p.length>=27);
 const expected=s.captured.map((pile,p)=>
  (major<0?0:s.basras[p]*10+pile.reduce((n,c)=>n+pts(c),0)+(p===major?30+oldCarry:0)));
 assert.deepEqual(s.history.at(-1).delta,expected,
  'independently scored Basra J/A/2C/10D/cards/basras/majority');
 assert.deepEqual(s.scores,oldScores.map((x,p)=>x+expected[p]));
 assert.deepEqual(s.history.at(-1).cards,s.captured.map(p=>p.length));
 assert.deepEqual(s.history.at(-1).basras,s.basras);
 assert.equal(s.carry,major<0?oldCarry+30:0);
 if(major<0){assert.deepEqual(s.history.at(-1).delta,[0,0]);assert.deepEqual(s.captured.map(p=>p.length),[26,26]);}
 const over=Math.max(...s.scores)>=121&&s.scores[0]!==s.scores[1];
 assert.equal(s.phase,over?'over':'roundEnd');
 if(over)assert.deepEqual(s.winners,[s.scores[0]>s.scores[1]?0:1]);
}
test('Game22: 52 cards, four each, four legal exposed, forty stock and 121 target',()=>{
 const s=B.create({rand:seeded(22)});initial(s);
});
test('Game22: Jack or seven diamonds takes all, Q/K only same rank, A counts as one, all matching subsets',()=>{
 const t=['H3','D4','S7','C10'].map(c);
 assert.deepEqual(B.capture(t,c('S11')).sort(),t.map(c=>c.id).sort());
 assert.deepEqual(B.capture(t,c('D7')).sort(),t.map(c=>c.id).sort());
 assert.deepEqual(B.capture(t,c('C7')).sort(),['D4','H3','S7']);
 assert.deepEqual(B.capture([c('D12'),c('C13'),c('S12')],c('H12')).sort(),['D12','S12']);
 assert.deepEqual(B.capture([c('D12'),c('C13')],c('H13')),['C13']);
 assert.deepEqual(B.capture([c('S14'),c('C2'),c('D3')],c('H14')),['S14']);
});
test('Game22: 7 diamonds special Basra only on all <=10 numeric table with sum <=10',()=>{
 function simulate(table,seven){
  const s=B.create({rand:seeded(122)});
  s.phase='play';s.turn=0;s.table=table.map(c);
  s.hands[0]=[c(seven)];
  s.hands[1]=[c('H14')];
  B.play(s,0,seven);
  return s;
 }
 const yes=simulate(['H3','C7'],'D7');
 assert.equal(yes.lastMove.basra,true);
 const no=simulate(['H11','C7'],'D7');
 assert.equal(no.lastMove.basra,false);
 const noQ=simulate(['H12','C3'],'D7');
 assert.equal(noQ.lastMove.basra,false);
});
test('Game22: carry on 26:26 zero scores including bonuses and +30 each tie',()=>{
 const s=B.create({rand:seeded(121)});
 s.phase='play';s.table=[];
 const pile=(r)=>Array.from({length:26},(_,i)=>C.deck()[(i+r)%52]);
 s.captured=[pile(0),pile(26)];s.basras=[3,1];
 s.history=[];s.scores=[0,0];s.carry=30;
 B.scoreRound(s);
 assert.deepEqual(s.history.at(-1).delta,[0,0]);
 assert.deepEqual(s.scores,[0,0]);
 assert.equal(s.carry,60);
});
test('Game22: 500 full seeded matches, independent capture scoring, Basras, 121 target, conservation',{timeout:450000},()=>{
 let matches=0,rounds=0,actions=0,basras=0,carries=0,reloads=0;
 for(let seed=1;seed<=500;seed++){
  const rnd=seeded((seed*1000009+22)>>>0);
  let s=B.create({rand:rnd}),history=0;
  initial(s);
  for(let step=0;step<9000&&s.phase!=='over';step++){
   actions++;
   if(s.phase==='roundEnd'){
    B.next(s,rnd);initial(s);history=s.history.length;continue;
   }
   assert.equal(s.phase,'play');assert.ok(s.hands[s.turn].length>0);
   const p=s.turn,oldHistory=s.history.length,oldScore=[...s.scores],oldCarry=s.carry;
   const table=[...s.table];const hand=[...s.hands[p]];
   B.bot(s);
   const action=s.lastMove;
   assert.equal(action.p,p);
   assert.ok(hand.some(c=>c.id===action.card.id));
   if(action.card.r===11||action.card.r===7&&action.card.s==='D'){
    assert.deepEqual([...action.picked.map(c=>c.id)].sort(),[...table.map(c=>c.id)].sort());
   }
   if(action.picked.length){
    const all=action.picked.length===table.length;
    if(action.card.r===11)assert.equal(action.basra,false);
    if(action.card.s==='D'&&action.card.r===7&&action.basra)
     assert.ok(all&&table.every(c=>val(c)<=10)&&table.reduce((n,c)=>n+val(c),0)<=10);
    basras+=Number(action.basra);
   }
   conserved(s);
   if(s.history.length>oldHistory){
    handOracle(s,oldHistory,oldScore,oldCarry);
    carries+=Number(s.carry>0);
    rounds++;
   }
   if(step%169===0){
    const json=JSON.stringify(s);s=JSON.parse(json);
    assert.equal(JSON.stringify(s),json);reloads++;
   }
  }
  assert.equal(s.phase,'over','Basra full match stalled seed='+seed);
  matches++;
 }
 assert.equal(matches,500);assert.ok(rounds>500);assert.ok(actions>10000);
 assert.ok(basras>0);assert.ok(reloads>0);
 console.log(JSON.stringify({game:22,matches,rounds,actions,basras,carries,reloads}));
});
