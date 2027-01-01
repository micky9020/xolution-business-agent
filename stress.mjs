/**
 * Xolution Business Agent: Beyond Tomorrow scenario laboratory.
 * MIT; extension of APPXOLUTION's Dec 2026 prototype.
 * No network, transactions, personal data, or external model calls.
 */
import {validateInventory, buildPlan, money} from './core.mjs';

export function stressTest(rows,{budget=600,horizon=14,safety=3,demandIncrease=0,leadDelay=0}={}){
 if(!Number.isFinite(demandIncrease)||demandIncrease<0||demandIncrease>100)throw Error('Demand increase must be 0–100%');
 if(!Number.isInteger(leadDelay)||leadDelay<0||leadDelay>30)throw Error('Supplier delay must be 0–30 days');
 const inventory=validateInventory(rows);
 const plan=buildPlan(inventory,{budget,horizon,safety});
 const metrics=inventory.map(row=>{
  const line=plan.lines.find(x=>x.sku===row.sku);
  const qty=line?.qty??0,due=line&&qty>0?line.lead+leadDelay:null;
  const daily=Math.ceil(row.daily*(1+demandIncrease/100));
  let stock=row.stock, short=0, stockoutDays=0, peak=stock;
  for(let day=1;day<=horizon;day++){
   if(due===day)stock+=qty;
   peak=Math.max(peak,stock);
   const fulfilled=Math.min(stock,daily);
   stock-=fulfilled;
   short+=daily-fulfilled;
   if(fulfilled<daily)stockoutDays++;
  }
  const noOrderShort=Math.max(0,horizon*daily-row.stock);
  return {sku:row.sku,name:row.name,daily,qty,due,short,stockoutDays,endingStock:stock,peak,withoutOrder:noOrderShort,avoided:noOrderShort-short};
 });
 const sum=(k)=>metrics.reduce((n,r)=>n+r[k],0);
 const demand=sum('daily')*horizon;
 return {plan,metrics,horizon,demandIncrease,leadDelay,demand,unmet:sum('short'),withoutOrder:sum('withoutOrder'),
  avoided:sum('avoided'),serviceRate:money(100*(demand-sum('short'))/demand),
  stockoutSKUs:metrics.filter(r=>r.short>0).length};
}
