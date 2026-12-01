'use strict';
importScripts('repository.generated.js','repository-adapter.js','site-policy.js');
const sessionKey=id=>'mr:document:'+id;
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const fields=(v,keys)=>obj(v)&&Object.keys(v).every(k=>keys.includes(k));
const str=(v,n=4096)=>typeof v==='string'&&v.length<=n;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const pos=n=>Number.isSafeInteger(n)&&n>0;

function route(v){
 return str(v,2048)&&/^\/(?!\/)[^?#\\\u0000-\u0020]*$/.test(v)&&!v.split('/').some(s=>/^\d+$|^[0-9a-f]{8}-[0-9a-f-]{27}$|@|%40|%2f|%5c/i.test(s));
}
function note(n){
 return fields(n,['id','page','contextKey','selector','text','rx','ry','viewport','scope','anchor','note'])&&
 (!Object.hasOwn(n,'id')||pos(n.id))&&route(n.page)&&fields(n.contextKey,['route','context'])&&n.contextKey.route===n.page&&n.contextKey.context===null&&
 str(n.selector)&&n.selector.length>0&&str(n.text,128)&&str(n.note,20000)&&n.note.trim().length>0&&
 [n.rx,n.ry].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&fields(n.viewport,['width','height'])&&pos(n.viewport.width)&&pos(n.viewport.height)&&n.scope==='element'&&
 fields(n.anchor,['primarySelector','fallbackSelector','tag','context','binding','modalKey'])&&(n.anchor.primarySelector===null||str(n.anchor.primarySelector))&&str(n.anchor.fallbackSelector)&&str(n.anchor.tag,128)&&str(n.anchor.context,128)&&['semantic','id','document'].includes(n.anchor.binding)&&(!Object.hasOwn(n.anchor,'modalKey')||str(n.anchor.modalKey));
}
function validOp(op){
 if(!obj(op)||!str(op.id,128)||!op.id.length||!['initialize','add','edit','delete','clear'].includes(op.kind))return false;
 if(op.kind==='initialize')return fields(op,['id','kind','expectedFingerprint','consent'])&&/^[a-f0-9]{64}$/.test(op.expectedFingerprint)&&typeof op.consent==='boolean';
 if(!str(op.generation,128)||!op.generation)return false;
 if(op.kind==='add')return fields(op,['id','kind','generation','note'])&&note(op.note)&&!Object.hasOwn(op.note,'id');
 if(op.kind==='edit')return fields(op,['id','kind','generation','uid','expectedRev','note'])&&str(op.uid,128)&&pos(op.expectedRev)&&note(op.note)&&pos(op.note.id);
 if(op.kind==='delete')return fields(op,['id','kind','generation','uid','expectedRev'])&&str(op.uid,128)&&pos(op.expectedRev);
 return fields(op,['id','kind','generation','expectedRevision'])&&pos(op.expectedRevision);
}

const available=Promise.all([
 chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'}),
 chrome.storage.session.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
]).then(()=>true,()=>false);
// One control/authorization lock; canonical repository retains per-identity transaction lock.
async function serial(fn){
 if(!await available||!navigator.locks?.request||!crypto.subtle||!crypto.randomUUID)throw Error('capabilities-unavailable');
 return navigator.locks.request('mr:site-control',{mode:'exclusive'},fn);
}
async function session(tabId){const key=sessionKey(tabId);return (await chrome.storage.session.get(key))[key]??null;}
async function revoke(tabId){await chrome.storage.session.remove(sessionKey(tabId));}
async function record(origin){
 const key=registryKey(origin),r=(await chrome.storage.local.get(key))[key];
 if(r===undefined)return null;
 if(!validSite(r,origin))throw Error('invalid-site-registry');return r;
}
async function saveRecord(r){await chrome.storage.local.set({[registryKey(r.origin)]:r});}
async function records(){
 const values=await chrome.storage.local.get(null),out=[];
 for(const [k,v] of Object.entries(values))if(k.startsWith('mr:site:')){
  const origin=decodeURIComponent(k.slice('mr:site:'.length));if(!validSite(v,origin))throw Error('invalid-site-registry');out.push(v);
 }
 return out;
}
async function granted(pattern){
 // activeTab is insufficient: require an explicit optional host grant.
 const all=await chrome.permissions.getAll();return (all.origins||[]).includes(pattern);
}
async function allowed(origin){
 const r=await record(origin);return r?.enabled&&await granted(r.pattern)?r:null;
}
async function register(pattern){
 const id=await registrationId(pattern);
 const existing=await chrome.scripting.getRegisteredContentScripts({ids:[id]});
 const spec={id,matches:[pattern],js:['bootstrap.js'],allFrames:false,runAt:'document_idle',world:'ISOLATED',persistAcrossSessions:true};
 if(existing.length)await chrome.scripting.updateContentScripts([spec]);else await chrome.scripting.registerContentScripts([spec]);
}
async function unregisterUnused(pattern){
 if((await records()).some(r=>r.enabled&&r.pattern===pattern))return;
 const id=await registrationId(pattern),existing=await chrome.scripting.getRegisteredContentScripts({ids:[id]});
 if(existing.length)await chrome.scripting.unregisterContentScripts({ids:[id]});
 if(await granted(pattern)){
  await chrome.permissions.remove({origins:[pattern]});
  if(await granted(pattern))throw Error('permission-remains');
 }
}
async function probe(tabId){
 const tab=await chrome.tabs.get(tabId);
 if(tab.incognito||!site(tab.url))return null;
 // Query the current top-level document, not an old document with a matching URL.
 const [p]=await chrome.scripting.executeScript({target:{tabId,frameIds:[0]},world:'ISOLATED',func:()=>{
  const own=globalThis.__MR_CHROME_CONTENT__?.state();
  return {origin:location.origin,ready:document.readyState!=='loading'&&!!document.body,owned:!!own?.mounted,
   existing:!!document.querySelector('[data-tl-review-host],#modo-revisao-host,#review-bar'),mime:document.contentType};
 }});
 if(!p?.documentId||p.frameId!==0||!p.result?.ready||p.result.mime!=='text/html'||p.result.origin!==site(tab.url).origin)return null;
 return {documentId:p.documentId,origin:p.result.origin,owned:p.result.owned,existing:p.result.existing,active:tab.active};
}
async function cssText(){
 const r=await fetch(chrome.runtime.getURL('modo-revisao.css'));if(!r.ok)throw Error('css-unavailable');
 const css=await r.text(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(css))),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!=='8458319a24c92d631b5d87b5f5535cac8894ae89d5b2c38c262725fc3f76f2cf')throw Error('css-mismatch');return css;
}
function same(p,s){return !!p&&!!s&&p.documentId===s.documentId&&p.origin===s.origin;}

async function sessionsFor(origin){
 const all=await chrome.storage.session.get(null),out=[];
 for(const [k,s] of Object.entries(all))if(/^mr:document:\d+$/.test(k)&&s?.origin===origin)out.push({tabId:Number(k.slice('mr:document:'.length)),...s});
 return out;
}
async function command(s,mode){
 try{return await chrome.tabs.sendMessage(s.tabId,{type:'mr:lifecycle',token:s.token,mode},{documentId:s.documentId});}
 catch{return null;}
}
async function suspendOrigin(origin){
 for(const s of await sessionsFor(origin)){
  await command(s,'revoke');
  await revoke(s.tabId);
 }
}
async function mount(tabId,p,r){
 if(!p||p.origin!==r.origin||p.existing&&!p.owned)return {ok:false,reason:'existing-review'};
 const target={tabId,documentIds:[p.documentId]},s=await session(tabId);
 if(p.owned&&same(p,s)&&s.project===r.project&&s.revision===r.revision)return {ok:true};
 // A retained document must obtain a fresh token; never reuse a stale session.
 if(p.owned){
  // A BFCache document or interrupted session cannot inherit a different authorization.
  const [old]=await chrome.scripting.executeScript({target,world:'ISOLATED',func:()=>globalThis.__MR_CHROME_CONTENT__?.retire()??false});
  if(!old?.result)return {ok:false,reason:'pending-draft'};
 }
 const token=crypto.randomUUID(),css=await cssText(),current=await probe(tabId);
 if(!same(current,p)||current.existing||!await allowed(r.origin))return {ok:false,reason:'document-changed'};
 await chrome.storage.session.set({[sessionKey(tabId)]:{documentId:p.documentId,origin:r.origin,project:r.project,revision:r.revision,token}});
 try{
  await chrome.scripting.executeScript({target,world:'ISOLATED',files:['ui.generated.js','content.js','bootstrap.js']});
  const [result]=await chrome.scripting.executeScript({target,world:'ISOLATED',func:(config,css)=>{
   if(location.origin!==config.origin||window.top!==window)return false;
   return globalThis.__MR_CHROME_CONTENT__.mount(config,css);
  },args:[{origin:r.origin,project:r.project,revision:r.revision,token,reviewActive:r.reviewActive},css]});
  if(!result?.result)throw Error('mount-failed');return {ok:true};
 }catch{await revoke(tabId);return {ok:false,reason:'mount-failed'};}
}
async function recoverable(origin){
 const prefix='modo-revisao:chrome:repository:'+encodeURIComponent(origin)+':',suffix=':repository-v2';
 const keys=Object.keys(await chrome.storage.local.get(null)),out=[];
 for(const k of keys)if(k.startsWith(prefix)&&k.endsWith(suffix)){
  const parts=k.slice(prefix.length,-suffix.length).split(':');
  if(parts.length!==2)continue;
  try{const [project,revision]=parts.map(decodeURIComponent);if(id(project)&&id(revision)&&chromeReviewIdentity(origin,project,revision)+suffix===k)out.push({project,revision});}catch{}
 }
 return out.sort((a,b)=>(a.project+':'+a.revision).localeCompare(b.project+':'+b.revision));
}
async function disable(r){
 const prepared=[];
 for(const s of await sessionsFor(r.origin)){
  let p;
  try{p=await probe(s.tabId);}catch{
   // Fail closed if a still-authorized current document cannot be checked.
   try{const t=await chrome.tabs.get(s.tabId);if(site(t.url)?.origin===r.origin){for(const x of prepared)await command(x,'cancel');return {ok:false,reason:'page-unavailable'};}}catch{}
   continue;
  }
  if(!same(p,s))continue;
  if(!p.owned)continue;
  if(await command(s,'prepare')!==true){for(const x of prepared)await command(x,'cancel');return {ok:false,reason:'pending-draft'};}
  prepared.push(s);
 }
 try{await saveRecord({...r,enabled:false});}
 catch{for(const x of prepared)await command(x,'cancel');return {ok:false,reason:'storage-unavailable'};}
 // The registry is disabled before any subsequent operation can obtain the control lock.
 for(const s of prepared)await command(s,'commit');
 await suspendOrigin(r.origin);
 try{await unregisterUnused(r.pattern);}catch{return {ok:true,warning:'permission-cleanup-pending'};}
 return {ok:true};
}
async function control(msg){
 const tabId=msg.tabId;if(!Number.isInteger(tabId)||tabId<0)return {ok:false,reason:'invalid-tab'};
 return serial(async()=>{
  const p=await probe(tabId);if(!p||!p.active)return {ok:false,reason:'page-unavailable'};
  let r=await record(p.origin),pattern=sitePattern(p.origin);
  if(msg.kind==='status'){
   const enabled=!!r?.enabled&&await granted(pattern);
   return {ok:true,origin:p.origin,pattern,documentId:p.documentId,mounted:p.owned,enabled,existing:p.existing&&!p.owned,
    recoverable:!r?await recoverable(p.origin):[]};
  }
  if(msg.documentId!==p.documentId||msg.origin!==p.origin)return {ok:false,reason:'document-changed'};
  if(msg.kind==='stop'){
   if(!r)return {ok:false,reason:'not-enabled'};
   return disable(r);
  }
  if(msg.kind!=='start'||!await granted(pattern))return {ok:false,reason:'permission-required'};
  if(p.existing&&!p.owned)return {ok:false,reason:'existing-review'};
  if(!r){
   let identity=await autoIdentity(p.origin);
   if(msg.recover!==undefined){
    if(!fields(msg.recover,['project','revision'])||!id(msg.recover.project)||!id(msg.recover.revision)||!(await recoverable(p.origin)).some(x=>x.project===msg.recover.project&&x.revision===msg.recover.revision))return {ok:false,reason:'invalid-recovery'};
    identity={project:msg.recover.project,revision:msg.recover.revision};
   }
   r={origin:p.origin,pattern,...identity,enabled:false,reviewActive:true};
  }else if(msg.recover!==undefined)return {ok:false,reason:'existing-identity'};
  await register(pattern);
  if(!r.enabled){await saveRecord({...r,enabled:true});r={...r,enabled:true};}
  const result=await mount(tabId,p,r);
  if(!result.ok)return {...result,enabled:true};
  return {ok:true};
 });
}
function senderContext(sender){
 if(sender.id!==chrome.runtime.id||sender.frameId!==0||sender.documentLifecycle!=='active'||!Number.isInteger(sender.tab?.id)||sender.tab.incognito||!str(sender.documentId,128))return null;
 const u=site(sender.url);if(!u||u.origin!==sender.origin)return null;
 return {tabId:sender.tab.id,origin:u.origin,documentId:sender.documentId};
}
async function hello(msg,sender){
 const c=senderContext(sender);if(!c||!fields(msg,['type']))return {ok:false};
 return serial(async()=>{
  const r=await allowed(c.origin);if(!r)return {ok:false,reason:'disabled'};
  const p=await probe(c.tabId);if(!same(p,c))return {ok:false,reason:'document-changed'};
  return mount(c.tabId,p,r);
 });
}
async function repositoryRequest(msg,sender){
 const c=senderContext(sender);if(!c||!str(msg.token,128))return {ok:false};
 if(!fields(msg,['type','token','kind','op','active'])||!['read','transact','session'].includes(msg.kind))return {ok:false};
 if(msg.kind==='read'&&(Object.hasOwn(msg,'op')||Object.hasOwn(msg,'active'))||msg.kind==='transact'&&(!validOp(msg.op)||Object.hasOwn(msg,'active'))||msg.kind==='session'&&(typeof msg.active!=='boolean'||Object.hasOwn(msg,'op')))return {ok:false};
 return serial(async()=>{
  const s=await session(c.tabId),r=await allowed(c.origin);
  if(!r||!same(c,s)||s.token!==msg.token||s.project!==r.project||s.revision!==r.revision)return {ok:false};
  if(!same(await probe(c.tabId),s))return {ok:false};
  if(msg.kind==='session'){await saveRecord({...r,reviewActive:msg.active});return {ok:true};}
  const repo=await openChromeReviewRepository(s.origin,s.project,s.revision);
  if(!same(await probe(c.tabId),s)||!await allowed(c.origin))return {ok:false};
  return {ok:true,value:msg.kind==='read'?await repo.read():await repo.transact(msg.op)};
 });
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||!obj(msg)||!['mr:control','mr:repository','mr:hello'].includes(msg.type))return false;
 void (async()=>{
  try{
   if(JSON.stringify(msg).length>65536)return {ok:false};
   if(msg.type==='mr:hello')return await hello(msg,sender);
   if(msg.type==='mr:repository')return await repositoryRequest(msg,sender);
   if(sender.url!==chrome.runtime.getURL('popup.html')||sender.origin!==new URL(chrome.runtime.getURL('/')).origin||
    !fields(msg,['type','kind','tabId','documentId','origin','recover'])||!['status','start','stop'].includes(msg.kind))return {ok:false};
   return await control(msg);
  }catch{return {ok:false,reason:'page-or-storage-unavailable'};}
 })().then(reply);return true;
});
chrome.tabs.onRemoved.addListener(tabId=>{void serial(()=>revoke(tabId)).catch(()=>{});});
// A restored document may not deliver a usable pageshow message at its first
// activation. Reconcile an already-owned dock after browser navigation events,
// without granting new sites, injecting into unrelated pages or trusting a URL
// alone. A transient failed probe must not revoke a valid current session.
async function reconcileDocument(tabId){
 const tab=await chrome.tabs.get(tabId),u=site(tab.url),s=await session(tabId);
 if(tab.incognito||!u){if(s)await revoke(tabId);return;}
 const r=await allowed(u.origin);
 if(!r){if(s)await revoke(tabId);return;}
 let p;try{p=await probe(tabId);}catch{return;}
 if(!p||p.origin!==u.origin)return;
 if(s&&!same(p,s))await revoke(tabId);
 if(!p.owned)return; // Initial mount belongs to the registered bootstrap.
 await mount(tabId,p,r);
}
chrome.tabs.onUpdated.addListener((tabId,change)=>{
 if(change.status!=='complete'&&typeof change.url!=='string')return;
 void serial(()=>reconcileDocument(tabId)).catch(()=>{});
});
// Reconcile persisted registry on startup/update; permission loss disables, never re-grants.
async function reconcile(){
 for(const r of await records())if(r.enabled){
  if(!await granted(r.pattern)){await saveRecord({...r,enabled:false});await suspendOrigin(r.origin);}
 }
 const enabled=(await records()).filter(r=>r.enabled),patterns=[...new Set(enabled.map(r=>r.pattern))];
 for(const pattern of patterns)await register(pattern);
 const ids=new Set(await Promise.all(patterns.map(registrationId)));
 for(const s of await chrome.scripting.getRegisteredContentScripts())if(s.id.startsWith('mr-site-')&&!ids.has(s.id))await chrome.scripting.unregisterContentScripts({ids:[s.id]});
}
chrome.permissions.onRemoved.addListener(()=>{void serial(reconcile).catch(()=>{});});
chrome.runtime.onStartup.addListener(()=>{void serial(reconcile).catch(()=>{});});
chrome.runtime.onInstalled.addListener(()=>{void serial(reconcile).catch(()=>{});});
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local')return;
 const keys=Object.keys(changes).filter(k=>k.startsWith('modo-revisao:chrome:repository:')&&k.endsWith(':repository-v2'));
 if(!keys.length)return;
 void (async()=>{
  if(!await available)return;
  const all=await chrome.storage.session.get(null);
  for(const [key,s] of Object.entries(all)){
   if(!/^mr:document:\d+$/.test(key)||!s)continue;
   const target=chromeReviewIdentity(s.origin,s.project,s.revision)+':repository-v2';
   if(keys.includes(target))void chrome.tabs.sendMessage(Number(key.slice('mr:document:'.length)),{type:'mr:changed',token:s.token},{documentId:s.documentId}).catch(()=>{});
  }
 })().catch(()=>{});
});
