'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('M1 Chess: both clocks are accessible and running white clock is highlighted',()=>{
 const h=harness();
 h.eval('createGame("chess")');
 const root=h.document.querySelector('.chess-clocks');
 assert.ok(root,'chess clock UI missing');
 assert.equal(root.getAttribute('role'),'timer');
 const clocks=[...root.querySelectorAll('span')];
 assert.equal(clocks.length,2);
 assert.equal(clocks[0].getAttribute('aria-label'),'الوقت المتبقي للأبيض');
 assert.equal(clocks[1].getAttribute('aria-label'),'الوقت المتبقي للأسود');
 assert.match(clocks[0].textContent,/♔ (?:09:\d{2}|10:00)/,'white timed clock must display a legal running mm:ss value');
 assert.match(clocks[1].textContent,/10:00/);
 assert.equal(clocks[0].classList.contains('active-clock'),true);
 assert.equal(clocks[1].classList.contains('active-clock'),false);
 assert.equal(h.document.querySelectorAll('.chess-actions button').length,2);
 assert.deepEqual(h.errors,[]);
});

test('M1 Chess: active clock follows the actual playing side and clears at game end',()=>{
 const h=harness();
 h.eval('createGame("chess")');
 h.eval('active.state.turn=1;render()');
 let tiles=[...h.document.querySelectorAll('.chess-clocks>span')];
 assert.equal(tiles[0].classList.contains('active-clock'),false);
 assert.equal(tiles[1].classList.contains('active-clock'),true);
 h.eval('active.state.phase="over";render()');
 tiles=[...h.document.querySelectorAll('.chess-clocks>span')];
 assert.equal(tiles.every(tile=>!tile.classList.contains('active-clock')),true);
 assert.equal(h.document.querySelectorAll('.chess-actions button').length,0);
 assert.deepEqual(h.errors,[]);
});
