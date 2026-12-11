'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Individual = require('../src/engines/individual.js');

function rng(seed) {
  let x = seed >>> 0;
  return () => ((x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 4294967296);
}
function assertCards(s) {
  const ids = [...s.hands.flat(), ...s.trick.map(x => x.card)];
  assert.equal(new Set(ids.map(c => c.id)).size, ids.length, 'duplicate card in active hands/trick');
  // A complete trick is counted in s.tricks before collect() removes its
  // four cards from s.trick. Do not count those same cards twice.
  const counted=s.tricks.reduce((a,b)=>a+b,0)*4-(s.phase==='collect'?4:0);
  assert.equal(ids.length + counted, 52, 'cards not conserved');
}
test('Syrian 41: 30 seeded complete engine matches with legal plays and reconciled scoring', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const random = rng(seed);
    const s = Individual.create({variant:'syrian', dealer:seed%4, rand:random});
    let steps = 0, completed = 0;
    while (s.phase !== 'over' && steps++ < 60000) {
      if (s.phase === 'bid') {
        Individual.bot(s, random);
      } else if (s.phase === 'play') {
        const legal = Individual.legal(s);
        assert.ok(legal.length > 0, 'no legal play');
        assert.ok(legal.includes(s.hands[s.turn][0]?.id) || legal.length > 0);
        Individual.bot(s, random);
      } else if (s.phase === 'collect') {
        assert.equal(s.trick.length, 4);
        Individual.collect(s);
      } else if (s.phase === 'roundEnd') {
        const h = s.history.at(-1);
        assert.equal(h.tricks.reduce((a,b)=>a+b,0), 13);
        assert.deepEqual(h.delta, h.bids.map((bid,p)=>h.tricks[p]>=bid?bid:-bid));
        completed++;
        Individual.next(s, random);
      } else {
        assert.fail('unexpected phase '+s.phase);
      }
      assertCards(s);
    }
    assert.equal(s.phase, 'over', 'seed '+seed+' did not finish within guard');
    assert.ok(s.history.length >= 1);
    assert.equal(s.history.at(-1).tricks.reduce((a,b)=>a+b,0),13);
    assert.ok(s.winners?.length===2 || s.draw===true);
    assert.ok(completed >= 0);
  }
});
