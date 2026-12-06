'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');

const root=path.join(__dirname,'../src/assets/classic-courts');
const suits=['H','D','C','S'];
const ranks=[11,12,13];

test('Classic faces: 12 licensed local SVG illustrations exist and contain no executable markup',()=>{
 let count=0;
 for(const suit of suits)for(const rank of ranks){
  const id=suit+rank;
  const raw=fs.readFileSync(path.join(root,id+'.svg'),'utf8');
  assert.match(raw,/^<svg\s/i,id+' must be SVG');
  assert.match(raw,/viewBox/i,id+' must scale on phone and desktop');
  assert.doesNotMatch(raw,/<script\b|<foreignObject\b|<iframe\b|javascript:|<!DOCTYPE/i,id+' must be sanitized');
  assert.doesNotMatch(raw,/<image\b[^>]*(?:https?:|file:)|url\(\s*['"]?https?:/i,id+' cannot fetch remote assets');
  assert.ok(raw.length>20000,id+' must have the full artwork');
  count++;
 }
 assert.equal(count,12);
});

test('All 12 classic J/Q/K portraits render as local image on the real playing-card element',()=>{
 const h=harness();
 for(const suit of suits)for(const rank of ranks){
  const id=suit+rank;
  const html=h.eval(`card({id:'${id}',s:'${suit}',r:${rank}})`);
  assert.match(html, /class="playing-card [^"]*card-classic-court/);
  assert.match(html,new RegExp('src="assets/classic-courts/'+id+'\\.svg"'));
  assert.match(html,/class="classic-court-image"/);
  assert.match(html,/aria-hidden="true"/);
  assert.match(html,/aria-label="[^"]+"/);
  // Trix public-double table overlays construct rank+suit cards without id.
  const detached=h.eval(`card({s:'${suit}',r:${rank}})`);
  assert.match(detached,new RegExp('src="assets/classic-courts/'+id+'\\\\.svg"'));
 }
 assert.deepEqual(h.errors,[]);
});

test('Luxury, minimal and numerical cards retain their existing rendering and accessibility',()=>{
 const h=harness();
 for(const style of ['luxury','minimal']){
  h.eval(`data.profile.cardStyle='${style}'`);
  const html=h.eval("card({id:'H13',s:'H',r:13})");
  assert.doesNotMatch(html,/classic-court-image|classic-court-art/);
  assert.match(html,/royal-face/);
 }
 h.eval("data.profile.cardStyle='classic'");
 const numerical=h.eval("card({id:'H7',s:'H',r:7})");
 assert.doesNotMatch(numerical,/classic-court-image/);
 assert.match(numerical,/card-corner/);
});

test('Web builder embeds 12 portraits in single HTML; desktop uses local SVG assets',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../scripts/bundle.cjs'),'utf8');
 assert.match(source,/FattetCourtFaces/);
 assert.match(source,/data:image\/svg\+xml;base64/);
 assert.match(source,/classic-courts/);
 const index=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
 assert.match(index,/img-src 'self' data:/);
});
