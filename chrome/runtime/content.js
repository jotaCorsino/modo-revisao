'use strict';
(()=>{
 if(globalThis.__MR_CHROME_CONTENT__)return;
 let current=null;
 function mount(config,css){
  if(current?.host?.isConnected||window.top!==window||location.origin!==config.origin||document.querySelector('[data-tl-review-host],#modo-revisao-host,#review-bar'))return false;
  const {project,revision,token}=config;
  let host,stop;
  const request=async(kind,op)=>{
   try{
    const r=await chrome.runtime.sendMessage({type:'mr:repository',token,kind,...(op?{op}:{})});
    if(r?.ok===true){
     const view=r.value;
     // Chrome JSON messaging does not preserve shared object references.
     // Reconstruct the canonical view's aliasing, not its DOM bindings.
     if(kind==='read'&&view?.kind==='versioned'){
      if(!Array.isArray(view.state?.entries)||!Array.isArray(view.notes)||
       view.state.entries.some(e=>!e||!e.note||typeof e.note!=='object'))return {kind:'blocked',reason:'storage-unavailable'};
      const notes=view.state.entries.map(e=>e.note);
      if(JSON.stringify(notes)!==JSON.stringify(view.notes))return {kind:'blocked',reason:'storage-unavailable'};
      return {...view,notes};
     }
     return view;
    }
   }catch{}
   return kind==='read'?{kind:'blocked',reason:'storage-unavailable'}:{ok:false,reason:'storage-unavailable',pending:op};
  };
  mountChromeReview({project,revision,css,initialActive:config.reviewActive===true,
   sessionChanged:on=>{void chrome.runtime.sendMessage({type:'mr:repository',kind:'session',token,active:on}).catch(()=>{});},
   repository:{read:()=>request('read'),transact:op=>request('transact',op)},
   onMount:(_root,h)=>{host=h;},
   onStop:fn=>{stop=fn;},
   subscribe:fn=>{
    const receive=(msg,sender,reply)=>{
     if(sender.id!==chrome.runtime.id||sender.tab||msg?.token!==token)return;
     if(msg.type==='mr:changed')fn();
     if(msg.type==='mr:lifecycle'){reply(lifecycle(msg.mode));}
    };
    chrome.runtime.onMessage.addListener(receive);window.addEventListener('focus',fn);
    return ()=>{chrome.runtime.onMessage.removeListener(receive);window.removeEventListener('focus',fn);};
   }
  });
  if(!host||!stop)return false;
  current={host,stop};return true;
 }
 function lifecycle(mode){
  if(!current)return true;
  const result=current.stop(mode);
  if((mode==='commit'||mode==='revoke')&&!current.host.isConnected)current=null;
  return result;
 }
 function retire(){return lifecycle('revoke');}
 Object.defineProperty(globalThis,'__MR_CHROME_CONTENT__',{value:Object.freeze({mount,retire,state:()=>({mounted:!!current?.host?.isConnected})}),writable:false,configurable:false});
})();
