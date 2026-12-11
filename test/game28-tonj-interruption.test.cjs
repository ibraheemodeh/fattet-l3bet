'use strict';
/* Official Tonj published rule: either player can interrupt the opponent's
 * current turn ("طنج"), transferring control. One interruption per turn is
 * a local anti-abuse guard; the source does not publish timing/limit details.
 * https://blog.jawaker.com/tonj-rules/
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../src/engines/tonj.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
test('Game28: Tonj interruption transfers live opponent turn to requester',()=>{
 const s=T.create({variant:'tonj',rand:seeded(5)});
 s.turn=1;
 const previous=JSON.stringify({
   reserves:s.reserves,stocks:s.stocks,wastes:s.wastes,
   houses:s.houses,foundations:s.foundations,exposed:s.exposed
 });
 assert.throws(()=>T.interrupt(s,1),/غير متاحة/,'active player cannot interrupt self');
 const beforeMoves=s.moves;
 T.interrupt(s,0);
 assert.equal(s.turn,0);assert.equal(s.interruptLocked,true);
 assert.deepEqual(s.lastInterrupt,{by:0,from:1,atMove:beforeMoves});
 assert.equal(s.moves,beforeMoves,'turn stealing cannot consume or duplicate card');
 assert.equal(JSON.stringify({
   reserves:s.reserves,stocks:s.stocks,wastes:s.wastes,
   houses:s.houses,foundations:s.foundations,exposed:s.exposed
 }),previous);
 assert.throws(()=>T.interrupt(s,1),/غير متاحة/,'immediate counter-interrupt forbidden');
 assert.throws(()=>T.interrupt(s,0),/غير متاحة/,'cannot repeat own interrupt');
});
test('Game28: original normal end action resets the per-turn Tonj interrupt guard',()=>{
 const s=T.create({variant:'tonj',rand:seeded(36)});
 s.turn=1;T.interrupt(s,0);
 assert.ok(T.choices(s,0).some(x=>x.id==='draw'));
 T.act(s,0,'draw',seeded(506));
 assert.ok(T.choices(s,0).some(x=>x.id==='end'),'drawn stock card can end turn in fixture');
 T.act(s,0,'end');
 assert.equal(s.turn,1);
 assert.equal(s.interruptLocked,false);
 T.interrupt(s,0);
 assert.equal(s.turn,0);
});
test('Game28: Tonj cannot interrupt a completed game or use an invalid player',()=>{
 const s=T.create({variant:'tonj',rand:seeded(8)});
 s.phase='over';s.turn=1;
 assert.throws(()=>T.interrupt(s,0),/غير متاحة/);
 s.phase='play';
 assert.throws(()=>T.interrupt(s,2),/غير متاحة/);
});
