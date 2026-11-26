const {test}=require('node:test');
const assert=require('node:assert/strict');
const {deck}=require('../src/engines/cards');
const Rummy=require('../src/engines/rummy');

function stageOpening(s,p,ranks){
 s.phase='meld';
 s.turn=p;
 const groups=ranks.map(r=>deck().filter(c=>c.r===r).slice(0,3));
 s.hands[p]=[...groups.flat(),deck().find(c=>c.id==='S2')];
 for(const group of groups)Rummy.stage(s,p,group.map(c=>c.id));
}

test('Saudi Hand partners use the highest opening of the first team for the rival threshold',()=>{
 const s=Rummy.create({variant:'hand-saudi-partner'});
 stageOpening(s,1,[10,11]);
 Rummy.commit(s,1);
 assert.equal(Rummy.openingMinimum(s,3),51);
 assert.equal(Rummy.openingMinimum(s,0),61);
 stageOpening(s,0,[10,11]);
 assert.throws(()=>Rummy.commit(s,0),/61/);
 Rummy.cancel(s,0);
 stageOpening(s,3,[14,13,12]);
 Rummy.commit(s,3);
 assert.equal(Rummy.openingMinimum(s,0),94);
});
