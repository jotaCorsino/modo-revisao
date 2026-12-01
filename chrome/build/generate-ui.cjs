'use strict';
// Deterministic Chrome candidate UI build; never edit generated JS.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../review/module/modo-revisao.js'));
const sha=crypto.createHash('sha256').update(source).digest('hex');
if(sha!=='9272c82eb01e3835d4b279385cf3a5db64854ef4061c2c126918199b6e87e382')throw Error('unapproved UI source');
const original=source.toString('utf8');
const edits=[
  [
    "(() => {\n 'use strict';\n const scriptEl=document.currentScript;\n if(!scriptEl) return;",
    "function mountChromeReview(ports){\n 'use strict';\n const scriptEl={dataset:{project:ports.project,revision:ports.revision,reviewReserveSpace:'false'},src:location.href};\n const sessionValues=new Map();\n const sessionStorage={getItem:k=>sessionValues.get(k)??(k.endsWith(':active-v2')?(ports.initialActive?'1':'0'):null),setItem:(k,v)=>sessionValues.set(k,v),removeItem:k=>sessionValues.delete(k)};"
  ],
  [
    "  const uiRoot=uiHost.attachShadow({mode:'open'});",
    "  const uiRoot=uiHost.attachShadow({mode:'closed'});"
  ],
  [
    "  const sheet=document.createElement('link');\n  sheet.rel='stylesheet';\n  sheet.href=new URL('modo-revisao.css',scriptEl.src||location.href).href;\n  sheet.addEventListener('error',()=>{dispose();console.error('Modo Revisão: folha de estilos indisponível.');},{once:true,signal:lifecycle.signal});\n  sheet.addEventListener('load',()=>{\n    if(!uiHost.isConnected)return;\n    try{mountReview(uiHost,uiRoot,lifecycle,cleanup);}catch(error){dispose();console.error('Modo Revisão: falha na inicialização.',error?.name||'Error');}\n  },{once:true,signal:lifecycle.signal});\n  uiRoot.appendChild(sheet);\n  document.body.appendChild(uiHost);",
    "  const sheet=new CSSStyleSheet();sheet.replaceSync(ports.css);uiRoot.adoptedStyleSheets=[sheet];\n  document.body.appendChild(uiHost);\n  try{mountReview(uiHost,uiRoot,lifecycle,cleanup);ports.onMount(uiRoot,uiHost);}catch(error){dispose();throw error;}"
  ],
  [
    "const SEND_ENDPOINT=new URL('api/send.php',scriptEl.src||location.href);",
    "const SEND_ENDPOINT=null;"
  ],
  [
    "const repository=createReviewRepository({store:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},locks:navigator.locks,key:STORAGE_KEY,\n digest:async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join(''),uid:uuidV4});",
    "const repository=ports.repository;"
  ],
  [
    "!navigator.locks||!crypto.subtle?'unavailable':null",
    "!ports.repository?'unavailable':null"
  ],
  [
    "!view.fingerprint||!navigator.locks",
    "!view.fingerprint||!ports.repository"
  ],
  [
    " const root=host.attachShadow({mode:'open'}),controller=new AbortController();\n const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('modo-revisao.css',scriptEl.src||location.href).href;",
    " const root=host.attachShadow({mode:'closed'}),controller=new AbortController();\n const sheet=new CSSStyleSheet();sheet.replaceSync(ports.css);root.adoptedStyleSheets=[sheet];"
  ],
  [
    "bar.append(button,status,recover);root.append(sheet,bar);",
    "bar.append(button,status,recover);root.append(bar);"
  ],
  [
    " on(sheet,'load',()=>{if(!alive()||modalPortal!==m||!dialog.matches(':modal'))return;m.ready=true;updateModalControls();scheduleGeometry();},{once:true});\n on(sheet,'error',()=>{if(modalPortal===m){modalFailedDialog=dialog;modalNotice='Não foi possível habilitar a revisão nesta janela. Seus comentários foram mantidos.';removeModalPortal();}},{once:true});",
    " // Local constructed stylesheet is synchronous."
  ],
  [
    " dialog.appendChild(host);\n}",
    " dialog.appendChild(host);m.ready=true;updateModalControls();scheduleGeometry();\n}"
  ],
  [
    "restoreSession();detectSend();render();",
    "restoreSession();render();"
  ],
  [
    "try{return await fetch(url,{...options,credentials:'same-origin',cache:'no-store',signal:controller.signal});}",
    "try{throw Error('send-disabled-in-extension');}"
  ],
  [
    "listen(window,'storage',event=>{if(event.key===null||event.key===STORAGE_KEY||event.key===repository.key)void refreshRepository();});",
    "cleanup.push(ports.subscribe(()=>{if(alive())void refreshRepository();}));"
  ],
  [
    " if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initializeReview,{once:true});\n else initializeReview();\n})();",
    " if(document.readyState==='loading')throw Error('document-not-ready');\n initializeReview();\n}"
  ],
  [
    "cleanup.push(()=>window.removeEventListener('beforeunload',warnBeforeLeave));",
    "cleanup.push(()=>window.removeEventListener('beforeunload',warnBeforeLeave));\n ports.onStop(mode=>{\n  if(!alive())return true;\n  if(mode==='cancel'){if(frozen){frozen=false;applySession(previousActive,false);}return true;}\n  const blocked=repoBusy||queuedOperation||unsaved||dirty();\n  if(mode==='prepare'&&blocked)return false;\n  if(mode==='prepare'||mode==='revoke'){\n   if(!frozen)previousActive=active;frozen=true;applySession(false,false);\n   if(mode==='prepare')return true;\n   if(blocked){say('Acesso encerrado. Baixe a recuperação antes de sair.');return false;}\n  }\n  if(mode==='commit'||mode==='revoke'){if(blocked)return false;uiHost.remove();return true;}\n  return false;\n });"
  ],
  [
    "let active=false,capturing=false,sessionAvailable=true,notes=[],pending=null,initialText='',unsaved=false;",
    "let active=false,capturing=false,sessionAvailable=true,notes=[],pending=null,initialText='',unsaved=false;\nlet frozen=false,previousActive=false;"
  ],
  [
    "function mutationAllowed(){",
    "function mutationAllowed(){\n if(frozen){say('Revisão desativada. Baixe a recuperação se necessário.');return false;}"
  ],
  [
    "async function initializeRepository(explicit=false){",
    "async function initializeRepository(explicit=false){\n if(frozen)return false;"
  ],
  [
    "async function executeOperation(op,node=null){",
    "async function executeOperation(op,node=null){\n if(frozen)return false;"
  ],
  [
    "function applySession(on,select=false){",
    "function applySession(on,select=false){\n if(frozen){on=false;select=false;}"
  ],
  [
    "function activate(on){",
    "function activate(on){\n if(frozen)return false;"
  ],
  [
    "function switchMode(){",
    "function switchMode(){\n if(frozen)return false;"
  ],
  [
    "function captureTarget(target,event){",
    "function captureTarget(target,event){\n if(frozen)return;"
  ],
  [
    "sessionStorage.setItem(SESSION_KEY,on?'1':'0');sessionAvailable=true;return true;",
    "sessionStorage.setItem(SESSION_KEY,on?'1':'0');ports.sessionChanged?.(Boolean(on));sessionAvailable=true;return true;"
  ],
  [
    "$('tl-review-toggle').disabled=!repoReady||repoBusy;",
    "$('tl-review-toggle').disabled=frozen||!repoReady||repoBusy;"
  ],
  [
    "$('tl-review-save').disabled=repoBusy||Boolean(queuedOperation);",
    "$('tl-review-save').disabled=frozen||repoBusy||Boolean(queuedOperation);"
  ],
  [
    "if(!pending||sendAttempt||repoBusy||queuedOperation)return;",
    "if(frozen||!pending||sendAttempt||repoBusy||queuedOperation)return;"
  ],
  [
    "listen(document,'click',event=>{if(!alive())return;\n // Internal download uses a synthetic anchor outside Shadow DOM. Do not treat\n // this as a user click outside the panel that initiated the download.\n if(!event.isTrusted&&event.target?.matches?.('a[download][data-review-ui]'))return;\n const target=ownsEvent(event)?event.composedPath()[0]:null;if(!target?.closest?.('.more-actions'))$('tl-review-more-actions').open=false;if(!target?.closest?.('#review-info-panel,#review-info-trigger'))closeInfo();if(!target?.closest?.('#tl-review-comments-panel,#tl-review-comments-toggle'))closeComments();});",
    "// Closed shadow roots redact internal targets from document-level composedPath.\n // Resolve internal clicks inside the root; the document only handles outside clicks.\n function dismissPanels(target){\n  if(!target?.closest?.('.more-actions'))$('tl-review-more-actions').open=false;\n  if(!target?.closest?.('#review-info-panel,#review-info-trigger'))closeInfo();\n  if(!target?.closest?.('#tl-review-comments-panel,#tl-review-comments-toggle'))closeComments();\n }\n listen(uiRoot,'click',event=>{if(alive())dismissPanels(event.composedPath()[0]);});\n listen(document,'click',event=>{if(!alive()||event.composedPath().includes(uiHost))return;\n  if(!event.isTrusted&&event.target?.matches?.('a[download][data-review-ui]'))return;\n  dismissPanels(null);\n });"
  ]
];
function once(s,a,b){if(s.split(a).length!==2)throw Error('unexpected UI port: '+a.slice(0,100));return s.replace(a,b);}
let result=original;for(const [a,b] of edits)result=once(result,a,b);
let reversed=result;for(const [a,b] of [...edits].reverse())reversed=once(reversed,b,a);
if(reversed!==original||['localStorage.','document.currentScript','await fetch(url','sheet.href'].some(s=>result.includes(s)))throw Error('unverified UI port');
fs.writeFileSync(process.argv[2],result,{flag:'wx',mode:0o600});console.log('UI_GENERATION=PASS ports='+edits.length+' sha256='+sha);
