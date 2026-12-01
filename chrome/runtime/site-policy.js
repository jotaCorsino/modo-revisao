'use strict';
// Exact-origin registry, separate from Chrome's host-pattern permission granularity.
function site(url){
 try{
  const u=new URL(url);
  if(u.username||u.password||u.hostname==='chromewebstore.google.com'||u.hostname==='chrome.google.com'||u.hostname.startsWith('['))return null;
  if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)))return null;
  return u;
 }catch{return null;}
}
function sitePattern(origin){const u=site(origin);if(!u||u.origin!==origin)throw Error('invalid-origin');return u.protocol+'//'+u.hostname+'/*';}
async function digestId(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');}
const registryKey=origin=>'mr:site:'+encodeURIComponent(origin);
const registrationId=async pattern=>'mr-site-'+await digestId(pattern);
async function autoIdentity(origin){return {project:await digestId(origin),revision:'r1'};}
function validSite(record,origin){
 return !!record&&record.origin===origin&&record.pattern===sitePattern(origin)&&typeof record.enabled==='boolean'&&typeof record.reviewActive==='boolean'&&[record.project,record.revision].every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v));
}
