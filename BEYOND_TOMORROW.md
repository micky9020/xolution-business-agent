# Beyond Tomorrow Chapter 02 — Xolution Business Agent: Inventory Risk Lab

APPXOLUTION, Miguel Ángel Chávez Pimentel (solo participant), Peru. Proposed track: Future of Work.

## Prior work and new development
The original Xolution Business Agent was developed December 2026 for Open Agentic Web Challenge, MIT, and is openly available: [source and original demonstration](https://github.com/micky9020/xolution-business-agent). It uses a rule-based inventory/replenishment workflow, an optional upstream agentic browser runtime, and simulated human-approved purchase drafts. The prior work remains disclosed.

New for Beyond Tomorrow (January 1, 2027): the scenario laboratory (`stress.mjs`, `stress-lab.html`, `test-stress.mjs`) evaluates how an existing replenishment plan behaves under changes in demand and supplier delay. It computes unmet units, per-SKU stockout days, ending inventory, unit service rate and shortages avoided relative to no order. It also provides local CSV export. It uses no paid API, network call or real procurement transaction.

## Reproduce
Serve the repository as static HTTP(S), then open `stress-lab.html`. The original `core.mjs` is reused without modification. Test locally: `node test-stress.mjs` (Node 18+). Six fictional SKUs; horizon 14 days; safety 3 days; budget USD 600. Delivery arrives at beginning of indicated due day, and unmet demand is lost (not backordered). All results are simulations, not measured client benefits.

| Scenario | Simulated spend | Unit service rate | Unmet units with plan | Without order | Avoided |
|---|---:|---:|---:|---:|---:|
| Baseline | 597.86 | 69.69% | 314 | 523 | 209 |
| Demand +30%, supplier delay +4 days | 597.86 | 56.86% | 604 | 825 | 221 |
| No budget | 0.00 | 49.52% | 523 | 523 | 0 |

Ten direct assertions and 121 scenario invariant checks passed using the actual original core downloaded from the public repository. These are local code tests, not a production validation or claim of observed savings.

## Limits and next development
Uses deterministic daily demand, one replenishment per SKU and fixed fictional quotes. No taxes, transport, backorders, probabilistic demand, supplier minimums, existing purchase orders or actual market prices. Next: controlled pilot with anonymized business data after consent and further validation; no procurement write access.
