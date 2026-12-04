'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {respond,ROUTES}=require('../bin/serve-dashboard.cjs');
function fake(url,method='GET'){
 const headers={},calls=[];
 return {request:{url,method},response:{
  setHeader(k,v){headers[k]=v;},writeHead(status,h){calls.push(status);Object.assign(headers,h);},
  end(data){calls.push(data);}
 },headers,calls};
}
test('dashboard serves only a closed allowlist, JSON and HTML',()=>{
 for(const route of Object.keys(ROUTES)){
  const f=fake(route);respond(f.request,f.response);
  assert.equal(f.calls[0],200);
  assert.ok(Buffer.isBuffer(f.calls[1]));
  assert.equal(f.headers['Cache-Control'],'no-store');
  assert.ok(f.headers['Content-Security-Policy'].includes("default-src 'none'"));
 }
});
test('directory traversal and POST attempts never touch arbitrary filesystem paths',()=>{
 for(const [url,method,expected] of [
  ['/../../etc/passwd','GET',404],['/memory/../memory/lessons.json','GET',404],
  ['/memory/task-board.json','POST',405],['/memory/owner-directives.json','GET',404]
 ]){
  const f=fake(url,method);respond(f.request,f.response);
  assert.equal(f.calls[0],expected);
 }
});
test('dashboard is interactive but makes no paid or remote API calls',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../dashboard/index.html'),'utf8');
 assert.match(html,/<html lang="ar" dir="rtl">/);
 assert.match(html,/task-board\.json/);
 assert.match(html,/lessons\.json/);
 assert.doesNotMatch(html,/api\.openai\.com|api\.anthropic\.com|<script src="http/);
});
