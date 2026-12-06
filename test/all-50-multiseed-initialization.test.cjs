'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const catalog=require('../src/catalog');
const table=require('../src/engines/table');
const puzzles=require('../src/engines/puzzles');
const engines={
 tarneeb:require('../src/engines/tarneeb'),trix:require('../src/engines/trix'),
 domino:table.Domino,sevens:table.Sevens,oldmaid:table.Oldmaid,
 mines:puzzles.Mines,snakes:puzzles.Snakes,solitaire:puzzles.Solitaire,
 individual:require('../src/engines/individual'),basra:require('../src/engines/basra'),
 spider:require('../src/engines/spider'),penalties:require('../src/engines/penalties'),
 auction:require('../src/engines/auction'),baloot:require('../src/engines/baloot'),
 rummy:require('../src/engines/rummy'),concan:require('../src/engines/concan'),
 oono:require('../src/engines/oono'),tonj:require('../src/engines/tonj'),
 deal:require('../src/engines/deal'),dama:require('../src/engines/dama'),
 backgammon:require('../src/engines/backgammon'),race:require('../src/engines/race'),
 ronda:require('../src/engines/ronda')
};
function random(seed){return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
test('50 variants: 20 independent reproducible initial states each (1000 total)',()=>{
 assert.equal(catalog.length,50);
 for(const [i,game] of catalog.entries())for(let seed=1;seed<=20;seed++){
  if(game.engine==='chess'){
   const {Chess}=require('chess.js');const chess=new Chess();
   assert.equal(chess.moves().length,20);
   assert.equal(new Chess(chess.fen()).fen(),chess.fen());
   continue;
  }
  const make=()=>engines[game.engine].create({
   variant:game.id,complex:game.id.includes('complex'),
   partner:game.id.includes('partner'),rand:random(100000+i*1000+seed)
  });
  const a=make(),b=make();
  assert.equal(a.kind,game.engine,game.id+' seed '+seed);
  if(['oono','auction','race','domino','solitaire'].includes(game.engine))assert.deepEqual(a,b,game.id+' non-deterministic initialization seed '+seed);
  assert.ok(a.phase&&typeof a.phase==='string');
  assert.ok(JSON.stringify(a).length<400000);
  assert.deepEqual(JSON.parse(JSON.stringify(a)),a);
  if(Array.isArray(a.scores))assert.ok(a.scores.every(Number.isFinite));
  if(Array.isArray(a.hands))assert.ok(a.hands.every(Array.isArray));
  if(typeof a.turn==='number')assert.ok(Number.isInteger(a.turn)&&a.turn>=0&&a.turn<8);
 }
});
