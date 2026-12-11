'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles.js');
const START=1000000;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const snap=s=>JSON.stringify(s);

function legalAceFixture(){
 for(let seed=1;seed<=50;seed++){
  const s=Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:seeded(seed)});
  const i=s.stock.findIndex(c=>c.r===14);
  if(i===-1)continue;
  const [ace]=s.stock.splice(i,1);
  s.waste.push({...ace,up:true});
  const from={type:'waste'},to={type:'foundation',index:['S','H','D','C'].indexOf(ace.s)};
  if(Solitaire.canMove(s,from,to))return {s,from,to};
 }
 throw Error('Unable to construct legal Solitaire move');
}

test('Game46: malformed locations and illegal moves cannot consume clock or undo entries',()=>{
 const invalid=[
  [undefined,{type:'tableau',index:0}],
  [null,{type:'foundation',index:0}],
  [{type:'tableau',index:99},{type:'foundation',index:0}],
  [{type:'tableau',index:0},null],
  [{type:'tableau',index:0},[]],
  [{type:'tableau',index:0},{type:'tableau',index:0}],
  [{type:'stock'},{type:'tableau',index:1}],
  [{type:'waste'},{type:'foundation',index:99}],
  [{type:'waste'},{type:'waste'}]
 ];
 const s=Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:seeded(4602)});
 const before=snap(s);
 for(const [from,to] of invalid){
  assert.throws(()=>Solitaire.move(s,from,to,START+200000));
  assert.equal(snap(s),before,'rejected move must not advance time, cards or undo stack');
 }
 Solitaire.tick(s,START+200000);
 assert.equal(s.timeRemaining,40,'explicit clock tick remains authoritative');
 assert.equal(s.undos.length,0);
});

test('Game46: valid ace movement respects clock, but deadline cannot be bypassed',()=>{
 const {s,from,to}=legalAceFixture();
 assert.equal(Solitaire.canMove(s,from,to),true);
 const before=snap(s),card=s.waste.at(-1).id;
 Solitaire.move(s,from,to,START+2000);
 assert.equal(s.timeRemaining,238);
 assert.equal(s.moves,1);
 assert.equal(s.undos.length,1);
 assert.equal(s.foundations[to.index].at(-1).id,card);
 assert.notEqual(snap(s),before);
 const second=legalAceFixture();
 const s2=second.s,cardsBefore=JSON.stringify([s2.stock,s2.waste,s2.tableau,s2.foundations]);
 assert.throws(()=>Solitaire.move(s2,second.from,second.to,START+240000),/انتهى وقت السوليتير/);
 assert.equal(s2.phase,'over');
 assert.equal(s2.timedOut,true);
 assert.equal(s2.timeRemaining,0);
 assert.equal(s2.moves,0);
 assert.equal(s2.undos.length,0);
 assert.equal(JSON.stringify([s2.stock,s2.waste,s2.tableau,s2.foundations]),cardsBefore,'timeout must not execute the legal move');
});
