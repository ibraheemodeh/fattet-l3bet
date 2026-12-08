'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {harness}=require('./harness.cjs');
const css=fs.readFileSync('src/styles.css','utf8');
function start(){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix"]');
 assert.equal(h.state()?.variant,'trix');
 return h;
}
test('Game07: four separate seats and 4x5 kingdom markers, NO partners or duplicate top scores',()=>{
 const h=start(),s=h.state();
 assert.equal(s.partner,false);assert.equal(s.closedDoubling,true);
 assert.deepEqual(s.hands.map(hand=>hand.length),[13,13,13,13]);
 assert.equal(h.document.body.dataset.activeGame,'trix');
 assert.equal(h.document.querySelectorAll('.felt-table>.player').length,4);
 assert.equal(h.document.querySelectorAll('.felt-table [data-seat-counter]').length,4);
 assert.equal(h.document.querySelectorAll('.felt-table [data-card-hand-count-seat]').length,4);
 assert.equal(h.document.querySelectorAll('.felt-table .player-name small').length,0,'solo game must not label a partner');
 assert.equal(h.document.querySelectorAll('.game-toolbar .scoreboard').length,0,'no duplicate toolbar scoreboard');
 const panel=h.document.querySelector('[data-trix-kingdom-results]');
 assert.ok(panel);
 assert.equal(panel.getAttribute('data-kingdom-contracts'),'5');
 assert.equal(panel.querySelectorAll('.kingdom-mini-card').length,4);
 assert.equal(panel.querySelectorAll('[data-kingdom-contract]').length,20);
 assert.equal(panel.querySelectorAll('.kingdom-solo-scores').length,4);
 assert.equal(panel.querySelectorAll('[data-solo-kingdom-player]').length,16);
 assert.ok(h.document.querySelector('[data-trix-summary-pair] .trix-empty-last-trick'));
 assert.match(css,/Game07: each kingdom shows all four INDIVIDUAL player totals/);
 assert.deepEqual(h.errors,[]);
});
test('Game07: four individual kingdom scores come from history, NOT partner totals',()=>{
 const h=start();
 h.eval("(()=>{const s=active.state;s.history=[{round:1,contract:'king',delta:[-75,0,0,0],scores:[-75,0,0,0]},{round:2,contract:'queens',delta:[0,-50,-25,-25],scores:[-75,-50,-25,-25]}];s.scores=[-75,-50,-25,-25];save();render()})()");
 const panel=h.document.querySelector('[data-trix-kingdom-results]');
 const first=panel.querySelector('.kingdom-mini-card');
 assert.deepEqual([...first.querySelectorAll('[data-solo-kingdom-player]')].map(x=>Number(x.dataset.soloKingdomScore)),[-75,-50,-25,-25]);
 assert.equal(first.querySelectorAll('[data-contract-status="done"]').length,2);
 assert.equal(first.querySelectorAll('[data-contract-status="pending"]').length,3);
 assert.equal(first.querySelectorAll('.kingdom-round-score').length,0,'solo shows all four players, not a fabricated team score');
 assert.equal(panel.querySelectorAll('[data-solo-kingdom-player="0"]').length,4);
 assert.deepEqual(h.errors,[]);
});
test('Game07: 20-second legal automatic contract selection and one glowing ring',()=>{
 const h=start();
 h.eval("active.state.king=0;active.state.turn=0;active.state.phase='contract';render()");
 const rings=h.document.querySelectorAll('[data-game05-turn-ring]');
 assert.equal(rings.length,1);assert.equal(rings[0].dataset.game05TurnRing,'0');
 const deadline=h.eval('game05TurnClock.deadline');h.eval('render()');
 assert.equal(h.eval('game05TurnClock.deadline'),deadline,'repaint cannot reset deadline');
 assert.ok(h.tick());
 assert.equal(h.state().contract,'king');assert.equal(h.state().phase,'double');
 assert.equal(h.document.querySelectorAll('[data-game05-turn-ring]').length,1);
 assert.deepEqual(h.errors,[]);
});
test('Game07: 20-second expired double passes legally, next actor takes the turn',()=>{
 const h=start();
 h.eval("active.state.king=0;active.state.turn=0;active.state.phase='double';active.state.contract='king';active.state.doubledTurns=0;render()");
 assert.ok(h.tick());
 assert.equal(h.state().doubledTurns,1);assert.equal(h.state().turn,1);
 assert.equal(Object.keys(h.state().doubles).length,0);
 assert.deepEqual(h.errors,[]);
});
test('Game07: private doubling is hidden until four seats finish',()=>{
 const h=start();
 h.eval("active.state.phase='double';active.state.contract='queens';active.state.pendingDoubles={S12:1,H12:2};render()");
 assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,0);
 assert.equal(h.document.querySelectorAll('[data-trix-doubles-seat]').length,0);
 h.eval("active.state.phase='play';active.state.pendingDoubles={};active.state.doubles={S12:1,H12:2};render()");
 assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,2);
 assert.ok(h.document.querySelector('.player-1 [data-doubled-card="S12"]'));
 assert.ok(h.document.querySelector('.player-2 [data-doubled-card="H12"]'));
 assert.deepEqual(h.errors,[]);
});
test('Game07: rules modal pauses ring and reload resumes original deadline',()=>{
 const h=start();
 h.eval("active.state.king=0;active.state.turn=0;active.state.phase='contract';render()");
 const before=h.eval('game05TurnClock.deadline');
 h.click('[data-action="rules"]');assert.equal(h.document.querySelector('#dialog').open,true);
 assert.equal(h.eval('game05TurnClock.paused'),true);
 assert.equal(h.tick(),false);
 h.click('[data-action="close-dialog"]');
 assert.equal(h.eval('game05TurnClock.paused'),false);
 assert.equal(h.document.querySelectorAll('.trix-turn-timer-name:not(.trix-turn-timer-paused)').length,1);
 const resumed=h.eval('game05TurnClock.deadline');assert.ok(resumed>=before);
 const restored=harness(h.storage);restored.click('[data-action="resume"]');
 assert.equal(restored.eval('game05TurnClock.deadline'),resumed);
 assert.equal(restored.document.querySelectorAll('[data-game05-turn-ring]').length,1);
 assert.deepEqual(h.errors,[]);assert.deepEqual(restored.errors,[]);
});
test('Game07: owner-approved theme toggle leaves individual scores unchanged',()=>{
 const h=start(),initial=JSON.stringify(h.state());
 h.click('[data-action="room-themes"]');
 h.click('[data-room-theme="2"]');
 assert.equal(h.document.body.dataset.roomTheme,'2');
 assert.equal(JSON.stringify(h.state()),initial);
 assert.equal(h.document.querySelectorAll('[data-solo-kingdom-player]').length,16);
 assert.deepEqual(h.errors,[]);
});


test('Game07: timed-out trick play drops exactly one legal card and passes turn in seating order',()=>{
 const h=start();
 h.eval("active.state.phase='play';active.state.contract='diamonds';active.state.king=0;active.state.turn=0;active.state.trick=[];render()");
 const before=h.state().hands[0].length;
 assert.ok(h.tick());
 assert.equal(h.state().hands[0].length,before-1);
 assert.equal(h.state().trick.length,1);
 assert.equal(h.state().trick[0].p,0);
 assert.equal(h.state().turn,1);
 assert.deepEqual(h.errors,[]);
});
test('Game07: timed-out Trix sequence passes only when there is no legally playable card',()=>{
 const h=start();
 h.eval("(()=>{const s=active.state;s.contract='sequence';s.phase='sequence';s.turn=0;s.finished=[];s.board={S:{lo:2,hi:14},H:{lo:2,hi:14},D:{lo:2,hi:14},C:{lo:2,hi:14}};render()})()");
 assert.equal(h.eval("Trix.legal(active.state,0).length"),0);
 const n=h.state().hands[0].length;
 assert.ok(h.tick());
 assert.equal(h.state().turn,1);
 assert.equal(h.state().hands[0].length,n);
 assert.deepEqual(h.errors,[]);
});
test('Game07: expired deadline from a saved session never grants a new 20 seconds on reload',()=>{
 const h=start();
 h.eval("active.state.phase='contract';active.state.king=0;active.state.turn=0;render()");
 h.eval("game05TurnClock.deadline=Date.now()-1;persistGame05Clock()");
 const restored=harness(h.storage);
 restored.click('[data-action="resume"]');
 assert.equal(restored.state().phase,'contract');
 assert.ok(restored.tick(),'expired saved turn should execute its legal action immediately');
 assert.equal(restored.state().contract,'king');
 assert.equal(restored.state().phase,'double');
 assert.deepEqual(restored.errors,[]);
});
