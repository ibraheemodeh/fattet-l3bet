'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {gitBlobSha,validateResponse}=require('../scripts/qa/pages_public_smoke.cjs');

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
