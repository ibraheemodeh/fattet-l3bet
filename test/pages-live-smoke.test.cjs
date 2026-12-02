'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {gitBlobSha,validateResponse,validateReleaseProvenance,assertNoRuntimeDiff}=require('../scripts/qa/pages_public_smoke.cjs');

test('Git SHA1 blob fixture includes binary NUL, not a visible backslash',()=>{
  assert.equal(gitBlobSha(Buffer.from('hello\n')),'ce013625030ba8dba906f756967f9e9ca394464a');
  assert.equal(gitBlobSha('hello\n'),gitBlobSha(Buffer.from('hello\n')));
});
test('Pages live validator accepts exact deployed Arabic standalone HTML bytes',()=>{
  const body=Buffer.from('<!doctype html><html lang="ar"><title>فتة لعبت</title></html>');
  const sha='b51072a0ed308e07ccff4fbd4794b8c9acfd57d6';
  const response={status:200,headers:new Headers({'content-type':'text/html; charset=utf-8'})};
  assert.deepEqual(validateResponse(response,body,sha),{
    contentType:'text/html; charset=utf-8',
    sha,
    bytes:body.length
  });
});
test('Pages live validator rejects 404, cached old payload, and raw text hosting',()=>{
  const html=Buffer.from('<!doctype html><html lang="ar"><title>فتة لعبت</title></html>');
  const good={status:200,headers:new Headers({'content-type':'text/html'})};
  assert.throws(()=>validateResponse({status:404,headers:good.headers},html,gitBlobSha(html)),/HTTP status/);
  assert.throws(()=>validateResponse(good,html,'0'.repeat(40)),/differs/);
  assert.throws(()=>validateResponse({status:200,headers:new Headers({'content-type':'text/plain'})},html,gitBlobSha(html)),/HTML document/);
});


test('Published release provenance requires matching Pages and downloadable HTML plus tested source',()=>{
  const sha=gitBlobSha(Buffer.from('<!doctype html><title>فتة لعبت</title>'));
  const readme=['# فتة لعبت',
    'Tested source SHA: 3e6bdbd677ccfc8db83d95b145dde73b2b64e8b4',
    'GitHub Actions run: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46837963239'].join('\n');
  const pages={type:'file',sha,size:1234};
  const preview={type:'file',sha,size:1234};
  const notes={type:'file',content:Buffer.from(readme).toString('base64')};
  assert.deepEqual(validateReleaseProvenance(pages,preview,notes),{
    sourceSha:'3e6bdbd677ccfc8db83d95b145dde73b2b64e8b4',
    runId:'46837963239',pagesSha:sha,bytes:1234
  });
  assert.throws(()=>validateReleaseProvenance(pages,{...preview,sha:'0'.repeat(40)},notes),/differs/);
  assert.throws(()=>validateReleaseProvenance(pages,{...preview,size:999},notes),/size differs/);
  assert.throws(()=>validateReleaseProvenance(pages,preview,{...notes,content:Buffer.from('Tested source SHA: abc').toString('base64')}),/tested 40-hex source SHA/);
  assert.throws(()=>validateReleaseProvenance(pages,preview,{...notes,content:Buffer.from('Tested source SHA: '+'a'.repeat(40)).toString('base64')}),/GitHub Actions run/);
});
test('Pages provenance permits non-runtime HEAD drift but rejects changed executable sources',()=>{
  const sourceSha='3e6bdbd677ccfc8db83d95b145dde73b2b64e8b4',currentSha='25b39e77c71176bc1da4fcfe8c7d70b275d0496e';
  assert.deepEqual(assertNoRuntimeDiff({status:'ahead',files:[{filename:'docs/BRIAN_DASHBOARD.md'}]},sourceSha,currentSha),{
    sourceSha,currentSha,nonRuntimeFiles:1
  });
  assert.equal(assertNoRuntimeDiff({status:'ahead',files:[{filename:'docs/new.md'},{filename:'test/qa.test.cjs'},{filename:'scripts/qa/check.cjs'}]},sourceSha,currentSha).nonRuntimeFiles,3);
  assert.equal(assertNoRuntimeDiff({status:'ahead',files:[{filename:'.github/workflows/all-50-public-visual-audit.yml'}]},sourceSha,currentSha).nonRuntimeFiles,1);
  assert.equal(assertNoRuntimeDiff({status:'ahead',files:[{filename:'.github/workflows/m1-public-50-desktop-qa.yml'}]},sourceSha,currentSha).nonRuntimeFiles,1);
  assert.throws(()=>assertNoRuntimeDiff({status:'ahead',files:[{filename:'.github/workflows/unknown-ci.yml'}]},sourceSha,currentSha),/unverified runtime/);
  assert.throws(()=>assertNoRuntimeDiff({status:'ahead',files:[{filename:'.github/workflows/rules-audit-preview.yml'}]},sourceSha,currentSha),/unverified runtime/);
  assert.throws(()=>assertNoRuntimeDiff({status:'ahead',files:[{filename:'src/app.js'}]},sourceSha,currentSha),/unverified runtime/);
  assert.throws(()=>assertNoRuntimeDiff({status:'behind',files:[{filename:'docs/foo.md'}]},sourceSha,currentSha),/must precede/);
  assert.throws(()=>assertNoRuntimeDiff({status:'ahead',files:Array.from({length:300},(_,i)=>({filename:'docs/'+i+'.md'}))},sourceSha,currentSha),/cannot prove complete/);
});
