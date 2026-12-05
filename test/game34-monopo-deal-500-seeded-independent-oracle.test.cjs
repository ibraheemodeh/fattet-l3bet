'use strict';
/* Game34 Monopo Deal: Jawaker 4-player Monopoly Deal-like property card game.
 * Published Jawaker rules: https://blog.jawaker.com/monopo-deal-rules/
 * https://blog.jawaker.com/en/monopo-deal-rules-en/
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
 assert.equal(s.kind,'deal');assert.equal(s.variant,'monopo-deal');
 assert.equal(s.hands.length,4);assert.equal(s.banks.length,4);
 assert.equal(s.plots.length,4);assert.equal(s.buildings.length,4);
 assert.equal(s.scores.length,4);
 assert.ok(s.turn>=0&&s.turn<4&&s.actor>=0&&s.actor<4);
 assert.ok(s.left>=0&&s.left<=3);
 const cs=all(s);
 assert.equal(cs.length,originalSize,'every Monopo Deal card must be accounted for');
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
  assert.ok(s.scores[s.winners[0]]>=3,'the official three-set threshold is reached, even if an opponent completed four before their turn');
 }
}
test('Game34: official 4-seat 5-card Monopo Deal and 3 different color complete-set victory',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(34)});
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
test('Game34: legal draw five when hand empty, optional three actions and no further action after limit',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(334)});
 s.hands[0]=[];s.turn=0;s.actor=0;s.phase='draw';
 const before=s.stock.length;
 D.act(s,0,'draw');
 assert.equal(s.hands[0].length,5);
 assert.equal(s.stock.length,before-5);
 assert.equal(s.left,3);
 s.phase='action';s.left=0;
 assert.ok(D.choices(s,0).every(x=>x.id==='end'||x.id.startsWith('move:')));
});
test('Game34: no change payment — transfer full 5M even when debt only 2M',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(335)});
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
test('Game34: paying with a property updates completed sets for both payer and creditor immediately',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(336)});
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
test('Game34: Monopo house before hotel, both only on completed non-rail and non-utility sets',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(341)});
 s.phase='action';s.turn=0;s.actor=0;s.left=3;
 const l=(id,col)=>({id,type:'property',colors:[col],value:4,label:id});
 const house={id:'golden-house',type:'action',action:'house',value:3,label:'House'};
 const hotel={id:'golden-hotel',type:'action',action:'hotel',value:4,label:'Hotel'};
 s.hands[0]=[house,hotel];
 s.plots[0].blue=[l('blue1','blue'),l('blue2','blue')];
 s.plots[0].rail=Array.from({length:4},(_,i)=>l('rail'+i,'rail'));
 let ids=D.choices(s,0).map(x=>x.id);
 assert.ok(ids.includes('build:golden-house:blue'));
 assert.ok(!ids.includes('build:golden-hotel:blue'),'cannot hotel before house');
 assert.ok(!ids.includes('build:golden-house:rail'));
 assert.ok(!ids.includes('build:golden-hotel:rail'));
 D.act(s,0,'build:golden-house:blue');
 assert.equal(s.left,2);
 ids=D.choices(s,0).map(x=>x.id);
 assert.ok(ids.includes('build:golden-hotel:blue'));
 D.act(s,0,'build:golden-hotel:blue');
 assert.equal(s.left,1);
 assert.equal(s.buildings[0].blue.length,2);
 assert.equal(D.rent(s,0,'blue'),15); // blue 2 cards base=8 + house3 + hotel4
});
test('Game34: dual-color wild can move for free only on active owner turn',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(342)});
 const wild={id:'golden-wild',type:'property',colors:['brown','sky'],value:1,label:'Wild'};
 const land={id:'golden-brown',type:'property',colors:['brown'],value:1,label:'Brown'};
 s.phase='action';s.turn=0;s.actor=0;s.left=2;
 s.plots[0].brown=[land,wild];s.scores=[1,0,0,0];
 assert.ok(D.choices(s,0).some(x=>x.id==='move:brown:golden-wild:sky'));
 D.act(s,0,'move:brown:golden-wild:sky');
 assert.equal(s.left,2,'wild color change is free');
 assert.equal(s.plots[0].brown.length,1);assert.equal(s.plots[0].sky.length,1);
 assert.equal(s.scores[0],0);
 s.turn=1;s.actor=1;
 assert.ok(!D.choices(s,0).length,'cannot change a wild outside owner turn');
});
test('Game34: one stand-alone multicolor wild cannot collect rent and two doubles use three actions',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(343)});
 const wild={id:'solo-multicolor',type:'property',colors:['brown','sky'],value:0,label:'All'};
 const land=(id,col)=>({id,type:'property',colors:[col],value:4,label:id});
 const rent={id:'golden-rent',type:'rent',colors:['brown','blue'],value:1,label:'Rent'};
 const doub=i=>({id:'golden-double'+i,type:'action',action:'double',value:1,label:'Double'});
 s.phase='action';s.turn=0;s.actor=0;s.left=3;s.hands[0]=[rent,doub(1),doub(2)];
 s.plots[0].brown=[wild];
 assert.equal(D.rent(s,0,'brown'),0,'no rent on lone all-color wild property');
 assert.ok(!D.choices(s,0).some(x=>x.id.startsWith('rent:golden-rent:')&&x.id.includes(':brown:')));
 s.plots[0].blue=[land('blue1','blue'),land('blue2','blue')];
 const ids=D.choices(s,0).map(x=>x.id);
 assert.ok(ids.includes('rent:golden-rent:all:blue:0'));
 assert.ok(ids.includes('rent:golden-rent:all:blue:1'));
 assert.ok(ids.includes('rent:golden-rent:all:blue:2'));
 D.act(s,0,'rent:golden-rent:all:blue:2');
 assert.equal(s.left,0);
 assert.equal(s.pending.amount,D.meta.blue.rent[1]*4);
 assert.equal(s.phase,'respond');
});
test('Game34: 500 complete four-seat Monopo Deal matches, 106-card physical and three-land-set winning oracle',{timeout:450000},()=>{
 let games=0,actions=0,draws=0,pays=0,responses=0,restores=0,maxActions=0;
 for(let seed=1;seed<=500;seed++){
  const rng=seeded((seed*1000009+34)>>>0);
  let s=D.create({variant:'monopo-deal',rand:rng}),step=0;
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
  assert.equal(s.phase,'over','Monopo Deal four-seat match stalled seed '+seed);
  assert.equal(s.winners.length,1);
  assert.ok(s.scores[s.winners[0]]>=3,'the official three-set threshold is reached, even if an opponent completed four before their turn');
  games++;maxActions=Math.max(maxActions,step);
 }
 assert.equal(games,500);assert.ok(actions>25000&&restores>=500);
 console.log(JSON.stringify({game:34,games,actions,draws,pays,responses,restores,maxActions}));
});
test('Monopo opening and subsequent draws follow all four seats to the right of the dealer',()=>{
 const dealers=new Set();
 for(let seed=1;seed<=32;seed++){
  const s=D.create({variant:'monopo-deal',rand:seeded(seed)});
  dealers.add(s.dealer);
  for(let offset=1;offset<=4;offset++){
   const seat=(s.dealer+offset)%4;
   assert.equal(s.turn,seat);
   D.act(s,seat,'draw');
   D.act(s,seat,'end');
  }
 }
 assert.deepEqual([...dealers].sort(),[0,1,2,3]);
});
test('Monopo exchange completes an opponent set but victory waits until their turn starts',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(78)});
 const land=(color,id)=>({type:'property',colors:[color],value:1,id,label:id});
 Object.assign(s,{phase:'action',actor:0,turn:0});
 s.plots[1].blue=[land('blue','b1'),land('blue','b2')];
 s.plots[1].utility=[land('utility','u1'),land('utility','u2')];
 s.plots[1].brown=[land('brown','a')];
 s.plots[1].pink=[land('pink','offered')];
 s.plots[0].brown=[land('brown','received')];
 s.hands[0]=[{id:'swap',type:'action',action:'swap',value:3,label:'swap'}];
 D.act(s,0,'swap:swap:1:pink:offered:brown:received');
 D.act(s,1,'accept');
 assert.equal(s.scores[1],3);
 assert.equal(s.phase,'action');
 const stock=s.stock.length;
 D.act(s,0,'end');
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[1]);
 assert.equal(s.stock.length,stock);
 assert.deepEqual(D.choices(s,1),[]);
});

test('Monopo Deal: four completed genuine physical sets still meet the three-set victory threshold at next turn',()=>{
 const s=D.create({variant:'monopo-deal',rand:seeded(2234)});
 const expectedColors=['brown','blue','utility','rail'];
 for(const color of expectedColors){
  let needed=D.meta[color].need;
  for(const pile of [s.stock,...s.hands]){
   for(let i=pile.length-1;i>=0&&needed;i--){
    const card=pile[i];
    if(card.type==='property'&&card.colors.length===1&&card.colors[0]===color){
     s.plots[1][color].push(pile.splice(i,1)[0]);needed--;
    }
   }
  }
  assert.equal(needed,0,'actual physical cards must form a complete '+color+' set');
 }
 s.scores=[0,1,2,3].map(p=>D.complete(s,p));
 assert.equal(s.scores[1],4);
 assert.equal(all(s).length,106);
 assert.equal(new Set(all(s).map(c=>c.id)).size,106);
 s.actor=0;s.turn=0;s.phase='action';s.left=0;
 physical(s);
 assert.equal(s.phase,'action','opponent four-set victory waits for their own turn');
 D.act(s,0,'end');
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[1]);
 assert.equal(s.scores[1],4,'a player meeting the three-set threshold cannot become a non-winner for owning four');
 physical(s);
});
