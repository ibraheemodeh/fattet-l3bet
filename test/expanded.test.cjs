const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/engines/cards');
const I=require('../src/engines/individual');
const B=require('../src/engines/basra');
const S=require('../src/engines/spider');
const card=(r,s='S',id=s+r)=>({r,s,id,up:true});
test('Syrian revealed dealer card determines the other same-color suit; 400 always hearts',()=>{
 for(let i=0;i<30;i++){
  const s=I.create({variant:'syrian'});assert.ok(s.hands[s.dealer].some(c=>c.id===s.revealed.id));
  assert.equal(s.trump,{S:'C',C:'S',H:'D',D:'H'}[s.revealed.s]);
  assert.equal(I.create({variant:'400'}).trump,'H');
 }
});
test('Individual bids enforce turn, single bid, minimums and redeal thresholds',()=>{
 let s=I.create({variant:'400'});assert.throws(()=>I.bid(s,1,4));assert.throws(()=>I.bid(s,0,null));
 for(let p=0;p<4;p++)I.bid(s,p,2);
 assert.equal(s.redeals,1);assert.equal(s.phase,'bid');assert.deepEqual(s.bids,[null,null,null,null]);
 for(const [score,min,total] of [[29,2,11],[30,3,12],[39,3,12],[40,4,13],[49,4,13],[50,5,14]]){
  s=I.create({variant:'400'});s.scores[0]=score;assert.equal(I.minBid(s,0),min);assert.equal(I.minTotal(s),total);assert.throws(()=>I.bid(s,0,min-1));
 }
});
test('Individual scoring uses bid value, 400 bonuses, and positive partner gate',()=>{
 for(const [score,bid,points] of [[0,5,10],[30,5,5],[0,6,12],[30,6,6],[30,7,14],[0,9,27],[0,13,40]]){
  const s=I.create({variant:'400'});s.scores[0]=score;s.bids=[bid,2,2,2];assert.equal(I.points(s,0),points);
 }
 let s=I.create();Object.assign(s,{scores:[39,0,-3,0],bids:[2,2,2,2],tricks:[5,2,2,4]});I.scoreRound(s);assert.equal(s.scores[0],41);assert.equal(s.phase,'roundEnd');
 s=I.create();Object.assign(s,{scores:[39,0,0,0],bids:[2,2,2,2],tricks:[5,2,2,4]});I.scoreRound(s);assert.equal(s.phase,'over');assert.deepEqual(s.winners,[0,2]);
 s=I.create();Object.assign(s,{scores:[0,0,0,0],bids:[5,2,4,2],tricks:[4,3,4,2]});I.scoreRound(s);assert.deepEqual(s.scores,[-5,2,4,2]);
});
test('80 complete individual-bid matches conserve every card and finish all tricks',()=>{
 for(const variant of ['syrian','400'])for(let i=0;i<40;i++){
  const s=I.create({variant});let n=0;
  while(s.phase!=='over'&&n++<50000){if(s.phase==='roundEnd')I.next(s);else I.bot(s);
   assert.equal(s.hands.flat().length+s.trick.length+4*s.tricks.reduce((a,b)=>a+b,0)-(s.phase==='collect'?4:0),52);
  }
  assert.equal(s.phase,'over',variant);assert.ok(s.history.every(h=>h.tricks.reduce((a,b)=>a+b,0)===13));
 }
});
test('Basra captures distinct sums, faces, sweeps and counts ace as one',()=>{
 const floor=[card(2),card(3),card(5),card(12),card(14)];
 assert.deepEqual(new Set(B.capture(floor,card(5,'H'))),new Set(['S2','S3','S5']));
 assert.deepEqual(B.capture(floor,card(12,'H')),['S12']);
 assert.equal(B.capture(floor,card(11,'H')).length,5);
 assert.equal(B.capture(floor,card(7,'D')).length,5);
 assert.deepEqual(B.capture([card(14),card(4)],card(5)),['S14','S4']);
 // Overlapping sums cannot capture a card twice (2+3 or 1+4).
 const result=B.capture([card(2),card(3),card(14),card(4)],card(5));assert.equal(result.length,4);assert.equal(new Set(result).size,4);
});
test('Basra bonuses distinguish Jack, diamond seven sum and ordinary sweeps',()=>{
 for(const [played,table,expected] of [[card(5,'H'),[card(2),card(3)],1],[card(11,'H'),[card(2)],0],[card(7,'D'),[card(4),card(6)],1],[card(7,'D'),[card(6),card(5)],0],[card(7,'D'),[card(12)],0]]){
  const s=B.create();s.hands[0]=[played];s.table=table;B.play(s,0,played.id);assert.equal(s.basras[0],expected);assert.equal(s.table.length,0);
 }
});
test('60 complete Basra matches conserve all 52 unique cards and reach target',()=>{
 for(let i=0;i<60;i++){
  const s=B.create();assert.ok(s.table.every(c=>c.r!==11&&!(c.r===7&&c.s==='D')));let n=0;
  while(s.phase!=='over'&&n++<5000){if(s.phase==='roundEnd')B.next(s);else B.bot(s);const all=[...s.hands.flat(),...s.table,...s.stock,...s.captured.flat()];assert.equal(all.length,52);assert.equal(new Set(all.map(c=>c.id)).size,52);}
  assert.equal(s.phase,'over');assert.ok(s.scores[s.winners[0]]>=121);
 }
});
test('Basra ties score nothing and carry 30 points per tied round',()=>{
 const s=B.create();s.scores=[20,30];s.table=[];
 for(let i=1;i<=2;i++){s.captured=[C.deck().slice(0,26),C.deck().slice(26)];s.basras=[1,2];B.scoreRound(s);assert.equal(s.carry,30*i);assert.deepEqual(s.history.at(-1).delta,[0,0]);assert.deepEqual(s.scores,[20,30]);}
 s.captured=[C.deck().slice(0,27),C.deck().slice(27)];s.basras=[0,0];B.scoreRound(s);assert.equal(s.carry,0);assert.ok(s.history.at(-1).delta[0]>=90);
});
test('Spider deals 104 unique cards, enforces empty-column rule and restores exact state',()=>{
 const s=S.create();assert.equal(s.stock.length,50);assert.equal(s.tableau.flat().length,54);assert.equal(s.tableau.flat().filter(c=>c.up).length,10);assert.equal(new Set([...s.stock,...s.tableau.flat()].map(c=>c.id)).size,104);
 const before=JSON.stringify(s);S.draw(s);assert.equal(s.stock.length,40);S.undo(s);assert.equal(JSON.stringify(s),before);
 s.tableau[0]=[];assert.throws(()=>S.draw(s));
});
test('Spider enforces order and suit, reveals, removes full sequences and locks terminal win',()=>{
 const s=S.create();s.tableau=Array.from({length:10},()=>[]);s.tableau[0]=[card(8),card(7),card(6)];s.tableau[1]=[card(9,'H')];
 assert.equal(S.canMove(s,0,0,1),true);s.tableau[0][1].up=false;assert.equal(S.canMove(s,0,0,1),false);s.tableau[0][1].up=true;s.tableau[0][1].s='H';assert.equal(S.canMove(s,0,0,1),false);
 s.tableau[0]=[{...card(4,'D'),up:false},...Array.from({length:12},(_,i)=>card(13-i))];s.tableau[1]=[card(14)];s.completed=Array.from({length:7},()=>[]);
 assert.equal(S.canMove(s,1,0,0),true);S.move(s,1,0,0);assert.equal(s.phase,'over');assert.equal(s.completed.length,8);assert.equal(s.tableau[0][0].up,true);const won=JSON.stringify(s);S.undo(s);assert.equal(JSON.stringify(s),won,'a finished and recorded Spider win must not be undone');
});
