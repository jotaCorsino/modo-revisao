'use strict';
// Internal worker boundary only. No message listener or content-script access.
function chromeReviewIdentity(origin,project,revision){
 const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
 if(typeof origin!=='string'||origin.length>2048||!id(project)||!id(revision))throw Error('invalid-review-identity');
 const url=new URL(origin);
 if(url.origin!==origin||!(url.protocol==='https:'||url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname)))throw Error('invalid-review-origin');
 return 'modo-revisao:chrome:repository:'+encodeURIComponent(origin)+':'+encodeURIComponent(project)+':'+encodeURIComponent(revision);
}
async function openChromeReviewRepository(origin,project,revision){
 const key=chromeReviewIdentity(origin,project,revision),versionedKey=key+':repository-v2';
 if(!chrome.storage?.local?.setAccessLevel||!navigator.locks?.request||!crypto.subtle||!crypto.randomUUID)throw Error('repository-capabilities-unavailable');
 await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
 const store={
  async getItem(k){
   if(k===key)return null; // No legacy source or migration in this modality.
   if(k!==versionedKey)throw Error('unexpected-storage-key');
   const values=await chrome.storage.local.get(k);
   if(!Object.hasOwn(values,k))return null;
   const raw=values[k];if(typeof raw!=='string')throw Error('invalid-storage-value');return raw;
  },
  async setItem(k,v){
   if(k!==versionedKey||typeof v!=='string')throw Error('unexpected-storage-write');
   try{await chrome.storage.local.set({[k]:v});}
   catch(error){if(/QUOTA_BYTES|quota/i.test(String(error?.message))){const e=Error('quota');e.name='QuotaExceededError';throw e;}throw error;}
  }
 };
 const repo=createReviewRepository({store,locks:navigator.locks,key,digest:async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join(''),uid:()=>crypto.randomUUID()});
 return Object.freeze({read:()=>repo.read(),transact:op=>['initialize','add','edit','delete','clear'].includes(op?.kind)?repo.transact(op):Promise.resolve({ok:false,reason:'unsupported-operation',pending:op})});
}
