'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Game04 owner review: four SOLO scores and seat progress persist in both themes',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix-complex"]');
 assert.equal(h.state()?.variant,'trix-complex');
 assert.equal(h.state()?.partner,false);
 assert.equal(h.state()?.closedDoubling,true);
 assert.equal(h.state()?.remaining?.length,2);
 assert.equal(h.state()?.hands.length,4);
 assert.deepEqual(h.state().hands.map(h=>h.length),[13,13,13,13]);
 const opening=[...h.state().hands.flat().map(c=>c.id)];
 assert.equal(new Set(opening).size,52);
 h.eval("active.state.scores=[150,-50,75,-175];active.state.delta=[-15,0,-25,0];save();render()");
 const before=JSON.stringify(h.state());
 // No fabricated top totals: the approved kingdom cards derive totals from
 // recorded completed deals, not a manually injected match-level state.
 const values=()=>[...h.document.querySelectorAll('[data-trix-kingdom-results] .kingdom-mini-card .kingdom-mini-total')].map(x=>x.textContent);
 assert.equal(h.document.querySelectorAll('.game-toolbar .scoreboard').length,0,'no duplicate score display');
 assert.equal(h.document.querySelectorAll('.kingdom-card-grid>.kingdom-mini-card').length,4);
 assert.deepEqual(values(),['0','0','0','0']);
 assert.deepEqual(h.state().scores,[150,-50,75,-175]);
 const badges=()=>[...h.document.querySelectorAll('.felt-table .player [data-seat-counter]')]
     .sort((a,b)=>Number(a.dataset.seatCounter)-Number(b.dataset.seatCounter));
 assert.deepEqual(badges().map(c=>c.querySelector('strong')?.textContent),['-15','0','-25','0']);
 for(const theme of ['2','1']){
  h.click('[data-action="room-themes"]');
  h.click('[data-room-theme="'+theme+'"]');
  assert.equal(h.document.body.dataset.roomTheme,theme);
  assert.equal(h.document.body.dataset.activeGame,'trix-complex');
  assert.deepEqual(values(),['0','0','0','0']);
  assert.equal(JSON.stringify(h.state()),before,'theme cannot reshuffle or change scores');
  assert.equal(h.document.querySelectorAll('.hand [data-card]').length,13);
  assert.equal(badges().length,4);
 }
 assert.deepEqual(h.errors,[]);
});
test('Game04 owner review: in-game four kingdoms and two contracts each appear in game UI',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix-complex"]');
 const T=h.eval('Trix');
 const s=h.eval('active.state');
 assert.equal(T.labels.complex,'كمبلكس');
 assert.equal(T.labels.sequence,'تركس');
 assert.equal(s.king,s.hands.findIndex(hand=>hand.some(c=>c.id==='H7')));
 assert.equal(s.kingdom,1);
 assert.deepEqual([...s.remaining],['complex','sequence']);
 assert.match(h.document.querySelector('.game-toolbar .round-label')?.textContent||'',/المملكة 1/);
 assert.match(h.document.querySelector('.game-toolbar .round-label')?.textContent||'',/اختيار الطلبة/);
 assert.deepEqual(h.errors,[]);
});
