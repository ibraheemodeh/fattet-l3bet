'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Tarneeb HTML bids show literal 7-16 with matching engine trick counts',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="tarneeb"]');
 // Keep a deterministic dealer for this human-first interaction scenario.
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const controls=[...h.document.querySelectorAll('.tarneeb-bid-options [data-bid]')];
 assert.equal(controls.length,7);
 assert.deepEqual(controls.map(b=>b.getAttribute('data-bid')),['7','8','9','10','11','12','13']);
 assert.deepEqual(controls.map(b=>b.querySelector('strong').textContent),['7','8','9','10','11','12','13']);
 assert.deepEqual(controls.map(b=>b.querySelector('small').textContent),[7,8,9,10,11,12,13].map(n=>n===13?'كبّوت':'لمّات'));
 assert.match(controls.at(-1).getAttribute('aria-label'),/كبّوت/);
 h.click('[data-action="rules"]');
 assert.match(h.document.querySelector('dialog').textContent,/اختر عدد اللمات مباشرة من ٧ إلى ١٣/);
 h.click('[data-action="close-dialog"]');
 h.click('[data-bid="13"]');
 assert.equal(h.state().bid,13);assert.equal(h.state().bidder,0);
 assert.equal(h.state().phase,'trump');
 h.click('[data-trump="H"]');
 assert.equal(h.state().trump,'H');assert.equal(h.state().phase,'play');
 const toolbar=h.document.querySelector('.round-label').textContent;
 assert.match(toolbar,/الجولة\s*1/);
 assert.match(toolbar,/الطرنيب/);
 assert.match(h.document.querySelector('[data-tarneeb-hud="bid"]').textContent,/طلب 13 لمات/);
 assert.match(h.document.querySelector('[data-tarneeb-hud="tricks"]').textContent,/0\s*:\s*0/);
 assert.deepEqual(h.errors,[]);
});

test('Tarneeb HTML: passing does not submit a bid and gives the turn to next player',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="tarneeb"]');
 // Keep a deterministic dealer for this human-first interaction scenario.
 h.eval("createGame('tarneeb',{randomDealer:false})");
 h.click('[data-action="bid-pass"]');
 const s=h.state();
 assert.deepEqual(s.passed,[0]);assert.equal(s.bidder,null);
 assert.equal(s.turn,1);assert.equal(s.phase,'bid');
 assert.deepEqual(h.errors,[]);
});

// This executes the player's choices through actual DOM buttons, and the bot through
// the harness scheduler. No simulated mouse driver or live remote service is involved.
test('Tarneeb HTML: complete human-vs-bots match with final independent round scoring and save/reload',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="tarneeb"]');
 // Keep a deterministic dealer for this human-first interaction scenario.
 h.eval("createGame('tarneeb',{randomDealer:false})");
 let actions=0;
 while(h.state().phase!=='over'&&actions++<6000){
  const s=h.state();
  if(s.phase==='roundEnd'){h.click('[data-action="next-round"]');continue;}
  if(s.phase==='collect'||s.turn!==0){
   assert.ok(h.tick(),'expected bot/collect timer in '+s.phase+' turn '+s.turn);continue;
  }
  if(s.phase==='bid'){
   const choice=h.document.querySelector('.tarneeb-bid-options button:not([disabled])');
   if(choice)h.click('[data-bid="'+choice.getAttribute('data-bid')+'"]');
   else h.click('[data-action="bid-pass"]');
  }else if(s.phase==='trump'){
   h.click('[data-trump="S"]');
  }else if(s.phase==='play'){
   const first=h.document.querySelector('[data-card]:not([disabled])');
   assert.ok(first,'no playable hand card');
   h.click('[data-card="'+first.getAttribute('data-card')+'"]');
  }else throw Error('Unexpected Tarneeb phase '+s.phase);
  if(actions%69===0){
   const restored=harness(h.storage);
   assert.deepEqual(restored.state(),h.state(),'Tarneeb save/reload differs');
  }
 }
 const s=h.state();
 assert.equal(s.phase,'over','match should finish within 6000 browser actions');
 assert.ok(s.history.length>0);
 for(const row of s.history){
  const team=row.bidder%2,other=1-team,delta=[0,0],taken=row.tricks[team];
  assert.equal(row.tricks[0]+row.tricks[1],13);
  const sweepPoints=t=>row.tricks[t]!==13?row.tricks[t]:
   (Array.isArray(row.personalTricks)&&
    row.personalTricks.some((count,p)=>p%2===t&&count===13)?26:16);
  assert.equal(row.scoringRule,'individual-13-v4','new rounds use Jawaker -16 failed Kaboot penalty');
  if(taken>=row.bid)delta[team]=sweepPoints(team);
  else{delta[team]=row.bid===13?-16:-row.bid;delta[other]=sweepPoints(other);}
  assert.deepEqual(row.delta,delta,'score mismatch round '+row.round);
 }
 const resultPanel=h.document.querySelector('.result-panel');
 assert.ok(resultPanel);
 assert.match(resultPanel.textContent,/آخر جولة:/);
 assert.match(resultPanel.textContent,/جمع فريقه/);
 assert.deepEqual(h.errors,[]);
});

test('Tarneeb HTML table layout: four seats, hand, active player, score and central bidding',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="tarneeb"]');
 // Keep a deterministic dealer for this human-first interaction scenario.
 h.eval("createGame('tarneeb',{randomDealer:false})");
 assert.equal(h.document.querySelectorAll('.felt-table .player').length,4);
 assert.equal(h.document.querySelectorAll('.hand [data-card]').length,13);
 assert.equal(h.document.querySelectorAll('.scoreboard .score-team').length,2);
 assert.equal(h.document.querySelectorAll('.tarneeb-bid-options [data-bid]').length,7);
 assert.ok(h.document.querySelector('.player-0.current'));
 h.click('[data-bid="13"]');h.click('[data-trump="S"]');
 assert.match(h.document.querySelector('[data-tarneeb-hud="tricks"]').textContent,/0\s*:\s*0/);
 const card=h.document.querySelector('[data-card]:not([disabled])');
 assert.ok(card);
 h.click('[data-card="'+card.getAttribute('data-card')+'"]');
 assert.equal(h.document.querySelectorAll('.trick-pos').length,1);
 assert.deepEqual(h.errors,[]);
});


test('Tarneeb GUI: round HUD updates from bidding to trump to playable cards',()=>{
 const h=harness();
 h.click('[data-launch="tarneeb"]');
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const value=key=>{
  const field=h.document.querySelector('[data-tarneeb-hud="'+key+'"]');
  assert.ok(field,'missing Tarneeb HUD field: '+key);
  return field.textContent;
 };
 assert.equal(h.document.querySelectorAll('.tarneeb-round-hud [data-tarneeb-hud]').length,5);
 assert.match(value('round'),/الجولة\s*1/);
 assert.match(value('phase'),/المزايدة/);
 assert.match(value('bid'),/لم يُحدّد/);
 assert.match(value('trump'),/لم يُحدّد/);
 assert.match(value('tricks'),/0\s*:\s*0/);
 h.click('[data-bid="13"]');
 assert.equal(h.state().phase,'trump');
 assert.match(value('phase'),/اختيار الطرنيب/);
 assert.match(value('bid'),/طلب 13 لمات/);
 h.click('[data-trump="S"]');
 assert.equal(h.state().phase,'play');
 assert.match(value('phase'),/لعب الأوراق/);
 assert.match(value('trump'),/♠/);
 assert.match(value('tricks'),/0\s*:\s*0/);
 const card=h.document.querySelector('.hand [data-card]:not([disabled])');
 assert.ok(card,'expected a selectable card in human hand');
 h.click('[data-card="'+card.getAttribute('data-card')+'"]');
 assert.equal(h.document.querySelectorAll('.trick-pos').length,1);
 assert.equal(h.document.querySelectorAll('.tarneeb-round-hud').length,1);
 let steps=0;
 while(h.state().phase!=='collect'&&steps++<16){
  const s=h.state();
  if(s.turn===0){
   const next=h.document.querySelector('.hand [data-card]:not([disabled])');
   assert.ok(next,'human must have a legal card before trick collection');
   h.click('[data-card="'+next.getAttribute('data-card')+'"]');
  }else assert.ok(h.tick(),'computer failed to play in current trick');
 }
 assert.equal(h.state().phase,'collect','four-card trick was not completed');
 assert.equal(h.state().tricks[0]+h.state().tricks[1],1,'exactly one trick must be counted');
 assert.match(value('tricks'),new RegExp(h.state().tricks[0]+'\\s*:\\s*'+h.state().tricks[1]));
 assert.ok(h.tick(),'scheduled collection did not run');
 assert.equal(h.state().phase,'play');
 assert.match(value('phase'),/لعب الأوراق/);
 assert.deepEqual(h.errors,[]);
});

test('Tarneeb HTML: Jawaker failed kaboot shows -16 and survives a fresh-page reload',()=>{
 const h=harness();
 h.click('[data-launch="tarneeb"]');
 // Fix the deal at its creation, then use only real bidding/trump/card
 // controls and scheduled bots to test the displayed result.
 h.eval("active.state=Tarneeb.create({dealer:3,target:61,rand:()=>0.42});save();render()");
 assert.equal(h.state().turn,0);
 h.click('[data-bid="13"]');
 assert.equal(h.state().phase,'trump');
 h.click('[data-trump="S"]');
 let actions=0;
 while(h.state().phase!=='roundEnd'&&actions++<150){
  const s=h.state();
  if(s.phase==='play'&&s.turn===0){
   const available=h.document.querySelector('.hand [data-card]:not([disabled])');
   assert.ok(available,'human must be offered a legal card');
   h.click('[data-card="'+available.getAttribute('data-card')+'"]');
  }else{
   assert.ok(h.tick(),'Tarneeb must schedule bot/collection at phase '+s.phase);
  }
 }
 const s=h.state();
 assert.equal(s.phase,'roundEnd','a full 13-trick deal must finish');
 assert.equal(s.history.length,1);
 assert.equal(s.history[0].bid,13);
 assert.ok(s.tricks[0]<13,'the deterministic human match must fail kaboot');
 assert.equal(s.scores[0],-16);
 assert.equal(s.history[0].delta[0],-16);
 assert.equal(s.history[0].scoringRule,'individual-13-v4');
 assert.match(h.document.querySelector('.result-panel').textContent,/آخر جولة:[\s\S]*طلب 13 لمات[\s\S]*-16/);
 assert.match(h.document.querySelector('.scoreboard').textContent,/-16/);
 const restored=harness(h.storage);
 assert.deepEqual(restored.state(),s,'fresh-page reload must preserve the round and penalty');
 restored.click('[data-launch="tarneeb"]');
 assert.match(restored.document.querySelector('.result-panel').textContent,/-16/);
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restored.errors,[]);
});
