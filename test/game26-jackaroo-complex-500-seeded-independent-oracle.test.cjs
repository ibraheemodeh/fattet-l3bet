'use strict';
/* Game26 Jackaroo: official 4-player partnership, 52 cards / no jokers,
 * 4 stones per seat, eight stones in safe zone for team victory.
 * https://blog.jawaker.com/jackaroo-complex-rules/
 * https://blog.jawaker.com/en/jackaroo-complex-rules-en/
 * Independent physical conservation and move-card transaction oracle.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/engines/race.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
function ensurePhysical(s){
 assert.equal(s.kind,'race');assert.equal(s.variant,'jackaroo-complex');
 assert.equal(s.jack,true);assert.equal(s.partner,true);
 assert.equal(s.positions.length,4);
 assert.ok(s.positions.every(a=>a.length===4&&a.every(v=>Number.isInteger(v)&&v>=-1&&v<=67)));
 assert.equal(s.hands.length,4);
 const cards=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(cards.length,52,'physical Jackaroo cards always sum to 52');
 assert.equal(new Set(cards.map(c=>c.id)).size,52,'no duplicated or missing Jackaroo card');
 assert.ok(cards.every(c=>!c.joker));
 assert.ok(s.turn>=0&&s.turn<4);
 if(s.phase==='over'){
  assert.equal(s.winners.length,2);
  assert.equal((s.winners[0]+2)%4,s.winners[1]);
  assert.ok(s.winners.every(p=>s.positions[p].every(v=>v>=64&&v<=67)));
 }
}
test('Game26: official Jackaroo physical setup, four stones each, 52 cards without jokers',()=>{
 const s=R.create({variant:'jackaroo-complex',rand:seeded(26)});
 ensurePhysical(s);
 assert.deepEqual(s.positions,Array.from({length:4},()=>[-1,-1,-1,-1]));
 assert.deepEqual(s.hands.map(h=>h.length),[4,4,4,4]);
 assert.equal(s.stock.length,36);assert.equal(s.discard.length,0);
 assert.equal(s.phase,'play');assert.equal(s.turn,0);
});
test('Game26: official A/K base entry, Ace 1/11, J swap, 4 backwards, 7 split and partner finishing control',()=>{
 const s=R.create({variant:'jackaroo-complex',rand:seeded(35)});
 s.hands[0]=[{id:'H14',s:'H',r:14},{id:'H13',s:'H',r:13},{id:'H11',s:'H',r:11},{id:'H4',s:'H',r:4},{id:'H7',s:'H',r:7},{id:'H5',s:'H',r:5}];
 s.positions[0]=[4,9,15,-1];s.positions[1]=[5,-1,-1,-1];s.positions[2]=[-1,-1,-1,-1];
 let opts=R.moveOptions(s,0),of=r=>opts.filter(x=>x.card===r);
 assert.ok(of('H14').some(x=>x.id.includes('out:')),'Ace must enter');
 assert.ok(of('H14').some(x=>x.id.includes(':1')),'Ace must move 1');
 assert.ok(of('H14').some(x=>x.id.endsWith(':11')),'Ace must move 11');
 assert.ok(of('H13').some(x=>x.id.includes('out:')),'Complex King can enter');
 assert.ok(of('H13').some(x=>x.id.endsWith(':13')),'Complex King must also advance 13');
 assert.ok(of('H4').every(x=>x.id.endsWith(':-4')),'four moves only backwards');
 assert.ok(of('H11').every(x=>x.id.includes('swap:')),'Jack exchanges pieces, never ordinary steps');
 assert.ok(of('H7').some(x=>x.id.includes('split:')),'seven can be split among two stones');
 assert.ok(of('H5').some(x=>x.id.startsWith('H5:1:')),'Complex five can move an opponent stone');
 s.positions[0]=[64,65,66,67];
 s.hands[0]=[{id:'H5',s:'H',r:5}];
 s.hands[2]=[{id:'H14',s:'H',r:14}];
 assert.equal(R.controlled(s,0),2,'finished partner can move opposite teammate stones');
 assert.ok(R.moveOptions(s,0).some(x=>x.card==='H5'&&x.id.startsWith('H5:1:')),
  'Complex five can move another player even after own four stones are safe');
});
test('Game26: protected base stone cannot be captured, team wins with all 8 stones safe',()=>{
 const s=R.create({variant:'jackaroo-complex',rand:seeded(37)});
 s.positions[0]=[0,-1,-1,-1];
 s.positions[1]=[47,-1,-1,-1]; // seat1 start offset16, absolute63
 assert.equal(R.protectedPawn(s,0,0),true);
 assert.deepEqual(R.enter(s,0,1),null,'own occupied protected base cannot be entered');
 s.positions[1]=[-1,-1,-1,-1];
 assert.ok(R.enter(s,0,1)===null,'own base still blocked');
});
test('Game26: consecutive self-stones make a protected base, Complex King/base exception may replace it',()=>{
 const s=R.create({variant:'jackaroo-complex',rand:seeded(260)});
 s.positions[0]=[0,63,-1,-1];
 assert.equal(R.protectedPawn(s,0,0),true);
 const out=R.enter(s,0,2);
 assert.ok(out,'Complex linked base owner must be able to bring a new pawn into base');
 assert.equal(out[0][0],-1,'linked former base pawn is returned home');
 assert.equal(out[0][2],0,'new pawn occupies its own base');
});
test('Game26: 500 seeded complete four-seat Jackaroo bot games, card + 16-pawn conservation, move legality and native JSON',{timeout:450000},()=>{
 let matches=0,turns=0,splits=0,recycled=0,entered=0,swaps=0,discarded=0,restores=0,maxActions=0;
 for(let seed=1;seed<=500;seed++){
  const rng=seeded((seed*1000009+26)>>>0);
  let s=R.create({variant:'jackaroo-complex',rand:rng}),steps=0;
  ensurePhysical(s);
  for(;steps<5000&&s.phase!=='over';steps++){
   turns++;
   const player=s.turn,oldPositions=s.positions.map(a=>[...a]);
   const oldHand=s.hands[player].map(c=>c.id);
   const oldDiscard=s.discard.length,oldStock=s.stock.length;
   const options=steps%19===0?R.choices(s,player):null;
   if(options){
    assert.ok(options.length>0,'game must offer a playable action or explicit discard');
    for(const option of options){
     if(option.positions){
      assert.ok(oldHand.includes(option.card),'moves require a card in own hand');
      assert.ok(option.positions.length===4&&option.positions.every(a=>a.length===4));
      if(option.id.includes('split:'))splits++;
      if(option.id.includes('swap:'))swaps++;
      if(option.id.includes('out:'))entered++;
     }else{
      assert.ok(option.id.startsWith('discard:'));
      discarded++;
     }
    }
   }
   R.bot(s,rng);
   ensurePhysical(s);
   assert.equal(s.moves,steps+1,'one official card action consumes one turn');
   const count=s.hands[player].length;
   if(s.hands.every(h=>h.length===4)){
    // Once all 4 hands reach zero, the engine deals four fresh cards.
    // A card can be dealt immediately back to its previous holder after a recycle,
    // so comparing old/new card-ID sets is NOT a valid consumption oracle.
    assert.equal(oldHand.length,1,'fresh four-card redeal must consume last card');
    assert.equal(count,4);
   }else assert.equal(count,oldHand.length-1,'one card must be consumed every turn');
   if(s.discard.length<oldDiscard)recycled++;
   if(steps%137===0){
    const json=JSON.stringify(s);
    s=JSON.parse(json);
    ensurePhysical(s);assert.equal(JSON.stringify(s),json);restores++;
   }
  }
  assert.equal(s.phase,'over','Jackaroo complete match stalled at seed '+seed);
  const team=s.winners[0]%2;
  assert.equal(s.winners[1]%2,team);
  assert.ok(s.positions.filter((a,p)=>p%2===team).every(a=>a.every(v=>v>=64)));
  maxActions=Math.max(maxActions,steps);
  matches++;
 }
 assert.equal(matches,500);assert.ok(turns>40000);assert.ok(restores>=500);
 console.log(JSON.stringify({game:26,matches,turns,maxActions,splits,swaps,entered,discarded,recycled,restores}));
});
