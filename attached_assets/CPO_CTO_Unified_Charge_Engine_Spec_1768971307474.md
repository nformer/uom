### Unified Charge Engine (UCE) — Product + Architecture Spec (Fitness-first, Public-sector-ready)

**Authors**: CPO + CTO (joint)  
**Status**: Draft v0.1  
**Grounding**: `Exec/CPO/CPO_Unified_Offering_Model_Product_Definition.md`, `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md`, `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`  
**Pinned constraints**: **SaaS-only**; **payments are integrations**; **multi-site day one**; **GL mapping hooks only** (Known).

---

### 1) Executive summary (joint CPO+CTO voice)

#### UCE thesis: why this is foundational (not “billing”)
- **Economic truth layer**: UCE is the platform’s single source of truth for **what value was exchanged**—even when nothing is collected (free), collection is deferred (invoice), or value is shared (subsidy/sponsor). (Known)
- **Audit-grade consistency**: Every sale-like event (class booking, no-show fee, comp, waiver-based discount, corporate subsidy) becomes a **canonical, explainable, reconcilable** set of charge facts. (Known/Likely)
- **Separation of concerns**: UCE defines **value + semantics**; payment processors define **fund movement**. This keeps integrations swappable and reporting stable. (Known)
- **Governance-ready by design**: Multi-site operators require **policy traceability, override controls, and reconciliation** to trust reports and survive audits. UCE makes this non-negotiable. (Known/Likely)
- **Cross-vertical portability**: Fitness starts with memberships + bookings + POS; parks & rec adds subsidies, waivers, eligibility, invoicing—UCE handles these as policy-driven value modifiers, not bespoke workflows. (Likely)

#### What UCE enables immediately in fitness MVP vs what it unlocks later

| Capability | Fitness MVP (now) | Parks & rec / public-sector later (unlock) |
|---|---|---|
| Canonical line-item truth | Membership dues, class/appointment/rental charges, retail, taxes/fees/discounts as explicit line items | Program enrollment fees, rental deposits, permit fees, fee waivers as line items |
| Policy explainability | “Why did we charge/credit this?” with a stored policy snapshot | Eligibility + income-based subsidy explanations; residency-based pricing traceability |
| Adjustments (no silent edits) | No-show fees, late-cancel fees, goodwill credits as adjustments | Post-event corrections, sponsor true-ups, grant reconciliations |
| Pay-now / pay-later / comp | Pay-now + pay-later/admin comp flows without breaking reporting | Invoice workflows, write-offs/forgiveness with audit trails |
| Multi-site governance | Central templates and controlled overrides with audit logs | Stronger approval workflows; delegated admin; evidence-grade audit exports |

#### Top 5 risks + mitigations
- **Risk 1 — UCE conflated with billing/ERP** (Product/Go-to-market): buyers assume UCE = full GL/ERP.  
  - **Mitigation**: explicit non-goals; “hooks not GL”; integrate/export posture; crisp vocabulary in sales + UX. (Likely)
- **Risk 2 — Pricing logic scattered** (Engineering): teams re-implement price/fee logic across checkout/booking/admin flows.  
  - **Mitigation**: one authoritative quote/commit API; store policy/pricing snapshot; forbid mutation—only adjustments. (Known/Likely)
- **Risk 3 — Operator overrides create financial drift** (Product/Finance): too many ways to “just make it work.”  
  - **Mitigation**: permissioned overrides + required reasons + audit events + optional approvals; adjustments not edits. (Likely)
- **Risk 4 — Public-sector complexity drags MVP** (Go-to-market): subsidies/invoicing explode scope.  
  - **Mitigation**: fitness-first MVP semantics; build primitives (subsidy line item, payer dimension, invoice hooks) without full program logic. (Known/Likely)
- **Risk 5 — Reconciliation trust gap** (Finance): totals don’t reconcile to settlements/refunds.  
  - **Mitigation**: reconciliation-first data model; idempotent exports; charge totals tie to payment/settlement records when applicable. (Likely)

#### Decisions needed now (max 10)
1) **Charge commit posture**: immutable committed charges; changes only via adjustments. (Recommended)  
2) **Canonical “charge vs order” relationship**: whether `Order` is the container that owns the committed `Charge`, or vice versa. (Likely; pick one for v1)  
3) **Tax approach**: integrate external tax quoting vs ship basic tax rules per site. (Assumption)  
4) **Currency**: single currency per tenant in v1 vs multi-currency. (Assumption; recommend single-currency v1)  
5) **$0 experiences**: represent as $0 charge vs “fully subsidized” with subsidy line items. (Decide; see scenarios)  
6) **Corporate/subsidy payer model**: payer as `Account` with eligibility + billing rules vs ad hoc split tenders. (Likely; recommend payer accounts)  
7) **Invoice scope**: is “invoice later” in v1 a status + export, or a full invoice lifecycle. (Assumption; recommend status + export v1)  
8) **Idempotency standard**: required idempotency keys on quote/commit/adjust flows. (Known; enforce)  
9) **Override approvals**: which actions require approval (refund > X, comp, manual adjustment) and by whom. (Likely)  
10) **Audit evidence grade**: pilot-grade append-only vs tamper-evident/WORM now. (Known from CTO posture; decide gate)

---

### 2) Product definition (CPO): “what the Unified Charge Engine is”

#### Jobs-to-be-done (8–12 total)
- **Operator (front desk / GM)**:  
  - **Sell/book anything** (membership, class, appointment, rental, retail) and always produce a receipt-like record—even if unpaid. (Known)  
  - **Explain a total** in plain language (“base fee, tax, discount, credit applied, no-show fee”) to reduce disputes. (Likely)
- **Finance ops**:  
  - **Reconcile** what we said was owed vs what was collected (payments/settlements) and what changed later (refunds/adjustments). (Known/Likely)  
  - **Export** a clean, idempotent transaction ledger to accounting/BI with stable dimensions (site, offering, category, revenue category). (Known)
- **Multi-site leadership (COO/CFO)**:  
  - **Standardize pricing + policies** centrally, allow controlled local exceptions, and prove governance via audit logs. (Known)  
  - **Trust cross-site reporting** even as offerings/prices change over time (as-sold snapshots). (Known/Likely)
- **Customer/member**:  
  - **See what I’m paying for** and why; understand credits, subsidies, and fees; receive consistent receipts. (Likely)
- **Implementation/admin**:  
  - **Migrate** and operate without “billing chaos”: changes are tracked, reversible, and exportable. (Likely)

#### Explicit non-goals (v1)
- **Not a full General Ledger (GL)**: we provide **mapping hooks and exports**, not an accounting system. (Known)  
- **Not an ERP**: no AP, purchasing, payroll, complex revenue recognition automation (only hooks). (Known/Likely)  
- **Not a marketing/discount playground**: no advanced promo stacking DSL in v1. (Likely)  
- **Not a payment processor**: we integrate processors/hardware; we do not become merchant of record by default. (Known)  
- **Not a “mutable receipt”**: operators cannot silently edit committed value; corrections occur via adjustments/refunds. (Known/Likely)

#### Core product principles (5–8)
- **Line-item truth**: every component of value is a line item with dimensions and provenance. (Known)  
- **Deterministic quotes, immutable commits**: quote is preview; commit records canonical truth; later changes are adjustments. (Known/Likely)  
- **Idempotent and reversible**: repeat calls don’t double-create; reversals reference originals. (Likely)  
- **Policy traceability**: every charge references a policy snapshot explaining “why.” (Known)  
- **Separation from payments**: payments reference charges; charges do not depend on payment success to exist. (Known)  
- **Least surprise**: consistent behavior across channels (web/POS/admin) and across sites. (Known/Likely)  
- **Governed overrides**: overrides are permissioned, reason-coded, and audited (and optionally approved). (Likely)

#### Charge lifecycle (product lens)
- **Quote/preview**: show operator/customer a full line-item breakdown + “effective policy” summary; show whether pay-now vs pay-later is allowed.  
- **Commit**: produce an immutable “receipt of value” object; show policy snapshot ID, offering version, site, and the actor/channel.  
- **Collect/settle (optional)**: show payment attempts and outcomes, but keep totals tied to the committed charge.  
- **Adjust/refund**: guided flows that create explicit adjustments/refunds referencing original lines; require reasons; show the net effect.  
- **Reconcile/export**: daily closeout and export jobs reconcile charge totals to settlements/refunds and emit stable facts/dimensions.

---

### 3) Canonical charge vocabulary + taxonomy (shared)

#### Definitions (1–3 lines each)
- **Price**: a catalog-defined amount (and rules) for an offering context; it is *potential* value until committed. (Known/Likely)
- **Charge**: the committed, canonical record of **economic value exchange** (including $0, subsidy, deferred). It is the authoritative “what happened.” (Known)
- **Payment**: a record of **fund movement intent/outcome** via an external processor or tender; it never redefines what value was exchanged. (Known)
- **Invoice**: a request for payment tied to one or more charges, typically for pay-later; may be purely a status/export in v1. (Assumption)
- **Refund**: a reversal of funds (partial or full) referencing original charge lines; may be processor-executed or internal-only credit. (Likely)
- **Adjustment**: a post-commit change to value semantics (fees assessed later, waivers granted, goodwill credits) recorded as new delta lines referencing originals. (Known/Likely)
- **Charge Line Item**: the atomic, canonical unit of value with type, amount, dimensions, and provenance; immutable once committed. (Known)
- **Entitlement / Credit / Subsidy**: value modifiers applied at charge time (or via adjustment) that reduce what the customer owes; they are **not payments**. (Known/Likely)
- **Funding Source**: the party responsible for value (customer, employer, sponsor, municipality, grant). (Assumption; required for parks & rec readiness)
- **Liability vs recognized revenue hooks**: metadata on line items enabling downstream accounting treatment (e.g., gift card liability); UCE does not post a GL in v1. (Known)

#### Relationship sketch (conceptual)
- **Price rules** produce a **Quote** → Quote becomes a committed **Charge** (with line items) → **Payments/Invoices/Settlements** reference the charge → later **Refunds/Adjustments** reference original charge line items.

#### Charge line-item taxonomy (canonical)

| Line item type | Triggering event | Required dimensions | Reversibility method | Fitness MVP? | Parks & rec nuance |
|---|---|---|---|---|---|
| Base fee | Purchase/booking commit | tenant, site, offering_version, customer, channel | Adjustment (or void before commit) | Must | Program enrollment base fee identical |
| Drop-in | Booking commit without membership | + session_instance (if applicable) | Adjustment | Should | Residency discounts may apply |
| Membership dues | Recurring cycle commit | + billing_period, membership_id | Adjustment | Must | Passes and household memberships later (Assumption) |
| Proration | Membership change mid-cycle | + effective_date, proration_policy | Adjustment | Should | Similar for passes/program changes |
| Cancellation fee | Cancellation policy outcome | + booking_id, policy_snapshot | Adjustment | Should | Often subject to waiver/appeal |
| No-show fee | Attendance marked no-show | + attendance_status, policy_snapshot | Adjustment | Must | Same; may interact with subsidy rules |
| Rental fee | Reservation commit | + resource_id, time_range | Adjustment | Must | Deposits/damage fees more common |
| Program registration | Enrollment commit | + program_id/series_id | Later | Must later | Core parks & rec; eligibility/waivers deepen |
| Retail goods | POS/web checkout commit | + sku_id | Must | Taxes and returns policies vary |
| Tax | Tax quoting at commit | + tax_category, jurisdiction | Must | May have exemptions |
| Discount | Promo/member pricing | + promo_id (if any), policy_snapshot | Must | Residency/age discounts common |
| Subsidy | Eligibility/sponsor policy | + funding_source_id, eligibility_basis | Later | Should later | Core; split payer required |
| Credit burn | Credit/pack redemption | + credit_account_id, redemption_rule | Must | Liability + expiration reporting important |
| Deposit | Booking/rental deposit | + deposit_policy | Later | Later | Common for rentals/permits |
| Late fee | Invoice overdue | + invoice_id, terms | Later | Later | Common in invoice flows |
| Write-off/forgiveness | Finance action | + approval/audit refs | Later | Later | Required for public sector |

---

### 4) Minimum canonical data model (CTO): entities + invariants

#### Core entities (minimum)
- **Charge**: committed economic truth record.  
- **ChargeLineItem**: immutable line items under a charge.  
- **ChargePolicySnapshot**: immutable snapshot of effective policies + rule hashes that justified the charge.  
- **ChargeRevision / ChargeVersion**: immutable chain of post-commit changes represented via adjustments (implementation may model as revisions or a separate adjustment ledger).  
- **Order/Cart** (if used): convenience container for checkout; not the source of truth for value.  
- **Invoice** (if in scope): pay-later container; can be minimal v1. (Assumption)  
- **PaymentAttempt / PaymentIntent**: integration objects referencing charges.  
- **Settlement**: integration object representing processor settlement batches.  
- **Refund**: links to original charge line items + payment attempts when applicable.  
- **Adjustment**: delta value facts referencing original charge lines and policy snapshot/actor.  
- **LedgerEntry (ledger-like facts)**: append-only facts for reporting/reconciliation (can be materialized view/tables).  
- **TaxQuote / TaxLine**: stored at commit for determinism if tax integrated. (Assumption)  
- **AuditEvent**: append-only audit log entries for sensitive actions and rule changes.  
- **ReportingDimension**: stable dimension keys (site, offering, category, revenue category, channel, payer, etc.).

#### Invariants (audit-grade truth)
- **Immutable commit**: every committed `Charge` has immutable line items + dimensions + policy snapshot reference. (Known/Likely)
- **No silent mutation**: after commit, any change must be an **Adjustment** (and/or Refund) referencing original lines; no overwrites. (Known)
- **Traceable reversals**: refunds/credits/adjustments reference original line items; reporting can reconstruct net from facts. (Likely)
- **Payments never redefine value**: payments/settlements reference charges; charge totals do not come from processor events. (Known)
- **Idempotency everywhere**: quote/commit/adjust/collect all accept idempotency keys per channel to prevent duplicates. (Known/Likely)

---

### 5) Charge computation model (CTO): “how value is determined”

#### Inputs to computation
- **Offering + OfferingVersion** (as-sold) and price list context (Known)  
- **Schedule/session context**: start/end, timezone, capacity state (Likely)  
- **Quantity** (seats, hours, items) (Known)  
- **Eligibility**: membership status, prerequisites, residency/income (parks later) (Known/Likely)  
- **Entitlements/credits**: pack balances, membership benefits, makeups (Known)  
- **Promotions/discounts** (basic v1) (Likely)  
- **Subsidy rules** (parks later; minimal hooks v1) (Known/Likely)  
- **Taxes/fees**: tax category + jurisdiction; rounding/currency rules (Assumption for tax integration)  
- **Channel + actor**: web/POS/admin; permissions and allowed overrides (Known/Likely)

#### Rule evaluation order (explicit precedence)
1) **Validate context** (offering version, site, currency, channel permissions)  
2) **Base price** (from price list)  
3) **Eligibility gating** (allowed/blocked; may produce $0 with reason, or block)  
4) **Entitlements/credits application** (consume credits per deterministic rule)  
5) **Discounts/promos** (basic stacking rules; explicit precedence)  
6) **Subsidy allocation** (if eligible; allocate payer portions)  
7) **Fees** (late cancel/no-show, processing fees if applicable)  
8) **Tax computation** (based on post-discount/subsidy taxable base, per jurisdiction rules)  
9) **Rounding** (currency rules; deterministic)  
10) **Policy snapshot capture** (rule IDs/hashes + effective policy source)  

#### Determinism
- **Same inputs → same outputs** via: immutable offering version, stored rule hashes/versions, stored tax quote (if integrated), and consistent rounding rules. (Likely)
- When rules change, **existing committed charges do not change**; new quotes reference the new versions. (Known/Likely)

#### Versioning strategy
- **Pricing/policy changes** create new rule versions; quote uses latest effective rules; commit stores **snapshot**. (Likely)
- **Existing charges** are stable; corrections are adjustments (not retroactive rule mutation). (Known)

#### Guardrails (prevent scattered pricing logic)
- Single entry point: `QuoteCharge` and `CommitCharge` APIs/services used by web/POS/admin, bookings, membership billing. (Known/Likely)
- Disable ad hoc edits: manual price changes must produce an audited adjustment with reason and permission. (Likely)

---

### 6) Public-sector and enterprise scenarios (prove the construct)

> Each scenario lists: entities created, required dimensions, and audit trail expectations. Names are illustrative.

#### 1) Fitness: class booking, pays now
- **Entities**: Quote → `Charge(committed)` + `ChargeLineItem(base fee, tax)`; `PaymentIntent`/`PaymentAttempt`; optional `Settlement` later.  
- **Dimensions**: tenant, site, offering_version, session_instance, customer, channel=web/POS, tax_category, revenue_category.  
- **Audit**: who committed, which policy snapshot, payment provider refs.

#### 2) Fitness: membership dues with mid-cycle proration (Assumption: membership billing in scope)
- **Entities**: `Charge` for recurring dues; `Adjustment` for proration delta (or separate charge if policy prefers); payment intent.  
- **Dimensions**: membership_id, billing_period, effective_date, site, channel=system.  
- **Audit**: proration policy snapshot; reason code (plan change, freeze/unfreeze).

#### 3) Fitness: no-show fee assessed after the fact (adjustment)
- **Entities**: `Booking` attendance updated → policy evaluator emits `Adjustment` referencing original booking charge (or creates a new `Charge` linked to booking if booking was unpaid). (Assumption: choose one; recommended: adjustment against an existing charge record per booking.)  
- **Dimensions**: booking_id, attendance_status=no_show, policy_snapshot, staff actor (or system).  
- **Audit**: who marked no-show, who approved fee (if required), why it applied.

#### 4) Parks & rec: program registration with income-based subsidy (split payer)
- **Entities**: `Charge` with line items: base fee, subsidy line item(s) with funding_source, customer portion, tax (if taxable). Optional `Invoice` to sponsor. (Assumption)  
- **Dimensions**: program_id/series_id, eligibility_basis, funding_source_id, payer_account_id(s).  
- **Audit**: eligibility inputs, subsidy rule snapshot, approvals (if required).

#### 5) Parks & rec: “free” program (be explicit)
- **Recommendation**: record **$0 base fee charge** when the program is truly free for everyone; record **non-zero base fee + subsidy line item(s)** when the program has an economic value but is covered by public funds. (Likely)  
- **Entities**:  
  - Free-for-all: `Charge(total=0)` with base fee line item = 0 and policy snapshot reason “free program.”  
  - Subsidized: `Charge(total_customer_due=0)` with base fee > 0 and subsidy line item offsets it.  
- **Audit**: preserves intent and reporting (free vs subsidized) without relying on payment data.

#### 6) Parks & rec/public: invoice later with reconciliation and write-off (Assumption)
- **Entities**: `Charge` committed → `Invoice` created (status=open) → exports; later `Payment`/`Settlement` references invoice/charge; `Adjustment(write-off)` or `Forgiveness` recorded with approval.  
- **Dimensions**: payer_account_id, terms, due_date, writeoff_reason, approval chain.  
- **Audit**: invoice issuance, dunning actions (if any), write-off approval evidence.

---

### 7) Reporting and reconciliation model (shared, CTO-led)

#### Canonical facts + dimensions model
- **Facts (immutable)**:
  - `charge_committed`, `adjustment_applied`, `refund_issued`, `payment_attempted`, `payment_succeeded`, `settlement_posted` (Likely)
- **Dimensions (always present)**:
  - tenant, site, channel, offering_id/offering_version, category, revenue_category, tax_category, currency, actor_type (staff/system), customer_id (PII-safe ID) (Known/Likely)
- **Optional dimensions**:
  - staff_id, resource_id, session_instance/program_id, funding_source/payer_account_id, promo_id, membership_id, credit_account_id (Likely)

#### Reconciliation principles
- **Charge totals reconcile to payments/settlements** when applicable (pay-now), and remain valid when not applicable (pay-later/free). (Known/Likely)
- **Adjustments reconcile to original line items** (delta-based, traceable). (Known/Likely)
- **Export integrity**:
  - exports are idempotent (export_run_id + stable primary keys),
  - corrections are additive (new adjustment/refund facts), not destructive rewrites. (Likely)

#### Audit-grade requirements
- **Who changed what, when, why** for:
  - pricing rules/policy packs
  - comps/overrides
  - refunds and adjustments
  - subsidy eligibility decisions (parks later)
  - export generation and downloads (Known/Likely)

---

### 8) API surface + eventing (CTO)

#### Quote/preview APIs vs commit APIs (and why)
- **Quote**: returns deterministic priced line items + policy explanation **without persistence** (or with ephemeral quote token). Used for UX and validation. (Likely)
- **Commit**: writes the immutable `Charge` and `ChargeLineItem`s plus policy snapshot; returns canonical IDs. (Known/Likely)
- Separation prevents “draft truth” from becoming ambiguous and supports clean idempotency semantics.

#### Charge commit endpoint semantics
- Must support: **Idempotency-Key**, concurrency-safe behavior, and explicit actor/channel context. (Known/Likely)
- Recommended:
  - `POST /v1/charges/quote`
  - `POST /v1/charges/commit`
  - `POST /v1/charges/{id}/adjustments`
  - `POST /v1/charges/{id}/refunds` (if refund API is in scope)

#### Payment integration touchpoints (clear boundaries)
- `create_intent` / `confirm` / `capture` / `settle` / `refund` are **integration-layer** actions that reference charge IDs and do not compute value. (Known)

#### Events/webhooks and consumers (Assumption)
- **Events**: `charge.committed`, `charge.adjusted`, `refund.issued`, `payment.succeeded/failed`, `invoice.issued/paid`.  
- **Consumers**: reporting pipeline, notifications/receipts, access control orchestration (for entitlement gating), CRM, BI exports.

---

### 9) Operator UX implications (CPO)

- **View a charge as a receipt of value (even if unpaid)**:
  - show committed line items, totals, payer allocations, and payment status separately. (Known/Likely)
- **Explainability (“why did we charge this?”)**:
  - show policy snapshot summary (effective policy source + key rules applied) and a human-readable explanation. (Known/Likely)
- **Controlled overrides**:
  - role-gated actions; mandatory reason codes; optional approval; audit log always visible. (Known/Likely)
- **Refunds and adjustments (safe flows)**:
  - guided selection of original line item(s), partial refund support, “net after adjustments” clarity, prevention of exceeding original value. (Likely)
- **Multi-site governance**:
  - templates for pricing/policy; rollout controls; reporting by site and consolidated; delegated admin with boundaries. (Known/Likely)

---

### 10) MVP scope (fitness-first) + decision gates (30/60/90)

#### MVP capabilities (8–12) grouped into epics (acceptance criteria)

**Epic 1 — Canonical charge model (UCE core)**
- **Capability 1: Quote + Commit APIs produce canonical line items**
  - **Done**: quote returns deterministic line items; commit persists immutable charge + policy snapshot; all channels use the same service.  
- **Capability 2: Adjustments (no silent edits)**
  - **Done**: no-show/late-cancel fees and goodwill credits are recorded as adjustments referencing originals with reason + actor + audit.

**Epic 2 — Payments as integrations (fit-for-MVP)**
- **Capability 3: Pay-now + pay-later/admin comp**
  - **Done**: charges exist independent of payment; payment records reference charges; comp produces an explicit zero-due state with audit reasons.  
- **Capability 4: Refund linkage**
  - **Done**: refunds reference original charge line items; partial refunds supported; reconciliation fields present.

**Epic 3 — Credits/packs and memberships**
- **Capability 5: Credit burn as line items**
  - **Done**: redemption produces explicit credit burn line items linked to a credit account; remaining balance is visible.  
- **Capability 6: Membership dues charges**
  - **Done**: recurring dues create charges with period dimensions; proration supported or explicitly deferred with hooks. (Assumption on depth)

**Epic 4 — Reporting + exports**
- **Capability 7: Facts + dimensions exports (idempotent)**
  - **Done**: exports include charges, adjustments, payments, refunds with stable keys and reconciliation totals by site/day.  
- **Capability 8: Reconciliation views**
  - **Done**: finance ops can reconcile charge totals to payments/settlements and identify deltas due to refunds/adjustments.

**Epic 5 — Governance + audit**
- **Capability 9: Audit events for sensitive actions**
  - **Done**: charge commits, adjustments, refunds, overrides, policy changes emit append-only audit events.  
- **Capability 10: Override permissioning + reason codes**
  - **Done**: role-based override capability; reason required; visible in charge history.

#### 30/60/90 plan with hard gates (fitness-first)
- **30 days**: canonical data model + quote/commit + idempotency + audit events; basic reporting dimensions; single-currency.  
  - **Gate**: deterministic quote → commit invariants proven in tests; no mutation paths exist.
- **60 days**: adjustments (no-show/late cancel) + credits/packs line items + pay-now/pay-later/comp; export v1 with reconciliation totals.  
  - **Gate**: reconciliation passes for daily closeout in pilot data; refund/adjustment traceability works end-to-end.
- **90 days**: membership recurring dues charges + proration (if in scope), stronger operator UX for explainability, and hardened audit exports.  
  - **Gate**: “finance trust” bar met: operators can explain any total; exports are idempotent; audits are reviewable.

#### Explicit deferrals (preserve foundations, avoid over-generalizing v1)
- Full invoice lifecycle + dunning; treat invoice as status/export v1. (Assumption)  
- Deep public-sector eligibility (income verification, residency proofs) beyond the subsidy line item + snapshot hooks. (Assumption)  
- Multi-currency and complex tax exemptions. (Assumption)  
- Full GL posting and automated revenue recognition. (Known out of scope)

---

### 11) Open questions (only what materially changes scope) — max 8
1) Do we require **invoice later** in MVP as a first-class workflow, or is “charge committed + exported AR” sufficient? (Assumption)  
2) For **$0 experiences**, do we standardize on “$0 charge” vs “non-zero + subsidy offset” as the reporting truth in fitness MVP? (Decide)  
3) What is the **minimum subsidy model** needed for near-term deals: sponsor pays fixed %, fixed amount, or eligibility-tiered? (Assumption)  
4) Do we need **tax integration** in MVP, or can we ship tax category + hooks first? (Assumption)  
5) Are **manual price overrides** allowed in MVP, or only via explicit adjustment flows (recommended)? (Decide)  
6) What **approval thresholds** (refunds/comp/adjustment) are required for early chain pilots? (Likely)  
7) Should the system support **split payer** (customer + corporate) at checkout in MVP, or defer to invoice flows? (Assumption)  
8) Do we need **tamper-evident / WORM** audit exports for pilots, or is append-only DB + export sufficient until GA? (Known decision gate)


