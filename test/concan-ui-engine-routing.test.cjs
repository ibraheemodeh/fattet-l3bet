const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');
const Catalog = require('../src/catalog');

test('Concan catalog launch routes to four-seat Rummy variant, not the separate two-seat engine', () => {
  const entry = Catalog.find(g => g.id === 'concan');
  assert.ok(entry, 'Concan must be listed');
  assert.equal(entry.engine, 'rummy', 'review this test if the supported game mode changes');

  const h = harness();
  h.click('[data-page="library"]');
  h.click('[data-launch="concan"]');
  const s = h.state();
  assert.equal(s.kind, 'rummy');
  assert.equal(s.variant, 'concan');
  assert.equal(s.hands.length, 4);
  assert.deepEqual(s.hands.map(hand => hand.length).sort((a, b) => a - b), [14, 14, 14, 15]);
  const all = [...s.hands.flat(), ...s.stock, ...s.discard];
  assert.equal(all.length, 106);
  assert.equal(new Set(all.map(card => card.id)).size, 106);
  assert.deepEqual(h.errors, []);
});

test('Concan UI save/reload retains the selected four-player rules engine and cards', () => {
  const h = harness();
  h.click('[data-page="library"]');
  h.click('[data-launch="concan"]');
  const before = h.state();
  const restored = harness(h.storage);
  restored.click('[data-action="resume"]');
  assert.deepEqual(restored.state(), before);
  assert.equal(restored.state().kind, 'rummy');
  assert.equal(restored.state().variant, 'concan');
  assert.deepEqual(restored.errors, []);
});
