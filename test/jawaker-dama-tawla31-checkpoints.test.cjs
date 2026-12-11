const {test}=require('node:test');
const assert=require('node:assert/strict');
const Dama=require('../src/engines/dama');
const Backgammon=require('../src/engines/backgammon');

test('Jawaker Dama: 8x8 board, 16 stones each, regular pieces move orthogonally forward',()=>{
 const s=Dama.create();assert.equal(s.board.length,64);
 assert.equal(s.board.filter(x=>x?.p===0).length,16);
 assert.equal(s.board.filter(x=>x?.p===1).length,16);
 const moves=Dama.legal(s,0);
 assert.ok(moves.length>0);
 assert.ok(moves.every(m=>m.taken.length===0));
 assert.ok(moves.every(m=>m.path.length===1&&Math.floor(m.path[0]/8)<=Math.floor(m.from/8)));
});

test('Jawaker Dama: taking maximum available stones is compulsory, no quiet moves on capture turn',()=>{
 const s=Dama.create();s.board=Array(64).fill(null);
 s.board[42]={p:0,king:false};s.board[41]={p:1,king:false};s.board[34]={p:1,king:false};s.board[18]={p:1,king:false};
 const moves=Dama.legal(s,0);assert.ok(moves.length>0);
 const max=Math.max(...moves.map(m=>m.taken.length));
 assert.ok(max>=2);assert.ok(moves.every(m=>m.taken.length===max));
});

test('Jawaker Tawla 31: starts with 15 stones on each side, 24 points, no opponent occupancy',()=>{
 const s=Backgammon.create({variant:'tawla31'});
 assert.equal(s.points.length,24);
 for(const p of [0,1])assert.equal(s.points.flat().filter(v=>v===p).length,15);
 assert.equal(s.bar[0],0);assert.equal(s.bar[1],0);
 assert.equal(s.off[0],0);assert.equal(s.off[1],0);
});
