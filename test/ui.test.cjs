const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const {harness}=require('./harness.cjs');
test('home renders, catalog is searchable, and pending game cannot masquerade as playable',()=>{const h=harness();assert.match(h.document.querySelector('h1').textContent,/إبراهيم/);assert.equal(h.document.querySelectorAll('.game-card').length,8);h.click('[data-page="library"]');assert.equal(h.document.querySelectorAll('.game-card').length,50);h.click('[data-filter="all"]');assert.equal(h.document.querySelectorAll('.game-card').length,50);h.eval("Catalog.push({id:'future',name:'Future',engine:null,status:'planned',rules:'لم يكتمل'})");h.eval("start('future')");assert.equal(h.document.querySelector('dialog').open,true);assert.match(h.document.querySelector('dialog').textContent,/لم يكتمل/);assert.equal(h.state(),undefined);});
test('all 50 ready games enter a usable UI without runtime errors',()=>{for(const g of require('../src/catalog').filter(g=>g.engine)){const h=harness();h.click('[data-page="library"]');h.click(`[data-launch="${g.id}"]`);assert.equal(h.state().kind,g.engine);assert.ok(h.document.querySelector('.play-surface'),g.id);for(let i=0;i<10&&h.state().turn!==0;i++)h.tick();assert.deepEqual(h.errors,[],g.id);}});
test('tarneeb UI plays a complete match through actual bid, trump, card and next-round controls',()=>{const h=harness();h.click('[data-launch="tarneeb"]');let guard=0;while(h.state().phase!=='over'&&guard++<12000){let s=h.state();if(s.phase==='roundEnd')h.click('[data-action="next-round"]');else if(s.phase==='collect'||s.turn!==0)assert.ok(h.tick());else if(s.phase==='bid')h.click('[data-action="bid-pass"]');else if(s.phase==='trump')h.click('[data-trump="S"]');else if(s.phase==='play')h.click('[data-card]:not([disabled])');}assert.equal(h.state().phase,'over');assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).records.length,1);assert.ok(h.document.querySelector('.result-panel'));});
test('Trix variants handle all kingdom transitions and human contracts without dead ends',()=>{for(const id of ['trix','trix-partner','trix-complex','trix-complex-partner']){const h=harness();h.click('[data-page="library"]');h.click(`[data-launch="${id}"]`);let guard=0;while(h.state().phase!=='over'&&guard++<12000){const s=h.state();if(s.phase==='roundEnd')h.click('[data-action="next-round"]');else if(s.phase==='collect'||s.turn!==0)assert.ok(h.tick());else if(s.phase==='contract')h.click('[data-contract]');else if(s.phase==='double')h.click('[data-action="double"]');else if(h.document.querySelector('[data-card]:not([disabled])'))h.click('[data-card]:not([disabled])');else h.click('[data-action="pass"]');}assert.equal(h.state().phase,'over',id);}});
test('save/reload resumes exact human-turn game and replacing a game requires explicit in-app choice',()=>{const h=harness();h.click('[data-launch="tarneeb"]');const saved=h.state();const resumed=harness(h.storage);resumed.click('[data-action="resume"]');assert.deepEqual(resumed.state(),saved);resumed.click('[data-page="library"]');resumed.click('[data-launch="mines"]');assert.match(resumed.document.querySelector('dialog').textContent,/يستبدل/);assert.equal(resumed.state().kind,'tarneeb');resumed.click('[data-new-game="mines"]');assert.equal(resumed.state().kind,'mines');resumed.click('[data-mine="40"]');assert.equal(resumed.state().started,true);});
test('chess UI supports a human move, bot reply, legal highlights and timed no-undo',()=>{const h=harness();h.eval('Date = class extends Date { static now() { return 1700000000000; } }');h.click('[data-page="library"]');h.click('[data-launch="chess"]');assert.deepEqual(h.state().clock.remaining,[600000,600000]);h.click('[data-square="e2"]');assert.ok(h.document.querySelector('[data-square="e4"]').classList.contains('legal-square'));h.click('[data-square="e4"]');assert.equal(h.state().moves[0],'e4');h.tick();assert.equal(h.state().moves.length,2);assert.equal(h.document.querySelector('[data-action="chess-undo"]'),null,'official timed chess must not allow undo of a bot reply');assert.ok(h.document.querySelector('[data-action="chess-offer-draw"]'));assert.ok(h.document.querySelector('[data-action="chess-resign"]'));});
test('solitaire draw and undo and modal pause are wired to the model',()=>{const h=harness();h.click('[data-page="library"]');h.click('[data-launch="solitaire"]');h.click('[data-action="sol-draw"]');assert.equal(h.state().waste.length,3);h.click('[data-action="sol-undo"]');assert.equal(h.state().waste.length,0);h.click('[data-action="rules"]');assert.equal(h.document.querySelector('dialog').open,true);h.click('[data-action="close-dialog"]');assert.equal(h.document.querySelector('dialog').open,false);});
test('standalone HTML contains executable bundled modules with no remote dependencies',()=>{const html=fs.readFileSync(path.join(__dirname,'../dist/Fattet-L3bet.html'),'utf8');assert.ok(!/\b(?:src|href)="https?:/.test(html));assert.ok(!/<script[^>]+src=/.test(html));const scripts=[...html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)];assert.ok(scripts.length>=7);for(const [,code] of scripts)new vm.Script(code);});
test('Syrian and 400 complete a match using individual bid and card controls',()=>{
 for(const id of ['syrian','400']){const h=harness();h.click('[data-page="library"]');h.click(`[data-launch="${id}"]`);let n=0;
  while(h.state().phase!=='over'&&n++<50000){const s=h.state();if(s.phase==='roundEnd')h.click('[data-action="next-round"]');else if(s.phase==='collect'||s.turn!==0)assert.ok(h.tick());else if(s.phase==='bid')h.click(h.document.querySelector('[data-individual-bid="3"]')?'[data-individual-bid="3"]':'[data-individual-bid]');else h.click('[data-card]:not([disabled])');}
  assert.equal(h.state().phase,'over',id);assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).records.length,1);
 }
});
test('Basra preview, confirm, bot, round transitions and persistence work together',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="basra"]');const before=h.state();h.click('[data-basra-card]');assert.deepEqual(h.state(),before);assert.ok(!h.document.querySelector('[data-action="basra-play"]').disabled);h.click('[data-action="basra-play"]');
 const restored=harness(h.storage);restored.click('[data-action="resume"]');assert.deepEqual(restored.state(),h.state());let n=0;
 while(restored.state().phase!=='over'&&n++<5000){const s=restored.state();if(s.phase==='roundEnd')restored.click('[data-action="next-round"]');else if(s.turn!==0)assert.ok(restored.tick());else{restored.click('[data-basra-card]');restored.click('[data-action="basra-play"]');}}
 assert.equal(restored.state().phase,'over');
});
test('Spider selection, destination, draw, undo and restart recovery use actual UI controls',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="spider"]');const before=h.state();h.click('[data-action="spider-draw"]');assert.equal(h.state().stock.length,40);h.click('[data-action="spider-undo"]');assert.deepEqual(h.state(),before);
 const move=h.eval('Spider.legal(active.state)[0]');if(move){h.click(`[data-spider-column="${move.from}"][data-spider-index="${move.index}"]`);assert.ok(h.document.querySelector('.spider-destination'));h.click(`[data-spider-column="${move.to}"]`);assert.equal(h.state().moves,1);h.click('[data-action="spider-undo"]');assert.deepEqual(h.state(),before);}
 const restored=harness(h.storage);restored.click('[data-action="resume"]');assert.deepEqual(restored.state(),before);
});


test('library search accepts Arabic spelling variants and surrounding spaces',()=>{
  const h=harness();
  h.click('[data-page="library"]');
  h.eval("query='  اُونو  ';render()");
  assert.deepEqual([...h.document.querySelectorAll('.game-card')].map(card=>card.dataset.launch),['oono','oono-plus']);
});

test('navigating and closing a stale tab preserves moves saved by another tab',()=>{
  const first=harness();
  first.click('[data-launch="tarneeb"]');
  first.eval("createGame('tarneeb',{randomDealer:false})");
  const stale=harness(first.storage);
  first.click('[data-bid="7"]');
  const saved=first.storage.get('fattet-l3bet-v1');
  stale.click('[data-page="library"]');
  stale.document.defaultView.dispatchEvent(new stale.document.defaultView.Event('beforeunload'));
  assert.equal(first.storage.get('fattet-l3bet-v1'),saved);
});


test('premium options render and persisted preferences restore card style, scale and theme',()=>{
 const h=harness();h.click('[data-page="settings"]');
 const form=h.document.querySelector('#settings-form');
 assert.ok(form.querySelector('[name="cardStyle"]'));
 assert.ok(form.querySelector('[name="cardStyle"] option[value="luxury"]'));
 assert.ok(form.querySelector('[name="largeCards"]'));
 assert.ok(form.querySelector('[name="theme"] option[value="royal"]'));
 // LinkeDOM does not implement native select/FormData state exactly like browsers.
 // Exercise persisted settings and final UI separately from the browser-only submit.
 h.eval("data.profile={...data.profile,cardStyle:'luxury',largeCards:true,theme:'royal'};save();render()");
 assert.equal(h.document.body.dataset.cardStyle,'luxury');
 assert.equal(h.document.body.dataset.largeCards,'yes');
 assert.equal(h.document.body.dataset.theme,'royal');
 const restored=harness(h.storage);
 assert.equal(restored.document.body.dataset.cardStyle,'luxury');
 assert.equal(restored.document.body.dataset.largeCards,'yes');
 restored.click('[data-launch="tarneeb"]');
 assert.ok(restored.document.querySelector('.felt-table'));
 assert.ok(restored.document.querySelector('.playing-card'));
});

test('playing cards have accessible names, readable labels and tooltip',()=>{
 const h=harness();h.click('[data-launch="tarneeb"]');
 const card=h.document.querySelector('.hand .playing-card');
 assert.ok(card);
 assert.ok(card.getAttribute('aria-label'));
 assert.equal(card.getAttribute('title'),card.getAttribute('aria-label'));
});


test('favorites can be toggled and are persisted without affecting the 50-game catalog',()=>{
 const h=harness();h.click('[data-page="library"]');
 assert.equal(h.document.querySelectorAll('.game-card').length,50);
 h.click('[data-favorite="baloot"]');
 assert.deepEqual(JSON.parse(h.storage.get('fattet-l3bet-v1')).favorites,['baloot']);
 h.click('[data-filter="favorites"]');
 assert.deepEqual([...h.document.querySelectorAll('.game-card')].map(c=>c.dataset.launch),['baloot']);
 const restored=harness(h.storage);restored.click('[data-page="library"]');restored.click('[data-filter="favorites"]');
 assert.equal(restored.document.querySelectorAll('.game-card').length,1);
 restored.click('[data-favorite="baloot"]');
 assert.equal(restored.document.querySelectorAll('.game-card').length,0);
});

test('legal-card hint never changes the game state',()=>{
 const h=harness();h.click('[data-launch="tarneeb"]');
 let n=0;while(h.state().phase!=='play'&&n++<120){const s=h.state();if(s.turn!==0)h.tick();else if(s.phase==='bid')h.click('[data-action="bid-pass"]');else if(s.phase==='trump')h.click('[data-trump="S"]');else if(s.phase==='collect')h.tick();else break;}
 if(h.state().turn===0&&h.state().phase==='play'){
  const before=h.state();h.click('[data-action="hint"]');
  assert.deepEqual(h.state(),before);
  assert.ok(h.document.querySelector('.playing-card.hinted'));
 }
});


test('classic illustrated royal cards are local and accessible; luxury preserves decorative face',()=>{
 const h=harness();
 const classic=h.eval('card({id:"S13",r:13,s:"S"})');
 assert.match(classic,/card-royal/);
 assert.match(classic,/card-classic-court/);
 assert.match(classic,/classic-court-image/);
 assert.match(classic,/assets\/classic-courts\/S13\.svg/);
 assert.match(classic,/aria-label=/);
 h.eval("data.profile.cardStyle='luxury'");
 const luxury=h.eval('card({id:"S13",r:13,s:"S"})');
 assert.match(luxury,/card-royal/);
 assert.match(luxury,/royal-face/);
 assert.doesNotMatch(luxury,/classic-court-image/);
 const ordinary=h.eval('card({id:"S10",r:10,s:"S"})');
 assert.doesNotMatch(ordinary,/royal-face|classic-court-image/);
});


test('phase 3: hand sorting only changes visual order and persists choice, never underlying cards',()=>{
 const h=harness();h.click('[data-launch="tarneeb"]');
 const before=h.state();assert.ok(h.document.querySelector('[data-action="sort-hand"]'));
 h.click('[data-action="sort-hand"]');
 assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).profile.handOrder,'rank');
 assert.deepEqual(h.state(),before);
 assert.equal(h.document.querySelectorAll('.hand [data-card]').length,before.hands[0].length);
 const restored=harness(h.storage);restored.click('[data-action="resume"]');
 assert.match(restored.document.querySelector('[data-action="sort-hand"]').textContent,/حسب الرقم/);
});

test('phase 3: match UI exposes a readable turn status and stays local',()=>{
 const h=harness();h.click('[data-launch="tarneeb"]');
 const status=h.document.querySelector('.session-status');
 assert.ok(status);assert.match(status.textContent,/دورك|دور /);
 assert.match(status.textContent,/محليًا/);
});


test('minesweeper optional Jawaker rules practice is accessible without changing classic default',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="mines"]');
 assert.equal(h.state().variant,'classic');assert.equal(h.document.querySelectorAll('[data-mine]').length,81);
 h.click('[data-action="mines-mode"]');assert.equal(h.state().variant,'jawaker-competitive');
 assert.equal(h.state().bombs,40);assert.equal(h.state().lives,3);
 assert.equal(h.document.querySelectorAll('[data-mine]').length,250);
 assert.match(h.document.querySelector('.mine-practice-note').textContent,/تدريب فردي/);
 h.click('[data-action="mines-mode"]');assert.equal(h.state().variant,'classic');
 assert.equal(h.document.querySelectorAll('[data-mine]').length,81);
 assert.deepEqual(h.errors,[]);
});


test('Snakes optional action practice opens safely and restores classic board',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="snakes"]');
 assert.equal(h.state().variant,'classic');
 h.click('[data-action="snakes-mode"]');assert.equal(h.state().variant,'jawaker-practice');
 assert.ok(h.document.querySelector('.snake-practice-disclaimer'));
 assert.equal(h.document.querySelectorAll('.snake-cell').length,100);
 h.click('[data-action="snakes-players"]');assert.equal(h.state().positions.length,2);
 h.click('[data-action="snakes-players"]');assert.equal(h.state().positions.length,4);
 h.click('[data-action="snakes-mode"]');assert.equal(h.state().variant,'classic');
 assert.equal(h.document.querySelectorAll('.snake-cell').length,100);assert.deepEqual(h.errors,[]);
});
