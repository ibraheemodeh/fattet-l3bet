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

test('Mines scoreboard shows classic mine count, solo earned points and duel competing totals',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="mines"]');
 assert.equal(h.state().bombs,10);
 assert.match(h.document.querySelector('.scoreboard').textContent,/10 ألغام/);
 h.click('[data-action="mines-mode"]');
 assert.equal(h.state().variant,'jawaker-competitive');
 assert.equal(h.state().bombs,40);
 assert.match(h.document.querySelector('.puzzle-heading').textContent,/40 ألغام/);
 assert.equal(Number(h.document.querySelector('.scoreboard .score-team b').textContent),h.state().score,'practice toolbar displays earned score');
 h.click('[data-action="mines-timed"]');
 h.click('[data-new-mines-mode="timed"]');
 assert.equal(h.state().variant,'jawaker-timed-practice');
 assert.match(h.document.querySelector('.puzzle-heading').textContent,/40 ألغام/);
 assert.equal(Number(h.document.querySelector('.scoreboard .score-team b').textContent),h.state().score,'timed practice toolbar displays earned score');
 h.click('[data-action="mines-duel"]');
 h.click('[data-action="mines-confirm-duel"]');
 assert.equal(h.state().variant,'jawaker-duel-local');
 assert.equal(h.state().bombs,40);
 assert.equal(h.document.querySelectorAll('.scoreboard .individual-scores b').length,2,'duel shows both current scores');
 assert.deepEqual([...h.document.querySelectorAll('.scoreboard .individual-scores b')].map(el=>Number(el.textContent)),h.state().scores);
 assert.deepEqual(h.errors,[]);
});

test('Game50 duel final result panel shows actual scores of both players, not only the mine count',()=>{
 const h=harness();startDuel(h);
 const s=h.state();
 const safe=s.boards[0].cells.findIndex(c=>!c.open&&!c.mine&&!c.flag);
 assert.ok(safe>=0);
 h.click('[data-mine="'+safe+'"]');
 assert.ok(h.state().scores[0]>=10,'actual safe click must score');
 const before=[...h.document.querySelectorAll('.scoreboard .individual-scores b')].map(e=>Number(e.textContent));
 assert.deepEqual(before,h.state().scores,'live scoreboard reflects both totals');
 h.eval('active.state.deadlineAt=Date.now()-1100;save();render();');
 assert.equal(h.tick(),true);
 const final=h.state();
 assert.equal(final.phase,'over');
 const panel=h.document.querySelector('.result-panel .individual-scores');
 assert.ok(panel,'terminal dialog must contain two competing scores');
 assert.deepEqual([...panel.querySelectorAll('b')].map(e=>Number(e.textContent)),final.scores);
 assert.match(panel.textContent,/أنت/);
 assert.match(panel.textContent,/الكمبيوتر/);
 assert.deepEqual(h.errors,[]);
});

test('Game50 Mines accessible descriptions distinguish closed, open, flagged and end-of-game mines',()=>{
 const h=harness();startDuel(h);
 const s=h.state();
 const closedIdx=s.boards[0].cells.findIndex(c=>!c.open&&!c.mine&&!c.flag);
 const mineIdx=s.boards[0].cells.findIndex(c=>!c.open&&c.mine);
 const openIdx=s.boards[0].cells.findIndex(c=>c.open&&!c.mine);
 assert.ok(closedIdx>=0&&mineIdx>=0&&openIdx>=0);
 const label=i=>h.document.querySelector('[data-mine="'+i+'"]').getAttribute('aria-label');
 const hidden=label(closedIdx);
 assert.match(hidden,/مربع \d+، مغلق/);
 assert.doesNotMatch(hidden,/الألغام المجاورة|لغم مكشوف|لغم ظاهر/,'do not leak hidden numbers or mine locations');
 assert.equal(label(openIdx),'مربع '+(openIdx+1)+'، مفتوح، الألغام المجاورة '+s.boards[0].cells[openIdx].n);
 h.click('[data-action="flag-mode"]');
 h.click('[data-mine="'+closedIdx+'"]');
 assert.equal(label(closedIdx),'مربع '+(closedIdx+1)+'، عليه علم');
 h.click('[data-action="flag-mode"]');
 h.click('[data-mine="'+s.boards[0].cells.findIndex((c,i)=>i!==closedIdx&&!c.open&&!c.mine&&!c.flag)+'"]');
 const after=h.state();
 const newly=after.boards[0].cells.findIndex((c,i)=>i!==openIdx&&c.open&&!c.mine);
 assert.ok(newly>=0);
 assert.equal(label(newly),'مربع '+(newly+1)+'، مفتوح، الألغام المجاورة '+after.boards[0].cells[newly].n);
 h.eval('active.state.deadlineAt=Date.now()-1100;save();render();');
 assert.equal(h.tick(),true);
 assert.match(label(mineIdx),/لغم ظاهر بعد انتهاء المباراة/);
 assert.deepEqual(h.errors,[]);
});
test('Game50 solo classic, timed practice and flags have non-leaking mine button accessibility labels',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="mines"]');
 assert.equal(h.state().variant,'classic');
 assert.ok([...h.document.querySelectorAll('.mine-grid .mine-cell')].every(e=>/، مغلق$/.test(e.getAttribute('aria-label'))));
 h.click('[data-action="mines-mode"]');
 h.click('[data-action="mines-timed"]');
 h.click('[data-new-mines-mode="timed"]');
 const s=h.state();
 const closed=s.cells.findIndex(c=>!c.open&&!c.mine&&!c.flag);
 // Timed solo places mines on the first reveal, so no mine coordinate exists yet.
 h.click('[data-action="flag-mode"]');
 h.click('[data-mine="'+closed+'"]');
 assert.match(h.document.querySelector('[data-mine="'+closed+'"]').getAttribute('aria-label'),/عليه علم$/);
 h.click('[data-action="flag-mode"]');
 const safeStart=(closed+1)%s.cells.length;
 assert.notEqual(safeStart,closed,'first reveal cannot target a flagged cell');
 h.click('[data-mine="'+safeStart+'"]');
 const after=h.state();
 assert.equal(after.started,true,'first unflagged reveal must place the mine map');
 const mine=after.cells.findIndex(c=>!c.open&&c.mine&&!c.flag);
 assert.ok(mine>=0,'mines must be placed after the first safe reveal');
 for(let i=0;i<after.cells.length;i++){
  const c=after.cells[i],el=h.document.querySelector('[data-mine="'+i+'"]'),label=el.getAttribute('aria-label');
  if(c.open&&!c.mine)assert.equal(label,'مربع '+(i+1)+'، مفتوح، الألغام المجاورة '+c.n);
  else if(c.flag)assert.match(label,/عليه علم$/);
  else assert.match(label,/، مغلق$/);
 }
 h.eval('active.state.deadlineAt=Date.now()-1100;save();render();');
 assert.equal(h.tick(),true);
 assert.match(h.document.querySelector('[data-mine="'+mine+'"]').getAttribute('aria-label'),/لغم ظاهر بعد انتهاء المباراة/);
 assert.deepEqual(h.errors,[]);
});


test('Game50 duel DOM: restored board without redundant cells alias still supports a real numbered-cell chord',()=>{
 const D=require('../src/engines/mines-duel');
 const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const around=i=>D.adjacent(i);
 let fixture,clue=-1;
 for(let seed=1;seed<=40;seed++){
  const candidate=D.create({rand:seeded(seed),now:Date.now()});
  const cells=candidate.boards[0].cells;
  const i=cells.findIndex((c,j)=>c.open&&c.n>0&&around(j).some(k=>!cells[k].open&&!cells[k].mine));
  if(i>=0){fixture=candidate;clue=i;break;}
 }
 assert.ok(clue>=0,'a revealed numbered clue must have at least one unopened safe neighbor');
 const storage=new Map(),first=harness(storage);
 startDuel(first);
 first.eval('active.state='+JSON.stringify(fixture)+';save();render();');
 const cells=first.state().boards[0].cells;
 const neighbors=around(clue);
 const mines=neighbors.filter(i=>cells[i].mine);
 assert.equal(mines.length,cells[clue].n,'the fixture must have the correct displayed clue');
 first.click('[data-action="flag-mode"]');
 for(const i of mines)first.click('[data-mine="'+i+'"]');
 first.click('[data-action="flag-mode"]');
 const before=first.state(),opened=before.boards[0].opened;
 const rival=JSON.stringify(before.boards[1]);
 first.eval('delete active.state.cells;save();render();');
 const resumed=harness(storage);
 resumed.click('[data-action="resume"]');
 assert.equal(resumed.state().cells,undefined,'simulate a partial saved duel without its redundant view alias');
 const button=resumed.document.querySelector('[data-mine="'+clue+'"]');
 assert.ok(button,'restored numbered cell should be visible');
 button.dispatchEvent(new resumed.context.window.Event('dblclick',{bubbles:true}));
 const after=resumed.state();
 assert.ok(after.boards[0].opened>opened,'double-click must actually open the neighboring safe cells');
 assert.equal(after.boards[0].score,(after.boards[0].opened-after.boards[0].initialOpened)*10);
 assert.equal(JSON.stringify(after.boards[1]),rival,'human chord must not change the computer board');
 assert.deepEqual(resumed.errors,[]);
});

test('Game50 mines modal shields right-click flags and double-click chords in the background',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="mines"]');
 h.click('[data-mine="0"]');
 const state=h.state();
 assert.equal(state.started,true);
 const flagIndex=state.cells.findIndex(c=>!c.open);
 assert.ok(flagIndex>=0);
 h.click('[data-action="restart"]');
 assert.equal(h.document.querySelector('#dialog').open,true);
 const before=h.state();
 const button=h.document.querySelector('[data-mine="'+flagIndex+'"]');
 assert.ok(button);
 button.dispatchEvent(new h.context.window.Event('contextmenu',{bubbles:true,cancelable:true}));
 const clue=h.document.querySelector('.mine-cell.opened[data-mine]');
 if(clue)clue.dispatchEvent(new h.context.window.Event('dblclick',{bubbles:true,cancelable:true}));
 assert.deepEqual(h.state(),before,'background gestures must not mutate a game while a confirmation dialog is open');
 h.click('[data-action="close-dialog"]');
 const live=h.document.querySelector('[data-mine="'+flagIndex+'"]');
 live.dispatchEvent(new h.context.window.Event('contextmenu',{bubbles:true,cancelable:true}));
 assert.equal(h.state().cells[flagIndex].flag,true,'right-click must still work after closing dialog');
 assert.deepEqual(h.errors,[]);
});
test('Game50 duel modal shields human mine board against right-click background edits',()=>{
 const h=harness();startDuel(h);
 const before=h.state(),index=before.boards[0].cells.findIndex(c=>!c.open);
 assert.ok(index>=0);
 h.click('[data-action="mines-duel-exit"]');
 assert.equal(h.document.querySelector('#dialog').open,true);
 h.document.querySelector('[data-mine="'+index+'"]').dispatchEvent(new h.context.window.Event('contextmenu',{bubbles:true,cancelable:true}));
 assert.deepEqual(h.state(),before,'modal must shield duel board and saved result');
 h.click('[data-action="close-dialog"]');
 h.document.querySelector('[data-mine="'+index+'"]').dispatchEvent(new h.context.window.Event('contextmenu',{bubbles:true,cancelable:true}));
 assert.equal(h.state().boards[0].cells[index].flag,true);
 assert.deepEqual(h.errors,[]);
});
