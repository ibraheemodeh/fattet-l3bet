// DOM-level integration tests for generated local UI. No browser or network used.
const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');const {parseHTML}=require('linkedom');const {Chess}=require('chess.js');
function harness(storage=new Map()){
 const {document,window}=parseHTML('<html><head></head><body><div id="app"></div><div id="toast"></div><dialog id="dialog"></dialog></body></html>');
 const dialog=document.querySelector('dialog');dialog.showModal=function(){this.open=true;};dialog.close=function(){this.open=false;this.dispatchEvent(new window.Event('close'));};
 let seq=0;const timers=new Map(),errors=[];
 const context=vm.createContext({document,window,console:{log(){},error:e=>errors.push(String(e))},Chess,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setTimeout:(f,ms)=>{const n=++seq;timers.set(n,{f,ms});return n;},clearTimeout:n=>timers.delete(n),Date,Math,FormData:class{constructor(form){this.form=form;}get(n){const el=this.form.querySelector(`[name="${n}"]`);return el?.type==='checkbox'?(el.checked?'on':null):el?.value;}}});
 for(const file of [...fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8').matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1])){let code=fs.readFileSync(path.join(__dirname,'../src',file),'utf8');if(file==='app.js')code=code.replace(/^import[^\n]+\n/,'');vm.runInContext(code,context,{filename:file});}
 function click(selector){let el=document.querySelector(selector);assert.ok(el,'missing UI control '+selector);assert.ok(!el.disabled,'disabled UI control '+selector);el.click();assert.deepEqual(errors,[]);}
 function tick(){const first=[...timers.entries()].sort((a,b)=>a[1].ms-b[1].ms)[0];if(!first)return false;timers.delete(first[0]);first[1].f();assert.deepEqual(errors,[]);return true;}
 function state(){return JSON.parse(storage.get('fattet-l3bet-v1')||'{}').active?.state;}
 return {document,context,storage,errors,click,tick,state,eval:code=>vm.runInContext(code,context)};
}

module.exports={harness};
