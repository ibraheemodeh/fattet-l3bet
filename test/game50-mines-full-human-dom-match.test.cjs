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
