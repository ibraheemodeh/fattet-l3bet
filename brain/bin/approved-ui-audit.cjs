#!/usr/bin/env node
'use strict';
const {loadPin}=require('../core/owner-reference-audit.cjs');
const {inspectApprovedUi}=require('../core/approved-ui-audit.cjs');
const URL='https://api.github.com/repos/ibraheemodeh/fattet-l3bet/contents/index.html?ref=gh-pages';
async function run({fetchImpl=globalThis.fetch,token=process.env.GITHUB_TOKEN||''}={}){
 if(typeof fetchImpl!=='function'||typeof token!=='string')throw Error('Invalid source reader');
 const headers={Accept:'application/vnd.github+json',
 'X-GitHub-Api-Version':'2022-11-28','User-Agent':'brian-ui-baseline-audit'};
 if(token)headers.Authorization='Bearer '+token;
 const response=await fetchImpl(URL,{method:'GET',headers});
 if(!response?.ok)throw Error('UI baseline GitHub read failed');
 const data=await response.json();
 if(data?.encoding!=='base64'||typeof data.content!=='string')
  throw Error('Missing base64 HTML source');
 const html=Buffer.from(data.content.replace(/\s/g,''),'base64').toString('utf8');
 return inspectApprovedUi({html,reportedSha:data.sha,pin:loadPin()});
}
async function main(){
 const result=await run();
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 if(!result.ok)process.exitCode=1;
 return result;
}
if(require.main===module)main().catch(e=>{
 console.error('Approved UI source audit blocked: '+e.message);process.exitCode=1;
});
module.exports={run,main,URL};
