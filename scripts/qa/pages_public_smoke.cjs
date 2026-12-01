'use strict';

/**
 * HTTP acceptance gate for GitHub Pages. The published branch is not sufficient:
 * the PUBLIC URL must serve the exact bytes GitHub stores in gh-pages/index.html.
 * Uses only Node built-ins, the GitHub API, and standard GET requests.
 */
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');

function gitBlobSha(bytes){
  const body=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);
  return createHash('sha1')
    .update(Buffer.from('blob '+body.length+String.fromCharCode(0)))
    .update(body).digest('hex');
}
function validateResponse(response,body,expectedSha){
  assert.equal(response.status,200,'Pages HTTP status must be 200, not a missing page or redirect');
  const ct=response.headers.get('content-type')||'';
  assert.match(ct,new RegExp('text/html','i'),'public endpoint must serve an HTML document');
  assert.match(body.toString('utf8'),/^<!doctype html>/i,'public endpoint is not the standalone game HTML');
  const got=gitBlobSha(body);
  assert.equal(got,expectedSha,'PUBLIC Pages content differs from gh-pages/index.html; deployment/caching/source setting is wrong');
  return {contentType:ct,sha:got,bytes:body.length};
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function json(url,token){
  const r=await fetch(url,{headers:{
    'Accept':'application/vnd.github+json',
    'User-Agent':'Fattet-L3bet-Pages-Smoke',
    ...(token?{'Authorization':'Bearer '+token}:{})
  },signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('GitHub content metadata request failed: HTTP '+r.status);
  return r.json();
}
async function main(){
  const repo=process.env.GITHUB_REPOSITORY||'ibraheemodeh/fattet-l3bet';
  const raw=process.env.PAGES_URL||'https://ibraheemodeh.github.io/fattet-l3bet/';
  const pagesUrl=new URL(raw);
  if(pagesUrl.protocol!=='https:')throw Error('Pages verification URL must be HTTPS');
  const metadata=await json('https://api.github.com/repos/'+repo+'/contents/index.html?ref=gh-pages',process.env.GH_TOKEN||process.env.GITHUB_TOKEN);
  assert.equal(metadata.type,'file','gh-pages/index.html must be a file');
  assert.ok(/^[a-f0-9]{40}$/.test(metadata.sha),'invalid git blob SHA from GitHub');
  console.log('Expected gh-pages/index.html:',metadata.sha,'size:',metadata.size,'public URL:',pagesUrl.href);
  let failure=null;
  for(let attempt=1;attempt<=6;attempt++){
    try{
      const page=new URL(pagesUrl);
      page.searchParams.set('_fattet_pages_verify',String(attempt)+'-'+metadata.sha.slice(0,12));
      const response=await fetch(page.href,{headers:{
        'Accept':'text/html',
        'Cache-Control':'no-cache',
        'User-Agent':'Fattet-L3bet-Pages-Smoke'
      },redirect:'follow',signal:AbortSignal.timeout(15000)});
      const body=Buffer.from(await response.arrayBuffer());
      if(response.status!==200)throw Error('HTTP '+response.status+' at '+response.url+'; MIME '+response.headers.get('content-type'));
      const verified=validateResponse(response,body,metadata.sha);
      assert.equal(verified.bytes,metadata.size,'published byte count differs');
      console.log('PASS public Pages HTTPS GET has exact git blob SHA:',JSON.stringify(verified));
      return;
    }catch(e){
      failure=e;
      console.error('Pages live attempt '+attempt+'/6:',e.message);
      if(attempt<6)await sleep(4000);
    }
  }
  throw Error('Public GitHub Pages still NOT verified after six HTTPS GETs. gh-pages branch may have been published without its Pages source pointing to gh-pages root, deployment may be delayed, or the live website serves stale bytes. Last error: '+failure.message);
}
if(require.main===module)main().catch(e=>{console.error(e.stack||String(e));process.exitCode=1;});
module.exports={gitBlobSha,validateResponse};
