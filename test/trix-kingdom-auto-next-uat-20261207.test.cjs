'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
const css=fs.readFileSync('src/styles.css','utf8');

function start(id='trix-complex-partner'){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="'+id+'"]');
 return h;
}

test('Game05 kingdom score board starts with four owners in turn rotation, parallel with last trick',()=>{
 const h=start(),s=h.state();
 const board=h.document.querySelector('[data-trix-kingdom-results]');
 assert.ok(board,'kingdom results not present');
 assert.ok(h.document.querySelector('.table-area.has-kingdom-results'));
 assert.equal(board.querySelectorAll('[data-kingdom-number]').length,4);
 assert.equal(board.getAttribute('data-kingdom-contracts'),'2');
 assert.deepEqual([...board.querySelectorAll('[data-kingdom-owner]')].map(el=>Number(el.getAttribute('data-kingdom-owner'))),
  [s.king,(s.king+1)%4,(s.king+2)%4,(s.king+3)%4]);
 assert.equal(board.querySelectorAll('[data-kingdom-contract]').length,8);
 assert.equal(board.querySelectorAll('.kingdom-totals').length,0,'the duplicate upper totals strip must be removed');
 assert.equal(board.getAttribute('data-score-style'),'cards-2x2','owner-approved four-card layout');
 assert.equal(board.querySelectorAll('.kingdom-card-grid > .kingdom-mini-card').length,4,'two-by-two cards');
 assert.equal(board.querySelectorAll('.kingdom-round-table').length,0,'no extra table');
 assert.equal(board.querySelectorAll('.kingdom-round-score').length,4,'one score on each kingdom card');
 assert.equal(board.querySelectorAll('.kingdom-mini-card.is-current').length,1);
 assert.equal(board.querySelector('[data-kingdom-number="1"] [data-kingdom-contract="complex"]').getAttribute('title'),'كمبلكس');
 assert.equal(board.querySelector('[data-kingdom-number="1"] [data-kingdom-contract="sequence"]').getAttribute('title'),'تركس');
 assert.equal(board.querySelectorAll('[data-contract-status="done"]').length,0);
 assert.deepEqual(h.errors,[]);
});

test('Trix doubling keeps all 13 cards at their normal hand positions; pick is blue glow with no badge',()=>{
 const h=start();
 h.eval(`(()=>{
  const s=active.state;
  const all=s.hands.flat();
  const chosen=all.find(c=>c.id==='H13')||all.find(c=>c.r===12);
  const owner=s.hands.findIndex(hand=>hand.some(c=>c.id===chosen.id));
  if(owner!==0){const index=s.hands[owner].findIndex(c=>c.id===chosen.id);[s.hands[owner][index],s.hands[0][0]]=[s.hands[0][0],s.hands[owner][index]];}
  s.phase='double';s.contract='complex';s.king=0;s.turn=0;s.doubledTurns=0;
  s.pendingDoubles={};s.doubles={};s.closedDoubling=true;
  render();
 })()`);
 const cards=[...h.document.querySelectorAll('.hand.trix-doubling-hand>.playing-card')];
 assert.equal(cards.length,13);
 assert.ok(cards.some(card=>card.hasAttribute('data-trix-double-card')));
 assert.ok(cards.some(card=>card.classList.contains('dim')));
 const selected=cards.find(card=>card.hasAttribute('data-trix-double-card'));
 const cardId=selected.getAttribute('data-trix-double-card');
 h.click('[data-trix-double-card="'+cardId+'"]');
 const chosen=h.document.querySelector('[data-trix-double-card="'+cardId+'"]');
 assert.equal(chosen.getAttribute('aria-pressed'),'true');
 assert.ok(chosen.classList.contains('picked'));
 assert.equal(h.document.querySelectorAll('.hand.trix-doubling-hand>.playing-card').length,13);
 assert.match(css,/thirteen cards stay in their normal row/);
 assert.match(css,/\.hand\.trix-doubling-hand>\.playing-card\.trix-double-eligible\.picked\s*\{[^}]*outline:2px/);
 assert.match(css,/\.hand\.trix-doubling-hand>\.playing-card>\.trix-double-pick-mark,[\s\S]*?display:none!important/);
 assert.match(css,/\.hand\.trix-doubling-hand>\.playing-card\.trix-double-eligible,[\s\S]*?transform:none!important/);
 assert.deepEqual(h.errors,[]);
});

test('completed two-contract kingdom displays actual per-team deltas, owner and both done states',()=>{
 const h=start();
 h.eval(`(()=>{
  const s=active.state;
  s.king=0;s.kingdom=1;s.remaining=[];
  s.history=[
   {round:1,contract:'complex',delta:[-75,-25,0,-50],scores:[-75,-25,0,-50]},
   {round:2,contract:'sequence',delta:[200,150,100,50],scores:[125,125,100,0]}
  ];
  s.scores=[125,125,100,0];s.phase='roundEnd';render();
 })()`);
 const k1=h.document.querySelector('[data-kingdom-number="1"]');
 assert.equal(k1.getAttribute('data-kingdom-rounds'),'2');
 assert.equal(k1.getAttribute('data-kingdom-owner'),'0');
 assert.equal(k1.querySelectorAll('[data-contract-status="done"]').length,2);
 assert.ok(k1.querySelector('.kingdom-round-score').textContent.includes('+225'));
 assert.equal(k1.querySelectorAll('.kingdom-mini-total').length,1,'a single visible score, not separate team columns');
 assert.ok(h.document.querySelector('.result-panel'),'result briefly remains visible');
 const previousKey=h.state().kind;
 assert.equal(previousKey,'trix');
 assert.ok(h.tick(),'automatic next-round timer must be scheduled');
 const advanced=h.state();
 assert.equal(advanced.phase,'contract');
 assert.equal(advanced.kingdom,2);
 assert.equal(advanced.king,1);
 assert.equal(advanced.history.length,2);
 assert.deepEqual(advanced.scores,[125,125,100,0]);
 assert.equal(h.document.querySelector('[data-kingdom-number="1"]').getAttribute('data-kingdom-rounds'),'2');
 assert.equal(h.document.querySelector('[data-kingdom-number="2"]').getAttribute('data-kingdom-owner'),'1');
 assert.deepEqual(h.errors,[]);
});

test('owner never has to press next-round in any Trix kingdom variant',()=>{
 for(const id of ['trix-complex-partner','trix-complex','trix-partner','trix','kasra-partner','kasra']){
  const h=start(id);
  h.eval(`(()=>{const s=active.state;s.phase='roundEnd';s.remaining=['sequence'];render();})()`);
  assert.ok(h.tick(),id+' should progress automatically');
  assert.notEqual(h.state().phase,'roundEnd',id+' remained on results');
  assert.ok(h.document.querySelector('[data-trix-kingdom-results]'),id+' results panel');
  assert.deepEqual(h.errors,[],id);
 }
});

test('pause cancels auto-advance and full-match final results never auto-restart',()=>{
 const h=start();
 h.eval("active.state.phase='roundEnd';active.state.remaining=['sequence'];render()");
 h.click('[data-action="pause"]');
 assert.equal(h.tick(),false,'paused timer must not advance');
 assert.equal(h.eval('active.state.phase'),'roundEnd');
 h.click('[data-action="pause"]');
 assert.ok(h.tick(),'resuming schedules auto-next');
 assert.notEqual(h.state().phase,'roundEnd');
 h.eval("active.state.phase='over';active.state.kingdom=4;active.state.draw=false;active.state.winners=[0,2];render()");
 assert.equal(h.tick(),false,'final end-of-match result must remain for review');
 assert.ok(h.document.querySelector('[data-result-outcome="win"]'));
 assert.equal(h.document.querySelectorAll('[data-kingdom-number]').length,4);
 assert.deepEqual(h.errors,[]);
});

test('four-kingdom board stays left of the last real trick, responsive without masking',()=>{
 const h=start();
 h.eval(`(()=>{
  const s=active.state;s.lastTrick=Array.from({length:4},(_,p)=>({p,card:{id:'S'+(p+2),s:'S',r:p+2}}));
  s.lastTrickWinner=1;render();
 })()`);
 const area=h.document.querySelector('.table-area.has-last-trick.has-kingdom-results');
 assert.ok(area);
 const pair=area.querySelector('[data-trix-summary-pair]');
 assert.ok(pair,'scorecard and last trick must share one adjacent pair');
 assert.equal(pair.children.length,2);
 assert.ok(pair.children[0].classList.contains('kingdom-results-panel'),'result is on the LEFT');
 assert.ok(pair.children[1].classList.contains('last-trick-panel'),'last trick is on the RIGHT');
 assert.equal(pair.querySelectorAll('[data-last-trick-card]').length,4);
 assert.equal(pair.querySelectorAll('[data-kingdom-number]').length,4);
 assert.match(css,/\.has-kingdom-results>\.trix-summary-pair\s*\{[^}]*display:grid;[^}]*grid-template-columns:/);
 assert.match(css,/\.trix-summary-pair>\.kingdom-results-panel,[\s\S]*?position:relative!important/);
 assert.match(css,/@media\(max-width:650px\)[\s\S]*?\.trix-summary-pair/);
 assert.deepEqual(h.errors,[]);
});

test('Trix score strip displays an empty last-trick placeholder until the first real trick without showing secret cards',()=>{
 const h=start();
 const pair=h.document.querySelector('[data-trix-summary-pair]');
 assert.ok(pair);
 assert.equal(pair.children.length,2);
 assert.ok(pair.children[1].classList.contains('trix-empty-last-trick'));
 assert.equal(pair.querySelectorAll('[data-last-trick-card]').length,0);
 h.eval("active.state.pendingDoubles={H13:1};active.state.phase='double';active.state.closedDoubling=true;render()");
 const hidden=h.document.querySelector('[data-trix-summary-pair]').outerHTML;
 assert.doesNotMatch(hidden,/H13|data-doubled-card/);
 assert.deepEqual(h.errors,[]);
});

test('all Trix tables show only one permanent result board beside last trick, other games retain top scores',()=>{
 for(const id of ['trix-complex-partner','trix-complex','trix-partner','trix','kasra-partner','kasra']){
  const h=start(id);
  assert.equal(h.document.querySelectorAll('.game-toolbar .scoreboard').length,0,id+' duplicated the points header');
  assert.equal(h.document.querySelectorAll('[data-trix-kingdom-results]').length,1,id+' must have one persistent kingdom board');
  assert.equal(h.document.querySelectorAll('.trix-summary-pair').length,1,id+' must keep the last trick adjacent');
  assert.deepEqual(h.errors,[],id);
 }
 const tarneeb=start('tarneeb');
 assert.equal(tarneeb.document.querySelectorAll('.game-toolbar .scoreboard').length,1,'Tarneeb scoreboard must remain');
 assert.equal(tarneeb.document.querySelectorAll('[data-trix-kingdom-results]').length,0,'Tarneeb should not get a kingdom board');
 assert.deepEqual(tarneeb.errors,[]);
});

test('approved 2x2 design keeps all four kingdom cards, compact totals, and right last-trick',()=>{
 const h=start();
 const board=h.document.querySelector('[data-trix-kingdom-results]');
 assert.equal(board.getAttribute('data-score-style'),'cards-2x2');
 assert.equal(board.querySelectorAll('.kingdom-card-grid > .kingdom-mini-card').length,4);
 assert.equal(board.querySelectorAll('.kingdom-mini-total').length,4);
 assert.equal(board.querySelectorAll('[data-kingdom-contract]').length,8);
 assert.equal(board.querySelectorAll('.kingdom-totals').length,0);
 assert.equal(h.document.querySelectorAll('.game-toolbar .scoreboard').length,0);
 assert.ok(h.document.querySelector('[data-trix-summary-pair] > .trix-empty-last-trick'));
 assert.match(css,/Owner-approved 4 compact kingdom cards/);
 assert.match(css,/\.kingdom-card-grid\{[\s\S]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.deepEqual(h.errors,[]);
});
