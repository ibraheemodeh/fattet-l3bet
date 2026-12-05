'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Mines,Solitaire,Snakes}=require('../src/engines/puzzles');
for(const variant of ['classic','jawaker-competitive']){
 test('mines '+variant+': safe first move and complete board win',()=>{
  const s=Mines.create({variant});
  Mines.open(s,0);
  assert.equal(s.started,true);
  assert.equal(s.cells.filter(c=>c.mine).length,s.bombs);
  assert.equal(s.cells[0].mine,false);
  assert.equal(s.cells.length,s.width*s.height);
  for(let i=0;i<s.cells.length&&s.phase!=='over';i++)if(!s.cells[i].mine)Mines.open(s,i);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[0]);
  assert.ok(s.cells.every(c=>c.mine||c.open));
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
 test('mines '+variant+': flag blocks opening, and incorrect mine ends or costs life',()=>{
  const s=Mines.create({variant});
  Mines.flag(s,0);Mines.open(s,0);
  assert.equal(s.started,false);
  assert.equal(s.cells[0].flag,true);
  Mines.flag(s,0);Mines.open(s,0);
  const mine=s.cells.findIndex(c=>c.mine);
  Mines.open(s,mine);
  if(variant==='classic'){assert.equal(s.phase,'over');assert.deepEqual(s.winners,[]);}
  else {assert.equal(s.phase,'play');assert.equal(s.lives,2);assert.equal(s.hits,1);}
 });
}
test('solitaire: card conservation, draw and undo restore state',()=>{
 const s=Solitaire.create();
 const count=()=>s.stock.length+s.waste.length+s.tableau.reduce((n,p)=>n+p.length,0)+s.foundations.reduce((n,p)=>n+p.length,0);
 assert.equal(count(),52);
 const initial=JSON.parse(JSON.stringify(s));
 Solitaire.draw(s);
 assert.equal(count(),52);
 assert.equal(s.moves,1);
 Solitaire.undo(s);
 assert.deepEqual(s,initial);
});
for(const variant of ['classic','jawaker-practice']){
 test('snakes '+variant+': deterministic legal turns and finish at square 100',()=>{
  const s=Snakes.create({variant,players:2});
  for(let i=0;i<40&&s.phase!=='over';i++){
   const p=s.turn;Snakes.roll(s,p,1);
   assert.ok(s.positions.every(n=>Number.isInteger(n)&&n>=0&&n<=100));
   assert.ok(s.turn>=0&&s.turn<s.positions.length);
  }
  if(s.phase==='play'){
   const p=s.turn;s.positions[p]=99;
   Snakes.roll(s,p,1);
   assert.equal(s.phase,'over');assert.deepEqual(s.winners,[p]);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
