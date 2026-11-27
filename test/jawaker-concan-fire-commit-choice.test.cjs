const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');
const Cards=require('../src/engines/cards');
const card=id=>Cards.deck().find(c=>c.id===id);
const ids=['S9','H9','D9','S10','S11','S12','S13','S14','S15'];
const hasCommit=s=>Rummy.choices(s,0).some(x=>x.id==='commit');

test('Concan must not offer commit for an otherwise valid opening that omits the fire card',()=>{
 const s=Rummy.create({variant:'concan',openingThreshold:51});
 s.phase='meld';s.turn=0;s.fireCardId='H9';s.mustMeld=true;
 s.hands[0]=[...ids.map(card),card('C2')];
 Rummy.stage(s,0,['S10','S11','S12','S13','S14','S15']);
 assert.ok(s.pending[0].model.value>=51);
 assert.equal(s.pending[0].model.type,'run');
 assert.equal(hasCommit(s),false,'do not offer an action that commit() will reject');
 const before=JSON.stringify(s);
 assert.throws(()=>Rummy.commit(s,0),/ورقة النار/);
 assert.equal(JSON.stringify(s),before,'rejected commit is atomic');
 Rummy.stage(s,0,['S9','H9','D9']);
 assert.equal(hasCommit(s),true,'commit becomes available when the fire card is staged');
 Rummy.act(s,0,'commit');
 assert.equal(s.opened[0],true);
 assert.equal(s.pending.length,0);
 assert.equal(s.melds.length,2);
});

test('Hand does not inherit the Concan-only fire card commit restriction',()=>{
 const s=Rummy.create({variant:'hand'});
 s.phase='meld';s.turn=0;s.fireCardId='H9';
 s.hands[0]=[...ids.map(card),card('C2')];
 Rummy.stage(s,0,['S10','S11','S12','S13','S14','S15']);
 assert.equal(hasCommit(s),true);
 Rummy.act(s,0,'commit');
 assert.equal(s.opened[0],true);
});
