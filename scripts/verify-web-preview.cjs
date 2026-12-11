'use strict';
// Browser-only release gate: verify that the packaged HTML can run as a standalone file.
// This checks package structure, not a browser playthrough or rules parity.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const catalog=require('../src/catalog.js');

const file=path.resolve(process.argv[2]||path.join(__dirname,'../dist/Fattet-L3bet.html'));
const html=fs.readFileSync(file,'utf8');

assert.match(html,/^<!doctype html>/i,'missing HTML doctype');
assert.match(html,/<html\b[^>]*lang=["']ar["'][^>]*dir=["']rtl["']/i,'Arabic RTL root not present');
assert.match(html,/<title>فتة لعبت<\/title>/,'wrong application title');
assert.match(html,/id=["']app["']/i,'missing application mount point');
assert.match(html,/<script\b[^>]*type=["']module["']/i,'main game module not inlined');

const deny=[
 [/<script\b[^>]*\bsrc\s*=/i,'external JavaScript'],
 [/<link\b[^>]*\bhref\s*=/i,'external stylesheet/link dependency'],
 [/<(?:iframe|object|embed)\b/i,'embedded remote content'],
 [/@import\s+(?:url\s*\()?\s*["']?https?:/i,'remote CSS import'],
 [/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(/,'runtime network request']
];
for(const [pattern,label] of deny)assert.doesNotMatch(html,pattern,'standalone HTML contains '+label);
assert.equal(catalog.length,50,'expected exactly 50 catalog entries');
for(const g of catalog){
 assert.ok(g.engine&&g.id,'incomplete game catalog entry');
 assert.ok(html.includes("'"+g.id+"'"),'missing packaged game '+g.id);
}
console.log('Web-only HTML contract PASS:',catalog.length,'games,',Buffer.byteLength(html),'bytes, no external JS/CSS/runtime requests');
