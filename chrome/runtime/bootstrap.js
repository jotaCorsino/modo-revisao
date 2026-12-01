'use strict';
(()=>{
 // No DOM capture or storage access until the worker verifies exact origin/document.
 if(globalThis.__MR_CHROME_BOOTSTRAP__||window.top!==window)return;
 globalThis.__MR_CHROME_BOOTSTRAP__=true;
 let generation=0,timer=null;
 // A restored document may emit pageshow before Chrome reports it as active.
 // Retry only authorization handshakes, never repository mutations.
 function cancel(){generation++;if(timer!==null){clearTimeout(timer);timer=null;}}
 function resume(){
  cancel();const ticket=generation;
  const delays=[0,100,250,500,1000,2000,3000];
  async function attempt(index){
   if(ticket!==generation)return;
   let result;
   try{result=await chrome.runtime.sendMessage({type:'mr:hello'});}catch{}
   if(ticket!==generation)return;
   if(result?.ok===true)return;
   if(result?.reason==='disabled'){
    globalThis.__MR_CHROME_CONTENT__?.retire();return;
   }
   if(result?.reason==='existing-review')return;
   // A busy old dock may briefly refuse retirement; keep any dirty draft intact.
   if(index+1<delays.length)timer=setTimeout(()=>{timer=null;void attempt(index+1);},delays[index+1]);
  }
  void attempt(0);
 }
 window.addEventListener('pagehide',cancel);
 window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
 resume();
})();
