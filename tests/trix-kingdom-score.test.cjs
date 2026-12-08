'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'Fattet-L3bet.html'), 'utf8');
const begin = html.indexOf('function trixKingdomScores(s){');
const end = html.indexOf('function scores(s){', begin);
assert.ok(begin > 0 && end > begin, 'Kingdom score function must exist');

const labels = {
 complex:'كمبلكس', sequence:'تركس', king:'شيخ الكبة',
 queens:'بنات', diamonds:'ديناري', tricks:'لطوش',
 tarneeb:'طرنيب', lasttwo:'آخر لمتين'
};
const esc = x => String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const render = new Function('Trix','name','esc',
 html.slice(begin, end) + 'return trixKingdomScores;'
)({ labels }, p => ['أنا','عمر','ليان','سامي'][p], esc);

function state(overrides = {}) {
 return {
  kind:'trix', variant:'trix-complex', complex:true, partner:false,
  kingdom:1, king:2, phase:'play', contract:'complex',
  scores:[-75,0,0,120], history:[], ...overrides
 };
}
function cards(overrides = {}) {
 return render(state(overrides)).split('<div class="trix-kingdom-player ').slice(1);
}
const numberOf = (part, re) => (part.match(re) || []).length;

test('every embedded script is syntactically valid JavaScript', () => {
 const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
 assert.ok(scripts.length > 20, 'Expected the full single-file game');
 for (const [i, match] of scripts.entries()) {
  assert.doesNotThrow(() => new Function(match[1]), 'Script '+i+' fails to parse');
 }
});

test('four individual totals show negative and positive scores', () => {
 const c = cards();
 assert.equal(c.length, 4);
 assert.match(c[0], />-75<\/strong>/);
 assert.match(c[3], />120<\/strong>/);
 assert.equal(numberOf(c.join(''), /data-trix-player-total=/g),4);
});

test('only the current kingdom owner gets the glowing crown', () => {
 const c = cards();
 assert.ok(c[2].startsWith('is-king'));
 assert.equal(c.filter(x => x.startsWith('is-king')).length,1);
});

test('out-of-order contracts fade the actually finished code', () => {
 const c = cards({ history:[{contract:'sequence'}], contract:'complex' });
 assert.match(c[2], /trix-round-code is-done[^>]*>ت<\/span>/);
 assert.match(c[2], /trix-round-code is-active[^>]*>ك<\/span>/);
});

test('finished kingdom belongs to old owner after transition', () => {
 const c = cards({
  kingdom:2, king:3, contract:'sequence',
  history:[{contract:'sequence'},{contract:'complex'}]
 });
 assert.ok(c[3].startsWith('is-king'));
 assert.equal(numberOf(c[2], /trix-round-code is-done/g),2);
 assert.equal(numberOf(c[3], /trix-round-code is-done/g),0);
});

test('all crowns stop glowing when the match ends', () => {
 const history=Array.from({length:8},(_,i)=>({contract:i%2?'complex':'sequence'}));
 const c=cards({kingdom:4,king:1,phase:'over',history});
 assert.equal(c.filter(x=>x.startsWith('is-king')).length,0);
 assert.ok(c.every(x=>numberOf(x,/trix-round-code is-done/g)===2));
});

test('solo Trix uses five contracts, chosen order retained', () => {
 const c=cards({variant:'trix',complex:false,history:[{contract:'sequence'}],contract:'king'});
 assert.equal(numberOf(c[2],/trix-round-code/g),5);
 assert.match(c[2],/trix-round-code is-done[^>]*>ت<\/span>/);
});

test('Kasra and CC variants use their own contract counts', () => {
 assert.equal(numberOf(cards({variant:'kasra-partner',complex:false})[2],/trix-round-code/g),4);
 assert.equal(numberOf(cards({variant:'complex-cc',complex:false})[2],/trix-round-code/g),1);
});

test('responsive layout and reduced motion preferences exist', () => {
 assert.match(html,/trix-scoreboard/);
 assert.match(html,/prefers-reduced-motion:reduce/);
 assert.match(html,/max-width:650px/);
});
