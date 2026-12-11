'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

function start(variant='trix-complex-partner'){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="'+variant+'"]');
 h.eval(`{
  const s=active.state;
  const kingOwner=s.hands.findIndex(cards=>cards.some(c=>c.id==='H13'));
  if(kingOwner!==0){
   const from=s.hands[kingOwner].findIndex(c=>c.id==='H13');
   const to=s.hands[0].findIndex(c=>c.id!=='H7');
   const holder=s.hands[0][to];s.hands[0][to]=s.hands[kingOwner][from];s.hands[kingOwner][from]=holder;
  }
  s.king=0;s.turn=0;render();
 }`);
 h.click('[data-contract="complex"]');
 assert.equal(h.state().phase,'double');
 assert.equal(h.state().turn,0);
 assert.ok(h.state().hands[0].some(c=>c.id==='H13'));
 return h;
}

for(const variant of ['trix-complex','trix-complex-partner']){
 test(variant+': actual eligible cards are illuminated, other cards dimmed and unclickable',()=>{
  const h=start(variant);
  const candidates=[...h.document.querySelectorAll('.hand [data-trix-double-card]')];
  assert.ok(candidates.length>0);
  assert.deepEqual(candidates.map(el=>el.dataset.trixDoubleCard).sort(),
   [...h.eval('Trix.eligible(active.state,0).map(c=>c.id).sort()')] );
  assert.ok(h.document.querySelector('.hand').classList.contains('trix-doubling-hand'));
  assert.ok(h.document.querySelector('[data-trix-double-card="H13"]').classList.contains('trix-double-eligible'));
  assert.equal(h.document.querySelector('[data-trix-double-card="H13"]').disabled,false);
  const others=[...h.document.querySelectorAll('.hand .playing-card:not(.trix-double-eligible)')];
  assert.ok(others.length>0);
  assert.ok(others.every(el=>el.disabled&&el.classList.contains('dim')));
  assert.equal(h.document.querySelectorAll('[name="double-card"]').length,0,'no disconnected checkbox choices');
  assert.match(h.document.querySelector('[data-trix-double-turn-seat="0"]').textContent,/يدبّل الآن/);
  assert.equal(h.document.querySelectorAll('.felt-table [data-doubled-card]').length,0);
  assert.deepEqual(h.errors,[]);
 });
 test(variant+': clicking the card toggles selection, confirmation seals it and only turn metadata is public',()=>{
  const h=start(variant);
  h.click('[data-trix-double-card="H13"]');
  assert.equal(h.document.querySelector('[data-trix-double-card="H13"]').getAttribute('aria-pressed'),'true');
  assert.ok(h.document.querySelector('[data-trix-double-card="H13"]').classList.contains('picked'));
  assert.equal(h.document.querySelector('[data-trix-double-selected-count]').getAttribute('data-trix-double-selected-count'),'1');
  h.click('[data-trix-double-card="H13"]');
  assert.equal(h.document.querySelector('[data-trix-double-card="H13"]').getAttribute('aria-pressed'),'false');
  assert.equal(h.document.querySelector('[data-trix-double-selected-count]').getAttribute('data-trix-double-selected-count'),'0');
  h.click('[data-trix-double-card="H13"]');
  h.click('[data-action="double"]');
  assert.equal(h.state().phase,'double');
  assert.equal(h.state().turn,1);
  assert.deepEqual(h.state().doubles,{});
  assert.equal(h.state().pendingDoubles.H13,0);
  assert.equal(h.document.querySelectorAll('.felt-table [data-doubled-card]').length,0);
  assert.equal(h.document.querySelectorAll('.hand [data-trix-double-card]').length,0);
  assert.match(h.document.querySelector('[data-trix-double-turn-seat="1"]').textContent,/يدبّل الآن/);
  assert.match(h.document.querySelector('[data-trix-double-turn-seat="0"]').textContent,/أنهى دوره/);
  assert.match(h.document.querySelector('.trix-double-panel').textContent,/اللاعب 2 من ٤/);
  h.eval('for(let i=0;i<3;i++)Trix.double(active.state,active.state.turn,[]);save();render()');
  assert.equal(h.state().phase,'play');
  assert.equal(h.state().doubles.H13,0);
  assert.ok(h.document.querySelector('.felt-table>.player-0 [data-doubled-card="H13"]'));
  assert.deepEqual(h.errors,[]);
 });
 test(variant+': the player can confirm without a double; both themes preserve the 13-card hand',()=>{
  const h=start(variant);
  for(const theme of ['1','2']){
   h.eval("data.profile.roomTheme='"+theme+"';render()");
   assert.equal(h.document.querySelectorAll('.hand .playing-card').length,13);
   assert.equal(h.document.querySelectorAll('.hand [data-trix-double-card="H13"]').length,1);
  }
  assert.match(h.document.querySelector('[data-action="double"]').textContent,/بدون تدبيل/);
  h.click('[data-action="double"]');
  assert.equal(h.state().turn,1);
  assert.deepEqual(h.state().pendingDoubles,{});
  assert.deepEqual(h.errors,[]);
 });
}

test('visual CSS highlights eligible cards across widths and respects reduced-motion preference',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.match(css,/\.hand\.trix-doubling-hand>\.playing-card\.trix-double-eligible/);
 assert.match(css,/\.hand\.trix-doubling-hand>\.playing-card\.dim/);
 assert.match(css,/trix-double-eligible\.picked/);
 assert.match(css,/@keyframes trix-double-eligible-pulse/);
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});

for(const variant of ['trix-complex','trix-complex-partner']){
 test(variant+': doubling is instruction-free and selected/revealed double cards stay perfectly upright',()=>{
  const h=start(variant);
  const textBefore=h.document.querySelector('.trix-double-panel').textContent;
  const handLabel=h.document.querySelector('.hand-label').textContent;
  assert.doesNotMatch(textBefore,/اضغط|إلغاء الاختيار|المضيئة|بانتظار اللاعب|لن تظهر الأوراق/);
  assert.doesNotMatch(handLabel,/اضغط|المضيئة|قابلة للتدبيل/);
  assert.equal(h.document.querySelector('[data-trix-double-card="H13"]').style.getPropertyValue('--angle'),'0deg');
  h.click('[data-trix-double-card="H13"]');
  assert.equal(h.document.querySelector('[data-trix-double-card="H13"]').style.getPropertyValue('--angle'),'0deg');
  h.click('[data-action="double"]');
  assert.doesNotMatch(h.document.querySelector('.trix-double-panel').textContent,/اضغط|إلغاء الاختيار|المضيئة|بانتظار اللاعب|لن تظهر الأوراق/);
  h.eval('for(let i=0;i<3;i++)Trix.double(active.state,active.state.turn,[]);save();render()');
  assert.equal(h.state().phase,'play');
  assert.equal(h.document.querySelector('[data-trix-doubled-hand="H13"]').style.getPropertyValue('--angle'),'0deg');
  const css=fs.readFileSync('src/styles.css','utf8');
  const publicDouble=css.match(/\.hand>\.playing-card\.trix-card-doubled\s*\{([^}]*)\}/);
  const picked=css.match(/\.hand\.trix-doubling-hand>\.playing-card\.trix-double-eligible\.picked\s*\{([^}]*)\}/);
  assert.ok(publicDouble && picked);
  assert.doesNotMatch(publicDouble[1],/rotate\(/);
  assert.doesNotMatch(picked[1],/rotate\(/);
  assert.deepEqual(h.errors,[]);
 });
}
