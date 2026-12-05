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

/**
 * Independent publication provenance: both downloadable and hosted copies
 * must have exactly the same Git blob SHA; README must identify a tested
 * source commit and its GitHub Actions run. This does not replace live GET.
 */
function validateReleaseProvenance(pages,preview,readme){
  assert.equal(pages?.type,'file','gh-pages/index.html must be a file');
  assert.equal(preview?.type,'file','download preview HTML must be a file');
  assert.equal(readme?.type,'file','release README must be a file');
  assert.ok(/^[a-f0-9]{40}$/.test(pages.sha),'invalid public HTML blob SHA');
  assert.equal(preview.sha,pages.sha,'downloadable HTML differs from gh-pages HTML');
  assert.equal(preview.size,pages.size,'downloaded and published HTML size differs');
  const source=String(readme.content||'').replace(/\s/g,'');
  const body=Buffer.from(source,'base64').toString('utf8');
  const sourceSha=/^Tested source SHA:\s*([0-9a-f]{40})\s*$/mi.exec(body)?.[1];
  const runId=/^GitHub Actions run:\s*https:\/\/github\.com\/[^\s]+\/actions\/runs\/(\d+)\s*$/mi.exec(body)?.[1];
  assert.ok(sourceSha,'README must identify exactly one tested 40-hex source SHA');
  assert.ok(runId,'README must identify the publishing GitHub Actions run');
  return {sourceSha,runId,pagesSha:pages.sha,bytes:pages.size};
}
function assertNoRuntimeDiff(compare,sourceSha,currentSha){
  assert.equal(compare?.status,'ahead','published source must precede current branch head');
  assert.ok(Array.isArray(compare.files)&&compare.files.length>0&&compare.files.length<300,
    'cannot prove complete non-runtime difference between tested source and current HEAD');
  // This exact workflow only runs read-only public screenshot/browser QA.
  // Do not broadly allow arbitrary CI or release workflow changes.
  const safe=f=>typeof f.filename==='string'&&
    (['docs/','test/','scripts/qa/'].some(prefix=>f.filename.startsWith(prefix))||
     ['.github/workflows/all-50-public-visual-audit.yml',
      '.github/workflows/m1-public-50-desktop-qa.yml'].includes(f.filename));
  const bad=compare.files.filter(f=>!safe(f));
  assert.equal(bad.length,0,'current HEAD has unverified runtime/build differences from tested source: '+bad.map(f=>f.filename).join(','));
  return {sourceSha,currentSha,nonRuntimeFiles:compare.files.length};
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
  const token=process.env.GH_TOKEN||process.env.GITHUB_TOKEN;
  const api='https://api.github.com/repos/'+repo+'/contents/';
  const [metadata,preview,readme]=await Promise.all([
    json(api+'index.html?ref=gh-pages',token),
    json(api+'Fattet-L3bet.html?ref=rules-audit-preview',token),
    json(api+'README.md?ref=rules-audit-preview',token)
  ]);
  const release=validateReleaseProvenance(metadata,preview,readme);
  if(process.env.GITHUB_SHA&&process.env.GITHUB_SHA!==release.sourceSha){
    const cmp=await json('https://api.github.com/repos/'+repo+'/compare/'+release.sourceSha+'...'+process.env.GITHUB_SHA,token);
    const diff=assertNoRuntimeDiff(cmp,release.sourceSha,process.env.GITHUB_SHA);
    console.log('PASS non-runtime-only source HEAD divergence:',JSON.stringify(diff));
  }
  console.log('Verified release provenance:',JSON.stringify(release),'public URL:',pagesUrl.href);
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
module.exports={gitBlobSha,validateResponse,validateReleaseProvenance,assertNoRuntimeDiff};
