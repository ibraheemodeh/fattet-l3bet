'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');

test('Game02 CI uses filename globs so future Game02 regressions cannot be silently omitted',()=>{
 const workflow=fs.readFileSync(path.join(root,'.github/workflows/game02-syrian41-offline-acceptance.yml'),'utf8');
 const start=workflow.indexOf('name: Syrian 41 rules, bid scoring');
 const end=workflow.indexOf('      - run: npm run build:web',start);
 assert.ok(start>=0&&end>start,'independent-rules job must exist');
 const command=workflow.slice(start,end);
 for(const pattern of [
  'test/syrian-41-*.test.cjs',
  'test/syrian41-*.test.cjs',
  'test/game02-syrian41-*.test.cjs'
 ])assert.ok(command.includes(pattern),'missing auto-discovery glob '+pattern);
 const discovered=fs.readdirSync(path.join(root,'test')).filter(f=>
  /^(?:syrian-41-|syrian41-|game02-syrian41-).*\.test\.cjs$/.test(f));
 assert.ok(discovered.includes('game02-syrian41-forged-trick-provenance.test.cjs'),
  'the saved-trick regression must be discovered');
 assert.ok(discovered.includes('game02-syrian41-workflow-coverage.test.cjs'),
  'CI coverage test must cover itself');
});
