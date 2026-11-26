const {test}=require('node:test');const assert=require('node:assert/strict');const {harness}=require('./harness.cjs');
test('Seven of Diamonds announces the last card from the table controls',()=>{
 const h=harness();h.eval("createGame('sevens');Object.assign(active.state,{phase:'play',turn:0,opening:false,board:{S:{lo:7,hi:8}},hands:[[{id:'S9',s:'S',r:9},{id:'S10',s:'S',r:10}],[{id:'H7',s:'H',r:7}],[{id:'D7',s:'D',r:7}],[{id:'C7',s:'C',r:7}]],multiplier:1});save();render()");
 h.click('[data-action="sevens-announce"]');assert.equal(h.state().pendingAnnouncement,0);
 h.click('[data-card="S9"]');assert.equal(h.state().lastAnnouncement.announced,true);
 assert.match(h.document.querySelector('.table-status').textContent,/باقي ورقة/);
});
