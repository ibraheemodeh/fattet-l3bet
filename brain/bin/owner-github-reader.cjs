'use strict';
// Read only exact GitHub content paths. Large GitHub files return metadata without inline content.
const {gitBlobSha}=require('../core/owner-reference-audit.cjs');
const API='https://api.github.com/repos/ibraheemodeh/fattet-l3bet';
const SHA=/^[a-f0-9]{40}$/;
function reader(fetchImpl,token,userAgent){
 if(typeof fetchImpl!=='function'||typeof token!=='string')throw Error('Invalid read-only fetch configuration');
 const headers={Accept:'application/vnd.github.object+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':userAgent};
 if(token)headers.Authorization='Bearer '+token;
 const cache=new Map();
 async function get(url){
  const r=await fetchImpl(url,{method:'GET',headers});
  if(!r?.ok)throw Error('Owner source not accessible; stop and review');
  return r.json();
 }
 function decode(j,sha){
  if(j?.encoding!=='base64'||typeof j.content!=='string'||j.sha!==sha)throw Error('Missing or untrusted GitHub blob');
  const text=Buffer.from(j.content.replace(/\s/g,''),'base64').toString('utf8');
  if(gitBlobSha(text)!==sha)throw Error('GitHub blob integrity check failed');
  return text;
 }
 async function blob(sha){
  if(!SHA.test(sha||''))throw Error('Invalid GitHub blob SHA');
  if(!cache.has(sha))cache.set(sha,decode(await get(API+'/git/blobs/'+sha),sha));
  return cache.get(sha);
 }
 async function file(branch,path,expectedSha){
  const url=API+'/contents/'+path+'?ref='+encodeURIComponent(branch);
  const j=await get(url);
  if(!SHA.test(j?.sha||'')||(expectedSha&&j.sha!==expectedSha))throw Error('Owner file changed since pin: '+path);
  const text=j.encoding==='base64'&&j.content?decode(j,j.sha):await blob(j.sha);
  cache.set(j.sha,text);
  return {branch,path,sha:j.sha,text};
 }
 return {get,blob,file};
}
module.exports={reader,API};
