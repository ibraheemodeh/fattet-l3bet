'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Four-seat counters expose player, value, and reached-target state to assistive technology',()=>{
 const h=harness();
 h.eval("createGame('400',{randomDealer:false});active.state.bids=[5,3,4,2];active.state.tricks=[2,3,3,5];render()");
 const counters=[...h.document.querySelectorAll('.felt-table [data-seat-counter]')];
 assert.equal(counters.length,4,'one counter per seat');
 assert.deepEqual(counters.map(x=>x.getAttribute('data-met')),['false','true','false','true']);
 for(const [p,counter] of counters.entries()){
  const label=counter.getAttribute('aria-label');
  assert.ok(label,'seat '+p+' must have an accessible label');
  assert.match(label,/أكلات \/ طلب/);
  assert.ok(label.includes(counter.querySelector('strong').textContent),'seat '+p+' must announce its displayed numbers');
  assert.equal(label.includes('تحقق الطلب'),counter.getAttribute('data-met')==='true');
 }
 assert.deepEqual(h.errors,[]);
});

test('Shared team trick counters announce success without changing the displayed scoreboard',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false});active.state.bidder=0;active.state.bid=7;active.state.tricks=[7,4];active.state.personalTricks=[4,1,3,3];render()");
 const p0=h.document.querySelector('.felt-table [data-seat-counter="0"]');
 const p1=h.document.querySelector('.felt-table [data-seat-counter="1"]');
 assert.ok(p0&&p1);
 assert.equal(p0.getAttribute('data-met'),'true');
 assert.match(p0.getAttribute('aria-label'),/4 · 7 \/ 7، تحقق الطلب/);
 assert.equal(p0.querySelector('strong').textContent,'4 · 7 / 7');
 assert.equal(p1.querySelector('strong').textContent,'1');
 assert.equal(p1.getAttribute('data-met'),'false');
 assert.equal(h.document.querySelector('[data-seat-counter="2"] strong').textContent,'3');
 assert.doesNotMatch(p1.getAttribute('aria-label'),/تحقق الطلب/);
 assert.deepEqual(h.errors,[]);
});

test('Syrian 41 retains independent counters outside each name card and their accessible wording',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 const badges=[...h.document.querySelectorAll('.syrian-seat > .syrian-trick-badge')];
 assert.equal(badges.length,4);
 assert.equal(h.document.querySelectorAll('.player .syrian-trick-badge').length,0);
 assert.ok(badges.every(x=>/الأكلات/.test(x.getAttribute('aria-label')||'')));
 assert.deepEqual(h.errors,[]);
});


test('Resume game clears pause and keeps a navigable #game browser route',()=>{
 const h=harness();
 const visited=[];
 h.context.location={protocol:'https:',hash:'#home'};
 h.context.history={pushState(_state,_title,hash){visited.push(hash);h.context.location.hash=hash;}};
 h.eval("openWebPage('library');createGame('400',{randomDealer:false})");
 assert.equal(h.context.location.hash,'#game');
 assert.equal(h.eval('pageFromHash()'),'game');
 h.eval("paused=true;openWebPage('home');start('400')");
 assert.equal(h.eval('page'),'game');
 assert.equal(h.eval('paused'),false,'reopening the same game must clear paused state');
 h.eval("paused=true;openWebPage('home')");
 h.click('[data-action="resume"]');
 assert.equal(h.eval('paused'),false,'resume button must clear paused state');
 assert.equal(h.context.location.hash,'#game');
 h.context.location.hash='#library';
 h.eval("openWebPage(pageFromHash(),{updateHistory:false})");
 assert.equal(h.eval('page'),'library');
 h.eval('paused=true');
 h.context.location.hash='#game';
 h.eval("openWebPage(pageFromHash(),{updateHistory:false})");
 assert.equal(h.eval('page'),'game');
 assert.equal(h.eval('paused'),false,'browser forward to game should restart AI');
 assert.ok(visited.includes('#game'));
 assert.deepEqual(h.errors,[]);
});

test('Roadmap distinguishes playable previews from fully certified rules',()=>{
 const h=harness();
 h.eval("openWebPage('roadmap')");
 const text=h.document.querySelector('.roadmap-overview').textContent;
 assert.match(text,/قابلة للتجربة/);
 assert.match(text,/لا يعني اعتماد قواعد اللعبة/);
 assert.equal(h.document.querySelectorAll('.roadmap-games [data-launch]').length,50);
 assert.deepEqual(h.errors,[]);
});
