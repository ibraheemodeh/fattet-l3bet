const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy');
const C=require('../src/engines/cards');
const card=id=>({...C.deck().find(c=>c.id===id),id:'0-'+id});
function ready(){
 const s=R.create({variant:'concan',players:2});
 s.turn=0;s.phase='draw';s.opened[0]=true;
 s.hands[0]=['S7','S8','H3','D3','C3','S2','D10'].map(card);
 s.discard=[card('S9')];s.melds=[];s.pending=[];s.mustMeld=false;s.melded=false;
 return s;
}
test('Concan picked fire card must be melded, not an unrelated legal set',()=>{
 const s=ready();
 assert.ok(R.choices(s,0).some(x=>x.id==='draw:discard'));
 R.draw(s,0,'discard');
 assert.equal(s.fireCardId,'0-S9');
 R.stage(s,0,['0-H3','0-D3','0-C3']);
 assert.equal(s.melded,false);
 const before=JSON.stringify(s);
 assert.throws(()=>R.discard(s,0,'0-D10'),/أكمل التنزيل/);
 assert.equal(JSON.stringify(s),before);
 R.stage(s,0,['0-S7','0-S8','0-S9']);
 assert.equal(s.melded,true);
 R.discard(s,0,'0-D10');
 assert.equal(s.fireCardId,null);
 assert.equal(s.turn,1);
});
test('Concan fire card may legally extend an existing meld after unrelated set',()=>{
 const s=ready();s.melds=[{owner:1,cards:['S10','S11','S12'].map(card),model:R.analyze(s,['S10','S11','S12'].map(card))}];
 s.hands[0]=['S7','S8','H3','D3','C3','S2','D10'].map(card);
 s.discard=[card('S9')];
 R.draw(s,0,'discard');
 R.stage(s,0,['0-H3','0-D3','0-C3']);
 assert.equal(s.melded,false);
 R.extension(s,0,0,['0-S9']);
 assert.equal(s.melded,true);
 R.discard(s,0,'0-D10');
 assert.equal(s.turn,1);
});
test('Concan opening commit cannot satisfy fire requirement with unrelated group',()=>{
 const s=ready();s.opened[0]=false;s.threshold=51;
 s.hands[0]=['S7','S8','H10','H11','H12','S10','D10','C10','S2'].map(card);
 s.discard=[card('S9')];
 // The unrelated opening already meets 51 and contains a run: only fire-card
 // ownership should reject this commit, not the threshold or run checks.
 s.phase='meld';s.mustMeld=true;s.fireCardId='0-S9';
 s.hands[0].push(card('S9'));
 const meld=['S10','D10','C10'].map(card);
 const unrelatedRun=['H10','H11','H12'].map(card);
 const run=['S7','S8','S9'].map(card);
 s.pending=[{owner:0,cards:meld,model:R.analyze(s,meld)},{owner:0,cards:unrelatedRun,model:R.analyze(s,unrelatedRun)}];
 assert.ok(s.pending.reduce((n,g)=>n+g.model.value,0)>=s.threshold);
 const before=JSON.stringify(s);
 assert.throws(()=>R.commit(s,0),/ورقة النار/);
 assert.equal(JSON.stringify(s),before);
 s.pending.push({owner:0,cards:run,model:R.analyze(s,run)});
 R.commit(s,0);
 assert.equal(s.opened[0],true);
});
