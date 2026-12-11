'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../src/engines/cards.js');
const Tarneeb=require('../src/engines/tarneeb.js');
const Hud=require('../src/views/tarneeb-hud.js');
const {harness}=require('./harness.cjs');
test('Tarneeb view module loads before shared application in offline HTML',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
 assert.ok(html.indexOf('src="views/tarneeb-hud.js"')>0);
 assert.ok(html.indexOf('src="views/tarneeb-hud.js"')<html.indexOf('src="app.js"'));
 const root={};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/views/tarneeb-hud.js'),'utf8'),{globalThis:root});
 assert.equal(typeof root.TarneebHud.render,'function');
});
test('Tarneeb extracted HUD preserves the five round fields and escaping',()=>{
 const state=Tarneeb.create({dealer:3,rand:()=>0.42});
 const html=Hud.render(state,C,s=>String(s));
 assert.equal((html.match(/data-tarneeb-hud=/g)||[]).length,5);
 for(const key of ['round','phase','bid','trump','tricks'])
  assert.ok(html.includes('data-tarneeb-hud="'+key+'"'));
 assert.match(html,/المزايدة/);
 Tarneeb.bid(state,0,13);Tarneeb.trump(state,0,'S');
 const play=Hud.render(state,C,s=>String(s));
 assert.match(play,/طلب 13 لمات/);
 assert.match(play,/♠/);
 const escaped=Hud.render({...state,round:'<unsafe>'},C,s=>String(s).replace(/</g,'&lt;'));
 assert.match(escaped,/&lt;unsafe>/);
 assert.doesNotMatch(escaped,/<unsafe>/);
});
test('Tarneeb full app still displays the HUD through the real game launcher',()=>{
 const h=harness();
 h.click('[data-launch="tarneeb"]');
 assert.equal(h.document.querySelectorAll('.tarneeb-round-hud [data-tarneeb-hud]').length,5);
 assert.deepEqual(h.errors,[]);
});
