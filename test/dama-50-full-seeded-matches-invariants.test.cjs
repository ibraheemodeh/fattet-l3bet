'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Dama=require('../src/engines/dama');

const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const clone=s=>JSON.parse(JSON.stringify(s));
const count=s=>s.board.filter(Boolean).length;
function complete(seed){
 const r=rng(seed);let s=Dama.create(),steps=0;
 assert.equal(count(s),32);
 while(s.phase==='play'&&steps++<12000){
  const old=count(s),player=s.turn,possible=Dama.legal(s,player);
  assert.ok(possible.length>0,'live Dama game offers no legal move seed '+seed);
  const maxCaptures=Math.max(...possible.map(m=>m.taken.length));
  if(maxCaptures>0)assert.ok(possible.every(m=>m.taken.length===maxCaptures),'non-maximal capture seed '+seed);
  Dama.bot(s,r);
  assert.equal(s.moves,steps,'Dama bot skipped a turn seed '+seed);
  assert.equal(s.last.taken.length,old-count(s),'Dama removed wrong stone count seed '+seed);
  assert.equal(s.turn,1-player);
  assert.equal(s.board.length,64);
  assert.ok(count(s)>=1&&count(s)<=old);
  assert.ok(s.board.every(c=>!c||[0,1].includes(c.p)&&typeof c.king==='boolean'));
  if(steps%53===0)s=clone(s);
 }
 assert.equal(s.phase,'over','Dama failed to complete seed '+seed+' after '+steps+' actions');
 assert.ok(steps>0&&steps<12000);
 if(s.draw)assert.deepEqual(s.winners,[],'draw awarded a winner seed '+seed);
 else {
  assert.equal(s.winners.length,1);
  assert.ok([0,1].includes(s.winners[0]));
  assert.equal(Dama.legal(s).length,0);
 }
 assert.deepEqual(clone(s),s);
 return {moves:s.moves,turn:s.turn,winners:s.winners,draw:!!s.draw,board:s.board,quiet:s.quiet};
}
test('Dama: 50 complete seeded bot matches with max captures, piece conservation, draws and reproducibility',()=>{
 for(let seed=1;seed<=50;seed++){
  const id=213000+seed*149;
  const a=complete(id);
  if(seed<=5)assert.deepEqual(a,complete(id),'Dama deterministic seed changed '+id);
 }
});
test('Dama illegal action is atomic, and finished bots never restart play',()=>{
 const s=Dama.create();
 const before=JSON.stringify(s);
 assert.throws(()=>Dama.act(s,1,'0:0'),/اختار حركة قانونية/);
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>Dama.act(s,0,'not-an-action'),/اختار حركة قانونية/);
 assert.equal(JSON.stringify(s),before);
 s.phase='over';s.winners=[0];
 const over=JSON.stringify(s);
 Dama.bot(s,rng(7));
 assert.equal(JSON.stringify(s),over);
});
