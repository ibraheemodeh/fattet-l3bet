'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');

test('Theme 1 and Theme 2 are accessible during the game, switch without resetting the match and persist',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 assert.equal(h.document.body.dataset.roomTheme,'1','old iron theme is the default');
 const before=JSON.stringify(h.eval('active.state'));
 const open=h.document.querySelector('[data-action="room-themes"]');
 assert.ok(open,'theme chooser must be available in match controls');
 assert.match(open.getAttribute('aria-label'),/ثيم 1/);
 h.click('[data-action="room-themes"]');
 assert.equal(h.document.querySelector('#dialog').open,true);
 assert.equal(h.document.querySelectorAll('button[data-room-theme]').length,2);
 assert.equal(h.document.querySelector('button[data-room-theme="1"]').getAttribute('aria-pressed'),'true');
 h.click('button[data-room-theme="2"]');
 assert.equal(h.document.body.dataset.roomTheme,'2');
 assert.equal(h.document.querySelector('#dialog').open,false);
 assert.equal(JSON.stringify(h.eval('active.state')),before,'theme switch must not restart the deal');
 assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).profile.roomTheme,'2');
 assert.match(h.document.querySelector('[data-action="room-themes"]').getAttribute('aria-label'),/ثيم 2/);
 h.click('[data-action="room-themes"]');
 h.click('button[data-room-theme="1"]');
 assert.equal(h.document.body.dataset.roomTheme,'1');
 assert.equal(JSON.stringify(h.eval('active.state')),before);
 assert.deepEqual(h.errors,[]);
});

test('Theme choice survives new game, reload and old/invalid local backups',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 h.click('[data-action="room-themes"]');
 h.click('button[data-room-theme="2"]');
 const persisted=harness(h.storage);
 assert.equal(persisted.document.body.dataset.roomTheme,'2','room theme restored on app boot');
 persisted.eval("createGame('trix-complex-partner',{randomDealer:false})");
 assert.equal(persisted.document.body.dataset.roomTheme,'2','new game retains chosen skin');
 const old=JSON.parse(h.storage.get('fattet-l3bet-v1'));
 delete old.profile.roomTheme;
 const legacy=new Map([['fattet-l3bet-v1',JSON.stringify(old)]]);
 assert.equal(harness(legacy).document.body.dataset.roomTheme,'1','legacy backup uses classic');
 old.profile.roomTheme='invalid';
 legacy.set('fattet-l3bet-v1',JSON.stringify(old));
 assert.equal(harness(legacy).document.body.dataset.roomTheme,'1','untrusted backup is sanitized');
 assert.deepEqual(h.errors,[]);
});

test('Settings expose exactly two visual themes independently of the existing felt-color setting',()=>{
 const h=harness();
 h.click('[data-page="settings"]');
 const form=h.document.querySelector('#settings-form');
 const themes=form.querySelector('[name="roomTheme"]');
 const oldColors=form.querySelector('[name="theme"]');
 assert.ok(themes&&oldColors);
 assert.deepEqual([...themes.querySelectorAll('option')].map(x=>x.value),['1','2']);
 assert.deepEqual([...oldColors.querySelectorAll('option')].map(x=>x.value),['emerald','midnight','royal']);
 assert.ok(!h.document.querySelector('[data-action="room-themes"]'),
   'in-game shortcut is limited to game toolbar');
 assert.deepEqual(h.errors,[]);
});

test('Classic iron and modern gold differ by paint, preserving desktop seats and phone card targets',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 const a=css.indexOf('/* Two selectable visual themes.');
 const b=css.indexOf('/* Classic iron theme:',a);
 assert.ok(a>0&&b>a);
 const selectors=css.slice(b);
 assert.match(selectors,/data-room-theme="1"/);
 assert.match(selectors,/\.mobile-premium-table \.felt-table/);
 assert.match(selectors,/\.mobile-premium-table \.mobile-fan-card/);
 assert.match(selectors,/repeating-linear-gradient/);
 assert.match(css,/room-theme-swatch-2/);
 assert.match(css,/room-theme-option\.is-selected/);
 // Ensure CSS rules applied to game-room elements cannot shift any desktop
 // coordinates or disable buttons: only paint properties in classic overrides.
 const open=selectors.slice(0,selectors.indexOf('@media(max-width:650px)'));
 const declarations=[...open.matchAll(/(?:^|[;{\n])\s*([a-z-]+)\s*:/g)].map(m=>m[1]);
 const forbidden=/^(?:width|height|min-width|min-height|max-width|max-height|left|right|top|bottom|inset|padding(?:-.+)?|margin(?:-.+)?|position|display|grid(?:-.+)?|flex(?:-.+)?|gap|transform|translate|rotate|scale|overflow(?:-.+)?|z-index|pointer-events)$/;
 assert.deepEqual(declarations.filter(name=>forbidden.test(name)),[]);
});
