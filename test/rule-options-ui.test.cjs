const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('configured Tarneeb target and Concan minimum apply to new matches',()=>{
 const h=harness();
 h.eval("data.profile.tarneebTarget=61;data.profile.concanOpening=71;save()");
 const reloaded=harness(h.storage);
 reloaded.click('[data-launch="tarneeb"]');
 assert.equal(reloaded.state().target,61);
 reloaded.eval("createGame('concan')");
 assert.equal(reloaded.state().threshold,71);
});
