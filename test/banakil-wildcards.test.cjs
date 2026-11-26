const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy');
const C=require('../src/engines/cards');
const card=id=>C.deck().find(c=>c.id===id);
const joker=id=>({id,s:'R',r:16,joker:true});
test('Banakil permits one two and one joker but not duplicate wild types',()=>{
 const s=R.create({variant:'banakil'}),natural=['C9','C10'].map(card);
 assert.equal(R.analyze(s,[...natural,card('S2'),card('H2')]),null);
 assert.equal(R.analyze(s,[...natural,joker('RJ0'),joker('RJ1')]),null);
 assert.ok(R.analyze(s,[...natural,card('S2'),joker('RJ0')]));
});
test('Banakil suggestions find a mixed two and joker even with two twos in hand',()=>{
 const s=R.create({variant:'banakil'});
 const hand=[card('C7'),card('C10'),card('S2'),card('H2'),joker('RJ0')];
 const valid=R.groups(s,hand).filter(g=>g.ids.length===4);
 assert.ok(valid.some(g=>g.ids.includes('RJ0')&&g.ids.includes('S2')));
 assert.ok(valid.some(g=>g.ids.includes('RJ0')&&g.ids.includes('H2')));
});
test('Banakil two on table cannot be replaced as if it were a joker',()=>{
 const s=R.create({variant:'banakil'}),cards=['C7','C8','S2'].map(card);
 const model=R.analyze(s,cards),assigned=model.assigned.find(x=>x.id==='S2');
 Object.assign(s,{turn:0,phase:'meld',opened:[true,false,false,false],melds:[{owner:0,cards,model}]});
 s.hands[0]=[C.deck().find(x=>x.s===assigned.s&&x.r===assigned.r),card('D4')];
 const before=JSON.stringify({hands:s.hands,melds:s.melds});
 assert.throws(()=>R.replace(s,0,0,'S2',[s.hands[0][0].id]),/البنكل/);
 assert.equal(JSON.stringify({hands:s.hands,melds:s.melds}),before);
});
test('Banakil joker can still be replaced by its assigned natural card',()=>{
 const s=R.create({variant:'banakil'}),cards=[card('C7'),card('C8'),joker('RJ0')];
 const model=R.analyze(s,cards),assigned=model.assigned.find(x=>x.id==='RJ0');
 Object.assign(s,{turn:0,phase:'meld',opened:[true,false,false,false],melds:[{owner:0,cards,model}]});
 const replacement=C.deck().find(x=>x.s===assigned.s&&x.r===assigned.r);
 s.hands[0]=[replacement,card('D4')];R.replace(s,0,0,'RJ0',[replacement.id]);
 assert.ok(s.hands[0].some(c=>c.id==='RJ0'));assert.ok(s.melds[0].cards.some(c=>c.id===replacement.id));
});
