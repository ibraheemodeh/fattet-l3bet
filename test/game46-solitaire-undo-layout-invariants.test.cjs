'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles.js');
const START=1_000_000;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const clone=x=>JSON.parse(JSON.stringify(x));
const allCards=s=>[...s.stock,...s.waste,...s.tableau.flat(),...s.foundations.flat()];
const variants=['classic','jawaker-timed-practice'];

for(const variant of variants){
 test('Game46: impossible but physically unique Solitaire layouts cannot poison undo ('+variant+')',()=>{
  const mutations={
   'face-up stock':old=>{old.stock[0].up=true;},
   'face-down waste':old=>{old.waste[0].up=false;},
   'wrong-suit foundation':old=>{
    const at=old.stock.findIndex(c=>c.s!=='S');
    assert.ok(at>=0);
    old.foundations[0].push({...old.stock.splice(at,1)[0],up:true});
   },
   'wrong-rank foundation':old=>{
    const at=old.stock.findIndex(c=>c.s==='S'&&c.r!==14);
    assert.ok(at>=0);
    old.foundations[0].push({...old.stock.splice(at,1)[0],up:true});
   },
   'face-down tableau top':old=>{old.tableau[6].at(-1).up=false;},
   'discontinuous revealed tableau':old=>{old.tableau[6][0].up=true;},
   'missing tableau visibility':old=>{delete old.tableau[6].at(-1).up;}
  };
  for(const [i,[name,mutate]] of Object.entries(mutations).entries()){
   const s=Solitaire.create({variant,now:START,rand:rng(46100)});
   Solitaire.draw(s,START+1000);
   Solitaire.draw(s,START+2000);
   const old=JSON.parse(s.undos.at(-1));
   assert.equal(allCards(old).length,52);
   mutate(old);
   assert.equal(allCards(old).length,52,name);
   assert.equal(new Set(allCards(old).map(c=>c.id)).size,52,name+' has unique cards');
   s.undos[s.undos.length-1]=JSON.stringify(old);
   const unchanged=JSON.stringify(s);
   assert.throws(()=>Solitaire.undo(s,START+180000),/سجل تراجع السوليتير غير صالح/,name);
   assert.equal(JSON.stringify(s),unchanged,name+' changed live game');
   assert.equal(s.undos.length,2,name+' consumed history');
  }
 });
}

test('Game46: 100 seeded timed real-play snapshots preserve legal stock, waste, tableau and foundation layout after every undo',()=>{
 let moves=0,undos=0;
 for(let seed=1;seed<=100;seed++){
  const random=rng(seed+10000),s=Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:rng(seed+30000)});
  const opening=clone(s);
  let steps=0;
  for(let attempt=0;attempt<80;attempt++){
   const from=[{type:'waste'},...Array.from({length:7},(_,index)=>({type:'tableau',index})),...Array.from({length:4},(_,index)=>({type:'foundation',index}))];
   const to=[...Array.from({length:7},(_,index)=>({type:'tableau',index})),...Array.from({length:4},(_,index)=>({type:'foundation',index}))];
   const valid=[];
   for(const a of from)for(const b of to)if(Solitaire.canMove(s,a,b))valid.push({a,b});
   const oldCount=s.undos.length;
   if(valid.length&&random()<.55){
    const action=valid[Math.floor(random()*valid.length)];
    Solitaire.move(s,action.a,action.b,START+attempt*1000);
    moves++;
   }else Solitaire.draw(s,START+attempt*1000);
   if(s.undos.length!==oldCount){steps++;undos++;}
   const cards=allCards(s);
   assert.equal(cards.length,52,'physical deck seed '+seed+' step '+attempt);
   assert.equal(new Set(cards.map(c=>c.id)).size,52);
  }
  let restored=clone(s);
  for(let step=steps;step>0;step--){
   Solitaire.undo(restored,START+90000);
   assert.equal(restored.undos.length,step-1,'undo seed '+seed+' step '+step);
   assert.equal(allCards(restored).length,52);
   assert.equal(new Set(allCards(restored).map(c=>c.id)).size,52);
  }
  assert.deepEqual([restored.stock,restored.waste,restored.tableau,restored.foundations],
    [opening.stock,opening.waste,opening.tableau,opening.foundations], 'restore original deck seed '+seed);
  assert.equal(restored.timeRemaining,150);
  assert.equal(restored.deadlineAt,START+240000);
 }
 assert.ok(moves>100,'must exercise real foundation/tableau moves');
 assert.ok(undos>5000,'must exercise sustained draw/move undo');
});
