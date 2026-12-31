# Xolution Business Agent

Browser-based inventory and procurement workflow from APPXOLUTION, for the Open Agentic Web Challenge. All supplier names, stock values, quotes, and budgets are fictional. Nothing is ordered, paid, transmitted to a supplier, or invoiced.

## How to use
- Edit the six sample stock records or import the sample CSV format.
- Set the USD budget, planning horizon and safety buffer.
- Analyze and plan, then review the simulated draft. You can cancel or confirm. An approved draft remains local.
- Ask the guided local assistant for inventory risk, supplier comparison, or a plan. It is rule-based and free.
- The connected assistant uses the official Open Agentic Web browser runtime, copied unchanged at build time, and a visitor-selected LLM provider. No publisher key is included. Actual model providers may charge; use a free model if available. Only use fictional data. External calls are opt-in.

## Build & validation
The CI workflow checks out the official Apache-2.0 reference repository, copies its reference runtime and assistant CSS, builds the public network, runs the official build check, and performs the official scripted local browser checker before deploying the static result. The workflow records the upstream revision into the deployed site. Runtime retains its own license. No private inventory or writes are shared across origins. The project source is MIT.

The official agent-network JSON, bridge and discovery files are generated artifacts, not hand-authored. The project is not intended to claim conformance until the official check actually succeeds.
Source: https://github.com/cognizant-ai-labs/agentic-web

## Business logic
Coverage = stock / average daily usage. Reorder threshold = demand × (supplier lead time + safety days). Replenishment targets the planning horizon plus lead time and buffer. Simulated supplier score uses price (40%), lead speed (35%), and reliability (25%). Allocation gives priority to the lowest stock coverage and never exceeds the budget. Unfunded units are shown. This is a heuristic, not global optimization; it excludes taxes, transport, supplier minimums, volatility, existing purchase orders, and actual market prices.


## Verified deployment evidence

Public demo: https://micky9020.github.io/xolution-business-agent/

On December 27, 2026, GitHub Actions run #2 completed successfully on commit 23a9616: build, deployment and `verify_public`. Evidence: https://github.com/micky9020/xolution-business-agent/actions/runs/52182511959 . This records that workflow result, not a claim of certification or successful execution against every model provider.

Published video walkthrough: https://youtu.be/ynBQHIA5g0A (December 27, 2026). All procurement remains simulated.
