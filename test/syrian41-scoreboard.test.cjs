'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {harness}=require('./harness.cjs');
test('Game02 shows four personal scores and partner name; no missing values',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 const board=h.document.querySelector('.game-toolbar .individual-scores');
 assert.ok(board);
 const seats=[...board.children];
 assert.equal(seats.length,4);
 assert.match(seats[2].textContent,/شريكك/);
 for(const row of seats){assert.ok(row.querySelector('b'));assert.match(row.textContent,/طلب/);assert.match(row.textContent,/أخذ/);}
 assert.deepEqual(h.errors,[]);
});
test('Game02 score label tracks own bid through a live UI event',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 h.click('[data-individual-bid="5"]');
 const board=h.document.querySelector('.game-toolbar .individual-scores');
 assert.match(board.children[0].textContent,/طلب 5/);
 assert.deepEqual(h.errors,[]);
});
test('Game02 mobile score layout is Syrian-only and retains 4 player cells',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/data-active-game="syrian"\] \.game-toolbar \.individual-scores/);
 assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 assert.equal(h.document.querySelectorAll('.game-toolbar .individual-scores').length,0);
 assert.deepEqual(h.errors,[]);
});
