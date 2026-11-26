const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');
test('game toolbar back button returns to the home screen', () => {
 const h = harness(); h.click('[data-launch="tarneeb"]');
 const button = h.document.querySelector('.game-toolbar button[data-page="home"]');
 assert.ok(button); assert.match(button.textContent, /المجلس/);
 h.click('.game-toolbar button[data-page="home"]');
 assert.match(h.document.querySelector('h1').textContent, /إبراهيم/);
});
