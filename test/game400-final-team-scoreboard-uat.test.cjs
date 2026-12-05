'use strict';
// Game03 / 400: approval-facing scoreboard is based on aggregate TEAM points,
// not just four isolated seat figures. No changes to any other game engine.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

function begin(){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="400"]');
 assert.equal(h.state()?.variant,'400');
 return h;
}
function totals(h,expected){
 const all=[...h.document.querySelectorAll('.game-toolbar [data-400-team-total]')];
 assert.equal(all.length,2,'both teams must be visible together');
 assert.deepEqual(all.map(x=>x.getAttribute('data-400-team-total')),['0','1']);
 assert.deepEqual(all.map(x=>x.textContent),expected.map(String));
 assert.equal(h.document.querySelectorAll('.game-toolbar [data-400-player-score]').length,4);
 assert.equal(h.document.querySelector('.game-toolbar .game400-team-totals')?.getAttribute('aria-label'),'مجموع نقاط الفريقين');
}
test('400: final approval scoreboard sums team totals and preserves each of four player scores',()=>{
 const h=begin();
 h.eval('active.state.scores=[43,42,8,-5];after()');
 totals(h,[51,37]);
 for(const [seat,value] of [[0,43],[1,42],[2,8],[3,-5]]){
  assert.equal(h.document.querySelector('[data-400-player-score="'+seat+'"]')?.textContent,String(value));
 }
 assert.equal(h.document.querySelectorAll('.felt-table > .player > .player-counter').length,4,'side badges stay outside seat names');
 assert.deepEqual(h.errors,[]);
});

test('400: theme 1 and theme 2 keep aggregates, bid counts and active game unchanged',()=>{
 const h=begin();
 h.eval('active.state.scores=[43,42,8,-5];active.state.bids=[4,5,6,7];active.state.tricks=[4,3,5,7];after()');
 const before=JSON.stringify(h.state());
 for(const theme of ['2','1']){
  h.click('[data-action="room-themes"]');
  h.click('[data-room-theme="'+theme+'"]');
  assert.equal(h.eval('data.profile.roomTheme'),theme);
  assert.equal(h.document.body.dataset.roomTheme,theme);
  totals(h,[51,37]);
  assert.equal(JSON.stringify(h.state()),before,'switching theme must not shuffle cards or scores');
  for(const [seat,met] of [[0,'true'],[1,'false'],[2,'false'],[3,'true']]){
   const badge=h.document.querySelector('.felt-table > .player-'+seat+' > [data-seat-counter="'+seat+'"]');
   assert.ok(badge,'chip belongs next to player '+seat);
   assert.equal(badge.dataset.met,met);
  }
 }
 assert.deepEqual(h.errors,[]);
});

test('400: final two-extra-hand tie shows the approved draw and equal totals in game over view',()=>{
 const h=begin();
 h.eval("active.state.scores=[43,42,5,6];active.state.phase='over';active.state.draw=true;active.state.winners=[0,1,2,3];active.state.tieBreakAfter=1;after()");
 assert.match(h.document.querySelector('.result-panel h2')?.textContent||'',/تعادل، انتهت المباراة/);
 totals(h,[48,48]);
 const result=[...h.document.querySelectorAll('.result-panel [data-400-team-total]')].map(x=>x.textContent);
 assert.deepEqual(result,['48','48']);
 assert.equal(h.eval('data.records.at(-1).draw'),true);
 assert.equal(h.eval('data.records.at(-1).provisional'),undefined);
 assert.deepEqual(h.errors,[]);
});
