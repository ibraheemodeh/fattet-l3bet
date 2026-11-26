const {test}=require('node:test'),assert=require('node:assert/strict');
const {Mines}=require('../src/engines/puzzles');
const C=require('../src/engines/cards');

function rand(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}

test('Mines: 80 distinct competitive openings keep exactly 40 mines and correct neighbor counts',()=>{
 const original=C.shuffle;
 try{
   for(let seed=1;seed<=80;seed++){
     C.shuffle=(a)=>original(a,rand(seed));
     const s=Mines.create({variant:'jawaker-competitive'}),first=(seed*17)%s.cells.length;
     Mines.open(s,first);
     assert.equal(s.cells.filter(c=>c.mine).length,40);
     assert.ok(s.cells[first].open&&!s.cells[first].mine);
     for(const index of [first,...Mines.neighbors(s,first)])assert.equal(s.cells[index].mine,false);
     for(let i=0;i<s.cells.length;i++){
       const count=Mines.neighbors(s,i).filter(j=>s.cells[j].mine).length;
       assert.equal(s.cells[i].n,count,`seed=${seed} cell=${i}`);
     }
     assert.equal(s.opened,s.cells.filter(c=>c.open&&!c.mine).length);
     assert.equal(s.score,s.opened*10);
     assert.equal(s.lives,3);
   }
 }finally{C.shuffle=original;}
});
test('Mines: no double points on already-open square and flags do not reveal or change score',()=>{
 const s=Mines.create({variant:'jawaker-competitive'});Mines.open(s,128);
 const score=s.score,opened=s.opened;
 Mines.open(s,128);assert.equal(s.score,score);assert.equal(s.opened,opened);
 const hidden=s.cells.findIndex(c=>!c.open);
 Mines.flag(s,hidden);assert.equal(s.cells[hidden].flag,true);
 Mines.open(s,hidden);assert.equal(s.score,score);assert.equal(s.opened,opened);
 Mines.flag(s,hidden);assert.equal(s.cells[hidden].flag,false);
});
