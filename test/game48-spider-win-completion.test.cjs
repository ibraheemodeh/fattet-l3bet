'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Spider=require('../src/engines/spider');
const rng=()=>0.4;
const rank=c=>c.r===14?1:c.r;
test('Game48: all eight independent complete K-A sequences finish the match exactly once',()=>{
 const s=Spider.create({rand:rng,variant:'jawaker-timed-practice',now:1000000});
 const all=[...s.stock,...s.tableau.flat()];
 assert.equal(all.length,104);
 const groups=Array.from({length:13},(_,i)=>all.filter(c=>rank(c)===i+1));
 assert.ok(groups.every(a=>a.length===8));
 s.tableau=Array.from({length:10},(_,column)=>column<8
   ?Array.from({length:13},(_,index)=>({...groups[12-index][column],up:true}))
   :[]);
 s.stock=[];s.completed=[];s.moves=0;s.undos=[];
 assert.equal(Spider.finish(s),s);
 assert.equal(s.phase,'over');assert.deepEqual(s.winners,[0]);
 assert.equal(s.completed.length,8);
 assert.equal(s.tableau.every(a=>a.length===0),true);
 const ids=s.completed.flat().map(c=>c.id);
 assert.equal(ids.length,104);assert.equal(new Set(ids).size,104);
 for(const pile of s.completed)assert.deepEqual(pile.map(rank),[13,12,11,10,9,8,7,6,5,4,3,2,1]);
 const frozen=JSON.stringify(s);
 Spider.finish(s);
 Spider.stop(s,1000000+601000);
 assert.equal(JSON.stringify(s),frozen,'winner must not change after finalization');
});
