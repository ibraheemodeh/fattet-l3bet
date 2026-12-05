'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Spider=require('../src/engines/spider');
const START=1000000;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
// The fixture uses 104 actual engine cards. It is NOT a full random deal solved by AI.
function nearWin(seed){
 const s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(seed)});
 const original=[...s.stock,...s.tableau.flat(),...s.completed.flat()];
 const rank=c=>c.r===14?1:c.r;
 const copies=new Map(Array.from({length:13},(_,i)=>[i+1,[]]));
 for(const c of original)copies.get(rank(c)).push({...c,up:true});
 for(const set of copies.values())assert.equal(set.length,8);
 const seqs=Array.from({length:8},(_,j)=>Array.from({length:13},(_,k)=>copies.get(13-k)[j]));
 s.completed=seqs.slice(0,7);
 s.tableau=[seqs[7].slice(0,12),[seqs[7][12]],...Array.from({length:8},()=>[])];
 s.stock=[];s.undos=[];s.moves=42;
 return s;
}
test('Game48 genuine final legal card movement closes all eight foundations in 100 seeded near-win fixtures',()=>{
 for(let seed=1;seed<=100;seed++){
  const s=nearWin(seed);
  const all=()=>[...s.stock,...s.tableau.flat(),...s.completed.flat()];
  assert.equal(new Set(all().map(c=>c.id)).size,104);
  assert.equal(Spider.canMove(s,1,0,0),true);
  assert.equal(s.completed.length,7);
  Spider.move(s,1,0,0,START+1000);
  assert.equal(s.phase,'over','seed '+seed);
  assert.deepEqual(s.winners,[0]);
  assert.equal(s.completed.length,8);
  assert.ok(s.tableau.every(p=>p.length===0));
  assert.equal(new Set(all().map(c=>c.id)).size,104);
  assert.equal(s.timeRemaining,599);
  const snapshot=JSON.stringify(s);
  Spider.tick(s,START+999999);Spider.undo(s,START+999999);
  assert.equal(JSON.stringify(s),snapshot,'win must remain terminal');
 }
});
test('Game48 near-win can be JSON-saved and completed with correct remaining timer',()=>{
 const s=JSON.parse(JSON.stringify(nearWin(777)));
 Spider.move(s,1,0,0,START+125000);
 assert.equal(s.phase,'over');
 assert.equal(s.timeRemaining,475);
 assert.equal(s.completed.length,8);
 assert.deepEqual(s.winners,[0]);
});
