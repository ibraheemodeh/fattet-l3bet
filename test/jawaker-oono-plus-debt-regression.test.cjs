'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/engines/cards.js');
const Oono = require('../src/engines/oono.js');

function setup(top, hand, debt) {
  const s = Oono.create({ variant: 'oono-plus', rand: () => 0.42 });
  s.turn = 0;
  s.phase = 'play';
  s.debt = debt;
  s.drawn = null;
  s.discard = [{ id: 'top', color: top === 'draw4' ? 'wild' : 'red', value: top }];
  s.color = 'red';
  s.hands[0] = hand.map((value, i) => ({ id: 'hand' + i, color: value === 'draw4' ? 'wild' : 'blue', value }));
  return s;
}

test('Oono Plus: +2 cannot stack over +4 even if the color matches', () => {
  const s = setup('draw4', ['draw2', 'draw4'], 4);
  assert.deepEqual(Oono.legal(s), ['hand1']);
  assert.throws(() => Oono.play(s, 0, 'hand0'), /طابق/);
  assert.equal(s.debt, 4);
  assert.equal(s.hands[0].length, 2);
});

test('Oono Plus: +4 can stack over +2 and adds four to the pending penalty', () => {
  const s = setup('draw2', ['draw4', '5'], 2);
  assert.deepEqual(Oono.legal(s), ['hand0']);
  Oono.play(s, 0, 'hand0', 'green');
  assert.equal(s.debt, 6);
  assert.equal(s.turn, 1);
  assert.equal(s.color, 'green');
});

test('Oono Plus: drawing a pending penalty clears it and advances exactly one turn', () => {
  const s = setup('draw2', ['5'], 2);
  const before = s.hands[0].length;
  Oono.draw(s, 0);
  assert.equal(s.hands[0].length, before + 2);
  assert.equal(s.debt, 0);
  assert.equal(s.turn, 1);
});
