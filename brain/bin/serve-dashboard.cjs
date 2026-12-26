#!/usr/bin/env node
'use strict';
// Loopback-only, no dependencies, no API keys, and NO remote access or writes.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
const {apiResponse,ROUTES:API_ROUTES}=require('./dashboard-api.cjs');
const ROUTES=Object.freeze({
 '/':'dashboard/index.html',
 '/index.html':'dashboard/index.html',
 '/memory/task-board.json':'memory/task-board.json',
 '/memory/lessons.json':'memory/lessons.json',
 '/memory/attempts.json':'memory/attempts.json'
});
function respond(request,response,root=ROOT){
 const pathname=String(request.url||'').split('?')[0];
 const route=Object.prototype.hasOwnProperty.call(ROUTES,pathname)?ROUTES[pathname]:null;
 response.setHeader('X-Content-Type-Options','nosniff');
 response.setHeader('Cache-Control','no-store');
 response.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'");
 if(request.method!=='GET'||!route){
  response.writeHead(request.method==='GET'?404:405,{'Content-Type':'text/plain; charset=utf-8'});response.end('Not found');return;
 }
 const filename=path.join(root,route);
 const type=route.endsWith('.html')?'text/html; charset=utf-8':'application/json; charset=utf-8';
 try{
  const data=fs.readFileSync(filename);
  response.writeHead(200,{'Content-Type':type});response.end(data);
 }catch{response.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});response.end('Snapshot unavailable');}
}
function createHandler(root=ROOT,services={}){
 return (req,res)=>{
  if(!['127.0.0.1:8765','localhost:8765'].includes(req.headers?.host)){
   res.setHeader('Cache-Control','no-store');res.writeHead(403,{'Content-Type':'text/plain; charset=utf-8'});res.end('Local only');return;
  }
  if(API_ROUTES.has(String(req.url||'').split('?')[0])){
   return apiResponse(req,res,services);
  }else respond(req,res,root);
 };
}
function main(args=process.argv.slice(2)){
 if(args.length||process.env.BRIAN_PAID_API_KEY)throw Error('Usage: node brain/bin/serve-dashboard.cjs (no paid API keys)');
 const server=http.createServer(createHandler());
 server.listen(8765,'127.0.0.1',()=>console.log('Brian dashboard: http://127.0.0.1:8765/ (Ctrl+C to stop)'));
 return server;
}
if(require.main===module)main();
module.exports={respond,createHandler,main,ROUTES};
