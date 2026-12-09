'use strict';
/*
 * Game50: genuine human-style DOM clicks (not direct engine calls) through the
 * full classic and five-minute practice Minesweeper games. Hidden mine layout
 * is inspected by the TEST oracle to choose legal safe clicks, never by the
 * shipped UI or bot. This is local play and persistence QA, not online parity.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
const KEY='fattet-l3bet-v1';
const snapshot=storage=>JSON.parse(storage.get(KEY));
const cases=[
 {title:'classic 9x9',options:{},size:81,bombs:10},
 {title:'five-minute Jawaker practice 10x25',options:{variant:'jawaker-timed-practice'},size:250,bombs:40}
];

for(const c of cases)test('Game50 full human DOM victory + save/reload + exactly one match record: '+c.title,
 {timeout:90000},()=>{
 const storage=new Map(),first=harness(storage);
 first.eval('createGame("mines",'+JSON.stringify(c.options)+')');
 assert.deepEqual(first.errors,[],'creating game failed');
 assert.equal(first.state().cells.length,c.size);
 assert.equal(first.state().bombs,c.bombs);
 assert.equal(first.state().phase,'play');
 first.click('[data-mine="0"]');
 const started=first.state();
 assert.equal(started.started,true);
 assert.equal(started.cells.filter(cell=>cell.mine).length,c.bombs);
 assert.equal(started.cells[0].mine,false,'first click must be safe');
 assert.ok(started.cells.filter(cell=>cell.open&&!cell.mine).length>0);
 const flagIndex=started.cells.findIndex(cell=>cell.mine&&!cell.open);
 assert.ok(flagIndex>=0);
 first.click('[data-action="flag-mode"]');
 first.click('[data-mine="'+flagIndex+'"]');
 assert.equal(first.state().cells[flagIndex].flag,true,'real UI flag must be saved');
 const before=first.state(),persisted=snapshot(storage).active;
 const second=harness(storage);
 assert.deepEqual(second.errors,[],'cold reload broke mines');
 assert.ok(second.document.querySelector('[data-action="resume"]'));
 second.click('[data-action="resume"]');
 assert.deepEqual(second.state(),before,'cold reload lost mine flags');
 assert.deepEqual(snapshot(storage).active,persisted,'resume unexpectedly changed game state');
 assert.ok(second.document.querySelector('.game-toolbar'));
 let moves=0;
 while(second.state().phase==='play'){
  const s=second.state();
  const index=s.cells.findIndex(cell=>!cell.mine&&!cell.open&&!cell.flag);
  assert.ok(index>=0,'game did not end after opening all safe cells');
  second.click('[data-mine="'+index+'"]');
  moves++;
  assert.ok(moves<=c.size,'illegal nonterminating loop');
 }
 const won=second.state();
 assert.equal(won.phase,'over');
 assert.deepEqual(won.winners,[0],'all safe squares should cause a player win');
 assert.equal(won.cells.filter(cell=>cell.mine).length,c.bombs,'bomb count changed');
 assert.equal(won.cells.filter(cell=>!cell.mine&&!cell.open).length,0,
  'game ended before all safe cells were open');
 assert.equal(won.cells[flagIndex].flag,true,'flag disappeared');
 assert.equal(won.cells.filter(cell=>cell.open&&cell.mine).length,0,
  'safe moves triggered a false explosion');
 if(c.options.variant==='jawaker-timed-practice'){
  assert.equal(won.opened,c.size-c.bombs);
  assert.equal(won.score,10*(c.size-c.bombs));
  assert.equal(won.totalScore,won.score+won.timeBonus);
  assert.ok(won.timeBonus>=0&&won.timeBonus<=300);
 }
 assert.deepEqual(second.errors,[],'last human move crashed');
 assert.equal(snapshot(storage).records.length,1,'victory recorded more or less than once');
 assert.equal(snapshot(storage).records[0].won,true);
 assert.equal(snapshot(storage).records[0].draw,false);
 second.eval('render();render();save()');
 assert.equal(snapshot(storage).records.length,1,'re-render duplicated the victory');
 const final=harness(storage);
 assert.deepEqual(final.errors,[],'new launch after game finished crashed');
 assert.equal(final.document.querySelector('[data-action="resume"]'),null,
  'completed game should not show resume banner');
 final.click('[data-page="records"]');
 assert.equal(final.document.querySelectorAll('.record').length,1);
 assert.match(final.document.querySelector('.record .result').textContent,/فوز/);
 assert.deepEqual(snapshot(storage).active.state,won,'finished game changed on records page');
 assert.deepEqual(final.errors,[]);
});

/* A deliberate loss is made by clicking actual mine buttons after the first
 * safe opening. The test oracle, not the player application, reads the mines. */
for(const mode of [
 {title:'classic single explosion',options:{},hits:1},
 {title:'untimed 40-mine practice three lives',options:{variant:'jawaker-competitive'},hits:3},
 {title:'timed 40-mine practice three lives',options:{variant:'jawaker-timed-practice'},hits:3}
])test('Game50 full human DOM loss + accurate lives, points and unique record: '+mode.title,
 {timeout:60000},()=>{
 const storage=new Map(),h=harness(storage);
 h.eval('createGame("mines",'+JSON.stringify(mode.options)+')');
 h.click('[data-mine="0"]');
 const started=h.state();
 assert.equal(started.started,true);
 const mines=started.cells.flatMap((c,i)=>c.mine&&!c.open?[i]:[]).slice(0,mode.hits);
 assert.equal(mines.length,mode.hits,'must have enough covered mines for a loss fixture');
 const originalSafe=started.cells.filter(c=>c.open&&!c.mine).length;
 for(let i=0;i<mode.hits;i++){
  const index=mines[i];
  assert.ok(!h.document.querySelector('[data-mine="'+index+'"]').disabled);
  h.click('[data-mine="'+index+'"]');
  const s=h.state();
  assert.equal(s.cells[index].open,true,'clicked mine must open');
  assert.equal(s.cells.filter(c=>c.open&&c.mine).length,i+1);
  if(i<mode.hits-1){
   assert.equal(s.phase,'play','match ended before final remaining life');
   assert.equal(s.lives,3-(i+1));
  }
 }
 const lost=h.state();
 assert.equal(lost.phase,'over','last mine must end match');
 assert.deepEqual(lost.winners,[],'losing does not produce winners');
 assert.equal(lost.cells.filter(c=>c.open&&!c.mine).length,originalSafe,
  'mine clicks must not open additional safe squares');
 assert.equal(lost.cells.filter(c=>c.open&&c.mine).length,mode.hits);
 if(mode.hits===3){
  assert.equal(lost.lives,0);
  assert.equal(lost.hits,3);
  assert.equal(lost.opened,originalSafe);
  assert.equal(lost.score,10*originalSafe-300,'three explosions should subtract 300');
  if(mode.options.variant==='jawaker-timed-practice'){
   assert.equal(lost.totalScore,lost.score+lost.timeBonus);
   assert.equal(lost.timeBonus,lost.timeRemaining);
  }
 }
 assert.equal(snapshot(storage).records.length,1,'loss should be recorded only once');
 assert.equal(snapshot(storage).records[0].won,false);
 assert.equal(snapshot(storage).records[0].draw,false);
 assert.match(h.document.querySelector('.result-panel h2').textContent,/خلصت المباراة/);
 assert.equal(h.document.querySelector('[data-mine="'+mines.at(-1)+'"]').disabled,true,
  'all cells must be disabled after defeat');
 h.eval('render();render();save()');
 assert.equal(snapshot(storage).records.length,1,'render must never duplicate the loss');
 const cold=harness(storage);
 assert.deepEqual(cold.errors,[],'reopen after a loss failed');
 assert.equal(cold.document.querySelector('[data-action="resume"]'),null,
  'finished loss must not be offered as active game');
 cold.click('[data-page="records"]');
 assert.equal(cold.document.querySelectorAll('.record').length,1);
 assert.match(cold.document.querySelector('.record .result').textContent,/خسارة/);
 assert.deepEqual(snapshot(storage).active.state,lost,'reloading lost the last terminal state');
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(cold.errors,[]);
});

test('Game50 fresh match always resets flag mode after restart or switching rule mode',()=>{
 const h=harness();
 h.eval('createGame("mines")');
 assert.equal(h.eval('flagMode'),false);
 h.click('[data-action="flag-mode"]');
 assert.equal(h.eval('flagMode'),true);
 h.click('[data-mine="0"]');
 assert.equal(h.state().cells[0].flag,true);
 assert.equal(h.state().started,false,'flagging should not start the mine game');
 h.click('[data-action="restart"]');
 h.click('[data-new-game="mines"]');
 assert.equal(h.eval('flagMode'),false,'restart must not inherit flag mode');
 assert.match(h.document.querySelector('[data-action="flag-mode"]').textContent,/وضع الكشف/);
 h.click('[data-mine="0"]');
 assert.equal(h.state().started,true,'first click after restart must open a square');
 assert.equal(h.state().cells[0].open,true);
 assert.equal(h.state().cells[0].flag,false);
 h.click('[data-action="flag-mode"]');
 assert.equal(h.eval('flagMode'),true);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.document.querySelector('dialog').open,true,'active board now requires confirmation');
 h.click('[data-action="mines-confirm-mode"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.equal(h.eval('flagMode'),false,'switching to untimed practice must reset flagging');
 h.click('[data-action="flag-mode"]');
 assert.equal(h.eval('flagMode'),true);
 h.click('[data-action="mines-timed"]');
 h.click('[data-new-mines-mode="timed"]');
 assert.equal(h.state().variant,'jawaker-timed-practice');
 assert.equal(h.eval('flagMode'),false,'switching to timed mode must reset flagging');
 h.click('[data-mine="0"]');
 assert.equal(h.state().started,true);
 assert.equal(h.state().cells[0].open,true);
 assert.equal(h.state().cells[0].flag,false);
 assert.deepEqual(h.errors,[]);
});

test('Game50 mode switch must start a distinct recordable match after a real win',()=>{
 const storage=new Map(),h=harness(storage);
 h.eval('createGame("mines")');
 h.click('[data-mine="0"]');
 let clicks=0;
 while(h.state().phase==='play'){
  const s=h.state();
  const i=s.cells.findIndex(c=>!c.mine&&!c.open&&!c.flag);
  assert.ok(i>=0,'winner oracle must have a safe cell');
  h.click('[data-mine="'+i+'"]');
  assert.ok(++clicks<=81,'first match must finish');
 }
 const previous=h.state(),key=h.eval('active.key');
 assert.deepEqual(previous.winners,[0]);
 assert.equal(snapshot(storage).records.length,1);
 assert.equal(h.eval('active.recorded'),true);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.document.querySelector('dialog').open,true,'completed match must request confirmation');
 assert.deepEqual(h.state(),previous,'confirmation should not erase a finished match');
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),previous,'cancel erased finished match');
 assert.equal(h.eval('active.key'),key);
 h.click('[data-action="mines-mode"]');
 h.click('[data-action="mines-confirm-mode"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.notEqual(h.eval('active.key'),key,'new mode requires new match identity');
 assert.equal(h.eval('active.recorded'),false,'new match must allow a second recorded result');
 assert.equal(snapshot(storage).records.length,1,'previous victory record must be kept');
 h.click('[data-mine="0"]');
 const positions=h.state().cells.flatMap((c,i)=>c.mine&&!c.open?[i]:[]).slice(0,3);
 assert.equal(positions.length,3);
 for(const i of positions)h.click('[data-mine="'+i+'"]');
 assert.equal(h.state().phase,'over');
 assert.equal(h.state().lives,0);
 const records=snapshot(storage).records;
 assert.equal(records.length,2,'second finished game must have its own record');
 assert.deepEqual(records.map(r=>r.won),[true,false]);
 assert.equal(new Set(records.map(r=>r.key)).size,2,'match keys were reused');
 const cold=harness(storage);
 cold.click('[data-page="records"]');
 assert.equal(cold.document.querySelectorAll('.record').length,2);
 assert.deepEqual(cold.errors,[]);
 assert.deepEqual(h.errors,[]);
});
test('Game50 switching from flagged or started match asks before destroying progress',()=>{
 const storage=new Map(),h=harness(storage);
 h.eval('createGame("mines")');
 const initialKey=h.eval('active.key');
 h.click('[data-action="flag-mode"]');
 h.click('[data-mine="0"]');
 assert.equal(h.state().started,false);
 assert.equal(h.state().cells[0].flag,true);
 const flagged=h.state(),saved=storage.get(KEY);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 assert.deepEqual(h.state(),flagged);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),flagged);
 // A confirmation dialog pauses the owner's 30s clock and persists its remaining
 // time. This is a legitimate clock-only write, not a rewritten Mines board.
 const persistedBefore=JSON.parse(saved),persistedAfter=snapshot(storage);
 assert.deepEqual(persistedAfter.active.state,persistedBefore.active.state,'cancel rewrote the stored board');
 assert.equal(persistedAfter.active.key,persistedBefore.active.key,'cancel changed match identity');
 assert.deepEqual(persistedAfter.records,persistedBefore.records,'cancel changed match records');
 assert.deepEqual(persistedAfter.profile,persistedBefore.profile,'cancel changed saved preferences');
 assert.equal(persistedAfter.active.turnClock?.durationMs,30000,'cancel damaged the approved 30s clock');
 assert.ok(persistedAfter.active.turnClock.remainingMs<=persistedBefore.active.turnClock.remainingMs,'cancel reset the countdown');
 assert.ok(persistedAfter.active.turnClock.remainingMs>=0,'cancel saved a negative countdown');
 assert.equal(h.eval('active.key'),initialKey);
 h.click('[data-action="flag-mode"]');
 h.click('[data-mine="1"]');
 assert.equal(h.state().started,true);
 const played=h.state(),beforeKey=h.eval('active.key');
 h.click('[data-action="mines-mode"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),played,'cancel lost a real opened cell');
 assert.equal(h.eval('active.key'),beforeKey);
 const reloaded=harness(storage);
 reloaded.click('[data-action="resume"]');
 assert.deepEqual(reloaded.state(),played,'reloaded board lost progress after cancelled switch');
 h.click('[data-action="mines-mode"]');
 h.click('[data-action="mines-confirm-mode"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.equal(h.state().started,false);
 assert.equal(h.state().cells.length,250);
 assert.equal(h.eval('flagMode'),false,'new game starts in reveal mode');
 assert.notEqual(h.eval('active.key'),beforeKey);
 assert.deepEqual(h.errors,[]);
});
test('Game50 switching a pristine board uses a fresh session without a destructive prompt',()=>{
 const h=harness();
 h.eval('createGame("mines")');
 const initialKey=h.eval('active.key');
 h.click('[data-action="mines-mode"]');
 assert.equal(h.document.querySelector('dialog').open,false);
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.notEqual(h.eval('active.key'),initialKey);
 assert.equal(h.eval('active.recorded'),false);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.document.querySelector('dialog').open,false);
 assert.equal(h.state().variant,'classic');
 assert.deepEqual(h.errors,[]);
});
