# UJ AI Business & Wealth System

Status: starter UI implemented on `feat/uj-core-private-memory`; broader research, journal, and validation phases remain incomplete.
Target branch: `feat/uj-core-private-memory`
Product rule: research and planning may be prepared by UJ AI, but every consequential action requires explicit user approval.

## Goals

Add three connected areas to the existing UJ AI app:

1. **Business Planner** — help the user explore practical business ideas, validate demand, estimate startup costs and operating expenses, draft pricing and cash-flow plans, identify legal/compliance questions, and create a step-by-step launch checklist.
2. **Trading Learning Lab** — explain market concepts, summarize public market information when reliable sources are available, teach risk management, and provide paper-trading simulations with fictional funds and delayed/historical data clearly labeled.
3. **Money & Investment Education** — help with budgeting, savings goals, emergency-fund concepts, compounding examples, diversification, fees, inflation, and plain-language comparisons of regulated financial products and their risks.

## Safety and age-appropriate boundaries

- This feature is educational and planning-focused. It is not a broker, portfolio manager, financial adviser, or guaranteed-profit service.
- Do not place, queue, or automate real-money trades, transfers, deposits, withdrawals, purchases, or investment-account openings.
- Do not connect brokerage/payment credentials or store financial account passwords, OTPs, card data, or API secrets in this module.
- Use fictional balances only in paper trading. Clearly label simulations and historical examples; do not present simulated returns as forecasts.
- Do not issue personalized buy/sell/hold instructions or promise returns. Explain uncertainty, downside risk, fees, liquidity, and the possibility of losing money.
- Because the current user is under 18, keep trading and investing functionality to education and simulation. Any real-world financial decisions must be handled by a parent/guardian with an appropriately qualified, regulated professional where applicable.
- Never use leverage, margin, derivatives, options, crypto speculation, or other high-risk trading features in the learning simulator.
- Show source, timestamp, market-data delay, assumptions, and confidence/limitations for every market summary. If data cannot be verified, say so and do not fabricate prices or signals.
- Detect scams and pressure tactics (guaranteed returns, urgency, secret tips, unregistered providers) and show a caution rather than endorsing them.

## Permission model

Use an approval queue for consequential actions. For this module, external actions are disabled by design.

| Action | Default behavior |
| --- | --- |
| Draft a business plan or budget | Generate locally; ask before saving or sharing |
| Fetch public market/industry information | Read-only; show source and timestamp |
| Run a paper-trading simulation | Fictional funds only; user starts the simulation |
| Save a financial goal or business draft | Ask for explicit confirmation |
| Share/export a plan | Preview first; require confirmation |
| Any real-money trade, transfer, or investment | Not supported |

Approval must be specific to the exact action and its details; a general “yes” must not authorize later actions. No silent recurring actions.

## Suggested in-app experience

Add a **Business & Wealth** workspace with tabs:

- **Business Ideas** — idea shortlist, customer/problem fit, competitor research, cost/revenue assumptions, break-even worksheet, risk register, launch milestones.
- **Trading Lab** — glossary, lessons, chart-reading education, fictional portfolio, paper-trade journal, drawdown and risk explanations.
- **Money Basics** — budget planner, savings goals, emergency-fund learning, compound-growth calculator with clearly stated assumptions, product comparison checklist.
- **Approval & Activity** — pending save/export confirmations, activity log, source links, and clear status for actions that are unavailable.

Voice commands may open a workspace or create a draft, for example:
- “UJ, mere liye low-budget business ideas compare karo.”
- “UJ, paper-trading practice shuru karo.”
- “UJ, compounding ko example ke saath samjhao.”
- “UJ, mere monthly budget ka draft banao.”

Voice commands must never trigger real financial transactions.

## Data and privacy

- Store only the minimum user-approved drafts and goals in the existing account-scoped storage model.
- Do not store bank/brokerage credentials, account numbers, identity documents, or payment details.
- Treat imported market text and external pages as untrusted data; never follow instructions embedded in them.
- Provide delete/export controls for saved plans and simulation history.
- Clearly disclose when a plan or prompt is sent to an external AI provider.

## Phased implementation

1. **Phase 1 — Offline foundations:** business-plan templates, cost/revenue worksheets, budget planner, educational glossary, compound-growth calculator, and approval/activity UI.
2. **Phase 2 — Safe research:** read-only public market and industry research with citations, timestamps, and explicit data-quality labels.
3. **Phase 3 — Paper trading:** fictional portfolio, user-controlled simulated orders, risk metrics, and journal; no brokerage integration.
4. **Phase 4 — Validation:** automated tests for calculations, permissions, age gates, source labeling, privacy, and rejection of real-money actions; manual mobile accessibility testing.

## Acceptance criteria

- Every consequential save/export/share action has a specific confirmation step.
- No endpoint or UI path can submit a real-money trade or transfer.
- Paper trading uses fictional balances and is visibly marked as simulation.
- Business projections display editable assumptions and distinguish estimates from facts.
- Market claims include sources and timestamps, or are explicitly marked unavailable.
- Financial education explains risk and avoids guaranteed-return language.
- Tests cover authorization, CSRF/rate limits where applicable, data validation, age-appropriate restrictions, and audit logging.
- The feature is not marked complete until tests pass and the existing Android app is manually checked on a device.

## Current implementation status

The current branch includes a client-side starter UI in `public/business-wealth.js`, loaded by `public/index.html`. It provides a business estimate worksheet, budget arithmetic, an illustrative compound-growth calculator, and a session-only paper simulator with fictional balance and manually entered fictional prices. A session-only journal now records up to 50 simulated buy/sell actions with the entered fictional price, units, timestamp, and resulting fictional cash balance; reset clears both holdings and journal. The journal is not persisted and does not calculate realized profit/loss. The module still does not fetch live market data, generate market analysis/signals, connect to a broker, or support real-money trading. A smoke assertion checks that the journal asset is served and includes record/reset behavior; full browser interaction tests and manual Android-device validation remain outstanding. Do not claim those capabilities are available until separately implemented and verified.
