const {test}=require('node:test');const assert=require('node:assert/strict');
const Cards=require('../src/engines/cards');const Rummy=require('../src/engines/rummy');
const card=id=>Cards.deck().find(c=>c.id===id);
test('Concan foundation deals 106 distinct cards and one 15-card hand',()=>{
 const s=Rummy.create({variant:'concan'});const cards=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(cards.length,106);assert.equal(new Set(cards.map(c=>c.id)).size,106);
 assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[14,14,14,15]);assert.equal(s.threshold,51);
});
test('Concan ordinary opening may consist solely of sets worth at least 51',()=>{
 const s=Rummy.create({variant:'concan'});s.phase='meld';s.turn=0;
 s.hands[0]=['S11','H11','D11','S12','H12','D12','S2'].map(card);
 Rummy.stage(s,0,['S11','H11','D11']);
 assert.throws(()=>Rummy.commit(s,0),/51/);
 Rummy.cancel(s,0);
 const groups=Rummy.opening(s,0);
 assert.ok(groups);
 groups.forEach(ids=>Rummy.stage(s,0,ids));
 assert.ok(Rummy.choices(s,0).some(c=>c.id==='commit'));
 Rummy.commit(s,0);
 assert.equal(s.opened[0],true);
 assert.ok(s.melds.every(g=>g.model.type==='set'));
});
test('Concan validates separate groups and limits jokers in the four-card group',()=>{
 const s=Rummy.create({variant:'concan'}),run10=Array.from({length:10},(_,i)=>card('S'+(i+2)));
 const group4=['H12','D12','C12','S12'].map(card),joker1={id:'RJ0',joker:true},joker2={id:'RJ1',joker:true};
 assert.equal(Rummy.concanShape(s,[run10,group4]),true);
 assert.equal(Rummy.concanShape(s,[group4,run10]),true);
 assert.equal(Rummy.concanShape(s,[run10,[...group4.slice(0,3),joker1]]),true);
 assert.equal(Rummy.concanShape(s,[[joker1,joker2,...run10.slice(2)],group4]),true);
 assert.equal(Rummy.concanShape(s,[run10,[...group4.slice(0,2),joker1,joker2]]),false);
 assert.equal(Rummy.concanShape(s,[run10,[...group4.slice(0,3),run10[0]]]),false);
 const run11=Array.from({length:11},(_,i)=>card('S'+(i+2)));
 assert.equal(Rummy.concanShape(s,[run11,['H13','D13','C13'].map(card)]),true);
 assert.equal(Rummy.concanShape(s,[[...run10,...group4]]),false);
});
test('Concan declaration is restricted to the fifth round and permits drawing from discard',()=>{
 const s=Rummy.create({variant:'concan'});s.turn=0;s.phase='draw';s.discard=[card('H2')];
 s.hands[0]=['S2','D4','C6'].map(card);
 assert.ok(!Rummy.choices(s,0).some(c=>c.id==='declare-concan'));
 s.round=5;Rummy.act(s,0,'declare-concan');assert.equal(s.concanDeclared[0],true);
 assert.ok(Rummy.choices(s,0).some(c=>c.id==='draw:discard'));
 Rummy.act(s,0,'draw:discard');assert.equal(s.mustMeld,false);assert.equal(s.phase,'meld');
 assert.ok(!Rummy.choices(s,0).some(c=>c.id==='auto-open'));
});
test('a declared Concan cannot commit an ordinary opening',()=>{
 const s=Rummy.create({variant:'concan'});s.round=5;s.phase='meld';s.turn=0;s.concanDeclared[0]=true;
 s.hands[0]=['S11','S12','S13','H11','H12','H13','D2'].map(card);
 Rummy.stage(s,0,['S11','S12','S13']);Rummy.stage(s,0,['H11','H12','H13']);
 assert.ok(!Rummy.choices(s,0).some(c=>c.id==='commit'));
 assert.throws(()=>Rummy.commit(s,0),/تجميع الكونكان/);
 Rummy.cancel(s,0);assert.equal(s.hands[0].length,7);
});
function finishConcan(round,declared){
 const s=Rummy.create({variant:'concan'});s.round=round;s.phase='meld';s.turn=0;s.turnNumber=7;
 s.concanDeclared[0]=declared;s.scores=[1000,0,0,0];s.opened[1]=true;
 const run=Array.from({length:10},(_,i)=>card('S'+(i+2)));
 const set=['H12','D12','C12','S12'].map(card),last=card('D2');
 s.hands[0]=[...run,...set,last];s.hands[1]=[card('D3')];s.hands[2]=[card('D4')];s.hands[3]=[card('D5')];
 Rummy.stage(s,0,run.map(c=>c.id));Rummy.stage(s,0,set.map(c=>c.id));
 Rummy.commit(s,0);Rummy.discard(s,0,last.id);return s;
}
test('early Concan scores 200 against opponents even if they opened',()=>{
 const s=finishConcan(2,false);assert.equal(s.phase,'roundEnd');
 assert.equal(s.history.at(-1).concan,true);assert.deepEqual(s.history.at(-1).delta,[-60,200,200,200]);
});
test('declared Concan in round five wins regardless of earlier scores',()=>{
 const s=finishConcan(5,true);assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0]);assert.equal(s.draw,false);assert.equal(s.history.at(-1).concan,true);
});

test('a complete Concan in the final round wins without a prior declaration',()=>{
 const s=finishConcan(5,false);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0]);
});

test('Concan 71 retains its opening minimum after changing rounds',()=>{
 const s=Rummy.create({variant:'concan',opening:71});
 assert.equal(s.threshold,71);
 s.phase='roundEnd';
 Rummy.next(s);
 assert.equal(s.threshold,71);
});
