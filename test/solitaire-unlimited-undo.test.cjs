const {test}=require('node:test');
const assert=require('node:assert/strict');
const Spider=require('../src/engines/spider');
const {Solitaire}=require('../src/engines/puzzles');
test('Spider can undo more than 100 moves in order',()=>{
 const s=Spider.create();s.tableau=Array.from({length:10},()=>[]);s.tableau[0]=[{id:'king',s:'S',r:13,up:true}];
 for(let i=0;i<110;i++)Spider.move(s,i%2,0,1-i%2);
 assert.equal(s.undos.length,110);
 for(let i=0;i<110;i++)Spider.undo(s);
 assert.equal(s.moves,0);assert.equal(s.tableau[0][0].id,'king');assert.equal(s.undos.length,0);
});
test('Solitaire can undo more than 100 moves in order',()=>{
 const s=Solitaire.create();s.tableau=Array.from({length:7},()=>[]);s.tableau[0]=[{id:'king',s:'S',r:13,up:true}];
 for(let i=0;i<110;i++)Solitaire.move(s,{type:'tableau',index:i%2},{type:'tableau',index:1-i%2});
 assert.equal(s.undos.length,110);
 for(let i=0;i<110;i++)Solitaire.undo(s);
 assert.equal(s.moves,0);assert.equal(s.tableau[0][0].id,'king');assert.equal(s.undos.length,0);
});
