const {test}=require('node:test');
const assert=require('node:assert/strict');
const catalog=require('../src/catalog');
const engine=(file)=>require('../src/engines/'+file);
const table=engine('table'),puzzles=engine('puzzles');
const modules={
 tarneeb:engine('tarneeb'),trix:engine('trix'),domino:table.Domino,sevens:table.Sevens,oldmaid:table.Oldmaid,
 mines:puzzles.Mines,snakes:puzzles.Snakes,solitaire:puzzles.Solitaire,
 individual:engine('individual'),basra:engine('basra'),spider:engine('spider'),penalties:engine('penalties'),
 auction:engine('auction'),baloot:engine('baloot'),rummy:engine('rummy'),concan:engine('concan'),
 oono:engine('oono'),tonj:engine('tonj'),deal:engine('deal'),dama:engine('dama'),
 backgammon:engine('backgammon'),race:engine('race'),ronda:engine('ronda')
};
const mulberry=(seed)=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};
test('Fifty-game strict inventory: 50 unique named variants and no missing local engine',()=>{
 assert.equal(catalog.length,50);assert.equal(new Set(catalog.map(x=>x.id)).size,50);
 assert.ok(catalog.every(x=>x.status==='ready'));
 assert.ok(catalog.every(x=>x.engine==='chess'||typeof modules[x.engine]?.create==='function'));
});
for(const [index,g] of catalog.entries()){
 test('50-game serialization gate: '+String(index+1).padStart(2,'0')+' '+g.id,()=>{
  if(g.engine==='chess'){
   const {Chess}=require('chess.js'),game=new Chess();
   assert.equal(game.moves().length,20);assert.equal(game.isGameOver(),false);
   assert.equal(new Chess(game.fen()).fen(),game.fen());
   return;
  }
  const state=modules[g.engine].create({
   variant:g.id,complex:g.id.includes('complex'),partner:g.id.includes('partner'),rand:mulberry(1009+index)
  });
  assert.ok(state&&typeof state==='object',g.id+' lacks a game state');
  assert.equal(state.kind,g.engine,g.id+' wrong engine state kind');
  assert.ok(typeof state.phase==='string'&&state.phase.length>0,g.id+' lacks phase');
  if(typeof state.turn==='number')assert.ok(Number.isInteger(state.turn)&&state.turn>=0&&state.turn<8);
  if(Array.isArray(state.scores))assert.ok(state.scores.every(Number.isFinite),g.id+' invalid starting points');
  const serialized=JSON.stringify(state);
  const recovered=JSON.parse(serialized);
  assert.deepEqual(recovered,state,g.id+' state does not survive JSON reload');
  assert.ok(serialized.length<400000,g.id+' state excessive');
 });
}
