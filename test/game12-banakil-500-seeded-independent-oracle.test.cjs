'use strict';
/*
 * Game12 Banakil vs official Jawaker rules:
 * Arabic https://blog.jawaker.com/banakil-rules/
 * English https://blog.jawaker.com/en/banakil-rules-en/
 * Hand finish 51/102 uses Arabic official wording; English contains a
 * contradictory explanation and must be disclosed, not silently resolved.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy.js');
const C=require('../src/engines/cards.js');
const randFrom=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const points=c=>c.joker?4:c.r===2?2:c.r>=7?1:0.5;
function cards(s){return [...s.hands.flat(),...s.stock,...s.discard,...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];}
function conserved(s){const a=cards(s);assert.equal(a.length,106);assert.equal(new Set(a.map(x=>x.id)).size,106);assert.equal(a.filter(x=>x.joker).length,2);assert.equal(a.filter(x=>x.r===2).length,8);}
function dealCheck(s,n){assert.equal(s.players,n);assert.equal(s.partner,n===4);assert.equal(s.hands.length,n);assert.equal(s.hands.filter(h=>h.length===19).length,1);assert.equal(s.hands.filter(h=>h.length===18).length,n-1);assert.equal(s.stock.length,106-18*n-1);assert.equal(s.phase,'discardFirst');conserved(s);}
function oracle(s,before,round){
 const h=s.history.at(-1);assert.equal(h.round,round);
 assert.deepEqual(s.scores,before.map((v,i)=>v+h.delta[i]));
 assert.ok(s.scores.every(Number.isFinite));
 if(h.winner===null){assert.deepEqual(h.delta,Array(s.players).fill(0));return false;}
 const w=h.winner,hand=s.openedTurn[w]===s.turnNumber&&!s.added[w];
 const expected=Array(s.players).fill(0);
 if(hand){
  const rivalOpened=s.opened.some((v,i)=>i%2!==w%2&&v);
  expected[w]=rivalOpened?51:102;
 }else{
  for(let i=0;i<s.players;i++){
   const melded=s.melds.filter(g=>g.owner===i).flatMap(g=>g.cards);
   expected[i]=melded.reduce((t,c)=>t+points(c),0)-s.hands[i].reduce((t,c)=>t+points(c),0);
  }
  expected[w]+=20;
 }
 assert.deepEqual(h.delta,expected,'published Arabic Banakil point oracle');
 return true;
}
test('Game12: two and four player initial 106-card deal; 150/222 score thresholds',()=>{
 for(const n of [2,4]){
  const s=R.create({variant:'banakil',players:n,rand:randFrom(123+n)});
  dealCheck(s,n);
  s.scores=n===2?[149.5,0]:[120,0,101.5,0];
  R.finish(s,null);
  assert.equal(s.phase,'roundEnd');
  s.scores=n===2?[150,0]:[120,0,102,0];
  R.finish(s,null);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,n===2?[0]:[0,2]);
  assert.equal(s.draw,false);
 }
 for(const invalid of [1,3,5,6,'2',NaN])assert.throws(()=>R.create({variant:'banakil',players:invalid}));
});
test('Game12: official card values and 3/A sets plus one-two one-joker wildcards',()=>{
 const s=R.create({variant:'banakil',players:2});
 const take=id=>C.deck().find(x=>x.id===id);
 assert.equal(R.analyze(s,['H3','H4','H5'].map(take)).value,1.5);
 assert.equal(R.analyze(s,['S3','H3','C3'].map(take)).value,1.5);
 assert.equal(R.analyze(s,['H9','H10','H11'].map(take)).value,3);
 assert.equal(R.analyze(s,['H13','H14','S2'].map(take)).value,4);
 assert.equal(R.analyze(s,['H3','H4','S2'].map(take)).value,3);
 assert.equal(R.analyze(s,['H3','H4','S2','RJ0'].map(x=>x==='RJ0'?{id:'RJ0',r:16,s:'R',joker:true}:take(x))).value,7);
 assert.equal(R.analyze(s,['S4','H4','C4'].map(take)),null);
 assert.equal(R.analyze(s,['S2','H2','C4','C5'].map(take)),null);
});
test('Game12: laying entire hand as a set is a legal winning move (not forced to keep a discard)',()=>{
 const s=R.create({variant:'banakil',players:2,rand:randFrom(12)});
 s.phase='meld';s.turn=0;s.turnNumber=8;
 s.hands[0]=['H3','H4','H5'].map(id=>C.deck().find(c=>c.id===id));
 R.stage(s,0,s.hands[0].map(c=>c.id));
 assert.equal(s.hands[0].length,0);
 assert.equal(s.pending.length,1);
 R.commit(s,0);
 assert.equal(s.history.at(-1).winner,0);
 assert.equal(s.history.at(-1).delta[0],102);
 assert.ok(['roundEnd','over'].includes(s.phase));
});
test('Game12: a Banakil 2-wild shifts within a legal run when natural replacement is extended',()=>{
 const s=R.create({variant:'banakil',players:4,rand:randFrom(55)});
 const take=id=>C.deck().find(c=>c.id===id);
 const groupCards=['H7','H8','S2','H10'].map(take);
 const model=R.analyze(s,groupCards);
 const oldRank=model.assigned.find(c=>c.id==='S2').r;
 assert.equal(oldRank,9);
 s.phase='meld';s.turn=0;s.opened[0]=true;
 s.hands[0]=['H9','D3'].map(take);
 s.melds=[{owner:0,cards:groupCards,model}];
 R.extension(s,0,0,['H9']);
 assert.equal(s.hands[0].length,1);
 assert.ok(R.analyze(s,s.melds[0].cards));
 const newRank=s.melds[0].model.assigned.find(c=>c.id==='S2').r;
 assert.notEqual(newRank,oldRank,'two shifts to legal adjacent rank without being replaced');
 assert.ok(s.melds[0].cards.some(c=>c.id==='S2'));
});
test('Game12: final card may finish by extending a valid existing Banakil sequence',()=>{
 const s=R.create({variant:'banakil',players:2,rand:randFrom(56)});
 const take=id=>C.deck().find(c=>c.id===id);
 const cards=['H8','H9','H10'].map(take);
 s.phase='meld';s.turn=0;s.turnNumber=7;s.opened[0]=true;s.openedTurn[0]=1;
 s.hands[0]=[take('H11')];
 s.melds=[{owner:0,cards,model:R.analyze(s,cards)}];
 R.extension(s,0,0,['H11']);
 assert.equal(s.hands[0].length,0);
 assert.equal(s.history.at(-1).winner,0);
 assert.ok(['roundEnd','over'].includes(s.phase));
});
test('Game12: Banakil may draw from discard without automatic forced meld in both modes',()=>{
 for(const n of [2,4]){
  const s=R.create({variant:'banakil',players:n,rand:randFrom(100+n)});
  const first=s.hands[0].at(-1).id;R.discard(s,0,first);
  const turn=s.turn;
  assert.equal(s.phase,'draw');
  assert.ok(R.choices(s,turn).some(x=>x.id==='draw:discard'));
  const picked=s.discard.at(-1).id;
  R.draw(s,turn,'discard');
  assert.equal(s.mustMeld,false);
  assert.equal(s.phase,'meld');
  assert.ok(s.hands[turn].some(c=>c.id===picked));
  const before=s.history.length;
  R.discard(s,turn,picked);
  assert.equal(s.history.length,before);
  conserved(s);
 }
});
test('Game12: independent instant-hand score: Arabic 51 when rival laid down, 102 otherwise',()=>{
 for(const n of [2,4]){
  for(const rivalOpened of [false,true]){
   const s=R.create({variant:'banakil',players:n,rand:randFrom(n)});
   s.scores=Array(n).fill(0);
   s.hands[0]=[];s.openedTurn[0]=s.turnNumber;s.added[0]=false;
   s.opened=Array(n).fill(false);
   if(rivalOpened)s.opened[1]=true;
   R.finish(s,0);
   const expected=Array(n).fill(0);expected[0]=rivalOpened?51:102;
   assert.deepEqual(s.history.at(-1).delta,expected);
  }
 }
});
test('Game12: 500 seeded full Banakil matches (250 solo and 250 partner), reference scorer and conservation',{timeout:450000},()=>{
 let matches=0,rounds=0,actions=0,won=0,unresolved=0,reloads=0;
 for(const n of [2,4])for(let seed=1;seed<=250;seed++){
  const rnd=randFrom((seed*1000009+n*7717)>>>0);
  let s=R.create({variant:'banakil',players:n,rand:rnd}),old=[...s.scores],lastRound=0,steps=0;
  dealCheck(s,n);
  while(s.phase!=='over'&&steps++<30000){
   if(s.phase==='roundEnd'){R.next(s,rnd);dealCheck(s,n);old=[...s.scores];continue;}
   R.bot(s,rnd);actions++;
   if(steps%139===0){conserved(s);s=JSON.parse(JSON.stringify(s));reloads++;}
   if(s.history.length>lastRound){
    if(oracle(s,old,lastRound+1))won++;else unresolved++;
    rounds++;lastRound=s.history.length;
   }
  }
  assert.ok(steps<30000,'Banakil blocked mode='+n+' seed='+seed);
  assert.equal(s.phase,'over');
  const scores=s.partner?[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]]:s.scores;
  assert.ok(Math.max(...scores)>=(s.partner?222:150));
  assert.deepEqual(s.winners,Array.from({length:n},(_,i)=>i).filter(i=>scores[s.partner?i%2:i]===Math.max(...scores)));
  conserved(s);
  matches++;
 }
 assert.equal(matches,500);
 assert.ok(rounds>=500);
 assert.ok(actions>5000);
 assert.ok(won>0);
 assert.ok(reloads>0);
 console.log(JSON.stringify({game:12,matches,rounds,actions,won,unresolved,reloads}));
});
