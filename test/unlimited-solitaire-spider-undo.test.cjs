'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles');
const Spider=require('../src/engines/spider');

const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const roundtrip=value=>JSON.parse(JSON.stringify(value));

test('Solitaire preserves all 120 draw/recycle snapshots and can undo every move after save',()=>{
 let s=Solitaire.create({rand:seeded(1401)});
 const before=roundtrip(s);
 const totalCards=()=>[...s.stock,...s.waste,...s.tableau.flat(),...s.foundations.flat()];
 for(let move=1;move<=120;move++){
  Solitaire.draw(s);
  assert.equal(s.moves,move,'draw or recycle failed at move '+move);
  assert.equal(s.undos.length,move,'lost an old undo at move '+move);
  if(move%30===0)s=roundtrip(s);
  assert.equal(totalCards().length,52);
  assert.equal(new Set(totalCards().map(c=>c.id)).size,52);
 }
 assert.equal(s.undos.length,120);
 for(let move=119;move>=0;move--){
  Solitaire.undo(s);
  assert.equal(s.moves,move);
  assert.equal(s.undos.length,move);
 }
 assert.deepEqual(s,before,'Solitaire failed to restore its initial dealt state');
});

test('Timed Solitaire preserves deadline and time remaining across all 120 old undo checkpoints',()=>{
 let s=Solitaire.create({variant:'jawaker-timed-practice',now:1000000,rand:seeded(1402)});
 const deadline=s.deadlineAt;
 for(let i=1;i<=120;i++){
  Solitaire.draw(s,1000000+i*1000);
  assert.equal(s.undos.length,i);
 }
 const now=1121000;
 for(let i=120;i>0;i--)Solitaire.undo(s,now);
 assert.equal(s.undos.length,0);
 assert.equal(s.moves,0);
 assert.equal(s.deadlineAt,deadline,'undo must never restart the timed challenge');
 assert.equal(s.timeRemaining,119,'remaining clock must not be rewound');
});

test('Spider preserves 120 legal moves and undoes every move after serializing the full history',()=>{
 let s=Spider.create({rand:seeded(1403)});
 const all=[...s.stock,...s.tableau.flat()];
 assert.equal(all.length,104);
 const moving={...all[0],up:true};
 s.stock=all.slice(1);
 s.tableau=Array.from({length:10},(_,i)=>i===0?[moving]:[]);
 s.completed=[];
 s.moves=0;
 s.undos=[];
 const before=roundtrip(s);
 for(let i=1;i<=120;i++){
  const from=i%2===1?0:1,to=i%2===1?1:0;
  assert.equal(Spider.canMove(s,from,0,to),true,'prepared legal move '+i);
  Spider.move(s,from,0,to);
  assert.equal(s.undos.length,i,'old Spider undo was lost after move '+i);
  assert.equal(s.moves,i);
  if(i%30===0)s=roundtrip(s);
 }
 assert.equal(new Set([...s.stock,...s.tableau.flat()].map(c=>c.id)).size,104);
 for(let i=119;i>=0;i--){
  Spider.undo(s);
  assert.equal(s.moves,i);
  assert.equal(s.undos.length,i);
 }
 assert.deepEqual(s,before,'Spider did not undo 120 moves back to the starting fixture');
});

test('Classic Solitaire completed match cannot be undone into an unrecorded playing state',()=>{
 const s=Solitaire.create({rand:seeded(4661)});
 Solitaire.draw(s);
 assert.equal(s.undos.length,1);
 Solitaire.finish(s);
 assert.equal(s.phase,'over');
 const before=roundtrip(s);
 Solitaire.undo(s);
 assert.deepEqual(s,before,'undo after a completed classic match must be inert');
});
