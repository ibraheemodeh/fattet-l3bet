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
 assert.ok(board.querySelector('.kingdom-totals').textContent.includes('فريقك'));
 assert.ok(board.querySelector('.kingdom-totals').textContent.includes('الخصم'));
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
 assert.equal(k1.querySelector('.kingdom-round-score').textContent,'+225 / +125');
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
 assert.equal(h.state().phase,'roundEnd');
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
 assert.ok(area.querySelector(':scope > .last-trick-panel'));
 assert.ok(area.querySelector(':scope > .kingdom-results-panel'));
 assert.equal(area.querySelectorAll('[data-last-trick-card]').length,4);
 assert.match(css,/\.has-kingdom-results>\.kingdom-results-panel\s*\{[^}]*position:absolute;[^}]*top:10px;[^}]*left:/);
 assert.match(css,/\.has-kingdom-results>\.last-trick-panel\s*\{[^}]*right:/);
 assert.match(css,/@media\(max-width:650px\)[\s\S]*?\.has-kingdom-results/);
 assert.deepEqual(h.errors,[]);
});
