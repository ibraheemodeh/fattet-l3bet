const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../src/engines/penalties'),C=require('../src/engines/cards');
const card=id=>C.deck().find(x=>x.id===id);
function singleTrick({bothDoubled=false,minus=false}={}){
 const s=P.create({variant:'bent'});s.phase='play';s.turn=0;s.trick=[];s.taken=[0,0,0,0];s.delta=[0,0,0,0];s.doubles=bothDoubled?{S12:0,D10:1}:{};s.minus=[minus,false,false,false];
 s.hands=[[card('S12')],[card('D10')],[card('H2')],[card('H3')]];
 for(const [p,id] of [[0,'S12'],[1,'D10'],[2,'H2'],[3,'H3']])P.play(s,p,id);
 assert.equal(s.phase,'collect');assert.equal(s.turn,0);
 P.collect(s);return s;
}
test('Jawaker Bint Sabeet: independent normal Q, D10, and hearts penalty is 25 points',()=>{
 const s=singleTrick();
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.scores,[25,-10,-10,-10]);
 assert.equal(s.history.length,1);
});
test('Jawaker Bint Sabeet: doubling both specials doubles hearts too; Minus doubles catcher again',()=>{
 const s=singleTrick({bothDoubled:true,minus:true});
 // 13*2 + 10*2 + 2 hearts*2 = 50, Minus x2 = 100.
 assert.deepEqual(s.scores,[100,-10,-10,-10]);
 assert.deepEqual(s.history[0].delta,[100,-10,-10,-10]);
});
