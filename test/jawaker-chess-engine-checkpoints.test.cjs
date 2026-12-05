const {test}=require('node:test'),assert=require('node:assert/strict');
const {Chess}=require('chess.js');

test('Chess standard opening has 20 legal white moves, checkmate, undo and promotion states',()=>{
 const s=new Chess();
 assert.equal(s.turn(),'w');
 assert.equal(s.moves().length,20);
 assert.equal(s.isGameOver(),false);
 const before=s.fen();
 const e=s.move('e4');
 assert.equal(e.san,'e4');
 assert.equal(s.turn(),'b');
 s.undo();
 assert.equal(s.fen(),before);
 for(const move of ['f3','e5','g4','Qh4#'])s.move(move);
 assert.equal(s.isCheckmate(),true);
 assert.equal(s.isGameOver(),true);
 assert.equal(s.turn(),'w');
});
