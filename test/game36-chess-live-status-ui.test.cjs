'use strict';
/* Game36 original chess UI status regression.
 * Never instruct the human to defend their own king if Black is in check.
 * No copyrighted Jawaker assets. Rules:
 * https://blog.jawaker.com/chess-rules/
 * https://blog.jawaker.com/en/chess-rules-en/
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Chess}=require('chess.js');
const app=fs.readFileSync(path.resolve(__dirname,'../src/app.js'),'utf8');
const source=app.match(/function chessView\(s\)\{[\s\S]*?(?=\nfunction chessFinish)/)?.[0];
assert.ok(source,'chessView original UI function not found');
const view=new Function('getChess','esc','data','selection','chessClockText',
  source+';return chessView;');
function headline(fen,{phase='play',winners,draw=false}={}){
 const c=new Chess(fen);
 const state={kind:'chess',phase,turn:c.turn()==='w'?0:1,moves:[],draw,winners,clock:{remaining:[600000,600000]}};
 const html=view(()=>c,String,{profile:{name:'Offline Tester'}},null,()=> '10:00')(state);
 assert.equal((html.match(/data-square=/g)||[]).length,64,'the original 64-square board must be rendered');
 const match=html.match(/<aside class="chess-info">[\s\S]*?<h2>([^<]+)<\/h2>/);
 assert.ok(match,'original chess heading missing');
 return match[1];
}
test('Game36 human white king in check displays self-defense instruction',()=>{
 assert.equal(headline('4k3/4r3/8/8/8/8/8/4K3 w - - 0 1'),'كش! احمِ ملكك');
});
test('Game36 opponent black king in check displays opponent-specific warning',()=>{
 assert.equal(headline('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1'),'كش على ملك الأسود');
});
test('Game36 terminal draw and decisive result display correct headline',()=>{
 assert.equal(headline('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',{phase:'over',draw:true,winners:[]}), 'تعادل');
 assert.equal(headline(new Chess().fen(),{phase:'over',winners:[0]}), 'فاز الأبيض');
 assert.equal(headline(new Chess().fen(),{phase:'over',winners:[1]}), 'فاز الأسود');
});
