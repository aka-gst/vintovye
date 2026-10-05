(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.BiplanesDiagnostics=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
function safe(v){try{return JSON.parse(JSON.stringify(v))}catch{return String(v)}}
class Diagnostics{
 constructor(){this.errors=[];this.started=new Date().toISOString();this.maxErrors=80}
 install(){
   window.addEventListener('error',e=>this.pushError('error',{message:e.message,source:e.filename,line:e.lineno,col:e.colno,stack:e.error?.stack}));
   window.addEventListener('unhandledrejection',e=>this.pushError('unhandledrejection',{reason:String(e.reason),stack:e.reason?.stack}));
 }
 pushError(type,data){this.errors.push({at:new Date().toISOString(),type,...safe(data)});this.errors=this.errors.slice(-this.maxErrors)}
 snapshot(context={}){
   return{schema:'biplanes-debug-v1',capturedAt:new Date().toISOString(),started:this.started,userAgent:navigator.userAgent,viewport:{w:innerWidth,h:innerHeight,dpr:devicePixelRatio||1},...safe(context),errors:safe(this.errors)};
 }
 async download(name,payload){const text=JSON.stringify(payload,null,2);if(window.showSaveFilePicker){try{const h=await window.showSaveFilePicker({suggestedName:name,types:[{description:'JSON log',accept:{'application/json':['.json']}}]});const w=await h.createWritable();await w.write(text);await w.close();return'picker'}catch(e){if(e?.name==='AbortError')throw e;this.pushError('download-picker',{message:String(e?.message||e)})}}const blob=new Blob([text],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},5000);return'blob'}
 async copy(payload){const text=JSON.stringify(payload,null,2);if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return true}const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok}
}
return{Diagnostics};
});
