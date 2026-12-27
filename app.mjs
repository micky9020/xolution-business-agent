import {INVENTORY,diagnose,rankSuppliers,buildPlan,createDraft,parseCSV,validateInventory} from './core.mjs';
const $=id=>document.getElementById(id);
const fmt=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD'});
let rows=INVENTORY.map(x=>({...x})),plan=null,draft=null,busy=false,version=0;
function constraints(){return {budget:Number($('budget').value),horizon:Number($('horizon').value),safety:Number($('safety').value)}}
function add(parent,tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;parent.append(n);return n;}
function step(agent,event){add($('trace'),'li',agent+' · '+event);$('trace').scrollTop=$('trace').scrollHeight;}
function resetTrace(){$('trace').replaceChildren();}
function setStatus(txt){$('csv-status').textContent=txt;}
function invalidate(){
 version++;plan=null;draft=null;$('plan-area').hidden=true;$('plan-empty').hidden=false;$('draft-result').hidden=true;$('draft').disabled=true;$('plan-subtitle').textContent='Run the planner to see purchase recommendations.';$('kpi-spend').textContent='—';$('kpi-budget').textContent='—';renderInventory();
}
function renderInventory(){
 const {safety}=constraints();const diagnoses=diagnose(rows,safety);const tbody=$('inventory');tbody.replaceChildren();
 for(const r of diagnoses){
  const tr=add(tbody,'tr');const c=add(tr,'td');add(c,'strong',r.name);add(c,'small',r.sku);
  for(const field of ['stock','daily']){
   const td=add(tr,'td');const input=add(td,'input');input.type='number';input.min=field==='daily'?1:0;input.max=field==='daily'?1000:100000;input.step='1';input.value=r[field];input.setAttribute('aria-label',r.sku+' '+field);
   input.addEventListener('change',()=>{try{rows=validateInventory(rows.map(a=>a.sku===r.sku?{...a,[field]:Number(input.value)}:a));setStatus('Inventory updated');invalidate();}catch(e){input.value=r[field];setStatus(e.message);}});
  }
  const d=add(tr,'td');const cov=add(d,'div',undefined,'coverage');add(cov,'span',r.coverage.toFixed(1)+'d');const bar=add(cov,'span',undefined,'bar');const fill=add(bar,'i');fill.style.width=Math.min(100,r.coverage/14*100)+'%';
  const td=add(tr,'td');add(td,'span',r.status,'status '+r.status.toLowerCase().replace(' ','-'));
 }
 $('kpi-skus').textContent=rows.length;
 $('kpi-risk').textContent=rows.filter(r=>r.stock<(rankSuppliers(r.sku)[0].lead+safety)*r.daily).length;
}
function showPlan(p){
 version++;plan=p;draft=null;$('draft-result').hidden=true;
 $('plan-area').hidden=false;$('plan-empty').hidden=true;$('plan-lines').replaceChildren();
 $('plan-subtitle').textContent='Prioritized by inventory coverage · highest-ranked eligible supplier';
 for(const r of p.lines){
  const tr=add($('plan-lines'),'tr');const td=add(tr,'td');add(td,'strong',r.name);add(td,'small',r.sku);
  const s=add(tr,'td');add(s,'strong',r.supplier);add(s,'small',r.lead+' days · score '+r.score+'/100');
  for(const val of [r.coverage+'d',r.qty,fmt(r.unitPrice),fmt(r.total),r.unfunded])add(tr,'td',String(val));
 }
 $('plan-total').textContent='Total '+fmt(p.total);
 $('plan-note').textContent=p.lines.length===0?'No reorder threshold reached.':p.shortfalls?p.shortfalls+' item(s) have unfunded demand. Review the budget.':'All planned quantities funded.';
 $('kpi-spend').textContent=fmt(p.total);$('kpi-budget').textContent=fmt(p.remaining);
 $('draft').disabled=!p.lines.some(r=>r.qty>0);
}
function analyze(){
 resetTrace();step('Coordinator','Validates planning constraints');
 const d=diagnose(rows,constraints().safety);step('Inventory analyst',d.length+' SKUs evaluated');
 for(const r of d)step('Supplier analyst',r.sku+' · '+rankSuppliers(r.sku)[0].name+' ranked first');
 const p=buildPlan(rows,constraints());step('Procurement planner',p.lines.length+' replenishment lines; '+fmt(p.total)+' proposed');showPlan(p);return p;
}
async function approve(){
 if(!plan||!plan.lines.some(x=>x.qty>0)){setStatus('Generate a funded plan first.');return false;}
 $('approval-info').textContent='Create a local draft for '+plan.lines.filter(x=>x.qty>0).length+' item(s), proposed total '+fmt(plan.total)+'?';
 return new Promise(resolve=>{
  const dialog=$('approval');
  const finish=result=>{dialog.removeEventListener('cancel',cancel);$('accept-draft').onclick=null;$('cancel-draft').onclick=null;if(dialog.open)dialog.close();resolve(result);};
  const cancel=e=>{e.preventDefault();finish(false);};
  $('accept-draft').onclick=()=>finish(true);$('cancel-draft').onclick=()=>finish(false);dialog.addEventListener('cancel',cancel);dialog.showModal();
 });
}
function recordDraft(){
 draft=createDraft(plan,true);version++;$('draft-result').hidden=false;$('draft-result').replaceChildren();
 add($('draft-result'),'strong','Simulated draft '+draft.id+' · '+fmt(draft.total));
 add($('draft-result'),'div','No transmission, no payment. Review or download your local memo.');
 const btn=add($('draft-result'),'button','Download draft JSON','secondary');btn.addEventListener('click',()=>{const a=document.createElement('a');const obj=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));a.href=obj;a.download=draft.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(obj),1000);});
 step('Procurement planner','Human approved a simulated draft');return draft;
}
$('run').addEventListener('click',()=>{try{analyze();setStatus('Analysis complete');}catch(e){setStatus(e.message)}});
$('draft').addEventListener('click',async()=>{try{if(await approve())recordDraft();else step('Procurement planner','Draft cancelled');}catch(e){setStatus(e.message)}});
$('csv').addEventListener('change',async()=>{try{const f=$('csv').files[0];if(!f)return;if(f.size>100000)throw Error('CSV too large');rows=parseCSV(await f.text());invalidate();setStatus('Imported '+rows.length+' rows locally.');}catch(e){setStatus(e.message)}finally{$('csv').value=''}});
for(const id of ['budget','horizon','safety'])$(id).addEventListener('input',()=>{$('horizon-label').textContent=$('horizon').value+' days';$('safety-label').textContent=$('safety').value+' days';invalidate()});
$('reset').addEventListener('click',()=>{if(busy)return;rows=INVENTORY.map(x=>({...x}));$('budget').value=600;$('horizon').value=14;$('safety').value=3;$('horizon-label').textContent='14 days';$('safety-label').textContent='3 days';resetTrace();step('Coordinator','Reset demo');invalidate();setStatus('Demo reset');});
function message(txt,cls='') {add($('chat'),'p',txt,'message '+cls);$('chat').scrollTop=$('chat').scrollHeight;}
async function localAsk(q){
 const lower=q.toLowerCase();step('Coordinator','Guided local request');
 if(/draft|purchase order/.test(lower)){
  if(!plan)analyze();if(await approve()){const d=recordDraft();return 'Local simulated draft '+d.id+' created. No real order or payment.'}return 'Draft cancelled or no funded lines.';
 }
 if(/supplier|quote|price/.test(lower)){
  const sku=(q.match(/(?:BX-101|LB-204|TP-303|GL-410|FL-512|CT-605)/i)||[])[0]?.toUpperCase();
  if(!sku)return 'Type a known SKU, for example: Compare suppliers for BX-101.';
  step('Supplier analyst','Compared quotes for '+sku);return rankSuppliers(sku).map((r,i)=>(i+1)+'. '+r.name+' · '+fmt(r.price)+' · '+r.lead+' days · '+r.score+'/100').join('\n');
 }
 if(/plan|reorder|replenish|budget/.test(lower)){
  const p=analyze();return 'Proposed '+p.lines.filter(x=>x.qty>0).length+' funded line(s) totaling '+fmt(p.total)+'. Remaining budget '+fmt(p.remaining)+'. '+p.shortfalls+' item(s) have unfunded demand.';
 }
 if(/stock|risk|inventory|coverage/.test(lower)){
  const d=diagnose(rows,constraints().safety);step('Inventory analyst','Read '+d.length+' records');return d.map(r=>r.name+': '+r.coverage+' days · '+r.status).join('\n');
 }
 return 'Guided demo supports inventory risk, supplier comparisons by SKU, reorder plans, and simulated drafts.';
}
$('ask').addEventListener('submit',async e=>{
 e.preventDefault();const q=$('question').value.trim();if(!q||busy)return;busy=true;$('send').disabled=true;$('question').value='';message(q,'user');
 try{
  message(await localAsk(q));
 }catch(e){message('Unable to finish: '+e.message);step('Coordinator','Request stopped safely');}
 finally{busy=false;$('send').disabled=false;}
});
renderInventory();

const copy = x => JSON.parse(JSON.stringify(x));
export function readInventory(){
 return {ok:true,fictional:true,inventory:diagnose(rows,constraints().safety),constraints:constraints(),version,plan:plan?copy(plan):null};
}
export function compareSupplier(sku){
 try { return {ok:true,fictional:true,sku,quotes:rankSuppliers(sku)}; }
 catch(e){return {ok:false,reason:e.message};}
}
export function calculatePlan(){
 try { const p=analyze(); return {ok:true,fictional:true,version,plan:copy(p)}; }
 catch(e){return {ok:false,reason:e.message};}
}
export function checkDraft({expectedVersion,expectedTotal}={}){
 if (!plan || !plan.lines.some(x=>x.qty>0)) return {ok:false,reason:"First calculate a funded reorder plan."};
 if (expectedVersion!==version || Math.abs(expectedTotal-plan.total)>0.001 || !Number.isFinite(expectedTotal)) return {ok:false,reason:"The plan changed. Recalculate it before requesting a draft."};
 if(draft) return {ok:false,reason:"A simulated draft already exists for this plan."};
 return {ok:true,version,total:plan.total,lineCount:plan.lines.filter(x=>x.qty>0).length};
}
let verifiedApproval=null;
export async function reviewDraft(args){
 const result=checkDraft(args);
 if(!result.ok)throw new Error(result.reason);
 const decision=await approve();
 verifiedApproval=decision?{version:args.expectedVersion,total:args.expectedTotal}:null;
 return decision;
}
export function stageDraft(args){
 const checked=checkDraft(args);
 const decision=verifiedApproval;
 verifiedApproval=null;
 if(!checked.ok)return checked;
 if(!decision||decision.version!==args.expectedVersion||decision.total!==args.expectedTotal)return {ok:false,reason:"Human confirmation is required."};
 return {ok:true,fictional:true,draft:recordDraft()};
}
