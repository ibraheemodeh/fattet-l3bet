'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

function play(id){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="'+id+'"]');
 return h;
}
function ensureInHand(h,ids){
 h.eval('for (const id of '+JSON.stringify(ids)+') { const s=active.state;const p=s.hands.findIndex(a=>a.some(c=>c.id===id));if(p<0)throw Error("missing forced test card "+id);if(p!==0){const k=s.hands[p].findIndex(c=>c.id===id);const i=s.hands[0].findIndex(c=>!'+JSON.stringify(ids)+'.includes(c.id));const old=s.hands[0][i];s.hands[0][i]=s.hands[p][k];s.hands[p][k]=old;}}render()');
}
const variants=['trix','trix-partner','trix-complex','trix-complex-partner','complex-cc','cc-partner','kasra','kasra-partner'];
for(const variant of variants){
 test(variant+': approved direct-card doubling transfers across all eight Trix tables without exposing secret declarations',()=>{
  const h=play(variant);
  ensureInHand(h,['H13']);
  h.eval('active.state.king=0;active.state.turn=0;render()');
  const contract=['trix','trix-partner'].includes(variant)?'king':'complex';
  h.click('[data-contract="'+contract+'"]');
  assert.equal(h.state().phase,'double');
  assert.equal(h.state().turn,0);
  const king=h.document.querySelector('[data-trix-double-card="H13"]');
  assert.ok(king,'eligible K hearts is selectable on original hand card');
  assert.ok(king.classList.contains('card-double-eligible'));
  assert.equal(king.style.getPropertyValue('--angle'),'0deg');
  assert.equal(h.document.querySelectorAll('.hand .playing-card').length,13);
  assert.equal(h.document.querySelectorAll('.felt-table [data-card-hand-count-seat]').length,4);
  assert.equal(h.document.querySelectorAll('.felt-table [data-fan-seat]').length,3);
  assert.equal(h.document.querySelectorAll('[name="double-card"]').length,0);
  assert.doesNotMatch(h.document.querySelector('.trix-double-panel').textContent,/اضغط|المضيئة|إلغاء الاختيار/);
  h.click('[data-trix-double-card="H13"]');
  const chosen=h.document.querySelector('[data-trix-double-card="H13"]');
  assert.equal(chosen.getAttribute('aria-pressed'),'true');
  assert.ok(chosen.classList.contains('picked'));
  assert.match(h.document.querySelector('.trix-double-confirm').textContent,/تأكيد تدبيل 1/);
  h.click('[data-action="double"]');
  const s=h.state();
  if(s.closedDoubling){
   assert.equal(s.pendingDoubles.H13,0);
   assert.equal(Object.keys(s.doubles).length,0);
   assert.equal(h.document.querySelectorAll('.felt-table [data-doubled-card]').length,0,'no secret on other seat');
  }else{
   assert.equal(s.doubles.H13,0);
   assert.ok(h.document.querySelector('.felt-table>.player-0 [data-doubled-card="H13"]'));
  }
  assert.equal(h.document.querySelector('[data-trix-double-turn-seat="1"]').textContent,'يدبّل الآن');
  h.eval('for(let i=0;i<3;i++){const s=active.state;Trix.double(s,s.turn,[])}save();render()');
  assert.equal(h.state().phase,'play');
  assert.equal(h.state().doubles.H13,0);
  const publicCard=h.document.querySelector('.felt-table>.player-0 [data-doubled-card="H13"]');
  assert.ok(publicCard);
  assert.ok(publicCard.classList.contains('card-doubled'));
  assert.equal(h.document.querySelectorAll('.felt-table>.player-1 [data-doubled-card="H13"]').length,0);
  assert.deepEqual(h.errors,[]);
 });
}
test('Bent: declare doubling by clicking original S12 and D10 cards, keep both upright, no instructions or duplicate checkboxes',()=>{
 const h=play('bent');
 ensureInHand(h,['S12','D10']);
 h.eval('active.state.phase="declare";active.state.turn=0;active.state.declared=0;render()');
 const eligible=h.document.querySelectorAll('[data-penalty-double-card]');
 assert.equal(eligible.length,2);
 assert.equal(h.document.querySelectorAll('[name="penalty-double"]').length,0);
 assert.equal(h.document.querySelectorAll('.penalty-doubling-hand .playing-card').length,13);
 assert.equal(h.document.querySelectorAll('.penalty-doubling-hand .playing-card.dim').length,11);
 assert.ok([...h.document.querySelectorAll('.penalty-doubling-hand .playing-card.dim')].every(x=>x.disabled));
 assert.equal(h.document.querySelectorAll('[data-card-double-turn-seat]').length,4);
 assert.equal(h.document.querySelector('[data-card-double-turn-seat="0"]').textContent,'يدبّل الآن');
 assert.doesNotMatch(h.document.querySelector('.card-double-controls').textContent,/اضغط|اختر الورق|المضيئة/);
 h.click('[data-penalty-double-card="S12"]');
 assert.equal(h.document.querySelector('[data-penalty-double-card="S12"]').getAttribute('aria-pressed'),'true');
 assert.equal(h.document.querySelector('[data-penalty-selected-count]').getAttribute('data-penalty-selected-count'),'1');
 h.click('[data-penalty-double-card="S12"]');
 assert.equal(h.document.querySelector('[data-penalty-double-card="S12"]').getAttribute('aria-pressed'),'false');
 h.click('[data-penalty-double-card="S12"]');
 h.click('[data-penalty-double-card="D10"]');
 h.click('[data-penalty-minus="1"]');
 assert.equal(h.document.querySelector('[data-penalty-minus]').getAttribute('aria-pressed'),'true');
 assert.equal(h.document.querySelector('[data-penalty-selected-count]').getAttribute('data-penalty-selected-count'),'2');
 h.click('[data-more-action="penalty-declare"]');
 assert.equal(h.state().phase,'declare');
 assert.equal(h.state().turn,1);
 assert.equal(h.state().doubles.S12,0);
 assert.equal(h.state().doubles.D10,0);
 assert.equal(h.state().minus[0],true);
 const reported=h.document.querySelectorAll('[data-card-doubles-seat="0"] [data-doubled-card]');
 assert.equal(reported.length,2);
 assert.deepEqual([...reported].map(x=>x.getAttribute('data-doubled-card')).sort(),['D10','S12']);
 assert.equal(h.document.querySelectorAll('[data-card-doubles-seat="1"] [data-doubled-card]').length,0);
 assert.equal(h.document.querySelector('[data-card-double-turn-seat="1"]').textContent,'يدبّل الآن');
 assert.deepEqual(h.errors,[]);
});
test('Bent: other cards cannot be selected, declaring without a double does not change scoring state',()=>{
 const h=play('bent');
 h.eval('active.state.phase="declare";active.state.turn=0;active.state.declared=0;render()');
 assert.equal(h.document.querySelectorAll('[name="penalty-double"]').length,0);
 const specials=h.state().hands[0].filter(c=>['S12','D10'].includes(c.id));
 assert.equal(h.document.querySelectorAll('[data-penalty-double-card]').length,specials.length);
 h.click('[data-more-action="penalty-declare"]');
 assert.deepEqual(h.state().doubles,{});
 assert.equal(h.state().minus[0],false);
 assert.equal(h.state().declared,1);
 assert.deepEqual(h.errors,[]);
});
test('shared UI: exact hand counts and opaque backs across standard and expanded card tables',()=>{
 for(const id of ['tarneeb','syrian','400','trix-complex','trix-partner','bent','baloot','hand','estimation','ronda']){
  const h=play(id),s=h.state();
  if(!Array.isArray(s.hands)||s.hands.length!==4)continue;
  const badges=[...h.document.querySelectorAll('[data-card-hand-count-seat]')];
  assert.equal(badges.length,4,id+' badges');
  for(let p=0;p<4;p++){
   const b=h.document.querySelector('[data-card-hand-count-seat="'+p+'"]');
   assert.equal(Number(b.getAttribute('data-card-hand-count')),s.hands[p].length,id+' seat '+p);
  }
  if(h.document.querySelector('.expanded-game')){
   for(let p=1;p<4;p++){
    const backs=h.document.querySelector('[data-card-back-seat="'+p+'"]');
    assert.ok(backs,id+' opaque opponent fan '+p);
    assert.equal(Number(backs.getAttribute('data-card-back-count')),s.hands[p].length);
    assert.equal(backs.querySelectorAll('[data-card]').length,0,'private faces never in backs');
   }
  }
  assert.deepEqual(h.errors,[],id+' console');
 }
});
test('Baloot contract multiplier stays an action, not Trix/Bent physical-card doubling',()=>{
 const h=play('baloot');
 assert.equal(h.document.querySelectorAll('[data-penalty-double-card],[data-trix-double-card]').length,0);
 assert.equal(h.document.querySelectorAll('.card-doubled').length,0);
 assert.deepEqual(h.errors,[]);
});
test('CSS retains approved double highlight and prevents rotation of physically doubled cards in each table',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.match(css,/\.penalty-doubling-hand>\.playing-card\.card-double-eligible/);
 assert.match(css,/\.penalty-doubling-hand>\.playing-card\.dim/);
 assert.match(css,/\.expanded-game \.seat-chip>\.card-seat-doubles/);
 assert.match(css,/\.expanded-game \.more-cards>\.playing-card\.card-doubled\s*\{[^}]*transform:none!important/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
