'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

function openTimedMines(h){
 h.click('[data-page="library"]');
 h.click('[data-launch="mines"]');
 assert.equal(h.state().variant,'classic');
 assert.equal(h.document.querySelector('.mine-timer'),null);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 h.click('[data-action="mines-timed"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-new-mines-mode="timed"]');
 assert.equal(h.state().variant,'jawaker-timed-practice');
}

test('Mines UI: confirm 5-minute practice, safe opening, persistence and restart mode',()=>{
 const h=harness();
 openTimedMines(h);
 assert.match(h.document.querySelector('.mine-timer').textContent,/05:00/);
 assert.match(h.document.querySelector('.mine-practice-note').textContent,/تدريب فردي محلي/);
 assert.equal(h.document.querySelectorAll('[data-mine]').length,250);
 h.click('[data-mine="0"]');
 const original=h.state();
 assert.equal(original.started,true);
 assert.equal(original.cells.filter(c=>c.mine).length,40);
 assert.equal(original.lives,3);
 assert.equal(original.deadlineAt>0,true);
 const restored=harness(h.storage);
 restored.click('[data-action="resume"]');
 assert.deepEqual(restored.state(),original);
 assert.match(restored.document.querySelector('.mine-timer').textContent,/05:00/);
 restored.click('[data-action="restart"]');
 restored.click('[data-new-game="mines"]');
 assert.equal(restored.state().variant,'jawaker-timed-practice');
 assert.equal(restored.state().timeRemaining,300);
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restored.errors,[]);
});

test('Mines UI: cancel timed switch and early finish preserve state until confirmation',()=>{
 const h=harness();
 openTimedMines(h);
 const before=h.state();
 h.click('[data-action="mines-timed"]');
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before);
 h.click('[data-action="mines-finish"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before);
 h.click('[data-action="mines-finish"]');
 h.click('[data-action="mines-confirm-finish"]');
 const done=h.state();
 assert.equal(done.phase,'over');
 assert.equal(done.finishedEarly,true);
 assert.equal(done.timedOut,false);
 assert.equal(done.totalScore,done.score+done.timeBonus);
 assert.match(h.document.querySelector('.mine-time-status').textContent,/النتيجة/);
 assert.equal(h.document.querySelector('[data-mine="0"]').disabled,true);
 assert.deepEqual(h.errors,[]);
});

test('Mines UI: timed practice expires after restore and blocks late moves',()=>{
 const h=harness();
 openTimedMines(h);
 h.eval('active.state.deadlineAt=Date.now()-1000;save();render();');
 assert.equal(h.tick(),true);
 const s=h.state();
 assert.equal(s.phase,'over');
 assert.equal(s.timedOut,true);
 assert.equal(s.timeRemaining,0);
 assert.equal(s.timeBonus,0);
 assert.equal(s.totalScore,s.score);
 assert.match(h.document.querySelector('.mine-timer').textContent,/00:00/);
 assert.equal(h.document.querySelector('[data-mine="0"]').disabled,true);
 assert.deepEqual(h.errors,[]);
});

test('Mines UI: untimed practice and classic remain accessible after timed mode',()=>{
 const h=harness();
 openTimedMines(h);
 h.click('[data-action="mines-timed"]');
 h.click('[data-new-mines-mode="practice"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.equal(h.document.querySelector('.mine-timer'),null);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.state().variant,'classic');
 assert.equal(h.document.querySelectorAll('[data-mine]').length,81);
 assert.deepEqual(h.errors,[]);
});

test('Mines UI: solo timed scoreboard and result panel show the actual final earned points',()=>{
 const h=harness();
 openTimedMines(h);
 assert.equal(Number(h.document.querySelector('.scoreboard .score-team b').textContent),0);
 h.click('[data-mine="0"]');
 const live=h.state();
 assert.ok(live.score>=10);
 assert.equal(Number(h.document.querySelector('.scoreboard .score-team b').textContent),live.score);
 h.click('[data-action="mines-finish"]');
 h.click('[data-action="mines-confirm-finish"]');
 const done=h.state();
 assert.equal(done.phase,'over');
 assert.equal(done.totalScore,done.score+done.timeBonus);
 const shown=Number(h.document.querySelector('.result-panel .score-team b').textContent);
 assert.equal(shown,done.totalScore,'the result panel must show points including remaining time');
 assert.equal(Number(h.document.querySelector('.scoreboard .score-team b').textContent),done.totalScore);
 assert.match(h.document.querySelector('.result-panel .score-team').textContent,/نقاطك النهائية/);
 assert.deepEqual(h.errors,[]);
});
test('Mines UI: untimed 40-mine practice shows points while classic remains the 10-mine mode',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="mines"]');
 assert.match(h.document.querySelector('.scoreboard').textContent,/10 ألغام/);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.equal(Number(h.document.querySelector('.scoreboard .score-team b').textContent),0);
 h.click('[data-mine="0"]');
 assert.equal(Number(h.document.querySelector('.scoreboard .score-team b').textContent),h.state().score);
 assert.deepEqual(h.errors,[]);
});
