const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
test('Solitaire displays three waste cards while only the top card is playable',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="solitaire"]');
 // Move genuine cards into waste instead of cloning them on top of an intact
 // deck. This keeps the tested UI fixture valid for strict undo conservation.
 h.eval("(()=>{const game=active.state;game.waste=[];for(const id of ['H2','D2','S14']){let card=null;for(const pile of [game.stock,...game.tableau]){const i=pile.findIndex(c=>c.id===id);if(i!==-1){card=pile.splice(i,1)[0];break;}}if(!card)throw Error('Missing fixture card: '+id);game.waste.push({...card,up:true});}game.foundations=[[],[],[],[]];render();})()");
 let cards=[...h.document.querySelectorAll('.sol-waste .playing-card')];
 assert.equal(cards.length,3);assert.equal(cards.filter(c=>c.disabled).length,2);
 assert.equal(h.document.querySelectorAll('.sol-waste [data-sol-type="waste"]').length,1);
 h.click('.sol-waste [data-sol-type="waste"]');h.click('[data-sol-type="foundation"][data-sol-index="0"]');
 assert.equal(h.state().foundations[0].at(-1).id,'S14');assert.equal(h.state().waste.length,2);
 cards=[...h.document.querySelectorAll('.sol-waste .playing-card')];assert.equal(cards.length,2);assert.equal(cards.filter(c=>c.disabled).length,1);
 h.click('[data-action="sol-undo"]');assert.equal(h.state().waste.length,3);
});

test('Classic Solitaire completed match disables undo and retains the saved result',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="solitaire"]');
 h.click('[data-action="sol-draw"]');
 assert.ok(h.state().undos.length>0);
 h.eval("Solitaire.finish(active.state);after();");
 const before=h.state();
 const saved=JSON.parse(h.storage.get('fattet-l3bet-v1'));
 assert.equal(before.phase,'over');
 assert.equal(saved.active.recorded,true);
 const undo=h.document.querySelector('[data-action="sol-undo"]');
 if(undo)assert.equal(undo.disabled,true,'finished game must not offer undo');
 h.eval('Solitaire.undo(active.state);after();');
 assert.deepEqual(h.state(),before,'completed game must not be resurrected by undo');
 assert.deepEqual(JSON.parse(h.storage.get('fattet-l3bet-v1')).records,saved.records);
 assert.deepEqual(h.errors,[]);
});
