const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles');

test('classic Snakes and Ladders remains four-player dice and jump game',()=>{
 const s=Snakes.create();
 assert.equal(s.variant,'classic');assert.equal(s.positions.length,4);
 Snakes.roll(s,0,1);assert.equal(s.positions[0],38);assert.equal(s.turn,1);
 assert.throws(()=>Snakes.activate(s,1,'shield'));
});

test('Jawaker-inspired practice supports two and four players, with clearly separate custom obstacles and cards',()=>{
 for(const players of [2,4]){
   const s=Snakes.create({variant:'jawaker-practice',players});
   assert.equal(s.positions.length,players);
   assert.equal(s.held.length,players);
   assert.equal(s.usedPower,false);
   assert.ok(Object.keys(s.obstacles).length>=3);
   assert.ok(Object.keys(s.powerSpots).length>=7);
 }
});

test('practice power pickup is limited to one held card at a time',()=>{
 const s=Snakes.create({variant:'jawaker-practice'});
 s.positions[0]=6;Snakes.roll(s,0,1);
 assert.equal(s.held[0],'advance');
 s.positions[0]=17;s.turn=0;Snakes.roll(s,0,1);
 assert.equal(s.held[0],'advance');
});

test('practice action card can be activated once before a dice roll, but never by other player',()=>{
 const s=Snakes.create({variant:'jawaker-practice'});
 s.held[0]='double';assert.throws(()=>Snakes.activate(s,1,'double'));
 Snakes.activate(s,0,'double');
 assert.equal(s.usedPower,true);
 assert.throws(()=>Snakes.activate(s,0,'double'));
 Snakes.roll(s,0,3);
 assert.equal(s.positions[0],6);
 assert.equal(s.turn,1);assert.equal(s.usedPower,false);
});

test('practice shield avoids negative snake and obstacles; thorn and push act separately',()=>{
 const s=Snakes.create({variant:'jawaker-practice'});
 s.positions[0]=15;Snakes.roll(s,0,1);
 assert.equal(s.positions[0],6);
 s.turn=0;s.positions[0]=12;Snakes.roll(s,0,1);
 assert.equal(s.positions[0],12);
 s.turn=0;s.positions[0]=38;Snakes.roll(s,0,1);
 assert.equal(s.positions[0],40);
 s.turn=0;s.positions[0]=15;s.held[0]='shield';Snakes.activate(s,0,'shield');
 Snakes.roll(s,0,1);assert.equal(s.positions[0],16);
});

test('practice power cards support advance, reverse, storm, red and swap with no illegal extra activation',()=>{
 let s=Snakes.create({variant:'jawaker-practice'});s.positions[0]=30;s.held[0]='advance';
 Snakes.activate(s,0,'advance',2);assert.equal(s.positions[0],32);
 assert.equal(s.held[0],'double'); // newly collected at configured practice square 32
 assert.throws(()=>Snakes.activate(s,0,'storm'));
 Snakes.roll(s,0,1);assert.equal(s.usedPower,false);
 s=Snakes.create({variant:'jawaker-practice'});s.held[0]='reverse';Snakes.activate(s,0,'reverse');Snakes.roll(s,0,2);assert.equal(s.turn,3);
 s=Snakes.create({variant:'jawaker-practice'});s.held[0]='storm';Snakes.activate(s,0,'storm');Snakes.roll(s,0,1);assert.equal(s.positions[0],1);
 s=Snakes.create({variant:'jawaker-practice'});s.held=['red','shield','advance','double'];Snakes.activate(s,0,'red');assert.deepEqual(s.held,[null,null,null,null]);
 s=Snakes.create({variant:'jawaker-practice'});s.positions=[5,10,15,20];s.held[0]='swap';Snakes.activate(s,0,'swap',1,()=>0);assert.deepEqual([...s.positions].sort((a,b)=>a-b),[5,10,15,20]);assert.notDeepEqual(s.positions,[5,10,15,20]);
});

test('practice reject invalid actions without altering game state',()=>{
 const s=Snakes.create({variant:'jawaker-practice'});s.held[0]='advance';
 const before=JSON.stringify(s);
 assert.throws(()=>Snakes.activate(s,0,'advance',4));
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>Snakes.roll(s,1,3));
 assert.equal(JSON.stringify(s),before);
});

test('practice normal bot turn progresses with cards without freezing match',()=>{
 const s=Snakes.create({variant:'jawaker-practice'});s.turn=1;s.held[1]='double';
 Snakes.bot(s);assert.equal(s.turn,2);assert.equal(s.held[1],null);
});

test('practice advance card respects exact-square finish rather than clamping an overshoot',()=>{
 const overshoot=Snakes.create({variant:'jawaker-practice',players:2});
 overshoot.positions[0]=98;
 overshoot.held[0]='advance';
 Snakes.activate(overshoot,0,'advance',3);
 assert.equal(overshoot.phase,'play','overshooting an advance must not end the game');
 assert.equal(overshoot.positions[0],98,'overshooting an advance must leave the pawn in place');
 assert.deepEqual(overshoot.moves.at(-1),{p:0,n:0,from:98,land:101,to:98,power:'advance',obstacle:null,card:null});
 assert.equal(overshoot.usedPower,true,'advance card is still consumed for this turn');
 assert.deepEqual(JSON.parse(JSON.stringify(overshoot)),overshoot);
 Snakes.roll(overshoot,0,1);
 assert.equal(overshoot.positions[0],99,'player may still roll after using the card');

 const exact=Snakes.create({variant:'jawaker-practice',players:2});
 exact.positions[0]=98;
 exact.held[0]='advance';
 Snakes.activate(exact,0,'advance',2);
 assert.equal(exact.positions[0],100);
 assert.equal(exact.phase,'over');
 assert.deepEqual(exact.winners,[0]);
 assert.throws(()=>Snakes.roll(exact,0,1),/رمية غير صالحة/,'finished game may not accept another roll');
});

test('Game49 CPU chooses the exact winning advance distance near square 100',()=>{
 for(const [position,expected] of [[97,3],[98,2],[99,1]]){
  const s=Snakes.create({variant:'jawaker-practice',players:2});
  s.turn=1;s.positions[1]=position;s.held[1]='advance';
  Snakes.bot(s);
  assert.equal(s.positions[1],100,`CPU should finish from square ${position}`);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[1]);
  assert.equal(s.moves.at(-1).n,0,'win occurs on the advance card rather than a dice roll');
  assert.equal(s.moves.at(-1).land,100);
 }
});


test('Game49 shield preserves beneficial bouncer movement while blocking traps and snakes',()=>{
 const guarded=Snakes.create({variant:'jawaker-practice'});
 guarded.positions[0]=38;guarded.held[0]='shield';
 Snakes.activate(guarded,0,'shield');
 Snakes.roll(guarded,0,1);
 assert.equal(guarded.positions[0],40,'bouncer at 39 must advance to 40 even with shield');
 assert.equal(guarded.moves.at(-1).obstacle,'push');
 assert.equal(guarded.shield,false,'protection ends with the turn');

 for(const [from,land] of [[12,13],[26,27],[15,16]]){
  const s=Snakes.create({variant:'jawaker-practice'});
  s.positions[0]=from;s.held[0]='shield';
  Snakes.activate(s,0,'shield');Snakes.roll(s,0,1);
  assert.equal(s.positions[0],land,'shield keeps harmful obstacle suppressed at '+land);
 }
 const plain=Snakes.create({variant:'jawaker-practice'});
 plain.positions[0]=38;Snakes.roll(plain,0,1);
 assert.equal(plain.positions[0],40,'existing unshielded bouncer behavior is unchanged');
});
