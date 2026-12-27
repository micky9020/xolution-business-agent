// Website operations are registered with the unchanged open-source agentic runtime.
import {readInventory,compareSupplier,calculatePlan,stageDraft} from "./app.mjs";

export function registerActions(actions){
 actions.register({
  name:"read_inventory", effect:"read",
  description:"Reads the visitor's on-page fictional inventory, coverage, planning constraints, current plan and version. Read this before reporting inventory facts.",
  inputSchema:{type:"object",properties:{},additionalProperties:false},
  execute:()=>readInventory()
 });
 actions.register({
  name:"rank_suppliers", effect:"read",
  description:"Compare public fictional quotes for a known SKU; score weights are price 40%, lead time 35%, reliability 25%.",
  inputSchema:{type:"object",properties:{sku:{type:"string",enum:["BX-101","LB-204","TP-303","GL-410","FL-512","CT-605"]}},required:["sku"],additionalProperties:false},
  execute:({sku})=>compareSupplier(sku)
 });
 actions.register({
  name:"build_reorder_plan", effect:"write",
  description:"Calculate and display a simulated reorder plan using current page constraints. Returns exact quantity, supplier, price, total, unfunded amount and version. Does not create a purchase draft.",
  inputSchema:{type:"object",properties:{},additionalProperties:false},
  execute:()=>calculatePlan()
 });
 actions.register({
  name:"stage_purchase_draft", effect:"irreversible",
  description:"After the visitor explicitly requests a simulated draft, first call build_reorder_plan in the current turn, then pass its version and plan.total to this action. The browser requests confirmation. Nothing is sent to a supplier or charged.",
  inputSchema:{type:"object",properties:{expectedVersion:{type:"integer",minimum:0,description:"Version from the latest plan."},expectedTotal:{type:"number",minimum:0,description:"Exact proposed USD total from plan.total."}},required:["expectedVersion","expectedTotal"],additionalProperties:false},
  execute:args=>stageDraft(args)
 });
}
