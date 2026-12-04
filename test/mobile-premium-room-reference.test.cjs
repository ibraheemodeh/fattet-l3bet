'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');

// User-supplied iPhone reference is used for layout and hierarchy, not for
// copying Jawaker artworks, avatars, card backs or proprietary branding.
test('mobile card room has a named room and three decorative, noninteractive opponent fans',()=>{
 const h=harness();
 for(const id of ['tarneeb','syrian','400','trix','trix-complex','trix-complex-partner']){
  h.eval("createGame('"+id+"',{randomDealer:false})");
  const room=h.document.querySelector('.mobile-premium-table');
  assert.ok(room,'missing premium four-seat table in '+id);
  const title=h.document.querySelector('.game-toolbar>.mobile-room-name');
  assert.ok(title && title.textContent.trim(),'missing room title for '+id);
  const state=h.eval('active.state');
  assert.equal(state.hands.length,4);
  const fans=[...room.querySelectorAll('.mobile-opponent-fan')];
  assert.deepEqual(fans.map(x=>Number(x.getAttribute('data-fan-seat'))),[2,3,1]);
  fans.forEach(fan=>{
   assert.equal(fan.getAttribute('aria-hidden'),'true');
   const seat=Number(fan.getAttribute('data-fan-seat'));
   const backs=[...fan.querySelectorAll('.mobile-fan-card')];
   assert.equal(backs.length,Math.min(13,state.hands[seat].length));
   assert.ok(backs.every(x=>!x.hasAttribute('data-card')&&!x.hasAttribute('data-action')));
  });
  assert.equal(room.querySelectorAll('.player').length,4);
  assert.equal(room.querySelectorAll('.mobile-opponent-fan [data-card]').length,0);
 }
 assert.deepEqual(h.errors,[]);
});
test('new card room never replaces the playable, labelled real user hand',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 const hand=h.document.querySelector('.mobile-premium-table~.hand');
 assert.ok(hand);
 assert.equal(hand.querySelectorAll('[data-card]').length,13);
 assert.ok([...hand.querySelectorAll('[data-card]')].every(c=>c.getAttribute('aria-label')));
 assert.equal(h.document.querySelectorAll('.syrian-trick-badge').length,4,
  'Keep Syrian tricks and bid meters separate from names');
 assert.deepEqual(h.errors,[]);
});
test('original iPhone reference look stays scoped to 650px and preserves card accessibility',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/Reference-inspired original mobile card room/);
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css,/\.mobile-premium-table \.felt-table/);
 assert.match(css,/\.mobile-premium-table~\.hand/);
 assert.match(css,/scroll-snap-type:x proximity/);
 assert.match(css,/\.mobile-opponent-fan--2/);
 assert.match(css,/pointer-events:none/);
});

test('desktop layout is protected: shared visual skin contains paint properties only',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 const from=css.indexOf('/* Shared visual materials v1:');
 const to=css.indexOf('/* Reference-inspired original mobile card room',from);
 assert.ok(from>=0&&to>from,'missing distinct shared/mobile skin boundaries');
 const shared=css.slice(from,to);
 assert.match(shared,/body\[data-page="game"\] \.mobile-premium-table \.felt-table/);
 assert.match(shared,/\.syrian-trick-badge\.is-met/);
 // This block is allowed to polish colors, surfaces, borders, focus rings and
 // shadows but cannot move/resize seats, hands, toolbars or tables on desktop.
 const declarations=[...shared.matchAll(/(?:^|[;{\n])\s*([a-z-]+)\s*:/g)].map(m=>m[1]);
 const forbidden=/^(?:width|height|min-width|min-height|max-width|max-height|left|right|top|bottom|inset|padding(?:-.+)?|margin(?:-.+)?|position|display|grid(?:-.+)?|flex(?:-.+)?|gap|transform|translate|rotate|scale|overflow(?:-.+)?|font-size|line-height|align(?:-.+)?|justify(?:-.+)?|z-index)$/;
 assert.deepEqual(declarations.filter(p=>forbidden.test(p)),[],
   'Shared desktop paint must never alter table or player geometry');
 const mobile=css.slice(to);
 assert.match(mobile,/@media\(max-width:650px\)/);
 assert.match(mobile,/\.mobile-premium-table \.felt-table/);
 assert.match(css,/\.mobile-room-name,\.mobile-opponent-fan\{display:none\}/);
});

test('shared table texture paints desktop and phone, but does not resize or reposition them',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 const a=css.indexOf('/* Shared visual materials v1:');
 const b=css.indexOf('/* Reference-inspired original mobile card room',a);
 assert.ok(a>=0&&b>a);
 const shared=css.slice(a,b);
 const mobile=css.slice(b);
 // Both themes use an original subtle brass circle and subtle woven-felt grain.
 assert.match(shared,/radial-gradient\\(circle at 50% 50%,transparent 0 63px/);
 assert.match(shared,/repeating-linear-gradient\\(30deg/);
 assert.match(mobile,/radial-gradient\\(circle at 50% 50%,transparent 0 45px/);
 assert.match(mobile,/repeating-linear-gradient\\(30deg/);
 // Syrian 41: all four counters keep the neutral and reached-bid visual states.
 assert.match(shared,/\.syrian-seat>\.syrian-trick-badge\\{/);
 assert.match(shared,/border-color:#e2c1849e/);
 assert.match(shared,/\.syrian-seat>\.syrian-trick-badge\.is-met/);
 assert.match(css,/background:linear-gradient\\(145deg,#108955,#075a38 78%,#06472d\\)/);
 // Desktop visual changes must not leak into layout-changing properties.
 const declarations=[...shared.matchAll(/(?:^|[;{\\n])\\s*([a-z-]+)\\s*:/g)].map(m=>m[1]);
 const forbidden=/^(?:width|height|min-width|min-height|max-width|max-height|left|right|top|bottom|inset|padding(?:-.+)?|margin(?:-.+)?|position|display|grid(?:-.+)?|flex(?:-.+)?|gap|transform|translate|rotate|scale|overflow(?:-.+)?|font-size|line-height|align(?:-.+)?|justify(?:-.+)?|z-index)$/;
 assert.deepEqual(declarations.filter(p=>forbidden.test(p)),[]);
});
