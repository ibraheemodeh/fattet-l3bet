'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Trix = require('../src/engines/trix.js');

function finishFinalSequence(preScores, partner = false) {
  // Reach the engine's actual end-of-match path, not a stand-in scoring helper.
  // Previously finished players receive 200 and 150, third gets 100,
  // and the remaining player gets 50 automatically.
  const s = Trix.create({
    variant: partner ? 'trix-complex-partner' : 'trix-complex',
    complex: true,
    partner,
    rand: () => 0.5
  });
  s.kingdom = 4;
  s.remaining = [];
  s.phase = 'sequence';
  s.contract = 'sequence';
  s.turn = 2;
  s.finished = [0, 1];
  s.delta = [200, 150, 0, 0];
  s.scores = [...preScores];
  s.board = {};
  s.hands = [[], [], [{id: 'H11', s: 'H', r: 11}], []];
  Trix.play(s, 2, 'H11');
  assert.equal(s.phase, 'over');
  assert.equal(s.scores.reduce((sum, x) => sum + x, 0), 0);
  assert.equal(s.history.at(-1).contract, 'sequence');
  return s;
}

test('04 solo: two joint leaders produce an explicit draw, not a win', () => {
  const s = finishFinalSequence([-100, -50, -200, -150]);
  assert.deepEqual(s.scores, [100, 100, -100, -100]);
  assert.deepEqual(s.winners, [0, 1]);
  assert.equal(s.draw, true);
});

test('04 solo: a unique top scorer is a winner and not a draw', () => {
  const s = finishFinalSequence([-100, -100, -200, -100]);
  assert.deepEqual(s.winners, [0]);
  assert.equal(s.draw, false);
});

test('04 solo: a three-way top tie is a draw', () => {
  const s = finishFinalSequence([-150, -100, -50, -200]);
  assert.deepEqual(s.scores, [50, 50, 50, -150]);
  assert.deepEqual(s.winners, [0, 1, 2]);
  assert.equal(s.draw, true);
});

test('partner: both members of the winning team are not a draw', () => {
  const s = finishFinalSequence([-100, -200, -50, -150], true);
  assert.deepEqual(s.winners, [0, 2]);
  assert.equal(s.draw, false);
});

test('partner: equal team totals are an explicit draw', () => {
  const s = finishFinalSequence([-100, -100, -200, -100], true);
  assert.deepEqual(s.winners, [0, 1, 2, 3]);
  assert.equal(s.draw, true);
});
