const {test}=require('node:test');
const assert=require('node:assert/strict');
const Baloot=require('../src/engines/baloot');
const Trix=require('../src/engines/trix');
const Rummy=require('../src/engines/rummy');
const Race=require('../src/engines/race');
const Cards=require('../src/engines/cards');
const card=(s,r)=>({id:s+r,s,r});

test('Baloot official projects: Hukm K-Q-J-10 is 100, San four aces 400, and Sun cannot declare five-card 100',()=>{
 const cards=[card('S',10),card('S',11),card('S',12),card('S',13)];
 const state={hands:[cards,[],[],[]],mode:'hukm'};
 assert.ok(Baloot.projectOptions(state,0).some(p=>p.rank===100&&p.cards.length===4));
 state.mode='sun';
 assert.ok(!Baloot.projectOptions(state,0).some(p=>p.rank===100));
 state.hands[0]=Cards.suits.map(s=>card(s,14));
 assert.ok(Baloot.projectOptions(state,0).some(p=>p.rank===400));
 state.mode='hukm';
 assert.ok(Baloot.projectOptions(state,0).some(p=>p.rank===100));
});
test('Baloot: three- and four-card projects can never reuse a card in same declaration choice',()=>{
 const s=Baloot.create();s.phase='declare';s.mode='hukm';s.trump='S';s.turn=0;
 s.hands[0]=[7,8,9,10,11,12,13,14].map(n=>card('S',n));
 const options=Baloot.choices(s,0).filter(o=>o.id.startsWith('declare:'));
 assert.ok(options.some(o=>o.id.includes(',')));
 for(const option of options){
   const ids=option.id.slice('declare:'.length).split(',').filter(Boolean);
   const projects=Baloot.projectOptions(s,0).filter(p=>ids.includes(p.id));
   const cards=projects.flatMap(p=>p.cards);
   assert.equal(cards.length,new Set(cards).size,option.id);
   assert.ok(projects.length<=2);
 }
});
test('Trix doubled King of Hearts: catcher loses 150, declarer receives 75',()=>{
 const s=Trix.create();s.king=0;s.turn=0;Trix.choose(s,0,'king');
 s.hands=[[card('H',13)],[card('H',14)],[card('H',2)],[card('H',3)]];
 Trix.double(s,0,['H13']);for(let p=1;p<4;p++)Trix.double(s,p,[]);
 assert.equal(s.phase,'play');
 for(const [p,id] of [[0,'H13'],[1,'H14'],[2,'H2'],[3,'H3']])Trix.play(s,p,id);
 assert.equal(s.turn,1);
 Trix.collect(s);
 assert.equal(s.scores[0],75);
 assert.equal(s.scores[1],-150);
 assert.equal(s.scores[2],0);
 assert.equal(s.scores[3],0);
 assert.equal(s.history.at(-1).contract,'king');
});
test('Trix: each captured diamond costs ten; every completed trick costs fifteen in Ltoosh',()=>{
 const s=Trix.create();s.contract='diamonds';s.hands=[[card('D',2)],[card('D',3)],[card('D',4)],[card('D',5)]];s.turn=0;s.phase='play';
 for(const [p,id] of [[0,'D2'],[1,'D3'],[2,'D4'],[3,'D5']])Trix.play(s,p,id);
 assert.equal(s.delta[3],-40);
 const t=Trix.create();t.contract='tricks';t.hands=[[card('H',2)],[card('H',3)],[card('H',4)],[card('H',5)]];t.turn=0;t.phase='play';
 for(const [p,id] of [[0,'H2'],[1,'H3'],[2,'H4'],[3,'H5']])Trix.play(t,p,id);
 assert.equal(t.delta[3],-15);
});
test('Hand: invalid duplicate natural cards cannot form a set, natural three-card runs pass',()=>{
 const s=Rummy.create({variant:'hand'});
 const a=card('H',8),duplicate={...a,id:'copy'};
 assert.equal(Rummy.analyze(s,[a,duplicate,card('D',8)]),null);
 const valid=Rummy.analyze(s,[card('H',8),card('H',9),card('H',10)]);
 assert.equal(valid.type,'run');
 assert.equal(valid.assigned.length,3);
 assert.equal(valid.value,27);
});
test('Jackaroo vs Jackaroo Complex: King only releases home in standard, moves thirteen in Complex',()=>{
 for(const [variant,shouldHaveMove] of [['jackaroo',false],['jackaroo-complex',true]]){
   const s=Race.create({variant});s.turn=0;
   s.hands[0]=[card('S',13)];s.positions[0][0]=1;
   const opts=Race.choices(s,0).map(o=>o.id);
   assert.equal(opts.some(id=>id==='S13:0:0:13'),shouldHaveMove);
   assert.ok(opts.some(id=>id.startsWith('S13:out:')));
 }
});
