const {test}=require('node:test'),assert=require('node:assert/strict');
const catalog=require('../src/catalog');
const table=require('../src/engines/table'),puzzles=require('../src/engines/puzzles');
const engines={
 tarneeb:require('../src/engines/tarneeb'),
 individual:require('../src/engines/individual'),
 trix:require('../src/engines/trix'),
 rummy:require('../src/engines/rummy'),
 auction:require('../src/engines/auction'),
 baloot:require('../src/engines/baloot'),
 penalties:require('../src/engines/penalties'),
 basra:require('../src/engines/basra'),
 domino:table.Domino,sevens:table.Sevens,oldmaid:table.Oldmaid,
 oono:require('../src/engines/oono'),
 race:require('../src/engines/race'),
 backgammon:require('../src/engines/backgammon'),
 dama:require('../src/engines/dama'),
 deal:require('../src/engines/deal'),
 tonj:require('../src/engines/tonj'),
 ronda:require('../src/engines/ronda'),
 concan:require('../src/engines/concan'),
 snakes:puzzles.Snakes
};
const singlePlayer={chess:'chess and chess UI/legality suites',mines:'Mines core and clue regression suites',solitaire:'Solitaire stock/undo/UI suites',spider:'Spider sequence/undo/UI suites'};
const seeded=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
test('Automated match matrix accounts for every game; solo engines require separate dedicated tests',()=>{
 assert.equal(catalog.length,50);
 assert.ok(catalog.every(g=>singlePlayer[g.engine]||typeof engines[g.engine]?.bot==='function'));
});
for(const [idx,g] of catalog.entries()){
 if(singlePlayer[g.engine])continue;
 test('Full-match completion by catalog title '+String(idx+1).padStart(2,'0')+' '+g.id,()=>{
  const E=engines[g.engine];
  let s=E.create({variant:g.id,complex:g.id.includes('complex'),partner:g.id.includes('partner'),rand:seeded(947+idx)});
  let steps=0,rounds=0;
  const MAX=21000;
  while(s.phase!=='over'&&steps++<MAX){
   if(steps%47===0)s=JSON.parse(JSON.stringify(s));
   if(s.phase==='roundEnd'){
    assert.equal(typeof E.next,'function',g.id+' no round transition');
    E.next(s);rounds++;continue;
   }
   const beforePhase=s.phase,beforeTurn=s.turn,beforeRounds=s.round;
   E.bot(s);
   assert.ok(s&&typeof s.phase==='string',g.id+' bot deleted state');
   assert.ok(!Array.isArray(s.scores)||s.scores.every(Number.isFinite),g.id+' invalid scores');
   if(steps%500===0){
    assert.ok(s.phase!=='undefined');
    assert.ok(s.phase!==beforePhase||s.turn!==beforeTurn||s.round!==beforeRounds||g.engine==='rummy'||g.engine==='deal'||g.engine==='baloot',g.id+' bot did not progress');
   }
  }
  assert.equal(s.phase,'over',g.id+' did not finish after '+MAX+' actions; phase='+s.phase+' round='+s.round);
  assert.ok(s.draw||Array.isArray(s.winners)&&s.winners.length>0,g.id+' ended without outcome');
  assert.ok(steps>0);
 });
}
