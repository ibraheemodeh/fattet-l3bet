const {test}=require('node:test');const assert=require('node:assert/strict');
const Oono=require('../src/engines/oono');
const seeded=n=>()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
test('initial Oono card may be a colored action but cannot be a wild',()=>{
 for(const variant of ['oono','oono-plus']){let actions=0,numbers=0;
  for(let seed=1;seed<=100;seed++){
   const s=Oono.create({variant,rand:seeded(seed)}),top=s.discard[0];
   assert.notEqual(top.color,'wild');assert.equal(s.color,top.color);assert.ok(s.dealer>=0&&s.dealer<s.hands.length);assert.equal(s.turn,(s.dealer+1)%s.hands.length);
   const all=[...s.stock,...s.hands.flat(),...s.discard];assert.equal(all.length,108);assert.equal(new Set(all.map(c=>c.id)).size,108);
   if(/^[0-9]$/.test(top.value))numbers++;else actions++;
  }
  assert.ok(actions>0);assert.ok(numbers>0);
 }
});
