'use strict';
/* Game33 Saudi Deal: Jawaker 4-player Monopoly Deal-like property card game.
 * Published Jawaker rules: https://blog.jawaker.com/saudi-deal-rules/
 * https://blog.jawaker.com/en/saudi-deal-rules-en/
 * 106 local cards, five each, 2 or 5 draws, three actions, 3 distinct
 * completed land sets, land dual-color, monetary bank and payment no change.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const D=require('../src/engines/deal.js');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const all=s=>[...s.stock,...s.discard,...s.hands.flat(),...s.banks.flat(),
 ...s.buildings.flatMap(p=>Object.values(p).flat()),
 ...s.plots.flatMap(p=>Object.values(p).flat())];
const originalSize=D.deck().length;
function physical(s){
 assert.equal(s.kind,'deal');assert.equal(s.variant,'saudi-deal');
 assert.equal(s.hands.length,4);assert.equal(s.banks.length,4);
 assert.equal(s.plots.length,4);assert.equal(s.buildings.length,4);
 assert.equal(s.scores.length,4);
 assert.ok(s.turn>=0&&s.turn<4&&s.actor>=0&&s.actor<4);
 assert.ok(s.left>=0&&s.left<=3);
 const cs=all(s);
 assert.equal(cs.length,originalSize,'every Saudi Deal card must be accounted for');
 assert.equal(new Set(cs.map(x=>x.id)).size,originalSize,'no duplicated or lost card');
 for(let p=0;p<4;p++){
  for(const [color,plots] of Object.entries(s.plots[p])){
   assert.ok(plots.every(c=>c.type==='property'&&c.colors.includes(color)));
   assert.ok(s.buildings[p][color].every(c=>c.type==='action'&&['house','hotel'].includes(c.action)));
  }
 }
 assert.deepEqual(s.scores,[0,1,2,3].map(p=>D.complete(s,p)),'scores are exactly completed distinct color sets');
 if(s.phase==='over'&&!s.draw){
  assert.equal(s.winners.length,1);
  assert.equal(s.scores[s.winners[0]],3);
 }
}
test('Game33: official 4-seat 5-card Saudi Deal and 3 different color complete-set victory',()=>{
 const s=D.create({variant:'saudi-deal',rand:seeded(33)});
 physical(s);
 assert.equal(originalSize,106,'local deck 106 physical cards');
 assert.deepEqual(s.hands.map(x=>x.length),[5,5,5,5]);
 assert.equal(s.stock.length,originalSize-20);
 assert.ok(s.turn>=0&&s.turn<4);assert.equal(s.phase,'draw');
 const p=s.turn,opts=D.choices(s,p);
 assert.deepEqual(opts.map(x=>x.id),['draw']);
 D.act(s,p,'draw');
 assert.equal(s.phase,'action');assert.equal(s.hands[p].length,7);
 assert.equal(s.left,3);
 physical(s);
});
test('Game33: random first player has all four seats across independent seeds',()=>{
 const seats=new Set();
 for(let i=1;i<=120;i++){
  const s=D.create({variant:'saudi-deal',rand:seeded(i*7919)});
  assert.equal(s.actor,s.turn);
  seats.add(s.turn);
 }
 assert.deepEqual([...seats].sort(),[0,1,2,3]);
});
test('Game33: legal draw five when hand empty, optional three actions and no further action after limit',()=>{
 const s=D.create({variant:'saudi-deal',rand:seeded(334)});
 s.hands[0]=[];s.turn=0;s.actor=0;s.phase='draw';
 const before=s.stock.length;
 D.act(s,0,'draw');
 assert.equal(s.hands[0].length,5);
 assert.equal(s.stock.length,before-5);
 assert.equal(s.left,3);
 s.phase='action';s.left=0;
 assert.ok(D.choices(s,0).every(x=>x.id==='end'||x.id.startsWith('move:')));
});
test('Game33: no change payment — transfer full 5M even when debt only 2M',()=>{
 const s=D.create({variant:'saudi-deal',rand:seeded(335)});
 const card={id:'test-five-note',type:'money',value:5,label:'5M'};
 s.phase='pay';s.actor=0;s.turn=1;s.banks[1]=[card];
 s.pending={type:'pay',targets:[1],target:1,amount:2,remaining:2,cancelled:false};
 const options=D.choices(s,1);
 assert.ok(options.some(x=>x.id==='pay:bank:test-five-note'));
 D.act(s,1,'pay:bank:test-five-note');
 assert.ok(s.banks[0].some(x=>x.id==='test-five-note'));
 assert.equal(s.banks[1].length,0);
 assert.equal(s.pending.remaining,-3,'no change is returned to payer');
 D.act(s,1,'settle');
 assert.equal(s.phase,'action');assert.equal(s.turn,0);
});
test('Game33: paying with a property updates completed sets for both payer and creditor immediately',()=>{
 const s=D.create({variant:'saudi-deal',rand:seeded(336)});
 const land=id=>({id,type:'property',colors:['brown'],value:1,label:'brown land'});
 s.plots[0].brown=[land('own-0')];
 s.plots[1].brown=[land('paid-1'),land('paid-2')];
 s.scores=[0,1,0,0];
 s.actor=0;s.turn=1;s.phase='pay';
 s.pending={type:'pay',targets:[1],target:1,amount:1,remaining:1,cancelled:false};
 assert.ok(D.choices(s,1).some(x=>x.id==='pay:brown:paid-1'));
 D.act(s,1,'pay:brown:paid-1');
 assert.equal(s.plots[0].brown.length,2);
 assert.equal(s.plots[1].brown.length,1);
 assert.deepEqual(s.scores,[1,0,0,0],'debt transfer must immediately update both teams complete-set count');
 assert.equal(s.pending.remaining,0);
});
test('Game33: 500 complete four-seat Saudi Deal matches, 106-card physical and three-land-set winning oracle',{timeout:450000},()=>{
 let games=0,actions=0,draws=0,pays=0,responses=0,restores=0,maxActions=0;
 for(let seed=1;seed<=500;seed++){
  const rng=seeded((seed*1000009+33)>>>0);
  let s=D.create({variant:'saudi-deal',rand:rng}),step=0;
  for(;step<5000&&s.phase!=='over';step++){
   physical(s);
   const beforeTurn=s.turn,beforePhase=s.phase,oldHands=s.hands.map(x=>x.length),oldLeft=s.left;
   const choices=D.choices(s,s.turn).map(x=>x.id);
   assert.ok(choices.length>0,'game must always allow real action');
   assert.equal(new Set(choices).size,choices.length);
   D.bot(s,rng);
   actions++;
   if(beforePhase==='draw'){
    draws++;
    assert.ok(['action','over'].includes(s.phase));
    assert.equal(s.left,3);
    assert.equal(s.hands[beforeTurn].length,oldHands[beforeTurn]+(oldHands[beforeTurn]?2:5));
   }else if(beforePhase==='pay')pays++;
   else if(beforePhase==='respond')responses++;
   else if(beforePhase==='action'&&s.phase==='action'&&s.actor===beforeTurn&&s.turn===beforeTurn){
    assert.ok(s.left===oldLeft||s.left===oldLeft-1||s.left===oldLeft-2||s.left===oldLeft-3);
   }
   physical(s);
   if(step%137===0){
    const serial=JSON.stringify(s);
    s=JSON.parse(serial);
    physical(s);
    assert.equal(JSON.stringify(s),serial);restores++;
   }
  }
  assert.equal(s.phase,'over','Saudi Deal four-seat match stalled seed '+seed);
  assert.equal(s.winners.length,1);
  assert.equal(s.scores[s.winners[0]],3);
  games++;maxActions=Math.max(maxActions,step);
 }
 assert.equal(games,500);assert.ok(actions>25000&&restores>=500);
 console.log(JSON.stringify({game:33,games,actions,draws,pays,responses,restores,maxActions}));
});
test('creditor chooses the color of a dual-color debt payment before deciding victory',()=>{
 const state=D.create({variant:'saudi-deal',rand:seeded(337)});
 const land={id:'dual',type:'property',label:'أرض',colors:['brown','sky'],value:2};
 state.plots[1].brown.push(land);
 for(const color of ['blue','utility','sky']){
  for(let i=0;i<2;i++)state.plots[0][color].push({id:color+i,colors:[color],type:'property'});
 }
 Object.assign(state,{actor:0,turn:1,phase:'pay',scores:[2,0,0,0],
  pending:{type:'pay',targets:[1,2],target:1,amount:3,remaining:3}});
 D.act(state,1,'pay:brown:dual');
 const restored=JSON.parse(JSON.stringify(state));
 assert.deepEqual(D.choices(restored,0).map(x=>x.id),['place:brown','place:sky']);
 assert.deepEqual(D.choices(restored,1),[]);
 assert.throws(()=>D.act(restored,0,'place:red'));
 D.act(restored,0,'place:sky');
 assert.equal(restored.phase,'over');
 assert.deepEqual(restored.winners,[0]);
 assert.deepEqual(restored.plots[0].sky.at(-1),land);
 assert.equal(restored.plots[1].brown.length,0);
 D.act(state,0,'place:brown');
 assert.equal(state.pending.remaining,1);
 assert.equal(state.turn,1);
 D.act(state,1,'settle');
 assert.equal(state.turn,2);
 assert.equal(state.phase,'respond');
});


test('Game33: non-acting player immediately wins on third different-color set received in a swap',()=>{
 const s=D.create({variant:'saudi-deal',rand:seeded(330117)});
 const land=(id,color)=>({id,type:'property',colors:[color],value:1,label:color});
 for(const color of ['blue','utility'])for(let i=0;i<2;i++)s.plots[1][color].push(land(color+i,color));
 s.plots[1].brown.push(land('recipient-brown','brown'));
 s.plots[1].sky.push(land('target-sky','sky'));
 s.plots[0].brown.push(land('actor-brown','brown'));
 assert.equal(D.complete(s,1),2);
 assert.equal(D.complete(s,0),0);
 Object.assign(s,{actor:0,turn:1,phase:'respond',pending:{
  type:'swap',targets:[1],target:1,cancelled:false,
  color:'sky',property:'target-sky',ownColor:'brown',ownProperty:'actor-brown'
 }});
 assert.ok(D.choices(s,1).some(x=>x.id==='accept'));
 D.act(s,1,'accept');
 assert.equal(s.phase,'over','any participant reaching third set ends the match on the transfer');
 assert.deepEqual(s.winners,[1],'recipient wins even when they are not the acting player');
 assert.equal(s.turn,1);
 assert.deepEqual(s.scores,[0,3,0,0]);
 assert.equal(D.complete(s,1),3);
 assert.ok(s.plots[1].brown.some(x=>x.id==='actor-brown'));
 assert.ok(s.plots[0].sky.some(x=>x.id==='target-sky'));
 assert.deepEqual(D.choices(s,1),[],'no fourth set can be collected after a winner');
});
test('Game33: Saudi Deal winner check does not change Monopo Deal actor-only settlement',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(33917)});
 const land=(id,color)=>({id,type:'property',colors:[color],value:1,label:color});
 for(const color of ['blue','utility'])for(let i=0;i<2;i++)s.plots[1][color].push(land(color+i,color));
 s.plots[1].brown.push(land('recipient-brown','brown'));
 s.plots[1].sky.push(land('target-sky','sky'));
 s.plots[0].brown.push(land('actor-brown','brown'));
 Object.assign(s,{actor:0,turn:1,phase:'respond',pending:{
  type:'swap',targets:[1],target:1,cancelled:false,
  color:'sky',property:'target-sky',ownColor:'brown',ownProperty:'actor-brown'
 }});
 D.act(s,1,'accept');
 assert.deepEqual(s.scores,[0,3,0,0]);
 assert.equal(s.phase,'action','Monopo Deal retains its pre-existing actor-only check contract');
 assert.equal(s.winners,undefined);
});
