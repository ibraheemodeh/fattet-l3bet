'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
test('legacy and duplicate turn-ring CSS animations have been removed from EVERY game',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 const owner=fs.readFileSync('src/game01-owner-layout.css','utf8');
 assert.doesNotMatch(css+owner,/@keyframes (?:approved-turn-drain|tarneeb-name-glow-full-30s|game01-owner-full-30s-perimeter)/);
 assert.doesNotMatch(css+owner,/animation:[^;\n]*20s\b|animation:[^;\n]*20000ms\b/);
 assert.match(css,/body\[data-page="game"\] \.approved-turn-arc\{\s*animation:none!important;/);
 for(const id of ['tarneeb','400']){
  const h=harness();h.eval('createGame('+JSON.stringify(id)+',{randomDealer:false});active.state.turn=0;render()');
  assert.equal(h.document.querySelectorAll('.approved-turn-arc').length,1,id);
  assert.equal(h.document.querySelector('[data-turn-seconds-seat="0"]').textContent,'30',id);
  assert.deepEqual(h.errors,[]);
 }
});
