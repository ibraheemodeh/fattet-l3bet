const {test}=require('node:test');const assert=require('node:assert/strict');const D=require('../src/engines/dama');
test('Dama: bot cannot overwrite a completed winner after JSON recovery',()=>{
 const s=D.create();s.phase='over';s.turn=1;s.winners=[0];s.last={from:44,path:[36]};s.moves=42;
 const snap=JSON.stringify(s);
 for(let k=0;k<5;k++){D.bot(s);assert.equal(JSON.stringify(s),snap);}
 const restored=JSON.parse(JSON.stringify(s));D.bot(restored);assert.equal(JSON.stringify(restored),snap);
});
test('Dama: bot cannot convert completed draw into a win',()=>{
 const s=D.create();s.phase='over';s.turn=0;s.winners=[];s.draw=true;s.quiet=80;
 const snap=JSON.stringify(s);D.bot(s);assert.equal(JSON.stringify(s),snap);
 assert.deepEqual(s.winners,[]);assert.equal(s.draw,true);
});
test('Dama: post-game choices and manual attempts remain rejected without mutation',()=>{
 const s=D.create();s.phase='over';s.winners=[1];const snap=JSON.stringify(s);
 assert.deepEqual(D.choices(s),[]);
 assert.throws(()=>D.act(s,s.turn,'0:8'));
 assert.equal(JSON.stringify(s),snap);
});
