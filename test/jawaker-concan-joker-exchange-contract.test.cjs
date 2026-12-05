const {test}=require('node:test');
const assert=require('node:assert/strict');
const Cards=require('../src/engines/cards');
const Rummy=require('../src/engines/rummy');
const {harness}=require('./harness.cjs');
const card=id=>Cards.deck().find(c=>c.id===id);
const joker=()=>({id:'RJ0',s:'R',r:16,joker:true});
const snapshot=s=>JSON.parse(JSON.stringify(s));

function setup(meld,hand){
 const s=Rummy.create({variant:'concan',openingThreshold:71});
 s.phase='meld';s.turn=0;s.opened=[true,true,false,false];
 s.melds=[{owner:1,cards:meld,model:Rummy.analyze(s,meld)}];
 s.hands[0]=hand;
 assert.ok(s.melds[0].model,'the test meld must be valid');
 return s;
}

test('Concan: taking a joker from a two-natural-card set requires both missing suits',()=>{
 const s=setup([card('S9'),card('H9'),joker()],[card('D9'),card('C9'),card('D2')]);
 const before=snapshot(s);
 assert.throws(()=>Rummy.replace(s,0,0,'RJ0',['D9']),/أكمل الأوراق/);
 assert.deepEqual(snapshot(s),before,'invalid one-card replacement must be atomic');
 assert.throws(()=>Rummy.replace(s,0,0,'RJ0',['D9','D9']),/أوراق غير صالحة/);
 assert.deepEqual(snapshot(s),before,'repeated physical card must be rejected atomically');
 Rummy.replace(s,0,0,'RJ0',['D9','C9']);
 assert.equal(s.melds[0].cards.length,4);
 assert.deepEqual(new Set(s.melds[0].cards.map(c=>c.s)),new Set(['S','H','D','C']));
 assert.equal(s.melds[0].model.type,'set');
 assert.equal(s.hands[0].filter(c=>c.id==='RJ0').length,1);
 assert.deepEqual(s.hands[0].map(c=>c.id).sort(),['D2','RJ0']);
 assert.equal(s.added[0],true);
});

test('Concan: three natural cards plus joker can be exchanged using only the matching fourth card',()=>{
 const s=setup([card('S7'),card('H7'),card('D7'),joker()],[card('C7'),card('S2')]);
 assert.throws(()=>Rummy.replace(s,0,0,'RJ0',['S2']),/استبدال/);
 assert.deepEqual(s.hands[0].map(c=>c.id),['C7','S2']);
 Rummy.replace(s,0,0,'RJ0',['C7']);
 assert.equal(s.melds[0].model.type,'set');
 assert.deepEqual(s.hands[0].map(c=>c.id).sort(),['RJ0','S2'].sort());
 assert.equal(s.melds[0].cards.some(c=>c.joker),false);
});

test('Concan: run joker exchange requires the exact missing suit and rank',()=>{
 const s=setup([card('S10'),card('S11'),joker(),card('S13')],[card('S12'),card('H12'),card('S2')]);
 const before=snapshot(s);
 assert.throws(()=>Rummy.replace(s,0,0,'RJ0',['H12']),/استبدال/);
 assert.deepEqual(snapshot(s),before);
 Rummy.replace(s,0,0,'RJ0',['S12']);
 assert.equal(s.melds[0].model.type,'run');
 assert.equal(s.melds[0].cards.some(c=>c.joker),false);
 assert.ok(s.hands[0].some(c=>c.id==='RJ0'));
});

test('Concan: GUI rejects one missing set card and accepts both without losing selected cards',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 h.eval(`{
  const s=active.state;
  s.phase='meld';s.turn=0;s.opened=[true,true,false,false];
  const c=id=>Cards.deck().find(x=>x.id===id);
  const joker={id:'RJ0',s:'R',r:16,joker:true};
  const meld=[c('S9'),c('H9'),joker];
  s.melds=[{owner:1,cards:meld,model:Rummy.analyze(s,meld)}];
  s.hands[0]=[c('D9'),c('C9'),c('D2')];
  save();render();
 }`);
 h.click('[data-more-card="D9"]');
 const before=h.state();
 h.click('[data-more-replace="0"]');
 assert.deepEqual(h.state(),before,'invalid GUI exchange cannot mutate game state');
 h.click('[data-more-card="C9"]');
 h.click('[data-more-replace="0"]');
 const s=h.state();
 assert.equal(s.melds[0].cards.length,4);
 assert.equal(s.hands[0].some(c=>c.id==='RJ0'),true);
 assert.equal(s.hands[0].some(c=>c.id==='D2'),true);
 assert.deepEqual(h.errors,[]);
});
