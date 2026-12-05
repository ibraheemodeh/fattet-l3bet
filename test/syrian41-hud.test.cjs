'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const C=require('../src/engines/cards.js'),E=require('../src/engines/individual.js');
const Hud=require('../src/views/syrian41-hud.js');
const {harness}=require('./harness.cjs');
const esc=v=>String(v).replace(/</g,'&lt;').replace(/>/g,'&gt;');
test('Game02 Syrian HUD only renders for Syrian 41, never other games',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.35});
 assert.equal(Hud.render({...s,variant:'400'},C,esc),'');
 assert.equal(Hud.render(null,C,esc),'');
 assert.equal((Hud.render(s,C,esc).match(/data-syrian41-hud=/g)||[]).length,5);
});
test('Game02 Syrian HUD explains dealer, trump, individual bids, and 41 point partner condition',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.35});
 let html=Hud.render(s,C,esc);
 assert.match(html,/هدف ٤١ \+ شريك موجب/);
 assert.match(html,/٠|0 من ٤ لاعبين/);
 assert.match(html,/0 \/ ١١/);
 assert.match(html,/ينقص 11/);
 assert.ok(html.includes(C.symbol[s.trump]));
 E.bid(s,0,5,()=>.35);
 html=Hud.render(s,C,esc);
 assert.match(html,/5 \/ ١١/);
 assert.match(html,/1 من ٤ لاعبين/);
 assert.match(html,/ينقص 6/);
 assert.match(html,/role="group"/);
});
test('Game02 Syrian HUD escapes values and does not expose HTML injection',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.35});
 const html=Hud.render({...s,round:'<unsafe>'},C,esc);
 assert.match(html,/&lt;unsafe&gt;/);
 assert.doesNotMatch(html,/<unsafe>/);
});
test('Game02 HUD loads before app and appears through the actual offline game launcher',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
 assert.ok(html.indexOf('src="views/syrian41-hud.js"')>=0);
 assert.ok(html.indexOf('src="views/syrian41-hud.js"')<html.indexOf('src="app.js"'));
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 assert.equal(h.document.querySelectorAll('.syrian41-round-hud [data-syrian41-hud]').length,5);
 assert.equal(h.document.querySelector('[data-syrian41-hud="bids"]').textContent.includes('0 / ١١'),true);
 h.click('[data-individual-bid="5"]');
 assert.equal(h.document.querySelector('[data-syrian41-hud="bids"]').textContent.includes('5 / ١١'),true);
 assert.deepEqual(h.errors,[]);
});
