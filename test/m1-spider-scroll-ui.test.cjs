'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('M1 Spider ten columns have a visible-or-mobile-scroll accessible region',()=>{
 const h=harness();
 h.eval('createGame("spider")');
 assert.equal(h.state().kind,'spider');
 const board=h.document.querySelector('.spider-scroll');
 assert.ok(board,'horizontally scrollable spider area missing');
 assert.equal(board.getAttribute('role'),'region');
 assert.equal(board.getAttribute('tabindex'),'0','keyboard access to horizontal scroll missing');
 assert.match(board.getAttribute('aria-label')||'',/العشرة/);
 assert.equal(board.querySelectorAll('.spider-columns .sol-pile').length,10);
 const hint=h.document.querySelector('.spider-scroll-hint');
 assert.ok(hint);
 assert.match(hint.textContent,/مرّر الجدول أفقيًا/);
 assert.deepEqual(h.errors,[]);
});
