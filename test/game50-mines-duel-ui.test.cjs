'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
function startDuel(h){
 h.click('[data-page="library"]');
 h.click('[data-launch="mines"]');
 assert.equal(h.state().variant,'classic');
 h.click('[data-action="mines-duel"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-action="mines-confirm-duel"]');
 const s=h.state();
 assert.equal(s.variant,'jawaker-duel-local');
 assert.equal(s.boards.length,2);
 assert.equal(s.timeRemaining,300);
 assert.equal(h.document.querySelectorAll('[data-mine]').length,250);
 assert.match(h.document.querySelector('.mine-practice-note').textContent,/ليست لعبًا شبكيًا/);
 return s;
}
test('Game50 duel UI: optional mode, independent mine map, flags, persistence and replay',()=>{
 const storage=new Map(),h=harness(storage),s=startDuel(h);
 assert.ok(s.sharedOpening.length>=9);
 assert.equal(s.boards[0].cells.filter(c=>c.mine).length,40);
 assert.deepEqual(s.boards[0].cells.map(c=>c.mine),s.boards[1].cells.map(c=>c.mine));
 const flagAt=s.boards[0].cells.findIndex(c=>!c.open);
 h.click('[data-action="flag-mode"]');
 h.click('[data-mine="'+flagAt+'"]');
 assert.equal(h.state().boards[0].cells[flagAt].flag,true);
 assert.equal(h.state().boards[1].cells[flagAt].flag,false);
 const restore=harness(storage);
 restore.click('[data-action="resume"]');
 assert.equal(restore.state().variant,'jawaker-duel-local');
 assert.equal(restore.state().boards[0].cells[flagAt].flag,true);
 restore.click('[data-action="restart"]');
 restore.click('[data-new-game="mines"]');
 assert.equal(restore.state().variant,'jawaker-duel-local');
 assert.equal(restore.state().timeRemaining,300);
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restore.errors,[]);
});
test('Game50 duel UI: closing dialog is non-destructive and timed expiry records score once',()=>{
 const h=harness();const s=startDuel(h);
 h.click('[data-action="mines-duel-exit"]');
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),s);
 h.eval('active.state.deadlineAt=Date.now()-1100;save();render();');
 assert.equal(h.tick(),true);
 const finished=h.state();
 assert.equal(finished.phase,'over');
 assert.equal(finished.timeRemaining,0);
 assert.equal(finished.draw,true);
 assert.deepEqual(finished.winners,[]);
 assert.equal(h.document.querySelectorAll('[data-mine]:not([disabled])').length,0);
 assert.equal(h.document.querySelectorAll('.result-panel').length,1);
 assert.equal(h.document.querySelectorAll('.mine-timer').length,1);
 assert.deepEqual(h.errors,[]);
});
test('Game50 duel UI: player can exit to old solo mode without corrupting solo engine',()=>{
 const h=harness();startDuel(h);
 h.click('[data-action="mines-duel-exit"]');
 h.click('[data-new-mines-mode="timed"]');
 const s=h.state();
 assert.equal(s.variant,'jawaker-timed-practice');
 assert.equal(s.boards,undefined);
 assert.equal(s.width,10);
 h.click('[data-mine="0"]');
 assert.equal(h.state().started,true);
 assert.equal(h.state().cells.filter(c=>c.mine).length,40);
 assert.deepEqual(h.errors,[]);
});

test('Game50 duel UI: frozen human result is explained while the computer continues',()=>{
 const h=harness();startDuel(h);
 h.eval(`const s=active.state;s.boards[0].done=true;s.boards[0].reason='lives';s.boards[0].score=5;s.boards[0].bonus=0;s.boards[0].totalScore=5;s.scores=[5,0];save();render();`);
 assert.match(h.document.querySelector('.mine-time-status').textContent,/انتهيت؛ نتيجتك محفوظة والكمبيوتر يكمل/);
 assert.equal(h.document.querySelectorAll('[data-mine]:not([disabled])').length,0);
 assert.deepEqual(h.errors,[]);
});

test('Game50 duel UI: concealed mine cells never expose data-n before reveal',()=>{
 const h=harness();startDuel(h);
 const hidden=[...h.document.querySelectorAll('.mine-grid .mine-cell:not(.opened)')];
 const open=[...h.document.querySelectorAll('.mine-grid .mine-cell.opened')];
 assert.ok(hidden.length>0&&open.length>0);
 for(const el of hidden)assert.equal(el.hasAttribute('data-n'),false,'hidden numbers must not leak into DOM');
 for(const el of open)assert.ok(el.hasAttribute('data-n'),'opened numbers remain accessible');
 const s=h.state(),i=s.boards[0].cells.findIndex(c=>!c.open&&!c.mine&&!c.flag);
 assert.ok(i>=0);
 h.click('[data-mine="'+i+'"]');
 assert.equal(h.state().boards[0].cells[i].open,true);
 assert.equal(h.document.querySelector('[data-mine="'+i+'"]').hasAttribute('data-n'),true);
 assert.deepEqual(h.errors,[]);
});
test('Game50 solo UI: covered practice cells never expose hidden number metadata',()=>{
 const h=harness();startDuel(h);
 h.click('[data-action="mines-duel-exit"]');
 h.click('[data-new-mines-mode="timed"]');
 let closed=[...h.document.querySelectorAll('.mine-grid .mine-cell:not(.opened)')];
 assert.equal(closed.length,250);
 assert.ok(closed.every(el=>!el.hasAttribute('data-n')));
 h.click('[data-mine="0"]');
 const opened=[...h.document.querySelectorAll('.mine-grid .mine-cell.opened')];
 assert.ok(opened.length>0);
 assert.ok(opened.every(el=>el.hasAttribute('data-n')));
 assert.ok([...h.document.querySelectorAll('.mine-grid .mine-cell:not(.opened)')].every(el=>!el.hasAttribute('data-n')));
 assert.deepEqual(h.errors,[]);
});

test('Mines scoreboard shows each mode actual 10 or 40 bomb count',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="mines"]');
 assert.equal(h.state().bombs,10);
 assert.match(h.document.querySelector('.scoreboard').textContent,/10 ألغام/);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.equal(h.state().bombs,40);
 assert.match(h.document.querySelector('.scoreboard').textContent,/40 ألغام/);
 h.click('[data-action="mines-timed"]');
 h.click('[data-new-mines-mode="timed"]');
 assert.equal(h.state().variant,'jawaker-timed-practice');
 assert.match(h.document.querySelector('.scoreboard').textContent,/40 ألغام/);
 h.click('[data-action="mines-duel"]');
 h.click('[data-action="mines-confirm-duel"]');
 assert.equal(h.state().variant,'jawaker-duel-local');
 assert.equal(h.state().bombs,40);
 assert.match(h.document.querySelector('.scoreboard').textContent,/40 ألغام/);
 assert.deepEqual(h.errors,[]);
});
