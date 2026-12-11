const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Mines}=require('../src/engines/puzzles');

test('Jawaker Minesweeper optional core: 25 rows, 10 columns, 40 mines, 3 lives and zero starting score',()=>{
 const s=Mines.create({variant:'jawaker-competitive'});
 assert.equal(s.width,10);assert.equal(s.height,25);
 assert.equal(s.cells.length,250);assert.equal(s.bombs,40);
 assert.equal(s.lives,3);assert.equal(s.score,0);assert.equal(s.hits,0);
 assert.equal(s.variant,'jawaker-competitive');
});
test('Jawaker Minesweeper core: safe reveals +10 per cell; mine -100 and one of three lives',()=>{
 const s=Mines.create({variant:'jawaker-competitive'});
 s.started=true;
 s.cells[0].mine=true;s.cells[1].mine=true;s.cells[2].mine=true;
 s.cells[40].n=1; // No flood, deterministic one-cell reveal.
 Mines.open(s,40);
 assert.equal(s.score,10);assert.equal(s.opened,1);assert.equal(s.lives,3);
 Mines.open(s,40);assert.equal(s.score,10); // idempotent
 Mines.open(s,0);
 assert.equal(s.score,-90);assert.equal(s.hits,1);assert.equal(s.lives,2);assert.equal(s.phase,'play');
 Mines.open(s,0);assert.equal(s.hits,1);assert.equal(s.lives,2);
 Mines.open(s,1);Mines.open(s,2);
 assert.equal(s.lives,0);assert.equal(s.score,-290);assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[]);
});
test('existing classic Minesweeper rules remain separate and unchanged',()=>{
 const s=Mines.create();
 assert.equal(s.variant,'classic');assert.equal(s.width,9);assert.equal(s.height,9);
 assert.equal(s.bombs,10);assert.equal(s.cells.length,81);
 assert.equal(s.lives,undefined);assert.equal(s.score,undefined);
 s.started=true;s.cells[0].mine=true;
 Mines.open(s,0);assert.equal(s.phase,'over');
});


test('mines chord only exposes neighboring cells after enough flags; bonus opens safe tiles',()=>{
 const s=Mines.create({variant:'jawaker-competitive'});s.started=true;
 s.cells[0].mine=true;s.cells[11].n=1;s.cells[11].open=true;
 Mines.chord(s,11);assert.equal(s.opened,0);
 Mines.flag(s,0);Mines.chord(s,11);
 assert.ok(s.opened>0);assert.equal(s.hits,0);assert.ok(s.score>0);
});
