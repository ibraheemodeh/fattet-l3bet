const {test}=require('node:test');const assert=require('node:assert/strict');const U=require('../src/engines/oono');
const c=(id,color,value)=>({id,color,value});
test('Jawaker OONO Plus permits +4 over +2, building cumulative draw 6',()=>{
 const s=U.create({variant:'oono-plus'});Object.assign(s,{turn:0,color:'red',debt:2,discard:[c('top','red','draw2')]});
 s.hands[0]=[c('wild','wild','draw4'),c('other','blue','3')];
 assert.ok(U.legal(s).includes('wild'));U.play(s,0,'wild','blue');assert.equal(s.debt,6);assert.equal(s.turn,1);
});
test('Uno Plus does not permit +2 over +4',()=>{
 const s=U.create({variant:'oono-plus'});Object.assign(s,{turn:0,color:'blue',debt:4,discard:[c('top','wild','draw4')]});s.hands[0]=[c('two','blue','draw2')];
 assert.ok(!U.legal(s).includes('two'));assert.throws(()=>U.play(s,0,'two'));
});
test('regular Uno does not stack draw cards',()=>{
 const s=U.create({variant:'oono'});Object.assign(s,{turn:0,color:'red',debt:2,discard:[c('top','red','draw2')]});s.hands[0]=[c('wild','wild','draw4')];
 assert.deepEqual(U.legal(s),[]);
});
