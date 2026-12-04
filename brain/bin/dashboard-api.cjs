'use strict';
// Explicit local read-only endpoints. No write, paid API, model inference or credentials to browser.
const {readMemory}=require('./operations.cjs');
const {buildOverview}=require('../core/overview.cjs');
const {inspect}=require('./free-ai-check.cjs');
const {auditGithub}=require('../adapters/github-live.cjs');
const ROUTES=new Set(['/api/overview','/api/model','/api/github']);
function json(response,code,data){
 response.setHeader('Cache-Control','no-store');
 response.setHeader('X-Content-Type-Options','nosniff');
 response.setHeader('Referrer-Policy','no-referrer');
 response.setHeader('Content-Security-Policy',"default-src 'none'");
 response.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});
 response.end(JSON.stringify(data));
}
function safeGithub(snapshot){
 if(!snapshot||snapshot.readOnly!==true||snapshot.repository!=='ibraheemodeh/fattet-l3bet'||!Array.isArray(snapshot.branches))
  throw Error('Untrusted GitHub audit');
 return {status:snapshot.accepted===true?'REQUIRED_CI_PASS':'REVIEW_REQUIRED',
  checkedAt:snapshot.checkedAt||null,readOnly:true,
  branches:snapshot.branches.map(b=>({
   branch:b.branch,headSha:b.headSha,
   evidence:(b.evidence||[]).map(e=>({name:e.name,state:e.state,headSha:e.headSha}))
  })),
  notice:'Observed required CI only. Not approval of any game, branch write or release.'};
}
async function apiResponse(request,response,{
 memory=readMemory,audit=auditGithub,probe=inspect,token=''
}={}){
 const pathname=String(request.url||'').split('?')[0];
 if(!ROUTES.has(pathname))return false;
 if(request.method!=='GET'){
  json(response,405,{status:'METHOD_NOT_ALLOWED'});return true;
 }
 // Browsers must use the actual loopback hostname, not attacker-controlled DNS aliases.
 if(!['127.0.0.1:8765','localhost:8765'].includes(request.headers?.host)){
  json(response,403,{status:'LOCAL_ONLY'});return true;
 }
 try{
  if(pathname==='/api/overview'){
   const report=buildOverview(memory());
   json(response,200,report);
  }else if(pathname==='/api/model'){
   const status=await probe();
   // No remote target is configurable through this endpoint.
   if(!status||typeof status.modelConnected!=='boolean'||status.paidApiCalls!==0)
    throw Error('Invalid local model probe');
   json(response,200,{...status,paidApiCalls:0});
  }else{
   const report=await audit({token});
   json(response,200,safeGithub(report));
  }
 }catch{
  // Never echo exception messages: network errors could contain local data.
  json(response,503,{status:'UNAVAILABLE',verified:false,
   message:'Read-only status could not be verified.'});
 }
 return true;
}
module.exports={apiResponse,safeGithub,ROUTES};
