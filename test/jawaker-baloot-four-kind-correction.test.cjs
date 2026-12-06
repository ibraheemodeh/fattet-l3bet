const {test}=require('node:test');
const assert=require('node:assert/strict');
const Baloot=require('../src/engines/baloot');
const C=require('../src/engines/cards');
const four=(rank)=>C.suits.map(s=>({id:s+rank,s,r:rank}));

test('Official Baloot: four-of-kind project is restricted to four aces in Hukm and Sun',()=>{
 for(const mode of ['hukm','sun']){
  for(const rank of [7,8,9,10,11,12,13]){
   const s={mode,variant:'baloot',hands:[four(rank),[],[],[]]};
   assert.ok(!Baloot.projectOptions(s,0).some(p=>p.cards.length===4&&p.cards.every(id=>id.endsWith(String(rank)))),mode+' '+rank);
  }
  const s={mode,variant:'baloot',hands:[four(14),[],[],[]]};
  const projects=Baloot.projectOptions(s,0);
  assert.ok(projects.some(p=>p.cards.length===4&&p.rank===(mode==='sun'?400:100)),mode);
 }
});
test('Tito special declarations: four nines 500 and four Jacks 600 remain valid',()=>{
 const s={mode:'tito',variant:'tito',buyer:0,hands:[[],[],[],[]]};
 for(const [rank,points] of [[9,50],[11,60]]){
  s.hands[0]=four(rank);
  assert.ok(Baloot.projectOptions(s,0).some(p=>p.points===points&&p.cards.length===4));
 }
});
test('Baloot: regular three-/four-card sequence declarations unaffected',()=>{
 for(const mode of ['hukm','sun']){
  const s={mode,variant:'baloot',hands:[[7,8,9,10].map(r=>({id:'H'+r,s:'H',r})),[],[],[]]};
  const opts=Baloot.projectOptions(s,0);
  assert.ok(opts.some(p=>p.cards.length===3));
  assert.ok(opts.some(p=>p.cards.length===4));
 }
});
