'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Ronda=require('../src/engines/ronda');

const card=(r,s)=>({id:s+r,r,s,ronda:true});
test('Ronda Bwahad → Bkhamsa → Beshara captures transfer each time, paying 1 → 5 → 10',()=>{
 const s=Ronda.create({rand:()=>0.37});
 s.phase='play';s.turn=0;s.dealer=1;
 s.stock=[];s.hands=[[card(5,'H'),card(5,'C')],[card(5,'D')]];
 s.table=[card(5,'S'),card(12,'H')];s.captured=[[],[]];s.bonus=[0,0];
 s.last={p:1,card:card(5,'S'),picked:[],bonus:0};
 s.chain=null;s.lastCapture=null;s.scores=[0,0];s.moves=0;

 Ronda.play(s,0,'H5');
 assert.equal(s.chain.count,2);
 assert.equal(s.bonus[0],1,'Bwahad must score one, without Maysa since a card stays on table');
 assert.deepEqual(s.captured.map(h=>h.length),[2,0]);
 assert.deepEqual(s.table.map(c=>c.id),['H12']);

 Ronda.play(s,1,'D5');
 assert.equal(s.chain.count,3);
 assert.equal(s.bonus[0],0,'superseded Bwahad bonus must be removed');
 assert.equal(s.bonus[1],5,'Bkhamsa must score five');
 assert.deepEqual(s.captured.map(h=>h.length),[0,3]);

 Ronda.play(s,0,'C5');
 assert.equal(s.phase,'over');
 assert.equal(s.chain.count,4);
 assert.equal(s.bonus[0],10,'Beshara must score ten');
 assert.equal(s.bonus[1],0,'superseded Bkhamsa bonus must be removed');
 assert.equal(s.captured[0].length,5,'last capture also earns remaining table card');
 assert.deepEqual(s.scores,[15,0]);
 assert.deepEqual(s.winners,[0]);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});

test('Ronda Maysa adds one point only when a capture clears the table',()=>{
 const s=Ronda.create({rand:()=>0.51});
 s.turn=0;s.phase='play';s.stock=[card(3,'C')];
 s.hands=[[card(6,'H')],[card(4,'H')]];
 s.table=[card(6,'S'),card(7,'H'),card(10,'D')];
 s.chain=null;s.last=null;s.captured=[[],[]];s.bonus=[0,0];
 Ronda.play(s,0,'H6');
 assert.equal(s.table.length,0);
 assert.equal(s.bonus[0],1);
 assert.equal(s.last.bonus,1);
 assert.equal(s.last.picked.length,4);
 assert.deepEqual(s.captured.map(h=>h.length),[4,0]);
});

test('Ronda rejects illegal turn and foreign cards without modifying the active chain',()=>{
 const s=Ronda.create({rand:()=>0.37});
 s.turn=0;s.phase='play';s.stock=[card(8,'C')];
 s.hands=[[card(5,'H')],[card(5,'D')]];
 s.table=[card(5,'S'),card(12,'H')];
 s.captured=[[],[]];s.bonus=[0,0];s.last={p:1,card:card(5,'S'),picked:[],bonus:0};s.chain=null;s.lastCapture=null;
 const original=JSON.stringify(s);
 assert.throws(()=>Ronda.play(s,1,'D5'),/ليست ورقتك/);
 assert.equal(JSON.stringify(s),original,'wrong-turn action mutated game state');
 assert.throws(()=>Ronda.play(s,0,'D5'),/ليست ورقتك/);
 assert.equal(JSON.stringify(s),original,'foreign card mutated game state');
 Ronda.play(s,0,'H5');
 assert.equal(s.turn,1);
 const afterFirst=JSON.stringify(s);
 assert.throws(()=>Ronda.play(s,0,'H5'),/ليست ورقتك/);
 assert.equal(JSON.stringify(s),afterFirst,'repeated move mutated the capture chain');
 const restored=JSON.parse(JSON.stringify(s));
 Ronda.play(restored,1,'D5');
 assert.equal(restored.chain.count,3,'chain must survive serialization between turns');
 assert.equal(restored.bonus[0],0);
 assert.equal(restored.bonus[1],5);
 assert.deepEqual(restored.captured.map(h=>h.length),[0,3]);
});
