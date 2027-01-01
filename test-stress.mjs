import assert from 'node:assert/strict';
import {INVENTORY} from './core.mjs';
import {stressTest} from './stress.mjs';
const base=stressTest(INVENTORY);
const shock=stressTest(INVENTORY,{demandIncrease:30,leadDelay:4});
const zero=stressTest(INVENTORY,{budget:0});
const late=stressTest(INVENTORY,{leadDelay:30});
assert(base.plan.total<=600);
assert(base.unmet<=base.withoutOrder);
assert(shock.unmet>=base.unmet);
assert(shock.serviceRate<=base.serviceRate);
assert(zero.unmet===zero.withoutOrder);
assert(zero.plan.total===0);
assert(late.unmet===late.withoutOrder);
assert(base.metrics.every(r=>r.endingStock>=0 && r.avoided>=0));
assert.throws(()=>stressTest(INVENTORY,{demandIncrease:-1}));
assert.throws(()=>stressTest(INVENTORY,{leadDelay:1.5}));
for(let demandIncrease=0;demandIncrease<=100;demandIncrease+=10){
 for(let leadDelay=0;leadDelay<=20;leadDelay+=2){
  let r=stressTest(INVENTORY,{budget:300,demandIncrease,leadDelay});
  assert(r.plan.total<=300 && r.unmet>=0 && r.unmet<=r.withoutOrder);
  assert(r.serviceRate>=0 && r.serviceRate<=100 && r.avoided===r.withoutOrder-r.unmet);
 }
}
console.log('PASS: 10 assertions and 121 scenario invariant checks');
console.log(JSON.stringify([base,shock,zero].map(({unmet,withoutOrder,avoided,serviceRate,stockoutSKUs,plan})=>({unmet,withoutOrder,avoided,serviceRate,stockoutSKUs,spend:plan.total})),null,2));
