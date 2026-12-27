import {reviewDraft} from "./app.mjs";

// The runtime handles model selection, visitor credentials, tool calls, and peer consent.
async function start(){
 const status=document.getElementById("assistant-status");
 try {
  const {boot}=await import("./runtime/index.js");
  const base=new URL("./",import.meta.url).href;
  const {engine}=await boot("#agent-app",{originUrl:base,sandboxWorkerUrl:new URL("runtime/sandbox-worker.js",base).href});
  const fallback=engine.onActionConfirm;
  engine.onActionConfirm=async items=>{
   const own=items.filter(i=>i.origin===location.origin&&i.action==="stage_purchase_draft");
   if(own.length===1&&items.length===1)return reviewDraft(own[0].arguments);
   if(own.length)throw Error("A simulated purchase draft must be reviewed separately.");
   return fallback(items);
  };
  status.textContent="Official browser runtime loaded. Choose your model in AI model settings.";
 } catch(e){
  status.textContent="The AI assistant could not start. The local inventory tools remain available.";
  console.error("Assistant startup failure",e);
 }
}
start();
