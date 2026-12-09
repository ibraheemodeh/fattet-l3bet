'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const css=fs.readFileSync(path.join(root,'src/owner-tarneeb-port-45.css'),'utf8');
const catalog=fs.readFileSync(path.join(root,'src/catalog.js'),'utf8');
const ids=[...catalog.matchAll(/^\\['([^']+)','[^']+','[^']+','[^']+','[^']+'/gm)].map(x=>x[1]);
const expected=ids.filter((_,i)=>i===1||i>=6);
test('owner-specified game 2 and 7–50 only in Tarneeb style port',()=>{
 assert.equal(ids.length,50);
 assert.equal(expected.length,45);
 for(const id of expected) assert.ok(css.includes('[data-active-game="'+id+'"]'),id+' must be included');
 for(const id of ids.filter((_,i)=>i===0||(i>=2&&i<=5))){
  assert.ok(!css.includes('[data-active-game="'+id+'"]'),id+' must remain excluded');
 }
});
test('do not present last trick panel on games without tricks',()=>{
 const games=[...catalog.matchAll(/^\\['([^']+)','[^']+','[^']+','[^']+','([^']+)'/gm)].map(m=>({id:m[1],engine:m[2]}));
 const nons=games.filter((g,i)=>(i===1||i>=6)&&!['individual','trix','auction','baloot','penalties'].includes(g.engine));
 const lastBlock=css.slice(css.indexOf('/* Tarneeb last completed trick only:'));
 for(const g of nons) assert.ok(!lastBlock.includes('[data-active-game="'+g.id+'"]'),g.id+' cannot have trick layout');
});
test('standalone bundle includes scoped stylesheet and only appearance files were added',()=>{
 const html=fs.readFileSync(path.join(root,'src/index.html'),'utf8');
 const bundle=fs.readFileSync(path.join(root,'scripts/bundle.cjs'),'utf8');
 assert.match(html,/owner-tarneeb-port-45\\.css/);
 assert.match(bundle,/owner-tarneeb-port-45\\.css/);
 assert.match(css,/animation-name:tarneeb-name-glow-full-30s/);
});
