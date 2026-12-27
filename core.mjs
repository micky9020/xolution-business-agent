export const INVENTORY = Object.freeze([
 {sku:'BX-101',name:'Shipping boxes',stock:72,daily:18,category:'Packaging'},
 {sku:'LB-204',name:'Thermal labels',stock:180,daily:24,category:'Packaging'},
 {sku:'TP-303',name:'Packing tape',stock:38,daily:8,category:'Packaging'},
 {sku:'GL-410',name:'Safety gloves',stock:140,daily:7,category:'Safety'},
 {sku:'FL-512',name:'Stretch film',stock:55,daily:12,category:'Warehouse'},
 {sku:'CT-605',name:'Cleaning towels',stock:90,daily:5,category:'Warehouse'}
]);
export const SUPPLIERS = Object.freeze([
 {id:'SUP-A',name:'Northline Supply',lead:3,reliability:0.96,multiplier:1.08},
 {id:'SUP-B',name:'Pacific Depot',lead:6,reliability:0.92,multiplier:0.89},
 {id:'SUP-C',name:'Atlas Wholesale',lead:4,reliability:0.98,multiplier:1.01}
]);
const base={'BX-101':1.4,'LB-204':.22,'TP-303':2.8,'GL-410':3.1,'FL-512':5.2,'CT-605':.75};
export const money=n=>Math.round((n+Number.EPSILON)*100)/100;
const integer=(n,min,max,label)=>{if(!Number.isInteger(n)||n<min||n>max)throw Error(label+' must be an integer between '+min+' and '+max);return n};
export function validateInventory(rows){
 if(!Array.isArray(rows)||rows.length<1||rows.length>200)throw Error('Inventory must contain 1–200 rows');
 const skus=new Set();
 return rows.map(r=>{
  if(typeof r.sku!=='string'||!Object.hasOwn(base,r.sku)||skus.has(r.sku))throw Error('Unknown or duplicate SKU');
  skus.add(r.sku);
  return {...INVENTORY.find(x=>x.sku===r.sku),stock:integer(r.stock,0,100000,'Stock'),daily:integer(r.daily,1,1000,'Daily demand')};
 });
}
export function diagnose(rows,safety=3){
 integer(safety,0,14,'Safety days');
 return validateInventory(rows).map(r=>{
  const coverage=r.stock/r.daily;
  const status=coverage<3?'Critical':coverage<6+safety?'At risk':'Healthy';
  return {...r,coverage:Math.round(coverage*10)/10,status};
 }).sort((a,b)=>a.coverage-b.coverage);
}
export function rankSuppliers(sku){
 if(!Object.hasOwn(base,sku))throw Error('Unknown SKU');
 const quotes=SUPPLIERS.map(s=>({...s,price:money(base[sku]*s.multiplier)}));
 const min=Math.min(...quotes.map(q=>q.price)); const fastest=Math.min(...quotes.map(q=>q.lead));
 return quotes.map(q=>({...q,score:Math.round(100*(.40*min/q.price+.35*fastest/q.lead+.25*q.reliability))})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}
export function buildPlan(rows,{safety=3,horizon=14,budget=600}={}){
 integer(safety,0,14,'Safety days');integer(horizon,1,60,'Planning horizon');
 if(typeof budget!=='number'||!Number.isFinite(budget)||budget<0||budget>1000000)throw Error('Invalid budget');
 let remaining=money(budget); let lines=[];
 for(const r of diagnose(rows,safety)){
  const supplier=rankSuppliers(r.sku)[0];
  const threshold=(supplier.lead+safety)*r.daily;
  if(r.stock>=threshold)continue;
  const desired=Math.max(0,(horizon+supplier.lead+safety)*r.daily-r.stock);
  const qty=Math.min(desired,Math.floor((remaining+.000001)/supplier.price));
  const total=money(qty*supplier.price);
  remaining=money(remaining-total);
  lines.push({sku:r.sku,name:r.name,stock:r.stock,daily:r.daily,coverage:r.coverage,threshold,supplier:supplier.name,supplierId:supplier.id,lead:supplier.lead,score:supplier.score,unitPrice:supplier.price,desired,qty,total,unfunded:desired-qty});
 }
 return {lines,budget:money(budget),total:money(budget-remaining),remaining,safety,horizon,shortfalls:lines.filter(r=>r.unfunded>0).length};
}
export function createDraft(plan,approved){
 if(approved!==true)throw Error('Explicit human approval required');
 if(!plan||!Array.isArray(plan.lines)||!plan.lines.some(r=>r.qty>0))throw Error('No funded order lines');
 return {type:'SIMULATED_DRAFT_ONLY',id:'DEMO-'+Date.now().toString(36).toUpperCase(),createdAt:new Date().toISOString(),lines:plan.lines.filter(r=>r.qty>0).map(({sku,name,supplier,qty,unitPrice,total})=>({sku,name,supplier,qty,unitPrice,total})),total:plan.total,transmitted:false};
}
export function parseCSV(text){
 const lines=String(text).trim().split(/\r?\n/).filter(Boolean);
 if(lines.shift()?.trim().toLowerCase()!=='sku,stock,daily')throw Error('Use the exact CSV header: sku,stock,daily');
 return validateInventory(lines.map(line=>{const fields=line.split(',');if(fields.length!==3||!/^\d+$/.test(fields[1].trim())||!/^\d+$/.test(fields[2].trim()))throw Error('Use non-negative whole numbers; daily must be positive');return {sku:fields[0].trim(),stock:Number(fields[1]),daily:Number(fields[2])}}));
}
