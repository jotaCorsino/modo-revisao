/* Modo Revisão m0.7-dev.2 — MR-002/R3, desenvolvimento; não distribuível. UI V6.1 preservada. */
(() => {
 'use strict';
 const scriptEl=document.currentScript;
 if(!scriptEl) return;
 const PROJECT=(scriptEl.dataset.project||'').trim();
 const REVISION=(scriptEl.dataset.revision||'').trim();
 if(!PROJECT||!REVISION){console.error('Modo Revisão: data-project e data-revision são obrigatórios.');return;}
 // BEGIN MR002_STORAGE_IDENTITY
 function reviewStorageKey(project,revision){
  if(typeof project!=='string'||typeof revision!=='string'||!project||!revision||project.trim()!==project||revision.trim()!==revision)throw Error('invalid-review-identity');
  return 'modo-revisao:review:'+encodeURIComponent(project)+':'+encodeURIComponent(revision);
 }
 // END MR002_STORAGE_IDENTITY
 let storageKey;
 try{storageKey=reviewStorageKey(PROJECT,REVISION);}catch(_){console.error('Modo Revisão: identificação de projeto/revisão inválida.');return;}
 function initializeReview(){
  if(document.querySelector('[data-tl-review-host]')||document.getElementById('review-bar')) { console.warn('Modo Revisão: módulo já inicializado.'); return; }
  const uiHost=document.createElement('div');
  uiHost.id='modo-revisao-host';
  uiHost.dataset.tlReviewHost='';
  uiHost.dataset.reviewUi='';
  if(scriptEl.dataset.reviewReserveSpace==='true')uiHost.dataset.tlReviewReserveSpace='';
  const uiRoot=uiHost.attachShadow({mode:'open'});
  const lifecycle=new AbortController(),cleanup=[];
  function dispose(){
    if(lifecycle.signal.aborted)return;
    lifecycle.abort();
    for(const release of cleanup.splice(0)){try{release();}catch(_){}}
    uiHost.remove();
  }
  const connectionObserver=new MutationObserver(()=>{if(!uiHost.isConnected)dispose();});
  connectionObserver.observe(document.body,{childList:true});
  connectionObserver.observe(document.documentElement,{childList:true});
  cleanup.push(()=>connectionObserver.disconnect());
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';
  sheet.href=new URL('modo-revisao.css',scriptEl.src||location.href).href;
  sheet.addEventListener('error',()=>{dispose();console.error('Modo Revisão: folha de estilos indisponível.');},{once:true,signal:lifecycle.signal});
  sheet.addEventListener('load',()=>{
    if(!uiHost.isConnected)return;
    try{mountReview(uiHost,uiRoot,lifecycle,cleanup);}catch(error){dispose();console.error('Modo Revisão: falha na inicialização.',error?.name||'Error');}
  },{once:true,signal:lifecycle.signal});
  uiRoot.appendChild(sheet);
  document.body.appendChild(uiHost);
 }
 function mountReview(uiHost,uiRoot,lifecycle,cleanup){
  const alive=()=>!lifecycle.signal.aborted&&uiHost.isConnected;
  const listen=(target,type,handler,options={})=>target.addEventListener(type,handler,{...options,signal:lifecycle.signal});
  const nativeDialogs=()=>{try{return Array.from(document.querySelectorAll('dialog:modal'));}catch(_){return [];}};
  const nativeModalOpen=()=>nativeDialogs().length>0;
  let modalPortal=null,modalNotice=null,modalFailedDialog=null;
  const ownsEvent=event=>event.composedPath().some(el=>el===uiHost||el===modalPortal?.host);
  const restoreFocus=el=>{if(el?.isConnected&&!el.hidden){try{el.focus({preventScroll:true});}catch(_){}}};
  const sessionFrame=document.createElement('div');
  sessionFrame.id='review-session-frame';
  sessionFrame.dataset.reviewUi='';
  sessionFrame.hidden=true;
  sessionFrame.setAttribute('aria-hidden','true');
  uiRoot.appendChild(sessionFrame);
  const dockWrap=document.createElement('div');
  dockWrap.innerHTML="<header aria-label=\"Ferramentas de revisão\" class=\"review-bar\" data-review-ui=\"\" id=\"review-bar\">\n<div class=\"dock-inner\">\n<div class=\"dock-story\">\n<div aria-hidden=\"true\" class=\"dock-symbol\"><svg class=\"tl-tabler-icon tl-tabler-icon-scan\" data-icon=\"tabler:scan\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 12h14\" /> <path d=\"M3 7v-2a2 2 0 0 1 2 -2h2\" /> <path d=\"M3 17v2a2 2 0 0 0 2 2h2\" /> <path d=\"M17 3h2a2 2 0 0 1 2 2v2\" /> <path d=\"M17 21h2a2 2 0 0 0 2 -2v-2\" /></svg></div>\n<div aria-live=\"polite\" class=\"dock-message\">\n<div class=\"dock-kicker\" id=\"tl-review-dock-kicker\"><span class=\"signal\"></span> SEU ESPAÇO DE REVISÃO</div>\n<strong class=\"dock-title\" id=\"tl-review-dock-title\">Indique o que precisa mudar.</strong>\n<p class=\"dock-subtitle\" id=\"tl-review-dock-subtitle\">Comece para selecionar a área que deseja revisar.</p>\n</div>\n</div>\n<div class=\"dock-start\" id=\"tl-review-dock-start\">\n<button aria-pressed=\"false\" class=\"start-button\" id=\"tl-review-toggle\" type=\"button\">\n        Começar revisão\n        <svg class=\"tl-tabler-icon tl-tabler-icon-arrow-right\" data-icon=\"tabler:arrow-right\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 12l14 0\" /> <path d=\"M13 18l6 -6\" /> <path d=\"M13 6l6 6\" /></svg>\n</button>\n</div>\n<div class=\"dock-tools\" hidden=\"\" id=\"tl-review-dock-tools\">\n<span class=\"note-count\" id=\"tl-review-note-count\">0 comentários</span>\n<button class=\"export-button\" id=\"tl-review-export\" type=\"button\">\n<svg class=\"tl-tabler-icon tl-tabler-icon-download\" data-icon=\"tabler:download\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2\" /> <path d=\"M7 11l5 5l5 -5\" /> <path d=\"M12 4l0 12\" /></svg>\n        Baixar Revisão\n      </button>\n<details class=\"more-actions\" id=\"tl-review-more-actions\">\n<summary aria-label=\"Mais ações\" title=\"Mais ações\">\n<svg class=\"tl-tabler-icon tl-tabler-icon-dots\" data-icon=\"tabler:dots\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /> <path d=\"M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /> <path d=\"M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /></svg>\n</summary>\n<div aria-label=\"Outras ações\" class=\"actions-popover\" role=\"group\">\n<button id=\"tl-review-copy\" type=\"button\">Copiar comentários</button>\n<button class=\"destructive\" id=\"tl-review-clear\" type=\"button\">Limpar comentários</button>\n</div>\n</details>\n<button class=\"end-button\" id=\"tl-review-toggle-off\" type=\"button\"><kbd>Esc</kbd><span class=\"end-label\">Sair</span></button>\n</div>\n</div>\n<div aria-live=\"polite\" id=\"tl-review-status\" role=\"status\"></div>\n</header>";
  uiRoot.appendChild(dockWrap.firstElementChild);
  // Na presença de endpoint SMTP autenticado, o botão principal muda de ação.
  // A opção Baixar Revisão permanece em Mais ações como contingência.
  const exportButton=uiRoot.getElementById('tl-review-export');
  const sendButton=document.createElement('button');
  sendButton.id='tl-review-send';
  sendButton.className='export-button';
  sendButton.type='button';
  sendButton.hidden=true;
  sendButton.textContent='Enviar revisão';
  exportButton.parentNode.insertBefore(sendButton,exportButton);
  const fallbackButton=document.createElement('button');
  fallbackButton.id='tl-review-download-fallback';
  fallbackButton.type='button';
  fallbackButton.hidden=true;
  fallbackButton.textContent='Baixar Revisão';
  uiRoot.querySelector('.actions-popover').prepend(fallbackButton);
  // Ponto de ajuda único, na própria barra aprovada, sem alterar o site revisado.
  const infoWrap=document.createElement('div');
  infoWrap.className='review-info-anchor';infoWrap.dataset.reviewUi='';
  infoWrap.innerHTML=`
    <button id="review-info-trigger" class="review-info-trigger" type="button"
            aria-label="Informações sobre o Modo de Revisão" aria-controls="review-info-panel"
            aria-expanded="false" title="Como funciona a revisão">
      <svg class="tl-tabler-icon tl-tabler-icon-info-circle info-glyph" data-icon="tabler:info-circle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" /> <path d="M12 9h.01" /> <path d="M11 12h1v4h1" /></svg>
      <span aria-hidden="true" id="review-info-alert" class="review-alert-dot" hidden>!</span>
    </button>`;
  uiRoot.querySelector('.dock-start').before(infoWrap);
  const collapseButton=document.createElement('button');
  collapseButton.type='button';collapseButton.id='tl-review-collapse';collapseButton.textContent='Recolher';
  collapseButton.setAttribute('aria-label','Recolher barra de revisão');collapseButton.setAttribute('aria-controls','review-bar');
  infoWrap.appendChild(collapseButton);
  const expandButton=document.createElement('button');
  expandButton.type='button';expandButton.id='tl-review-expand';expandButton.dataset.reviewUi='';expandButton.hidden=true;
  expandButton.textContent='Mostrar revisão';expandButton.setAttribute('aria-controls','review-bar');expandButton.setAttribute('aria-expanded','false');
  uiRoot.appendChild(expandButton);
  let dockCollapsed=false;
 // UX-004: contador e consulta local sem alterar JSON, notas ou backend.
 const commentsButton=document.createElement('button');
 commentsButton.id='tl-review-comments-toggle';
 commentsButton.className='review-comments-toggle';
 commentsButton.dataset.reviewUi='';
 commentsButton.type='button';
 commentsButton.setAttribute('aria-controls','tl-review-comments-panel');
 commentsButton.setAttribute('aria-expanded','false');
 commentsButton.innerHTML='<svg class="tl-tabler-icon tl-tabler-icon-message-circle" data-icon="tabler:message-circle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1" /></svg><span>Comentários (<span id="tl-review-inline-count">0</span>)</span>';
 uiRoot.querySelector('.dock-tools').insertBefore(commentsButton,exportButton);
 const modeButton=document.createElement('button');
 modeButton.id='tl-review-mode';modeButton.className='review-mode-button';modeButton.type='button';modeButton.hidden=true;
 modeButton.textContent='Navegar';
 commentsButton.before(modeButton);
 const commentsPanel=document.createElement('aside');
 commentsPanel.id='tl-review-comments-panel';
 commentsPanel.className='review-comments-panel';
 commentsPanel.dataset.reviewUi='';
 commentsPanel.hidden=true;
 commentsPanel.setAttribute('aria-label','Comentários da revisão');
 commentsPanel.innerHTML='<div class="review-comments-heading"><h2>Comentários da revisão</h2><button id="tl-review-comments-close" type="button" aria-label="Fechar comentários"><svg class="tl-tabler-icon tl-tabler-icon-x tl-close-icon" data-icon="tabler:x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6l-12 12" /> <path d="M6 6l12 12" /></svg></button></div><div id="tl-review-comments-content"></div>';
 uiRoot.appendChild(commentsPanel);
  const infoPanel=document.createElement('aside');
  infoPanel.id='review-info-panel'; infoPanel.className='review-info-panel';
  infoPanel.dataset.reviewUi=''; infoPanel.hidden=true;
  infoPanel.setAttribute('aria-label','Informações da revisão');
  infoPanel.innerHTML=`
   <div class="review-info-heading">
     <div><span class="review-info-eyebrow">MODO DE REVISÃO</span><h2>Como funciona</h2></div>
     <button id="review-info-close" class="review-info-close" type="button" aria-label="Fechar informações"><svg class="tl-tabler-icon tl-tabler-icon-x tl-close-icon" data-icon="tabler:x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6l-12 12" /> <path d="M6 6l12 12" /></svg></button>
   </div>
   <ol class="review-info-steps">
     <li><span>Ative a revisão e <strong>selecione a área exata do site</strong> que deseja alterar.</span></li>
     <li><span>Escreva o que precisa mudar e pressione <strong>Enter</strong> ou <strong>Comentar</strong>.</span></li>
     <li><span>Seu comentário fica marcado por um <strong>pin azul</strong>. Clique nele para ler ou editar.</span></li>
     <li id="review-info-finish-step"><span>Ao terminar, clique em <strong>Baixar Revisão</strong> e envie o arquivo à equipe.</span></li>
   </ol>
   <p class="review-info-tip">Use <strong>Navegar</strong> para utilizar o site sem capturar cliques e <strong>Anotar</strong> para selecionar elementos. A revisão permanece ativa. Shift+Enter quebra a linha; Esc fecha controles da revisão ou sai durante a anotação.</p>
   <p id="review-session-warning" class="review-info-fail-help" role="status" hidden>A continuidade da sessão não está disponível neste navegador. Ao navegar, confira se a revisão continua ativa.</p>
   <div class="review-info-divider"></div>
   <div class="review-info-file-head"><h3>Arquivo de revisão</h3><span>JSON</span></div>
   <div class="review-info-stats">
     <div><strong id="review-json-characters">0</strong><span>caracteres</span></div>
     <div><strong id="review-json-bytes">0 KB</strong><span>tamanho do arquivo</span></div>
   </div>
   <p class="review-info-limit">Sem limite fixo de caracteres no Modo de Revisão. O espaço para salvar no navegador varia conforme o dispositivo.</p>
   <div id="review-info-storage" class="review-info-storage" role="status">Comentários armazenados neste navegador.</div>
   <p id="review-info-fail-help" class="review-info-fail-help" hidden>Se houver alterações não salvas, <strong>baixe a recuperação antes de atualizar ou fechar esta página.</strong></p>
   <div class="review-help-guidance">
     <div class="review-help-heading">Precisa de ajuda?</div>
     <p>Baixe a revisão ou a recuperação e encaminhe o arquivo à pessoa responsável pelo projeto pelo canal combinado.</p>
   </div>`;
  uiRoot.appendChild(infoPanel);
  const activeTag=document.createElement('div');activeTag.id='review-active-tag';activeTag.className='review-active-tag';activeTag.dataset.reviewUi='';activeTag.hidden=true;
  activeTag.innerHTML='<span class="status-dot"></span> Revisão ativa';
  const dockTitle=uiRoot.getElementById('tl-review-dock-title');
  dockTitle.textContent='Modo Revisão';
  dockTitle.appendChild(activeTag);
  // Camada transparente intercepta a seleção, sem competir com cursores CSS do site.
  // Fica abaixo dos controles do próprio Modo Revisão.
  const selectOverlay=document.createElement('div');
  selectOverlay.id='review-target-overlay';
  selectOverlay.dataset.reviewUi='';
  selectOverlay.setAttribute('aria-hidden','true');
  selectOverlay.hidden=true;
  uiRoot.appendChild(selectOverlay);
  // Destaque tracejado de hover: visível sobre a camada de captura, não clicável.
  const hoverOutline=document.createElement('div');
  hoverOutline.id='review-hover-outline';
  hoverOutline.dataset.reviewUi='';
  hoverOutline.setAttribute('aria-hidden','true');
  hoverOutline.hidden=true;
  uiRoot.appendChild(hoverOutline);
  // UX-004: realce de seleção não interativo, distinto do hover.
  const selectedOutline=document.createElement('div');
  selectedOutline.id='review-selected-outline';
  selectedOutline.dataset.reviewUi='';
  selectedOutline.setAttribute('aria-hidden','true');
  selectedOutline.hidden=true;
  uiRoot.appendChild(selectedOutline);
  const editorWrap=document.createElement('div');
  editorWrap.innerHTML="<div aria-label=\"Editor de comentário\" data-review-ui=\"\" hidden=\"\" id=\"tl-review-editor\" role=\"group\">\n<div class=\"editor-top\">\n<span aria-hidden=\"true\" class=\"editor-icon\"><svg class=\"tl-tabler-icon tl-tabler-icon-message-2\" data-icon=\"tabler:message-2\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M8 9h8\" /> <path d=\"M8 13h6\" /> <path d=\"M9 18h-3a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-3l-3 3l-3 -3\" /></svg></span>\n<span id=\"tl-review-editor-heading\">Novo comentário</span>\n<button aria-label=\"Fechar comentário\" class=\"editor-close\" id=\"tl-review-editor-close\" type=\"button\"><svg class=\"tl-tabler-icon tl-tabler-icon-x tl-close-icon\" data-icon=\"tabler:x\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M18 6l-12 12\" /> <path d=\"M6 6l12 12\" /></svg></button>\n</div>\n<label class=\"visually-hidden\" for=\"tl-review-comment\">Escreva seu comentário</label>\n<textarea id=\"tl-review-comment\" placeholder=\"O que você gostaria de mudar aqui?\"></textarea>\n<div class=\"editor-foot\">\n<span class=\"editor-hint\">Enter para salvar</span>\n<button class=\"delete-button\" hidden=\"\" id=\"tl-review-delete\" type=\"button\">Excluir</button>\n<button class=\"cancel-button\" id=\"tl-review-cancel\" type=\"button\">Cancelar</button>\n<button class=\"save-button\" id=\"tl-review-save\" type=\"button\">Comentar <svg class=\"tl-tabler-icon tl-tabler-icon-arrow-up-right tl-save-arrow\" data-icon=\"tabler:arrow-up-right\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M17 7l-10 10\" /> <path d=\"M8 7l9 0l0 9\" /></svg></button>\n</div>\n</div>";
  uiRoot.appendChild(editorWrap.firstElementChild);
  // Janela persistente com estados de envio e referência sanitizada para o suporte.
  const sendDialog=document.createElement('dialog');
  sendDialog.id='tl-review-send-dialog';
  sendDialog.className='tl-review-send-dialog';
  sendDialog.dataset.reviewUi='';
  sendDialog.setAttribute('aria-labelledby','tl-review-send-heading');
  sendDialog.setAttribute('aria-describedby','tl-review-send-message');
  sendDialog.innerHTML=[
    '<div class="tl-review-send-inner">',
    '<span class="tl-review-send-eyebrow">MODO DE REVISÃO</span>',
    '<div id="tl-review-send-symbol" class="tl-review-send-symbol" aria-hidden="true"></div>',
    '<h2 id="tl-review-send-heading">Preparando o envio</h2>',
    '<p id="tl-review-send-message" role="status" aria-live="polite">Estamos preparando seus comentários.</p>',
    '<p id="tl-review-send-hint">Mantenha esta janela aberta.</p>',
    '<div id="tl-review-send-diagnostic" class="tl-review-send-diagnostic" hidden>',
    '<span>Informações para o suporte</span>',
    '<code id="tl-review-send-error-code"></code>',
    '<code id="tl-review-send-reference"></code>',
    '<button id="tl-review-send-copy-diagnostic" type="button" class="tl-review-send-copy">Copiar informações</button>',
    '<span id="tl-review-send-copy-feedback" role="status" aria-live="polite"></span>',
    '</div>',
    '<div class="tl-review-send-actions">',
    '<button id="tl-review-send-download" type="button" class="tl-review-send-secondary" hidden>Baixar Revisão</button>',
    '<button id="tl-review-send-dismiss" type="button" class="tl-review-send-secondary" hidden>Fechar</button>',
    '<button id="tl-review-send-verify" type="button" class="tl-review-send-primary" hidden>Verificar envio</button>',
    '<button id="tl-review-send-ok" type="button" class="tl-review-send-primary" hidden>OK</button>',
    '</div></div>'
  ].join('');
  uiRoot.appendChild(sendDialog);
  // Elementos fixos acima são código do produto; entradas do usuário usam textContent/value.

'use strict';
const editor=uiRoot.getElementById('tl-review-editor'),input=uiRoot.getElementById('tl-review-comment');
const status=uiRoot.getElementById('tl-review-status');
const dockMenu=uiRoot.getElementById('tl-review-more-actions');
listen(dockMenu,'toggle',()=>{if(alive())(dockMenu.open?dockMenu.querySelector('.actions-popover'):uiRoot.getElementById('review-bar')).appendChild(status);});
const relocateButton=document.createElement('button');relocateButton.type='button';relocateButton.className='review-relocate-button';relocateButton.id='tl-review-relocate';relocateButton.hidden=true;relocateButton.textContent='Reposicionar pin';editor.querySelector('.editor-foot').before(relocateButton);
const STORAGE_KEY=storageKey;
// BEGIN MR001_REPOSITORY
// Repository contract: injected browser capabilities; no UI or network effects.
function createReviewRepository({store,locks,key,digest,uid}){
 const versionedKey=key+':repository-v2',lockName=versionedKey+':write';
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 const nonempty=s=>typeof s==='string'&&s.length>0&&s.length<=128;
 const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const clone=v=>JSON.parse(JSON.stringify(v));
 function validNote(n){return obj(n)&&positive(n.id)&&typeof n.note==='string'&&typeof n.selector==='string';}
 function validateNotes(items){
  if(!Array.isArray(items)||!items.every(validNote)||new Set(items.map(n=>n.id)).size!==items.length)throw Error('invalid-legacy');
  return items;
 }
 function parseLegacy(raw){return validateNotes(raw===null?[]:JSON.parse(raw));}
 function canonical(v){
  if(v===null||typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
  if(typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);
  if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
  if(obj(v))return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
  throw Error('invalid-operation');
 }
 function parseEnvelope(raw){
  const e=JSON.parse(raw);
  if(!obj(e)||e.version!==2||!nonempty(e.generation)||!positive(e.revision)||!positive(e.nextId)||!hash(e.legacyFingerprint)||!Array.isArray(e.entries)||!Array.isArray(e.operations))throw Error('invalid-envelope');
  if(!e.entries.every(x=>obj(x)&&nonempty(x.uid)&&positive(x.rev)&&x.rev<=e.revision&&validNote(x.note)&&x.note.id<e.nextId))throw Error('invalid-envelope');
  validateNotes(e.entries.map(x=>x.note));
  if(new Set(e.entries.map(x=>x.uid)).size!==e.entries.length)throw Error('invalid-envelope');
  if(!e.operations.every(x=>obj(x)&&nonempty(x.id)&&hash(x.digest)&&obj(x.result)&&positive(x.result.revision)&&x.result.revision<=e.revision)||new Set(e.operations.map(x=>x.id)).size!==e.operations.length)throw Error('invalid-envelope');
  return e;
 }
 async function fingerprint(raw){const value=await digest(raw===null?'absent':'present:'+raw);if(!hash(value))throw Error('invalid-digest');return value;}
 async function read(){
  let raw,legacyRaw;
  try{raw=store.getItem(versionedKey);legacyRaw=store.getItem(key);}catch(_){return {kind:'blocked',reason:'storage-unavailable'};}
  let legacy=null,legacyFingerprint=null,legacyError=null;
  try{legacy=parseLegacy(legacyRaw);}catch(_){legacyError='invalid-legacy';}
  try{legacyFingerprint=await fingerprint(legacyRaw);}catch(_){}
  if(raw===null){
   if(legacyError)return {kind:'blocked',reason:legacyError,recoveryRaw:legacyRaw};
   return {kind:'legacy',notes:legacy,fingerprint:legacyFingerprint};
  }
  let state;
  try{state=parseEnvelope(raw);}catch(_){return {kind:'blocked',reason:'invalid-envelope',recoveryRaw:raw,legacyNotes:legacy};}
  return {kind:'versioned',state,notes:state.entries.map(e=>e.note),legacyDiverged:legacyError!==null||state.legacyFingerprint!==legacyFingerprint,legacyNotes:legacy,legacyError};
 }
 const fail=(reason,op,detail={})=>({ok:false,reason,pending:op,...detail});
 async function transact(op){
  if(!obj(op)||!nonempty(op.id)||!['initialize','add','edit','delete','clear','ack'].includes(op.kind))return fail('invalid-operation',op);
  if(!locks||typeof locks.request!=='function')return fail('locks-unavailable',op);
  // Snapshot the caller's request before waiting for the lock.
  try{op=clone(op);}catch(_){return fail('invalid-operation',op);}
  let opDigest;
  try{opDigest=await digest(canonical(op));if(!hash(opDigest))return fail('invalid-digest',op);}catch(_){return fail('invalid-operation',op);}
  try{return await locks.request(lockName,{mode:'exclusive'},async()=>{
   const view=await read();
   if(view.kind==='blocked')return fail(view.reason,op);
   if(view.kind==='legacy'&&!view.fingerprint)return fail('digest-unavailable',op);
   let state,result;
   if(view.kind==='versioned'){
    state=view.state;
    const replay=state.operations.find(x=>x.id===op.id);
    if(replay)return replay.digest===opDigest?{ok:true,replayed:true,result:replay.result,state}:fail('operation-id-conflict',op);
    if(op.kind==='initialize')return fail('already-initialized',op);
    if(op.generation!==state.generation)return fail('generation-conflict',op);
    if(state.revision>=Number.MAX_SAFE_INTEGER)return fail('revision-exhausted',op);
    const rev=state.revision+1;
    if(op.kind==='add'){
     if(!obj(op.note)||state.nextId>=Number.MAX_SAFE_INTEGER)return fail('invalid-note-or-id-exhausted',op);
     const note={...op.note,id:state.nextId};
     if(!validNote(note))return fail('invalid-note',op);
     const id=uid();
     if(!nonempty(id)||state.entries.some(x=>x.uid===id))return fail('uid-conflict',op);
     state.entries.push({uid:id,rev,note});state.nextId++;
     result={uid:id,id:note.id,revision:rev};
    }else if(op.kind==='edit'||op.kind==='delete'){
     const index=state.entries.findIndex(x=>x.uid===op.uid);
     const entry=state.entries[index];
     if(!entry||entry.rev!==op.expectedRev)return fail('record-conflict',op);
     if(op.kind==='edit'){
      if(!obj(op.note))return fail('invalid-note',op);
      const note={...entry.note,...op.note,id:entry.note.id};
      if(!validNote(note))return fail('invalid-note',op);
      state.entries[index]={uid:entry.uid,rev,note};
     }else state.entries.splice(index,1);
     result={uid:entry.uid,id:entry.note.id,revision:rev};
    }else if(op.kind==='clear'){
     if(op.expectedRevision!==state.revision)return fail('snapshot-conflict',op);
     result={removed:state.entries.length,revision:rev};state.entries=[];
    }else if(op.kind==='ack'){
     if(!Array.isArray(op.sent)||!op.sent.every(x=>obj(x)&&nonempty(x.uid)&&positive(x.rev))||new Set(op.sent.map(x=>x.uid)).size!==op.sent.length)return fail('invalid-receipt-snapshot',op);
     const sent=new Map(op.sent.map(x=>[x.uid,x.rev]));
     const before=state.entries.length;
     state.entries=state.entries.filter(x=>sent.get(x.uid)!==x.rev);
     result={removed:before-state.entries.length,remaining:state.entries.length,revision:rev};
    }
    state.revision=rev;
   }else{
    if(op.kind!=='initialize')return fail('initialization-required',op);
    if(op.expectedFingerprint!==view.fingerprint)return fail('legacy-changed',op);
    if(view.notes.length&&op.consent!==true)return fail('consent-required',op);
    const generation=uid();
    if(!nonempty(generation))return fail('uid-conflict',op);
    const entries=view.notes.map(note=>({uid:uid(),rev:1,note}));
    const maxId=view.notes.reduce((max,n)=>Math.max(max,n.id),0);
    if(maxId>=Number.MAX_SAFE_INTEGER||!entries.every(x=>nonempty(x.uid))||new Set(entries.map(x=>x.uid)).size!==entries.length)return fail('invalid-id-or-uid',op);
    state={version:2,generation,revision:1,nextId:maxId+1,legacyFingerprint:view.fingerprint,entries,operations:[]};
    result={imported:entries.length,revision:1};
    // Non-cooperating legacy writers are not locked by this protocol.
    // Recheck the source immediately before writing; later changes remain detectable.
    if(await fingerprint(store.getItem(key))!==view.fingerprint)return fail('legacy-changed',op);
   }
   state.operations.push({id:op.id,digest:opDigest,result});
   const encoded=JSON.stringify(state);
   try{parseEnvelope(encoded);}catch(_){return fail('invalid-envelope',op);}
   try{store.setItem(versionedKey,encoded);}catch(e){return fail(e?.name==='QuotaExceededError'?'quota':'storage-unavailable',op);}
   try{if(store.getItem(versionedKey)!==encoded)return fail('write-unverified',op);}catch(_){return fail('write-unverified',op);}
   return {ok:true,result,state};
  });}catch(_){return fail('lock-or-storage-error',op);}
 }
 return {key:versionedKey,read,transact};
}
// END MR001_REPOSITORY
const SEND_ATTEMPT_KEY=STORAGE_KEY+':send-attempt';
const SESSION_KEY=STORAGE_KEY+':active-v2';
const SEND_ENDPOINT=new URL('api/send.php',scriptEl.src||location.href);
let sendReady=false,sendCsrf='',sendBusy=false,sendAttempt=null;
let sendModalState='idle';
// BEGIN MR001_IDENTITY
function legacyPage(url){
 if(url.protocol!=='file:')return url.pathname.replace(/\/$/,'/index.html');
 const name=url.pathname.split('/').pop()||'index.html';
 try{return '/'+decodeURIComponent(name);}catch(_){return '/'+name;}
}
const own=(obj,key)=>obj!==null&&typeof obj==='object'&&Object.prototype.hasOwnProperty.call(obj,key);
const token=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(v);
const routePath=v=>typeof v==='string'&&/^\/[^?#\\\u0000-\u0020]*$/.test(v)&&!v.startsWith('//');
function parseContextConfig(raw){
 if(raw===undefined)return {routes:{},legacyAliases:{},contexts:{}};
 try{
  const c=JSON.parse(raw),record=o=>o&&typeof o==='object'&&!Array.isArray(o);
  if(!record(c)||Object.keys(c).some(k=>!['routes','legacyAliases','contexts'].includes(k)))return null;
  const routes=c.routes??{},legacyAliases=c.legacyAliases??{},contexts=c.contexts??{};
  if(![routes,legacyAliases,contexts].every(record))return null;
  for(const map of [routes,legacyAliases])for(const [k,v] of Object.entries(map))if(!routePath(k)||!routePath(v))return null;
  for(const v of [...Object.values(routes),...Object.values(legacyAliases)])if(own(routes,v)&&routes[v]!==v)return null;
  for(const [path,r] of Object.entries(contexts)){
   if(!routePath(path)||!record(r)||Object.keys(r).some(k=>!['panels','hash','query','ignoreQuery'].includes(k)))return null;
   if(!Array.isArray(r.panels)||!r.panels.every(token)||new Set(r.panels).size!==r.panels.length)return null;
   if(r.hash!==undefined&&(!record(r.hash)||Object.entries(r.hash).some(([k,v])=>!k.startsWith('#')||!r.panels.includes(v))))return null;
   if(r.query!==undefined&&(!record(r.query)||!token(r.query.name)||!record(r.query.values)||Object.values(r.query.values).some(v=>!r.panels.includes(v))))return null;
   if(r.ignoreQuery!==undefined&&(!Array.isArray(r.ignoreQuery)||!r.ignoreQuery.every(token)||r.ignoreQuery.includes(r.query?.name)))return null;
  }
  return {routes,legacyAliases,contexts};
 }catch(_){return null;}
}
function resolveIdentity(url,cfg,markers=[],ordinaryFragment=false){
 const page=legacyPage(url),raw=url.protocol==='file:'?page:url.pathname;
 const unresolved=(route,reason)=>({page,route,context:null,resolved:false,reason});
 if(!cfg)return unresolved(page,'invalid-config');
 const route=own(cfg.routes,raw)?cfg.routes[raw]:page;
 // Refuse common identifier-shaped paths unless a safe canonical mapping was supplied.
 if(route.split('/').some(s=>/^\d+$|^[0-9a-f]{8}-[0-9a-f-]{27}$|@|%40|%2f|%5c/i.test(s)))return unresolved('/contexto-nao-identificado','unsafe-route');
 const r=own(cfg.contexts,route)?cfg.contexts[route]:null;
 if(!r){
  if(markers.length||Array.from(url.searchParams.keys()).length||url.hash&&!ordinaryFragment)return unresolved(route,'unknown-context');
  return {page,route,context:null,resolved:true};
 }
 const chosen=[];
 if(markers.length){
  if(markers.length!==1||!r.panels.includes(markers[0]))return unresolved(route,'ambiguous-panel');
  chosen.push(markers[0]);
 }
 if(url.hash){
  if(own(r.hash,url.hash))chosen.push(r.hash[url.hash]);
  else if(!ordinaryFragment)return unresolved(route,'unknown-hash');
 }
 for(const name of new Set(url.searchParams.keys())){
  if(r.query?.name===name){
   const values=url.searchParams.getAll(name);
   if(values.length!==1||!own(r.query.values,values[0]))return unresolved(route,'unknown-query');
   chosen.push(r.query.values[values[0]]);
  }else if(!r.ignoreQuery?.includes(name))return unresolved(route,'unknown-query');
 }
 if(!r.panels.length&&!chosen.length)return {page,route,context:null,resolved:true};
 if(!chosen.length||new Set(chosen).size!==1)return unresolved(route,'ambiguous-context');
 return {page,route,context:chosen[0],resolved:true};
}
function noteMatchesIdentity(note,current,cfg){
 if(!current.resolved||!cfg)return false;
 if(own(note,'contextKey')){
  const k=note.contextKey;
  return Boolean(k&&typeof k==='object'&&k.route===current.route&&k.context===current.context);
 }
 if(current.context!==null)return false;
 const page=own(cfg.legacyAliases,note.page)?cfg.legacyAliases[note.page]:note.page;
 return page===current.route;
}
// END MR001_IDENTITY
const CONTEXT_CONFIG=parseContextConfig(scriptEl.dataset.reviewContexts);
function visibleContextMarker(el){
 if(el.closest('[hidden],[inert],[aria-hidden="true"]'))return false;
 for(let node=el;node;node=node.parentElement){
  const style=getComputedStyle(node);
  if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||style.contentVisibility==='hidden')return false;
 }
 return Boolean(el.getClientRects().length||getComputedStyle(el).display==='contents');
}
function resolvePageContext(){
 const url=new URL(location.href),all=Array.from(document.querySelectorAll('[data-review-context]'));
 const markers=all.filter(visibleContextMarker).map(el=>el.getAttribute('data-review-context'));
 if(all.length&&!markers.length)markers.push(null);
 let ordinaryFragment=false;
 if(url.hash){try{const id=decodeURIComponent(url.hash.slice(1));ordinaryFragment=Boolean(id&&(document.getElementById(id)||Array.from(document.getElementsByName(id)).some(el=>el.tagName==='A')));}catch(_){}}
 return resolveIdentity(url,CONTEXT_CONFIG,markers,ordinaryFragment);
}
let currentContext=resolvePageContext();
const sameIdentity=(a,b)=>a.page===b.page&&a.route===b.route&&a.context===b.context&&a.resolved===b.resolved&&a.reason===b.reason;
const matchesCurrent=note=>noteMatchesIdentity(note,currentContext,CONTEXT_CONFIG);


let active=false,capturing=false,sessionAvailable=true,notes=[],pending=null,initialText='',unsaved=false;
let storageError=null;const failedNoteIds=new Set();
const anchorNodes=new WeakMap();let relocating=false,anchorChanged=false;
const geometryTargets=new Set();let geometryObserver=null,geometryFrame=0;
const $=id=>uiRoot.getElementById(id)||modalPortal?.root.getElementById(id);
let toastTimer=null;const say=message=>{if(!alive())return;clearTimeout(toastTimer);status.textContent=message;if(modalPortal?.ready)modalPortal.status.textContent=message;if(message)toastTimer=setTimeout(()=>{if(alive()){status.textContent='';if(modalPortal?.ready)modalPortal.status.textContent='';}},3600);};
cleanup.push(()=>clearTimeout(toastTimer));
// MR-001 R4-B — browser adapter. Only the repository writes the versioned key.
const repository=createReviewRepository({store:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},locks:navigator.locks,key:STORAGE_KEY,
 digest:async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join(''),uid:uuidV4});
let repositoryView=null,repositoryState=null,repoBusy=false,repoReady=false,refreshRequested=false;
let queuedOperation=null,queuedAnchor=null,editorSnapshot=null;
const recoveryTools=document.createElement('div');recoveryTools.className='review-recovery-tools';recoveryTools.hidden=true;
const recoveryStatus=document.createElement('p');recoveryStatus.setAttribute('role','status');recoveryTools.append(recoveryStatus);
function recoveryButton(id,label,handler){const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.hidden=true;b.addEventListener('click',handler);recoveryTools.append(b);return b;}
const importButton=recoveryButton('tl-review-import-legacy','Transferir comentários',()=>initializeRepository(true));
const retryButton=recoveryButton('tl-review-retry-operation','Tentar salvar novamente',()=>retryOperation());
const recoverButton=recoveryButton('tl-review-recovery-download','Baixar recuperação',()=>downloadRecovery());
const discardButton=recoveryButton('tl-review-discard-operation','Descartar operação pendente',()=>discardOperation());
$('review-info-storage').after(recoveryTools);
function applyRepository(view){
 if(!alive())return;
 repositoryView=view;
 if(view.kind==='versioned'){
  const oldEntries=new Map((repositoryState?.entries||[]).map(e=>[e.uid,e]));
  for(const entry of view.state.entries){
   const old=oldEntries.get(entry.uid);
   if(old&&old.rev===entry.rev&&anchorNodes.has(old.note))anchorNodes.set(entry.note,anchorNodes.get(old.note));
  }
  repositoryState=view.state;notes=view.notes;
 }else if(view.kind==='legacy'){repositoryState=null;notes=view.notes;}
 else{storageError=view.reason;}
 if(!queuedOperation&&view.kind!=='blocked'){
  storageError=view.kind==='legacy'&&view.notes.length?'migration-required':view.legacyDiverged?'legacy-diverged':!navigator.locks||!crypto.subtle?'unavailable':null;
  unsaved=false;failedNoteIds.clear();
 }
}
function readAttempt(){
 try{const v=JSON.parse(sessionStorage.getItem(SEND_ATTEMPT_KEY)||'null');if(v&&typeof v.id==='string'&&v.payload?.project===PROJECT&&v.payload?.revision===REVISION)sendAttempt=v;}catch(_){}
}
function setRepositoryBusy(on){
 repoBusy=on;
 $('tl-review-save').disabled=on;$('tl-review-delete').disabled=on;$('tl-review-clear').disabled=on;$('tl-review-send-ok').disabled=on;
}
function endRepositoryBusy(){
 setRepositoryBusy(false);
 if(alive()){render();if(refreshRequested&&!queuedOperation){refreshRequested=false;void refreshRepository();}}
}
async function refreshRepository(){
 if(!alive())return;
 if(repoBusy||queuedOperation){refreshRequested=true;return;}
 setRepositoryBusy(true);
 try{applyRepository(await repository.read());}finally{endRepositoryBusy();}
}
async function initializeRepository(explicit=false){
 if(repoBusy||queuedOperation||sendAttempt||!alive())return false;
 setRepositoryBusy(true);
 try{
  const view=await repository.read();if(!alive())return false;applyRepository(view);
  if(view.kind==='versioned')return true;
  if(view.kind!=='legacy'||!view.fingerprint||!navigator.locks){storageError=view.reason||'unavailable';return false;}
  if(view.notes.length&&(!explicit||!confirm('Transferir '+view.notes.length+' comentário(s) para o novo armazenamento? Os originais serão mantidos. Não edite a mesma revisão nas duas versões.'))){storageError='migration-required';return false;}
  const result=await repository.transact({id:uuidV4(),kind:'initialize',expectedFingerprint:view.fingerprint,consent:explicit});
  if(!alive())return false;
  applyRepository(await repository.read());
  if(repositoryView.kind==='versioned')return true;
  storageError=result.reason||'write-unverified';return false;
 }finally{endRepositoryBusy();}
}
function mutationAllowed(){
 if(!repoReady||repoBusy||sendBusy||queuedOperation||sendAttempt){say('Aguarde ou resolva a operação pendente em Informações.');return false;}
 if(repositoryView?.kind==='blocked'){say('Armazenamento indisponível. Use Baixar recuperação em Informações.');return false;}
 return true;
}
async function ensureWritable(){return repositoryState&&repositoryView?.kind==='versioned'?true:initializeRepository(true);}
async function executeOperation(op,node=null){
 if(repoBusy||!alive())return false;
 queuedOperation=op;queuedAnchor=node;setRepositoryBusy(true);unsaved=true;syncLeaveGuard();
 try{
  const result=await repository.transact(op);
  if(!alive())return false;
  if(!result.ok){storageError=result.reason;say('Gravação não concluída. Use Informações para tentar novamente ou baixar a recuperação.');return false;}
  const view=await repository.read();if(!alive())return false;
  if(view.kind!=='versioned'){storageError=view.reason||'write-unverified';return false;}
  const entry=view.state.entries.find(e=>e.uid===result.result.uid&&e.rev===result.result.revision);
  if(entry&&queuedAnchor)anchorNodes.set(entry.note,queuedAnchor);
  queuedOperation=null;queuedAnchor=null;unsaved=false;failedNoteIds.clear();storageError=null;
  applyRepository(view);return true;
 }catch(_){storageError='unavailable';return false;}
 finally{endRepositoryBusy();}
}
async function retryOperation(){
 if(!queuedOperation||repoBusy)return;
 const op=queuedOperation;
 // An ack can only be retried by verifying the receipt again and clicking OK.
 if(op.kind==='ack'){queuedOperation=null;queuedAnchor=null;unsaved=false;void submitReview();return;}
 if(await executeOperation(op,queuedAnchor)){closeEditor(true);render();say('Operação salva.');}
}
async function discardOperation(){
 if(!queuedOperation||repoBusy||queuedOperation.kind==='ack')return;
 if(!confirm('Descartar a operação pendente em memória? Se ela já foi gravada, a versão armazenada será mantida.'))return;
 queuedOperation=null;queuedAnchor=null;unsaved=false;closeEditor(true);await refreshRepository();
}
function recoveryPayload(){
 return {recoveryVersion:1,project:PROJECT,revision:REVISION,review:report(),pendingOperation:queuedOperation,
 draft:pending?{...pending,note:input.value}:null,legacy:repositoryView?.legacyNotes??(repositoryView?.kind==='legacy'?repositoryView.notes:null),
 raw:repositoryView?.recoveryRaw??null,reason:storageError};
}
function downloadRecovery(){downloadJson(recoveryPayload(),'recuperacao-revisao');}
async function bootRepository(){
 readAttempt();await refreshRepository();
 if(!alive())return;
 if(repositoryView?.kind==='legacy'&&!repositoryView.notes.length&&!sendAttempt)await initializeRepository(false);
 if(!alive())return;
 repoReady=true;$('review-bar').dataset.repositoryReady='true';refreshContext();restoreSession();detectSend();render();
}
function targetFor(el){
 if(!el?.closest || el.closest('[data-review-ui]')) return null;
 // Em modo de revisão, elementos de formulários também precisam ser anotáveis.
 // Nunca ler el.value para criar o comentário; o clique continua interceptado.
 const declared=el.closest('[data-review-target]');
 return (declared?.tagName!=='DIALOG'?declared:null) ||
   el.closest('input,textarea,select,a,button,label,h1,h2,h3,h4,h5,h6,p,li,img,form,article,section,nav,header,footer,main,div') || el;
}
/* A camada de captura não dispara :hover nos elementos do site. Obtemos o
 * alvo real pela pilha de elementos, mantendo o mesmo critério de seleção. */
function targetAtPoint(x,y){
 if(x<0||y<0||x>=innerWidth||y>=innerHeight)return null;
 const stack=document.elementsFromPoint(x,y);
 for(const el of stack){
  if(el===selectOverlay||el===hoverOutline||el===selectedOutline||el.closest?.('[data-review-ui]'))continue;
  const target=targetFor(el);
  if(target&&target!==document.body&&target!==document.documentElement)return target;
 }
 return null;
}
let lastHoverPoint=null,hoverFrame=0;
cleanup.push(()=>{if(hoverFrame)cancelAnimationFrame(hoverFrame);});
function hideHover(){
 lastHoverPoint=null;
 hoverOutline.hidden=true;
}
function drawHover(){
 hoverFrame=0;
 if(!alive()||!capturing||!lastHoverPoint||nativeModalOpen()){hoverOutline.hidden=true;return;}
 const {x,y}=lastHoverPoint;
 const top=document.elementFromPoint(x,y);
 // Hit-test do documento devolve o host; distinguir captura dos controles próprios.
 if(top===uiHost){
  const inner=uiRoot.elementFromPoint?.(x,y)||uiRoot.elementsFromPoint?.(x,y)?.[0];
  if(inner!==selectOverlay){hoverOutline.hidden=true;return;}
 }else if(top?.closest?.('[data-review-ui]')){hoverOutline.hidden=true;return;}
 const target=targetAtPoint(x,y);
 if(!target){hoverOutline.hidden=true;return;}
 const rect=target.getBoundingClientRect();
 if(rect.width<=0||rect.height<=0||rect.bottom<=0||rect.right<=0||
    rect.top>=innerHeight||rect.left>=innerWidth){hoverOutline.hidden=true;return;}
 hoverOutline.style.left=rect.left+'px';
 hoverOutline.style.top=rect.top+'px';
 hoverOutline.style.width=rect.width+'px';
 hoverOutline.style.height=rect.height+'px';
 hoverOutline.style.borderRadius=getComputedStyle(target).borderRadius||'4px';
 hoverOutline.hidden=false;
}
function scheduleHover(){
 if(alive()&&!hoverFrame)hoverFrame=requestAnimationFrame(drawHover);
}

function isUnique(selector,el){
 try{const matches=document.querySelectorAll(selector);return matches.length===1&&matches[0]===el;}catch(_){return false;}
}
function structuralSelector(el){
 const parts=[];
 for(let node=el;node&&node.nodeType===1&&node!==document.documentElement;node=node.parentElement){
  let part=node.tagName.toLowerCase();
  const same=node.parentElement?Array.from(node.parentElement.children).filter(x=>x.tagName===node.tagName):[];
  if(same.length>1)part+=':nth-of-type('+(same.indexOf(node)+1)+')';
  parts.unshift(part);
 }
 return parts.join(' > ');
}
function stableSelector(el){
 if(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(el.dataset?.reviewTarget||'')){
  const value=el.dataset.reviewTarget.replace(/\\/g,'\\\\').replace(/"/g,'\\"');
  const selector='[data-review-target="'+value+'"]';
  if(isUnique(selector,el))return selector;
 }
 if(/^[A-Za-z][A-Za-z_-]{0,63}$/.test(el.id||'')){const selector='#'+CSS.escape(el.id);if(isUnique(selector,el))return selector;}
 return null;
}
function selectorFor(el){return stableSelector(el)||structuralSelector(el);}
function find(selector){
 if(!selector)return null;
 try{const found=document.querySelectorAll(selector);return found.length===1?found[0]:null;}
 catch(_){return null;}
}
function context(el){
 const tag=el.tagName.toLowerCase();
 if(el.closest('[contenteditable]'))return 'Conteúdo editável';
 if(['input','textarea','select','label'].includes(tag))return 'Campo do formulário';
 if(tag==='form')return 'Formulário';
 return 'Elemento '+tag;
}
function draftFor(el,event){
 const r=el.getBoundingClientRect(),selector=selectorFor(el),text=context(el);
 if(!currentContext.resolved){say('Contexto não identificado. Navegue para uma área reconhecida antes de anotar.');return null;}
 const record={page:currentContext.route,contextKey:{route:currentContext.route,context:currentContext.context},selector,text,rx:Math.max(0,Math.min(1,(event.clientX-r.left)/Math.max(1,r.width))),
  ry:Math.max(0,Math.min(1,(event.clientY-r.top)/Math.max(1,r.height))),
  viewport:{width:innerWidth,height:innerHeight},scope:'element',
  anchor:{primarySelector:stableSelector(el),fallbackSelector:structuralSelector(el),tag:el.tagName.toLowerCase(),context:text,binding:selector.startsWith('[data-review-target=')?'semantic':selector.startsWith('#')?'id':'document'}};
 const dialog=el.closest('dialog');
 if(dialog){const key=modalIdentity(dialog);if(!key||dialog!==modalPortal?.dialog||!modalPortal.ready)return null;record.anchor.modalKey=key;}
 anchorNodes.set(record,el);return record;
}
// BEGIN MR001_GEOMETRY
function relativeCoordinate(value){return Number.isFinite(value)?Math.max(0,Math.min(1,value)):.5;}
function insidePoint(x,y,r){return x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom;}
function anchorPosition(rect,rx,ry){
 if(!(rect.width>0&&rect.height>0))return null;
 // Keep exact relative click, except the mathematical right/bottom edge is outside the box.
 return {x:rect.left+Math.min(rect.width-.01,rect.width*relativeCoordinate(rx)),y:rect.top+Math.min(rect.height-.01,rect.height*relativeCoordinate(ry))};
}
function clippedPoint(p,rect,clipX,clipY){
 return clipX&&(p.x<rect.left||p.x>=rect.right)||clipY&&(p.y<rect.top||p.y>=rect.bottom);
}
function bindingAllows(kind,bound,candidate,signatureMatches){
 if(!candidate)return false;
 if(kind==='semantic')return signatureMatches;
 if(bound)return bound===candidate&&signatureMatches;
 return kind==='id'&&signatureMatches;
}
// END MR001_GEOMETRY
function anchorTarget(note){
 if(!matchesCurrent(note)||!note.selector||note.scope==='page'||note.scope==='site')return null;
 const candidate=find(note.selector);
 const kind=note.anchor?.binding||(note.selector.startsWith('[data-review-target=')?'semantic':note.selector.startsWith('#')?'id':'document');
 const bound=anchorNodes.get(note);
 if(!candidate||candidate.closest('[data-review-ui]'))return null;
 const dialog=candidate.closest('dialog');
 if(note.anchor?.modalKey){if(!dialog||modalIdentity(dialog)!==note.anchor.modalKey)return null;}
 else if(dialog)return null;
 if(note.anchor?.tag&&candidate.tagName.toLowerCase()!==note.anchor.tag)return null;
 // A declared review target is an integration contract. Bare IDs need corroboration
 // after reload; structural references without a live binding are not guessed.
 const signature=kind==='semantic'||Boolean(bound); // Generic labels cannot establish identity after reload.
 if(!bindingAllows(kind,bound,candidate,signature))return null;
 anchorNodes.set(note,candidate);return candidate;
}
function point(note,target=anchorTarget(note)){
 // The review's own confirmation window obscures the document too.
 // A suspended pin is not a deleted comment.
 if(sendDialog.open)return null;
 if(!target||!target.isConnected||!target.getClientRects().length)return null;
 const dialog=target.closest('dialog');
 if(nativeModalOpen()){if(!modalPortal?.ready||dialog!==modalPortal.dialog||note.anchor?.modalKey!==modalPortal.key)return null;}
 else if(dialog||note.anchor?.modalKey)return null;
 const r=target.getBoundingClientRect(),p=anchorPosition(r,note.rx,note.ry);
 if(!p||!insidePoint(p.x,p.y,{left:0,top:0,right:innerWidth,bottom:innerHeight}))return null;
 for(let el=target;el;el=el.parentElement){
  if(el.hidden||el.inert||el.getAttribute('aria-hidden')==='true')return null;
  const s=getComputedStyle(el);
  if(s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0||s.contentVisibility==='hidden')return null;
  if(el===dialog)break;
  if(el===target||el===document.body||el===document.documentElement)continue;
  const clipX=/^(auto|scroll|hidden|clip|overlay)$/.test(s.overflowX),clipY=/^(auto|scroll|hidden|clip|overlay)$/.test(s.overflowY);
  if(clipX||clipY){
   const b=el.getBoundingClientRect(),sx=el.offsetWidth?b.width/el.offsetWidth:1,sy=el.offsetHeight?b.height/el.offsetHeight:1;
   const left=b.left+el.clientLeft*sx,top=b.top+el.clientTop*sy;
   if(clippedPoint(p,{left,top,right:left+el.clientWidth*sx,bottom:top+el.clientHeight*sy},clipX,clipY))return null;
  }
 }
 // Ignore only our own overlay in the hit stack; never a covering consumer control.
 const hit=document.elementsFromPoint(p.x,p.y).find(el=>el!==uiHost&&!el.closest('[data-review-ui]'));
 if(!hit||!(hit===target||target.contains(hit)))return null;
 return p;
}
function watchGeometry(next){
 if(!geometryObserver)return;
 for(const el of geometryTargets)if(!next.has(el)){geometryObserver.unobserve(el);geometryTargets.delete(el);}
 for(const el of next)if(!geometryTargets.has(el)){geometryObserver.observe(el);geometryTargets.add(el);}
}
// MR-001 04/R5 — native top-layer integration, never patch native dialog methods.
function modalIdentity(dialog){
 const value=dialog.getAttribute('data-review-target')||dialog.id;
 if(!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(value||''))return null;
 const selector=dialog.hasAttribute('data-review-target')?'[data-review-target="'+value+'"]':'#'+CSS.escape(value);
 return isUnique(selector,dialog)?selector:null;
}
function modalBounds(dialog){
 const r=dialog.getBoundingClientRect(),s=getComputedStyle(dialog);
 if(s.transform!=='none'||s.perspective!=='none'||s.filter!=='none'||s.backdropFilter&&s.backdropFilter!=='none'||s.willChange&&s.willChange!=='auto'||s.contain&&s.contain!=='none')return null;
 const left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
 if(right-left<260||bottom-top<180)return null;
 return {left,top,right,bottom};
}
function updateModalControls(){
 const m=modalPortal;if(!m?.ready)return;
 const b=modalBounds(m.dialog);
 if(!b){m.armed=false;m.bar.hidden=true;return;}
 m.bar.hidden=false;m.bar.style.left=(b.left+8)+'px';m.bar.style.top=(b.top+8)+'px';m.bar.style.maxWidth=(b.right-b.left-16)+'px';
 m.button.textContent=m.armed?'Cancelar anotação':'Anotar aqui';
 m.button.setAttribute('aria-pressed',String(m.armed));
 m.button.disabled=!currentContext.resolved||repoBusy||Boolean(sendAttempt)||Boolean(queuedOperation)||!editor.hidden;
 m.recover.hidden=!queuedOperation&&!storageError&&!dirty();
 m.status.textContent=m.armed?'Clique no que deseja comentar.':repoBusy?'Aguarde a gravação.':queuedOperation?'Gravação pendente. Baixe a recuperação.':!editor.hidden?'Conclua o comentário aberto.':!currentContext.resolved?'Não foi possível identificar esta área.':'Use a janela normalmente.';
}
function layoutModalEditor(){
 const m=modalPortal,b=m&&modalBounds(m.dialog);if(!b)return;
 const width=Math.min(346,b.right-b.left-20),top=b.top+Math.min(66,(b.bottom-b.top)/3);
 editor.style.width=width+'px';editor.style.maxHeight=Math.max(80,b.bottom-top-10)+'px';
 editor.style.left=Math.max(b.left+10,Math.min(b.right-width-10,b.left+(b.right-b.left-width)/2))+'px';editor.style.top=top+'px';
}
function returnModalEditor(){
 if(editor.getRootNode()!==uiRoot){uiRoot.appendChild(editor);editor.style.removeProperty('width');editor.style.removeProperty('max-height');}
}
function removeModalPortal(){
 const m=modalPortal;if(!m)return;
 modalPortal=null;
 m.controller.abort();
 returnModalEditor();m.host.remove();
 if(m.dialog.isConnected&&m.dialog.open&&m.previousFocus?.isConnected&&m.dialog.contains(m.previousFocus))restoreFocus(m.previousFocus);
}
cleanup.push(removeModalPortal);
function openModalEditor(record){
 const m=modalPortal;if(!m?.ready||!modalBounds(m.dialog)||repoBusy||queuedOperation||sendAttempt)return false;
 if(!editor.hidden)return false; // do not move or replace an unrelated draft
 m.previousFocus=document.activeElement;
 m.armed=false;m.root.appendChild(editor);
 openEditor(record);
 if(editor.hidden){returnModalEditor();updateModalControls();return false;}
 layoutModalEditor();updateModalControls();return true;
}
function syncModalPortal(){
 const dialogs=nativeDialogs(),dialog=dialogs.length===1?dialogs[0]:null;
 const key=dialog&&modalIdentity(dialog);
 const supported=active&&!dockCollapsed&&repoReady&&dialog&&key&&modalBounds(dialog)&&!sendDialog.open;
 if(modalPortal&&(!supported||modalPortal.dialog!==dialog||modalPortal.key!==key||!modalPortal.host.isConnected)){
  removeModalPortal();
  // After any native modal closes, never resume global capture automatically.
  capturing=false;selectOverlay.hidden=true;hideHover();
  modeButton.textContent='Anotar';modeButton.setAttribute('aria-label','Anotar elementos do site');
  $('review-bar').dataset.reviewMode=active?'navigate':'standby';
  if(active)$('tl-review-dock-subtitle').textContent='Navegar: utilize o site normalmente.';
 }
 if(!dialogs.length){modalFailedDialog=null;if(modalNotice){say(modalNotice);modalNotice=null;}return;}
 if(!active||dockCollapsed)return;
 capturing=false;selectOverlay.hidden=true;hideHover();
 modeButton.textContent='Anotar';modeButton.setAttribute('aria-label','Anotar elementos do site');
 $('review-bar').dataset.reviewMode='navigate';
 $('tl-review-dock-subtitle').textContent='Navegar: utilize o site normalmente.';
 if(!supported||modalFailedDialog===dialog){
  modalNotice='Não é possível anotar nesta janela. Seus comentários foram mantidos.';
  return;
 }
 if(modalPortal){updateModalControls();return;}
 const host=document.createElement('div');host.dataset.tlReviewModalHost='';host.dataset.reviewUi='';
 const root=host.attachShadow({mode:'open'}),controller=new AbortController();
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('modo-revisao.css',scriptEl.src||location.href).href;
 const bar=document.createElement('div');bar.className='review-modal-bar';bar.dataset.reviewUi='';bar.hidden=true;
 const button=document.createElement('button');button.type='button';button.id='tl-review-modal-annotate';button.textContent='Anotar aqui';
 const status=document.createElement('span');status.className='review-modal-status';status.setAttribute('role','status');
 const recover=document.createElement('button');recover.type='button';recover.id='tl-review-modal-recovery';recover.textContent='Baixar recuperação';recover.hidden=true;
 bar.append(button,status,recover);root.append(sheet,bar);
 const m={host,root,controller,dialog,key,bar,button,status,recover,ready:false,armed:false,previousFocus:null};modalPortal=m;
 const on=(target,type,fn,options={})=>target.addEventListener(type,fn,{...options,signal:controller.signal});
 on(sheet,'load',()=>{if(!alive()||modalPortal!==m||!dialog.matches(':modal'))return;m.ready=true;updateModalControls();scheduleGeometry();},{once:true});
 on(sheet,'error',()=>{if(modalPortal===m){modalFailedDialog=dialog;modalNotice='Não foi possível habilitar a revisão nesta janela. Seus comentários foram mantidos.';removeModalPortal();}},{once:true});
 on(button,'click',()=>{if(!alive()||modalPortal!==m||!m.ready||button.disabled)return;m.armed=!m.armed;updateModalControls();});
 on(recover,'click',downloadRecovery);
 on(dialog,'click',event=>{
  if(!alive()||modalPortal!==m||!m.ready||!m.armed||!event.isTrusted||event.defaultPrevented||ownsEvent(event)||repoBusy||queuedOperation||sendAttempt||!editor.hidden)return;
  if(nativeDialogs().length!==1||!dialog.matches(':modal')||!modalBounds(dialog))return;
  refreshContext();
  if(!currentContext.resolved){m.armed=false;updateModalControls();return;}
  const target=targetFor(event.target);
  if(!target||target===dialog||!dialog.contains(target)||target.closest('[data-review-ui]'))return;
  // Prevent the native click only for this explicitly armed annotation.
  const r=target.getBoundingClientRect(),pos=event.detail===0?{clientX:r.left+r.width/2,clientY:r.top+r.height/2}:event;
  const draft=draftFor(target,pos);if(!draft)return;
  event.preventDefault();event.stopImmediatePropagation();m.armed=false;
  openModalEditor(draft);updateModalControls();
 },{capture:true});
 on(root,'keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||editor.hidden||editor.getRootNode()!==root)return;
  event.preventDefault();event.stopPropagation();
  if(closeEditor()){restoreFocus(m.previousFocus);updateModalControls();}
 });
 on(dialog,'close',()=>{if(modalPortal===m){removeModalPortal();scheduleGeometry();}},{once:true});
 dialog.appendChild(host);
}

function scheduleGeometry(){
 if(!alive()||geometryFrame||(!active&&editor.hidden&&!modalPortal))return;
 geometryFrame=requestAnimationFrame(()=>{geometryFrame=0;if(alive()){renderPins();layoutEditor();scheduleHover();}});
}
function layoutSelected(){
 if(nativeModalOpen()){selectedOutline.hidden=true;return;}
 if(editor.hidden||!pending||!matchesCurrent(pending)){selectedOutline.hidden=true;return;}
 const target=anchorTarget(pending);
 if(!target||!point(pending,target)){selectedOutline.hidden=true;return;}
 const r=target.getBoundingClientRect();
 if(r.width<=0||r.height<=0||r.bottom<=0||r.right<=0||r.top>=innerHeight||r.left>=innerWidth){
  selectedOutline.hidden=true;return;
 }
 selectedOutline.style.left=r.left+'px';
 selectedOutline.style.top=r.top+'px';
 selectedOutline.style.width=r.width+'px';
 selectedOutline.style.height=r.height+'px';
 selectedOutline.style.borderRadius=getComputedStyle(target).borderRadius||'4px';
 selectedOutline.hidden=false;
}
function layoutEditor(){
 layoutSelected();
 if(editor.hidden||!pending)return;
 if(modalPortal?.ready&&editor.getRootNode()===modalPortal.root){layoutModalEditor();return;}
 const p=point(pending);
 if(!p){editor.style.left=Math.max(10,(innerWidth-editor.offsetWidth)/2)+'px';editor.style.top=Math.max(10,Math.min((innerHeight-editor.offsetHeight)/2,$('review-bar').getBoundingClientRect().top-editor.offsetHeight-10))+'px';return;}
 const w=editor.offsetWidth,h=editor.offsetHeight;
 const barTop=uiRoot.getElementById('review-bar').getBoundingClientRect().top;
 const rightLimit=innerWidth-12, bottomLimit=Math.max(10,Math.min(innerHeight-10,barTop-10));
 let left=p.x+18;if(left+w>rightLimit)left=p.x-w-18;
 left=Math.max(10,Math.min(left,Math.max(10,rightLimit-w)));
 const top=Math.max(10,Math.min(p.y-26,Math.max(10,bottomLimit-h)));
 editor.style.left=left+'px';editor.style.top=top+'px';
}
function dirty(){return Boolean(pending)&&(input.value!==initialText||anchorChanged);}
let leaveGuard=false;
const warnBeforeLeave=event=>{if(dirty()||unsaved){event.preventDefault();event.returnValue='';}};
function syncLeaveGuard(){const needed=alive()&&(dirty()||unsaved);if(needed===leaveGuard)return;leaveGuard=needed;if(needed)window.addEventListener('beforeunload',warnBeforeLeave);else window.removeEventListener('beforeunload',warnBeforeLeave);}
cleanup.push(()=>window.removeEventListener('beforeunload',warnBeforeLeave));
function closeEditor(force=false){if(!force&&(repoBusy||queuedOperation))return false;if(!force&&dirty()&&!confirm('Descartar alterações não salvas?'))return false;pending=null;editorSnapshot=null;initialText='';relocating=false;anchorChanged=false;input.value='';editor.hidden=true;selectedOutline.hidden=true;syncLeaveGuard();if(modalPortal?.ready){modalPortal.armed=false;updateModalControls();}return true;}
function openEditor(record){if(!record||!repoReady||repoBusy||queuedOperation)return;if(sendAttempt){say('Existe uma revisão aguardando confirmação de envio. Use Enviar revisão para verificar.');return;}if(!closeEditor())return;pending={...record};editorSnapshot=repositoryState?.entries.find(e=>e.note.id===record.id)||null;if(anchorNodes.has(record))anchorNodes.set(pending,anchorNodes.get(record));initialText=record.note||'';input.value=initialText;$('tl-review-delete').hidden=!notes.some(n=>n.id===record.id);relocateButton.hidden=!notes.some(n=>n.id===record.id)||Boolean(record.anchor?.modalKey);relocateButton.textContent='Reposicionar pin';$('tl-review-editor-heading').textContent=record.id?'Comentário #'+record.id:'Novo comentário';editor.hidden=false;layoutEditor();scheduleGeometry();input.focus();}
function renderPins(){
 syncModalPortal();
 uiRoot.querySelectorAll('.tl-review-pin').forEach(p=>p.remove());
 modalPortal?.root.querySelectorAll('.tl-review-pin').forEach(p=>p.remove());
 const observed=new Set();
 if(!active||dockCollapsed){watchGeometry(observed);return;}
 notes.forEach(note=>{
  if(!matchesCurrent(note)||!note.selector||note.scope==='page'||note.scope==='site')return;
  const target=anchorTarget(note);if(!target)return;
  for(let el=target;el&&el!==document.documentElement;el=el.parentElement)observed.add(el);
  const p=point(note,target);if(!p)return;
  const pin=document.createElement('button');pin.type='button';pin.className='tl-review-pin';
  pin.dataset.reviewUi='';pin.dataset.noteId=String(note.id);pin.textContent=String(note.id);
  const failed=failedNoteIds.has(note.id);
  pin.setAttribute('aria-label','Abrir comentário '+note.id+(failed?' — não salvo no navegador':''));
  if(failed){
   pin.classList.add('pin-not-saved');
   const mark=document.createElement('span');mark.className='pin-alert-dot';
   mark.textContent='!';mark.setAttribute('aria-hidden','true');pin.appendChild(mark);
  }
  pin.style.left=p.x+'px';pin.style.top=p.y+'px';
  pin.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();refreshContext();if(point(note)){if(modalPortal?.ready&&target.closest('dialog')===modalPortal.dialog)openModalEditor(note);else openEditor(note);}});
  if(modalPortal?.ready&&target.closest('dialog')===modalPortal.dialog)modalPortal.root.appendChild(pin);else uiRoot.appendChild(pin);
 });
 if(pending){const target=anchorTarget(pending);if(target)observed.add(target);}
 watchGeometry(observed);
}
function closeComments(){
 commentsPanel.hidden=true;
 commentsButton.setAttribute('aria-expanded','false');
}
function updateCommentsList(){
 $('tl-review-inline-count').textContent=String(notes.length);
 const container=$('tl-review-comments-content');container.replaceChildren();
 if(!notes.length){
  const empty=document.createElement('p');empty.className='review-comments-empty';
  empty.textContent='Nenhum comentário registrado. Comece a revisão e selecione uma área do site.';
  container.appendChild(empty);return;
 }
 notes.forEach(note=>{
  const item=document.createElement('article');item.className='review-comment-item';
  const heading=document.createElement('strong');
  heading.textContent='#'+note.id+' · '+(matchesCurrent(note)?'Neste contexto':(note.page===currentContext.page?'Contexto diferente ou não identificado':'Outra página'));
  const excerpt=document.createElement('p');excerpt.className='review-comment-target';
  excerpt.textContent=note.text||note.selector||'Comentário geral';
  const body=document.createElement('p');body.className='review-comment-body';body.textContent=note.note;
  item.append(heading,excerpt,body);
  const edit=document.createElement('button');edit.type='button';edit.textContent='Abrir comentário';
  edit.addEventListener('click',()=>{closeComments();if(!active&&!activate(true))return;refreshContext();openEditor(note);});
  item.appendChild(edit);
  container.appendChild(item);
 });
}
function toggleComments(){
 const opening=commentsPanel.hidden;
 if(opening){closeInfo();$('tl-review-more-actions').open=false;updateCommentsList();}
 commentsPanel.hidden=!opening;
 commentsButton.setAttribute('aria-expanded',String(opening));
}
function render(){
 if(!alive())return;
 syncLeaveGuard();renderPins();
 $('tl-review-toggle').disabled=!repoReady||repoBusy;
 $('tl-review-save').disabled=repoBusy||Boolean(queuedOperation);
 const count=notes.length;
 $('tl-review-send').disabled=sendBusy||repoBusy||!repoReady||Boolean(queuedOperation)||(!count&&!sendAttempt);
 $('tl-review-send').textContent=sendBusy?'Enviando revisão…':(sendAttempt?'Verificar envio':'Enviar revisão');
 updateInfo();
 $('tl-review-note-count').textContent=count===1?'1 comentário':count+' comentários';updateCommentsList();
 if(!active){
   $('tl-review-dock-subtitle').textContent='Selecione uma área para comentar';
   $('tl-review-toggle').childNodes[0].textContent=count?'Continuar revisão ':'Começar revisão ';
 }
}
function readSession(){
 try{const value=sessionStorage.getItem(SESSION_KEY);sessionAvailable=true;return value==='1';}
 catch(_){sessionAvailable=false;return null;}
}
function writeSession(on){
 try{sessionStorage.setItem(SESSION_KEY,on?'1':'0');sessionAvailable=true;return true;}
 catch(_){sessionAvailable=false;if(!on){try{sessionStorage.removeItem(SESSION_KEY);}catch(_){}}return false;}
}
function applySession(on,select=false){
 active=Boolean(on);capturing=active&&!dockCollapsed&&Boolean(select)&&currentContext.resolved&&!nativeModalOpen();
 sessionFrame.hidden=!active||dockCollapsed;selectOverlay.hidden=!capturing;hideHover();activeTag.hidden=!active;
 modeButton.hidden=!active;modeButton.textContent=capturing?'Navegar':'Anotar';
 modeButton.setAttribute('aria-label',capturing?'Navegar sem capturar cliques':'Anotar elementos do site');
 $('tl-review-dock-start').hidden=active;$('tl-review-dock-tools').hidden=false;$('tl-review-toggle-off').hidden=!active;
 $('tl-review-toggle').setAttribute('aria-pressed',String(active));
 $('review-bar').classList.toggle('is-active',active);
 $('review-bar').dataset.reviewMode=active?(capturing?'annotate':'navigate'):'standby';
 if(active)$('tl-review-dock-subtitle').textContent=!currentContext.resolved?'Contexto não identificado — navegação liberada.':capturing?'Anotar: clique no elemento para comentar.':'Navegar: utilize o site normalmente.';
 else $('tl-review-more-actions').open=false;
 $('review-session-warning').hidden=sessionAvailable;
 render();syncDockSpace();
}
function setDockCollapsed(next){
 if(!alive()||dockCollapsed===next)return false;
 // Never hide an open editor, pending operation, or confirmation.
 if(next&&(!editor.hidden||repoBusy||queuedOperation||sendBusy||sendDialog.open||nativeModalOpen())){
  say('Conclua ou feche o comentário antes de recolher a barra.');return false;
 }
 if(next){closeComments();closeInfo();dockMenu.open=false;}
 dockCollapsed=next;
 $('review-bar').hidden=next;expandButton.hidden=!next;
 expandButton.dataset.reviewActive=String(active);
 expandButton.setAttribute('aria-label',active?'Mostrar revisão (sessão ativa)':'Mostrar revisão');
 // Keep the established document flow reserve unchanged while collapsed;
 // in excluded layouts no new space or consumer styling is introduced.
 applySession(active,false);
 restoreFocus(next?expandButton:collapseButton);
 return true;
}
listen(collapseButton,'click',()=>setDockCollapsed(true));
listen(expandButton,'click',()=>setDockCollapsed(false));
function activate(on){
 if(!repoReady||repoBusy)return false;
 refreshContext();
 if(!on&&!closeEditor())return false;
 if(on)closeComments();
 const durable=writeSession(on);
 applySession(on,on);
 if(durable)say('');
 else say('Não foi possível manter o estado da revisão entre páginas. Confira o estado após navegar.');
 return true;
}
function switchMode(){
 if(repoBusy||queuedOperation)return false;
 refreshContext();
 if(!active)return false;
 if(!capturing&&!currentContext.resolved){say('Contexto não identificado. Não é possível anotar com segurança aqui.');return false;}
 if(!closeEditor())return false;
 closeComments();closeInfo();$('tl-review-more-actions').open=false;
 applySession(true,!capturing);return true;
}
function restoreSession(){
 const saved=readSession();
 // Uma página retomada do histórico pode ter um rascunho em memória.
 // Nunca fechar ou descartar esse rascunho automaticamente.
 if(dirty()||unsaved){applySession(active||saved===true,false);say('Há alterações nesta página que ainda não foram salvas.');return;}
 applySession(saved===true,false);
 if(saved===null)say('A continuidade da sessão não está disponível neste navegador.');
}
let contextFrame=0,lastContextURL=location.href;
function refreshContext(){
 if(!alive())return;
 lastContextURL=location.href;
 const next=resolvePageContext();
 if(sameIdentity(currentContext,next))return;
 currentContext=next;relocating=false;relocateButton.textContent='Reposicionar pin';
 applySession(active,false);layoutEditor();
}
function scheduleContext(){
 if(!alive()||contextFrame)return;
 contextFrame=requestAnimationFrame(()=>{contextFrame=0;refreshContext();});
}
function syncDockSpace(){
 if(!alive()||dockCollapsed)return;
 const height=$('review-bar').getBoundingClientRect().height+22;
 uiHost.style.setProperty('--dock-reserved',height+'px','important');
 // Reserva automática conservadora apenas no fluxo convencional do documento.
 // Layouts de rolagem interna, grid e flex exigem contrato próprio.
 const mode=scriptEl.dataset.reviewReserveSpace;
 const body=getComputedStyle(document.body),html=getComputedStyle(document.documentElement);
 const root=document.scrollingElement;
 const prior=uiHost.hasAttribute('data-tl-review-reserve-space')?uiHost.offsetHeight:0;
 const padding=Math.max(0,parseFloat(body.paddingBottom)||0);
 const conventional=['block','flow-root'].includes(body.display)&&['static','relative'].includes(body.position)&&
   !['hidden','clip'].includes(body.overflowY)&&!['hidden','clip'].includes(html.overflowY);
 const scrollable=Boolean(root&&root.scrollHeight-prior>innerHeight+1);
 const reserve=mode==='true'?height:mode==='false'||!conventional||!scrollable?0:Math.max(0,height-padding);
 uiHost.style.setProperty('--dock-flow-reserve',reserve+'px','important');
 uiHost.toggleAttribute('data-tl-review-reserve-space',reserve>0);
}
async function save(){
 if(!pending||!mutationAllowed())return;
 if(relocating){say('Selecione o novo elemento ou cancele o reposicionamento.');return;}
 const text=input.value;
 if(!text.trim()){say('Escreva um comentário antes de salvar.');input.focus();return;}
 const data={...pending,note:text},node=anchorNodes.get(pending),originalSnapshot=editorSnapshot;
 if(!await ensureWritable()||!alive())return;
 const exists=Number.isSafeInteger(data.id);
 const entry=originalSnapshot||repositoryState.entries.find(x=>x.note.id===data.id&&JSON.stringify(x.note)===JSON.stringify({...pending,note:initialText}));
 if(exists&&!entry){storageError='record-conflict';render();say('O comentário foi alterado. Baixe a recuperação antes de continuar.');return;}
 const op={id:uuidV4(),kind:exists?'edit':'add',generation:repositoryState.generation,note:data};
 if(exists){op.uid=entry.uid;op.expectedRev=entry.rev;}
 if(await executeOperation(op,node)){closeEditor(true);render();say(exists?'Comentário atualizado.':'Comentário salvo.');}
}
function report(){return {schemaVersion:'1.0',moduleVersion:'m0.7-dev.2',project:PROJECT,revision:REVISION,exportedFrom:(()=>{const c=resolvePageContext();return c.resolved?c.route:'/contexto-nao-identificado';})(),exportedAt:new Date().toISOString(),viewport:{width:innerWidth,height:innerHeight},comments:notes.map(n=>({...n}))};}
function updateInfo(){
 const payload=JSON.stringify(report(),null,2);
 const chars=Array.from(payload).length;
 const bytes=new TextEncoder().encode(payload).length;
 const fmt=new Intl.NumberFormat('pt-BR');
 $('review-json-characters').textContent=fmt.format(chars);
 $('review-json-bytes').textContent=bytes<1024?fmt.format(bytes)+' B':
   (bytes<1024*1024?(bytes/1024).toLocaleString('pt-BR',{maximumFractionDigits:1})+' KB':
   (bytes/1024/1024).toLocaleString('pt-BR',{maximumFractionDigits:2})+' MB');
 $('review-session-warning').hidden=sessionAvailable;
 const alert=Boolean(storageError);
 recoveryTools.hidden=!alert&&!queuedOperation;
 recoveryStatus.textContent=storageError==='migration-required'?'Há comentários de uma versão anterior. Transfira-os antes de editar.':storageError==='legacy-diverged'?'O armazenamento anterior mudou. Baixe a recuperação para comparar as versões; não houve mesclagem.':queuedOperation?'Operação em memória, ainda não confirmada. Tente novamente ou baixe a recuperação.':'Confira a integridade do armazenamento antes de continuar.';
 importButton.hidden=repositoryView?.kind!=='legacy'||!repositoryView.notes.length||Boolean(sendAttempt);
 retryButton.hidden=!queuedOperation;discardButton.hidden=!queuedOperation||queuedOperation.kind==='ack';recoverButton.hidden=!alert&&!queuedOperation;
 $('review-info-alert').hidden=!alert;
 const state=$('review-info-storage');
 state.classList.toggle('has-error',alert);
 state.textContent=alert?(storageError==='quota'?'Espaço de armazenamento do navegador esgotado.':storageError==='migration-required'?'Transferência de comentários necessária.':storageError==='legacy-diverged'?'Alteração detectada no armazenamento anterior.':'Não foi possível confirmar a gravação no navegador.'):
   'Comentários salvos no navegador. Não são enviados automaticamente.';
 $('review-info-fail-help').hidden=!alert;
 $('review-info-trigger').setAttribute('aria-label',alert?
    'Informações do Modo de Revisão: atenção, comentário não salvo':'Informações sobre o Modo de Revisão');
}
function closeInfo(){
 $('review-info-panel').hidden=true;
 $('review-info-trigger').setAttribute('aria-expanded','false');
}
function toggleInfo(){
 const isOpen=$('review-info-panel').hidden;
 if(isOpen){closeComments();updateInfo();$('tl-review-more-actions').open=false;}
 $('review-info-panel').hidden=!isOpen;
 $('review-info-trigger').setAttribute('aria-expanded',String(isOpen));
}

function rememberAttempt(){
 try{
  if(sendAttempt)sessionStorage.setItem(SEND_ATTEMPT_KEY,JSON.stringify(sendAttempt));
  else sessionStorage.removeItem(SEND_ATTEMPT_KEY);
  return true;
 }catch(_){
  say('Não foi possível manter o controle de envio neste navegador. Baixe o JSON como segurança.');
  return false;
 }
}
function uuidV4(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
async function fetchSend(url,options={},timeout=35000){
 const controller=new AbortController();
 const abort=()=>controller.abort();
 if(!alive())abort();
 else lifecycle.signal.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,timeout);
 try{return await fetch(url,{...options,credentials:'same-origin',cache:'no-store',signal:controller.signal});}
 finally{clearTimeout(timer);lifecycle.signal.removeEventListener('abort',abort);}
}
const SEND_ERRORS={
  smtp_failed:{code:'UX003-ENVIO',message:'Não foi possível enviar sua revisão. Seus comentários continuam salvos.'},
  previously_failed:{code:'UX003-ENVIO',message:'Não foi possível concluir o envio anterior. Seus comentários continuam salvos.'},
  rate_limit:{code:'UX003-LIMITE',message:'Foram feitas muitas tentativas em pouco tempo. Aguarde antes de tentar novamente.'},
  too_large:{code:'UX003-TAMANHO',message:'Sua revisão ultrapassou o tamanho permitido. Baixe sua revisão e entre em contato com o suporte.'},
  invalid_revision:{code:'UX003-VERSAO',message:'Esta revisão precisa ser atualizada antes do envio. Baixe sua revisão e avise o suporte.'},
  invalid_request:{code:'UX003-DADOS',message:'Não foi possível validar sua revisão. Seus comentários continuam salvos.'},
  csrf_rejected:{code:'UX003-SESSAO',message:'A sessão de segurança expirou. Atualize a página antes de tentar novamente.'},
  origin_rejected:{code:'UX003-ORIGEM',message:'Não foi possível confirmar a origem da solicitação. Fale com o suporte.'},
  service_unavailable:{code:'UX003-SERVICO',message:'O serviço de envio está temporariamente indisponível.'},
  receipt_unavailable:{code:'UX003-CONSULTA',message:'Não foi possível consultar se o envio foi concluído. Evite iniciar uma nova revisão.'},
  connection_interrupted:{code:'UX003-CONEXAO',message:'A conexão foi interrompida e não foi possível confirmar o resultado do envio.'},
  local_cleanup:{code:'UX003-NAVEGADOR',message:'Sua revisão foi enviada, mas não foi possível concluir neste navegador. Evite enviar novamente.'},
  unknown:{code:'UX003-RESPOSTA',message:'Não foi possível confirmar o resultado. Seus comentários continuam disponíveis.'}
};
function sendState(kind,title,message,detail={}){
  if(!alive())return;
  sendModalState=kind;
  const modal=$('tl-review-send-dialog');
  modal.dataset.state=kind;
  $('tl-review-send-heading').textContent=title;
  $('tl-review-send-message').textContent=message;
  $('tl-review-send-hint').textContent=kind==='sending'?
    'Estamos verificando o envio. Não feche esta janela.':
    kind==='accepted'?'Clique em OK para concluir.':
    kind==='pending'?'Seus comentários foram preservados. Você pode verificar novamente.':
    'Os comentários não foram apagados. Se precisar de ajuda, informe os dados abaixo.';
  const diagnostics=$('tl-review-send-diagnostic');
  diagnostics.hidden=kind!=='error';
  $('tl-review-send-copy-feedback').textContent='';
  if(kind==='error'){
    const item=Object.prototype.hasOwnProperty.call(SEND_ERRORS,detail.code)?SEND_ERRORS[detail.code]:SEND_ERRORS.unknown;
    const http=Number.isInteger(detail.http)&&detail.http>=100&&detail.http<=599?' · HTTP '+detail.http:'';
    $('tl-review-send-error-code').textContent='Código: '+item.code+http;
    const id=detail.id||sendAttempt?.id||'não disponível';
    $('tl-review-send-reference').textContent='Referência: '+id+' · Revisão: '+REVISION;
  }
  $('tl-review-send-download').hidden=kind==='sending'||kind==='accepted';
  $('tl-review-send-dismiss').hidden=kind==='sending'||kind==='accepted';
  $('tl-review-send-verify').hidden=!(kind==='pending'||(kind==='error'&&Boolean(sendAttempt)));
  $('tl-review-send-ok').hidden=kind!=='accepted';
  if(!modal.open){modal.showModal();hideHover();renderPins();layoutSelected();}
  const focus=kind==='accepted'?'tl-review-send-ok':
    kind==='pending'?'tl-review-send-verify':
    kind==='error'?(sendAttempt?'tl-review-send-verify':'tl-review-send-dismiss'):null;
  if(focus)$(focus).focus();
}
function sendProblem(code,http,id){
  const item=Object.prototype.hasOwnProperty.call(SEND_ERRORS,code)?SEND_ERRORS[code]:SEND_ERRORS.unknown;
  const title=code==='connection_interrupted'||code==='receipt_unavailable'?
    'Não foi possível confirmar o envio':
    code==='local_cleanup'?'Revisão enviada, mas há uma pendência':
    'Não foi possível enviar a revisão';
  sendState('error',title,item.message,{code,http,id});
}
async function copySendDiagnostic(){
  if(sendModalState!=='error')return;
  const info=[
    'Modo de Revisão — diagnóstico do envio',
    $('tl-review-send-error-code').textContent,
    $('tl-review-send-reference').textContent,
    'Projeto: '+PROJECT
  ].join('\n');
  try{
    await navigator.clipboard.writeText(info);
    $('tl-review-send-copy-feedback').textContent='Informações copiadas. Encaminhe ao suporte.';
  }catch(_){
    $('tl-review-send-copy-feedback').textContent='Não foi possível copiar. Informe o código e a referência acima.';
  }
}
function acceptedReview(id){
  if(!sendAttempt||sendAttempt.id!==id)return;
  // Aceitação SMTP não significa entrega. Somente OK pode iniciar a limpeza.
  sendState('accepted','Revisão enviada!',
    'Tudo certo! Sua revisão foi enviada com sucesso.');
}
async function finishAcceptedReview(){
 if(sendModalState!=='accepted'||!sendAttempt||repoBusy)return;
 const attempt=sendAttempt;
 if(attempt.snapshot){
  const op={id:'ack-'+attempt.id,kind:'ack',generation:attempt.snapshot.generation,sent:attempt.snapshot.sent};
  if(!await executeOperation(op)){sendProblem('local_cleanup',undefined,attempt.id);return;}
 }
 // Legacy receipts cannot identify versioned record revisions: keep all notes.
 try{sessionStorage.removeItem(SEND_ATTEMPT_KEY);}catch(_){sendProblem('local_cleanup',undefined,attempt.id);return;}
 sendAttempt=null;closeEditor(true);render();
 $('tl-review-send-dialog').close();sendModalState='idle';
 say(notes.length?'Revisão enviada. Outros comentários foram mantidos.':'Revisão concluída.');
}
async function detectSend(){
 if(location.protocol!=='https:'&&!['127.0.0.1','localhost'].includes(location.hostname))return;
 try{
  const response=await fetchSend(SEND_ENDPOINT,{headers:{Accept:'application/json'}},6500);
  if(!response.ok)return;
  const data=await response.json();
  if(!alive())return;
  if(data.enabled!==true||typeof data.csrf!=='string'||data.csrf.length<20)return;
  sendCsrf=data.csrf;sendReady=true;
  $('tl-review-send').hidden=false;
  $('tl-review-export').hidden=true;
  $('tl-review-download-fallback').hidden=false;
  $('review-info-finish-step').innerHTML='<span>Ao terminar, clique em <strong>Enviar revisão</strong>. Se preferir, use <strong>Baixar Revisão</strong> em <strong>Mais ações</strong>.</span>';
  render();
 }catch(_){/* Preview local/offline/sem SMTP conserva download manual. */}
}
async function submitReview(){
  if(!sendReady||sendBusy||repoBusy||!repoReady||(!notes.length&&!sendAttempt))return;
  if(queuedOperation){say('Resolva a gravação pendente antes de enviar.');return;}
  if(dirty()){say('Salve o comentário aberto antes de enviar a revisão.');return;}
  if(!sendAttempt){
    if(!await ensureWritable()||!alive())return;
    if(!repositoryState||queuedOperation||dirty()||sendBusy||sendAttempt)return;
    sendAttempt={id:uuidV4(),payload:report(),snapshot:{generation:repositoryState.generation,sent:repositoryState.entries.map(e=>({uid:e.uid,rev:e.rev}))}};
    if(!rememberAttempt()){sendAttempt=null;render();return;}
  }
  sendBusy=true;render();
  sendState('sending','Verificando sua revisão','Estamos verificando o envio da sua revisão.');
  try{
    // O recibo remoto é verificado antes de um novo POST.
    let statusResponse;
    try{statusResponse=await fetchSend(new URL('?receipt='+encodeURIComponent(sendAttempt.id),SEND_ENDPOINT),{},9500);}
    catch(_){sendProblem('receipt_unavailable',undefined,sendAttempt.id);return;}
    if(!alive())return;
    if(statusResponse.ok){
      const previous=await statusResponse.json();
      if(!alive())return;
      if(previous.status==='accepted'){acceptedReview(sendAttempt.id);return;}
      if(previous.status==='sending'||previous.status==='pending'){
        sendState('pending','Envio em processamento',
          'Ainda não foi possível confirmar o resultado. Seus comentários continuam salvos.');
        return;
      }
      if(previous.status==='failed'){
        const id=sendAttempt.id;
        sendAttempt=null;rememberAttempt();
        sendProblem('previously_failed',statusResponse.status,id);return;
      }
      sendProblem('receipt_unavailable',statusResponse.status,sendAttempt.id);return;
    }
    if(statusResponse.status!==404){
      sendProblem('receipt_unavailable',statusResponse.status,sendAttempt.id);return;
    }
    sendState('sending','Enviando sua revisão','Estamos enviando sua revisão.');
    const response=await fetchSend(SEND_ENDPOINT,{
      method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json','X-Review-CSRF':sendCsrf},
      body:JSON.stringify({submissionId:sendAttempt.id,payload:sendAttempt.payload})
    });
    const data=await response.json().catch(()=>({}));
    if(!alive())return;
    if(response.ok&&data.status==='accepted'){acceptedReview(sendAttempt.id);return;}
    if(data.status==='pending'||response.status===202){
      sendState('pending','Envio em processamento',
        'Sua revisão ainda está em processamento. Você pode verificar novamente.');
      return;
    }
    const id=sendAttempt.id;
    if(['smtp_failed','previously_failed','invalid_request','invalid_revision','too_large'].includes(data.code)){
      sendAttempt=null;rememberAttempt();
    }
    sendProblem(response.status===429?'rate_limit':data.code,response.status,id);
  }catch(_){
    sendProblem('connection_interrupted',undefined,sendAttempt?.id);
  }finally{
    sendBusy=false;render();
  }
}
function download(){
 if(queuedOperation||dirty()||repositoryView?.kind==='blocked'){downloadRecovery();return;}
 downloadJson(report(),'revisao');
}
function downloadJson(payload,prefix){
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 const clean=value=>String(value).replace(/[^a-zA-Z0-9._-]/g,'-').slice(0,90);
 a.download=prefix+'-'+clean(PROJECT.toLowerCase())+'-'+clean(REVISION)+'.json';
 a.href=url;a.dataset.reviewUi='';
 try{document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
  say(prefix==='recuperacao-revisao'?'Arquivo de recuperação baixado. Guarde-o em local seguro.':'Sua revisão foi baixada. Agora, envie o arquivo à nossa equipe.');
 }catch(_){a.remove();URL.revokeObjectURL(url);say(prefix==='recuperacao-revisao'?'Não foi possível baixar a recuperação.':'Não foi possível baixar a revisão.');}
}
async function copy(){$('tl-review-more-actions').open=false;if(queuedOperation||dirty()){say('Há alterações não salvas. Use Baixar recuperação.');return;}const value=['PROJETO: '+PROJECT,'REVISÃO: '+REVISION,...notes.map(n=>'#'+n.id+' — '+n.selector+'\nElemento: '+n.text+'\nAlterar: '+n.note)].join('\n\n');try{await navigator.clipboard.writeText(value);say('Comentários copiados.');}catch(_){const e=document.createElement('textarea');e.value=value;e.style.position='fixed';e.style.opacity='0';e.dataset.reviewUi='';uiRoot.appendChild(e);e.select();let ok=false;try{ok=document.execCommand('copy');}catch(_){}e.remove();say(ok?'Comentários copiados.':'Não foi possível copiar. Use Baixar Revisão.');}}
// Native close is not composed through the ShadowRoot. Restore geometry directly.
listen(sendDialog,'close',()=>{if(!alive()||sendDialog.open)return;sendModalState='idle';scheduleGeometry();});
$('tl-review-send-dialog').addEventListener('cancel',event=>{
  if(sendModalState==='sending'||sendModalState==='accepted')event.preventDefault();
});
$('tl-review-send-ok').addEventListener('click',finishAcceptedReview);
$('tl-review-send-dismiss').addEventListener('click',()=>{
  $('tl-review-send-dialog').close();sendModalState='idle';
});
$('tl-review-send-verify').addEventListener('click',submitReview);
$('tl-review-send-download').addEventListener('click',download);
$('tl-review-send-copy-diagnostic').addEventListener('click',copySendDiagnostic);
$('review-info-trigger').addEventListener('click',toggleInfo);$('review-info-close').addEventListener('click',()=>{closeInfo();restoreFocus($('review-info-trigger'));});
$('tl-review-comments-toggle').addEventListener('click',toggleComments);$('tl-review-comments-close').addEventListener('click',()=>{closeComments();restoreFocus(commentsButton);});
relocateButton.addEventListener('click',()=>{
 if(!pending||sendAttempt||repoBusy||queuedOperation)return;
 refreshContext();
 if(relocating){relocating=false;relocateButton.textContent='Reposicionar pin';applySession(active,false);input.focus();return;}
 if(!currentContext.resolved){say('Navegue para um contexto reconhecido para reposicionar o pin.');return;}
 relocating=true;relocateButton.textContent='Cancelar reposicionamento';
 applySession(true,true);say('Selecione o novo elemento. A mudança só será salva ao comentar.');
});
function captureTarget(target,event){
 if(!repoReady||repoBusy||queuedOperation)return;
 const draft=draftFor(target,event);if(!draft)return;
 if(relocating&&pending){
  const {id,note}=pending;pending={...draft,id,note};anchorNodes.set(pending,target);
  relocating=false;anchorChanged=true;relocateButton.textContent='Reposicionar pin';
  applySession(true,false);layoutEditor();syncLeaveGuard();input.focus();return;
 }
 openEditor(draft);
}
modeButton.addEventListener('click',()=>{if(switchMode())restoreFocus(modeButton);});
$('tl-review-toggle').addEventListener('click',()=>activate(true));$('tl-review-toggle-off').addEventListener('click',()=>{activate(false);if(!active)restoreFocus($('tl-review-toggle'));});$('tl-review-editor-close').addEventListener('click',()=>closeEditor());$('tl-review-save').addEventListener('click',save);$('tl-review-cancel').addEventListener('click',()=>closeEditor());$('tl-review-export').addEventListener('click',download);$('tl-review-download-fallback').addEventListener('click',download);$('tl-review-send').addEventListener('click',submitReview);$('tl-review-copy').addEventListener('click',copy);
$('tl-review-delete').addEventListener('click',async()=>{
 if(!pending||!mutationAllowed()||!confirm('Excluir este comentário?'))return;
 const record=pending,snapshot=editorSnapshot;
 if(!await ensureWritable()||!alive())return;
 const entry=snapshot||repositoryState.entries.find(e=>e.note.id===record.id&&JSON.stringify(e.note)===JSON.stringify({...record,note:initialText}));
 if(!entry){say('O comentário mudou. A exclusão foi cancelada.');return;}
 if(await executeOperation({id:uuidV4(),kind:'delete',generation:repositoryState.generation,uid:entry.uid,expectedRev:entry.rev})){closeEditor(true);render();say('Comentário excluído.');}
});
$('tl-review-clear').addEventListener('click',async()=>{
 $('tl-review-more-actions').open=false;
 if(!notes.length||!mutationAllowed()||!closeEditor())return;
 if(!await ensureWritable()||!alive())return;
 const expectedRevision=repositoryState.revision;
 if(!confirm('Excluir todos os '+notes.length+' comentários desta revisão?'))return;
 if(await executeOperation({id:uuidV4(),kind:'clear',generation:repositoryState.generation,expectedRevision})){closeEditor(true);render();say('Comentários apagados.');}
});
input.addEventListener('input',syncLeaveGuard);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();save();}});
// O contorno acompanha o mesmo elemento que será escolhido no clique.
listen(document,'pointermove',e=>{
 if(!alive()||!capturing||nativeModalOpen()||sendDialog.open||e.pointerType==='touch'){hideHover();return;}
 lastHoverPoint={x:e.clientX,y:e.clientY};
 scheduleHover();
},{passive:true});
listen(window,'blur',hideHover);
listen(document,'pointerout',e=>{
 if(!e.relatedTarget)hideHover();
});
// Ao clicar na camada, identificamos o elemento verdadeiro sob o ponto exato.
selectOverlay.addEventListener('click',e=>{
 refreshContext();
 if(!alive()||!capturing||!e.isTrusted||nativeModalOpen()||sendDialog.open)return;
 e.preventDefault();e.stopPropagation();
 const target=targetAtPoint(e.clientX,e.clientY);
 hideHover();
 if(!target)return;
 captureTarget(target,e);
});
// Fallback para elementos do site cujo empilhamento ultrapasse a camada.
listen(document,'click',e=>{
 if(capturing)refreshContext();
 if(!alive()||!capturing||!e.isTrusted||nativeModalOpen()||sendDialog.open||ownsEvent(e)||e.target.closest?.('[data-review-ui]'))return;
 const target=targetFor(e.target);
 if(!target||target===document.body||target===document.documentElement)return;
 e.preventDefault();e.stopImmediatePropagation();hideHover();captureTarget(target,e);
},{capture:true});
listen(document,'keydown',e=>{
 if(!alive()||e.key!=='Escape'||e.defaultPrevented||e.isComposing||nativeModalOpen()||sendDialog.open)return;
 if(dockCollapsed){if(ownsEvent(e)&&setDockCollapsed(false))e.preventDefault();return;}
 if(!capturing&&!ownsEvent(e))return;
 if(!commentsPanel.hidden){closeComments();restoreFocus(commentsButton);e.preventDefault();return;}
 if(!$('review-info-panel').hidden){closeInfo();restoreFocus($('review-info-trigger'));e.preventDefault();return;}
 if($('tl-review-more-actions').open){$('tl-review-more-actions').open=false;restoreFocus($('tl-review-more-actions').querySelector('summary'));e.preventDefault();return;}
 if(!editor.hidden){if(closeEditor()){restoreFocus($('tl-review-toggle-off'));e.preventDefault();}return;}
 if(active&&activate(false)){restoreFocus($('tl-review-toggle'));e.preventDefault();}
});
listen(window,'resize',()=>{if(alive()){syncDockSpace();scheduleContext();scheduleGeometry();}});
listen(window,'scroll',scheduleGeometry,{capture:true,passive:true});
listen(document,'scroll',scheduleGeometry,{capture:true,passive:true});
listen(document,'close',scheduleGeometry,{capture:true});
listen(document,'cancel',scheduleGeometry,{capture:true});
listen(document,'transitionend',scheduleGeometry,{capture:true});
listen(document,'animationend',scheduleGeometry,{capture:true});
if(window.visualViewport){listen(window.visualViewport,'resize',scheduleGeometry);listen(window.visualViewport,'scroll',scheduleGeometry);}
$('tl-review-toggle-off').hidden=true;$('tl-review-dock-tools').hidden=false;
void bootRepository();
listen(window,'storage',event=>{if(event.key===null||event.key===STORAGE_KEY||event.key===repository.key)void refreshRepository();});
listen(window,'pageshow',event=>{if(!event.persisted||!alive())return;if(!unsaved&&!sendBusy)void refreshRepository();refreshContext();restoreSession();});
listen(window,'popstate',scheduleContext);
listen(window,'hashchange',scheduleContext);
if(window.navigation?.addEventListener)listen(window.navigation,'currententrychange',scheduleContext);
const contextTimer=setInterval(()=>{if(location.href!==lastContextURL)scheduleContext();},300);
const contextObserver=new MutationObserver(records=>{
 if(records.every(record=>record.target===uiHost||record.target===modalPortal?.host))return;
 scheduleContext();scheduleGeometry();
});
contextObserver.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','inert','aria-hidden','class','style','data-review-context','data-review-target','id','open'],characterData:true});
cleanup.push(()=>{clearInterval(contextTimer);contextObserver.disconnect();if(contextFrame)cancelAnimationFrame(contextFrame);if(geometryFrame)cancelAnimationFrame(geometryFrame);if(geometryObserver)geometryObserver.disconnect();geometryTargets.clear();});
if(typeof ResizeObserver!=='undefined'){geometryObserver=new ResizeObserver(scheduleGeometry);renderPins();}
if(typeof ResizeObserver!=='undefined'){const dockObserver=new ResizeObserver(syncDockSpace);dockObserver.observe($('review-bar'));cleanup.push(()=>dockObserver.disconnect());}
listen(document,'click',event=>{if(!alive())return;
 // Internal download uses a synthetic anchor outside Shadow DOM. Do not treat
 // this as a user click outside the panel that initiated the download.
 if(!event.isTrusted&&event.target?.matches?.('a[download][data-review-ui]'))return;
 const target=ownsEvent(event)?event.composedPath()[0]:null;if(!target?.closest?.('.more-actions'))$('tl-review-more-actions').open=false;if(!target?.closest?.('#review-info-panel,#review-info-trigger'))closeInfo();if(!target?.closest?.('#tl-review-comments-panel,#tl-review-comments-toggle'))closeComments();});

 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initializeReview,{once:true});
 else initializeReview();
})();