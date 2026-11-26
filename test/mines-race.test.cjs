const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Mines}=require('../src/engines/puzzles');
const {harness}=require('./harness.cjs');

test('Mines race starts with matching boards, forty mines and three independent lives',()=>{
 const s=Mines.createRace(0);
 const [human,bot]=s.players;
 assert.equal(s.deadline,300000);
 assert.equal(human.cells.length,250);
 assert.equal(human.cells.filter(c=>c.mine).length,40);
 assert.deepEqual(human.cells,bot.cells);
 assert.ok(human.cells.some(c=>c.open));
 assert.deepEqual(s.scores,[0,0]);
 const mines=human.cells.flatMap((c,i)=>c.mine?[i]:[]);
 for(const i of mines.slice(0,3))Mines.raceOpen(s,0,i,1000);
 assert.equal(human.lives,0);
 assert.equal(bot.lives,3);
 assert.deepEqual(s.scores,[-300,0]);
 assert.equal(s.phase,'play');
 assert.ok(mines.every(i=>!bot.cells[i].open));
 Mines.raceOpen(s,0,mines[3],1000);
 assert.equal(human.cells[mines[3]].open,false);
});

test('a numbered square opens unmarked neighbors only after the flags match',()=>{
 const s=Mines.createRace(0);
 const cells=s.players[0].cells;
 const clue=cells.findIndex((c,i)=>c.open&&c.n&&Mines.neighbors(s,i).some(j=>!cells[j].mine&&!cells[j].open));
 assert.notEqual(clue,-1);
 const neighbors=Mines.neighbors(s,clue);
 const safe=neighbors.filter(i=>!cells[i].mine&&!cells[i].open);
 Mines.raceOpen(s,0,clue,1000);
 assert.ok(safe.every(i=>!cells[i].open));
 for(const i of neighbors.filter(i=>cells[i].mine))Mines.raceFlag(s,0,i,1000);
 Mines.raceOpen(s,0,clue,1000);
 assert.ok(safe.every(i=>cells[i].open));
 assert.equal(s.players[0].lives,3);
 assert.ok(s.scores[0]>=safe.length*10);
});

test('completion awards the time bonus, expiry compares points, and ties are recorded',()=>{
 let s=Mines.createRace(0);
 const opening=s.players[0].revealed;
 for(const [i,c] of s.players[0].cells.entries())if(!c.mine)Mines.raceOpen(s,0,i,10000);
 assert.deepEqual(s.winners,[0]);
 assert.equal(s.scores[0],(210-opening)*10+290);
 s=Mines.createRace(0);
 s.botAt=s.deadline;
 s.scores=[20,40];
 Mines.raceTick(s,s.deadline);
 assert.deepEqual(s.winners,[1]);
 s=Mines.createRace(0);
 s.botAt=s.deadline;
 Mines.raceTick(s,s.deadline);
 assert.equal(s.draw,true);
});

test('reloading retains the race board and the computer catches up without changing yours',()=>{
 const original=Mines.createRace(0);
 const recovered=JSON.parse(JSON.stringify(original));
 Mines.raceTick(recovered,10000);
 assert.deepEqual(recovered.players[0],original.players[0]);
 assert.notDeepEqual(recovered.players[1],original.players[1]);
 assert.ok(recovered.botAt>10000);
});

test('the catalog opens the race and exposes all 250 controls',()=>{
 const h=harness();
 h.eval("createGame('mines')");
 assert.equal(h.state().mode,'race');
 assert.equal(h.document.querySelectorAll('[data-mine]').length,250);
 h.click('[data-action="flag-mode"]');
 const i=h.state().players[0].cells.findIndex(c=>!c.open);
 h.click('[data-mine="'+i+'"]');
 assert.equal(h.state().players[0].cells[i].flag,true);
 const reloaded=harness(h.storage);
 reloaded.click('[data-action="resume"]');
 assert.equal(reloaded.state().players[0].cells[i].flag,true);
});
