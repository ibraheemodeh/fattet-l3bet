const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Domino } = require('../src/engines/table');
function blocked(values) {
 const s = Domino.create({ partner: true });
 Object.assign(s, { hands: values.map((n, i) => [{ id: 'test'+i, a: n, b: n }]), chain: [{a:0,b:0}], stock: [], turn: 0, passes: 0, scores: [0,0] });
 for (let i=0; i<4; i++) Domino.draw(s,s.turn);
 return s;
}
test('blocked partner domino selects the lowest individual hand', () => {
 const s=blocked([1,2,6,2]);
 assert.deepEqual(s.scores,[8,0]);
 assert.equal(s.roundWinner,0);
 assert.equal(s.phase,'roundEnd');
 Domino.next(s);
 assert.equal(s.turn,0);
});
test('a tie for the lowest blocked hand awards no points', () => {
 const s=blocked([1,1,3,2]);
 assert.deepEqual(s.scores,[0,0]);
 assert.equal(s.roundWinner,null);
});
test('emptying a hand counts the remaining pips of the opposing team', () => {
 const s=Domino.create({partner:true});
 Object.assign(s,{
  hands:[[{id:'0-1',a:0,b:1}],[{a:2,b:3}],[{a:4,b:5}],[{a:5,b:6}]],
  chain:[{a:0,b:0}],stock:[],turn:0
 });
 Domino.play(s,0,'0-1','right');
 assert.equal(s.roundWinner,0);
 assert.deepEqual(s.scores,[16,0]);
});
