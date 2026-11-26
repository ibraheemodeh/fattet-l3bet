const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Domino } = require('../src/engines/table');
function blocked(values) {
 const s = Domino.create({ partner: true });
 Object.assign(s, { hands: values.map((n, i) => [{ id: 'test'+i, a: n, b: n }]), chain: [{a:0,b:0}], stock: [], turn: 0, passes: 0, scores: [0,0] });
 for (let i=0; i<4; i++) Domino.draw(s,s.turn);
 return s;
}
test('blocked partner domino chooses the lower team total, not lowest individual', () => {
 const s=blocked([1,2,6,2]); assert.deepEqual(s.scores,[0,14]); assert.equal(s.phase,'roundEnd');
});
test('blocked partner domino awards the opposing team points', () => {
 const s=blocked([1,3,2,4]); assert.deepEqual(s.scores,[14,0]);
});
test('equal blocked team totals do not award a winner', () => {
 const s=blocked([1,2,3,2]); assert.deepEqual(s.scores,[0,0]);
});
