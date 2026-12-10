'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
for(const id of ['tarneeb','syrian','400','trix-complex','trix-complex-partner','trix-partner','trix','sevens']){
 test(id+': one visible 30s turn ring with the same elapsed-time source as its number',()=>{
  const h=harness();
  h.eval('createGame('+JSON.stringify(id)+',{randomDealer:false});active.state.turn=0;render()');
  assert.equal(h.eval('active.turnClock.durationMs'),30000);
  const sample=(elapsed,seconds,fraction)=>{
   h.eval('active.turnClock.remainingMs=30000;active.turnClock.startedAt=Date.now()-'+elapsed+';render()');
   const arcs=h.document.querySelectorAll('[data-turn-timer-seat] .approved-turn-arc');
   assert.equal(arcs.length,1,'exactly one ring on active seat');
   const offset=Number(arcs[0].getAttribute('style')?.match(/stroke-dashoffset:([0-9.]+)/)?.[1]);
   assert.ok(Math.abs(offset-fraction*100)<1.1,id+' wrong glow at '+elapsed+'ms: '+offset);
   assert.equal(h.document.querySelector('[data-turn-seconds-seat="0"]').textContent,String(seconds));
   assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1);
  };
  sample(0,30,0);
  sample(10000,20,1/3);
  sample(20000,10,2/3);
  sample(29000,1,29/30);
  assert.deepEqual(h.errors,[]);
 });
}
test('source contains exactly one 30s turn duration, no independent ring timeline',()=>{
 const app=fs.readFileSync('src/app.js','utf8');
 const styles=fs.readFileSync('src/styles.css','utf8');
 const owner=fs.readFileSync('src/game01-owner-layout.css','utf8');
 assert.equal((app.match(/const APPROVED_TURN_MS=30000/g)||[]).length,1);
 assert.match(app,/100\*\(1-left\/APPROVED_TURN_MS\)/);
 assert.match(app,/requestAnimationFrame\(tick\)/);
 assert.match(styles,/body\[data-page="game"\] \.approved-turn-arc\{\s*animation:none!important/);
 assert.doesNotMatch(styles+owner,/@keyframes (?:approved-turn-drain|tarneeb-name-glow-full-30s|game01-owner-full-30s-perimeter)/);
 assert.doesNotMatch(styles+owner, /animation:[^;\n]*20s\b|animation:[^;\n]*20000ms\b/);
});
