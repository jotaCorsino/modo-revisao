'use strict';
// Generate only the canonical transaction engine, with await at its I/O boundary.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../review/module/modo-revisao.js'));
const sha=crypto.createHash('sha256').update(source).digest('hex');
if(sha!=='9272c82eb01e3835d4b279385cf3a5db64854ef4061c2c126918199b6e87e382')throw Error('unapproved core SHA-256');
const blob=crypto.createHash('sha1').update(Buffer.from('blob '+source.length+'\0')).update(source).digest('hex');
if(blob!=='26a6706fda87388e1e753bed5acedfcf5ba2a311')throw Error('unapproved core blob');
const text=source.toString('utf8'),begin='// BEGIN MR001_REPOSITORY\n',end='// END MR001_REPOSITORY';
if(text.split(begin).length!==2||text.split(end).length!==2)throw Error('repository marker mismatch');
const original=text.split(begin)[1].split(end)[0];
const replacements=[
 ['raw=store.getItem(versionedKey)','raw=await store.getItem(versionedKey)'],
 ['legacyRaw=store.getItem(key)','legacyRaw=await store.getItem(key)'],
 ['fingerprint(store.getItem(key))','fingerprint(await store.getItem(key))'],
 ['try{store.setItem(versionedKey,encoded);','try{await store.setItem(versionedKey,encoded);'],
 ['if(store.getItem(versionedKey)!==encoded)','if(await store.getItem(versionedKey)!==encoded)']
];
let transformed=original;
function once(s,a,b){if(s.split(a).length!==2)throw Error('unexpected I/O contract: '+a);return s.replace(a,b);}
for(const [a,b] of replacements)transformed=once(transformed,a,b);
let reversed=transformed;
for(const [a,b] of [...replacements].reverse())reversed=once(reversed,b,a);
if(reversed!==original||/\b(?<!await )store\.(getItem|setItem)\(/.test(transformed))throw Error('unverified transformation');
const out=process.argv[2];if(!out)throw Error('output required');
fs.writeFileSync(out,"'use strict';\n// Generated from approved core blob "+blob+"; do not edit.\n"+transformed,{flag:'wx',mode:0o600});
console.log('REPOSITORY_GENERATION=PASS replacements='+replacements.length+' blob='+blob);
