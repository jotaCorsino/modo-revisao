'use strict';
const $=id=>document.getElementById(id);
let tabId,context=null,busy=false;
const reasons={'pending-draft':'Salve ou conclua o comentário pendente em uma das abas antes de desativar.','existing-review':'Já existe uma integração do Modo Revisão nesta página.','document-changed':'A página mudou. Feche e reabra a extensão.','page-or-storage-unavailable':'Não foi possível acessar a página ou o armazenamento.','page-unavailable':'Página não suportada ou sem autorização.','permission-required':'Autorize o acesso a este site para continuar.','mount-failed':'Site habilitado, mas não foi possível montar a interface.','storage-unavailable':'Armazenamento indisponível.'};
function message(reason){return reasons[reason]||'Operação não concluída. Feche e reabra a extensão.';}
async function send(kind,extra={}){
 try{return await chrome.runtime.sendMessage({type:'mr:control',kind,tabId,...extra});}
 catch{return {ok:false,reason:'page-or-storage-unavailable'};}
}
function sync(){
 const enabled=context?.enabled===true;
 $('toggle').disabled=busy||!context?.ok||(!enabled&&context.existing);
 $('toggle').setAttribute('aria-checked',String(enabled));$('toggle').setAttribute('aria-label',(enabled?'Desativar':'Ativar')+' Modo Revisão neste site');
 $('state').textContent=context?.ok?(enabled?'Ativado neste site':'Desativado neste site'):'Indisponível';$('state').dataset.on=String(enabled);
}
async function refresh(){
 context=await send('status');sync();
 if(!context?.ok){$('origin').textContent='Página indisponível';$('status').textContent=message(context?.reason);$('recover').hidden=true;return;}
 $('origin').textContent=context.origin;
 const options=context.recoverable||[];$('recover').hidden=!options.length;
 $('identity').replaceChildren(new Option('Criar identidade automática',''));
 for(const [i,r] of options.entries())$('identity').add(new Option(r.project+' / '+r.revision,String(i)));
 $('status').textContent=context.existing?'Já existe uma integração nesta página.':context.enabled?(context.mounted?'Disponível automaticamente nas páginas deste site.':'Site habilitado. A interface poderá estar indisponível neste documento.'):'Ative uma vez para revisar as páginas deste site.';
}
$('toggle').addEventListener('click',async e=>{
 if(!e.isTrusted||busy||!context?.ok)return;
 const c=context,kind=c.enabled?'stop':'start',extra={documentId:c.documentId,origin:c.origin};
 const choice=$('identity').value;if(kind==='start'&&choice!==''&&c.recoverable?.[Number(choice)])extra.recover=c.recoverable[Number(choice)];
 busy=true;sync();
 try{
  // Must run directly in the user gesture, before any await.
  if(kind==='start'&&!await chrome.permissions.request({origins:[c.pattern]})){$('status').textContent='Permissão não concedida. O site permanece desativado.';return;}
  const r=await send(kind,extra);
  await refresh();
  if(!r?.ok)$('status').textContent=message(r?.reason);
  else if(r.warning)$('status').textContent='Site desativado. Confira a permissão nas configurações do Chrome.';
 }catch{$('status').textContent='Não foi possível concluir a autorização.';}
 finally{busy=false;sync();}
});
(async()=>{const tabs=await chrome.tabs.query({active:true,currentWindow:true});if(tabs.length!==1||!Number.isInteger(tabs[0].id))throw Error('tab');tabId=tabs[0].id;await refresh();})().catch(()=>{$('origin').textContent='Página indisponível';$('status').textContent='Feche e reabra a extensão.';});
