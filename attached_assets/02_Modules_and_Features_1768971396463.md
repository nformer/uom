## Required structure for `02_Modules_and_Features.md`

### 1) Epic summary (PM voice)
- **What the epic delivers**
  - **Baseline memberships + packages/credit packs** modeled as Offerings with OfferingVersion pinning at sale/usage. **(Likely)**
  - **Fast POS/front desk operations** for selling offerings, discounts, and issuing receipts across locations. **(Known/Likely)**
  - **Day-use locker rental sessions** (member + guest) with concurrency-safe allocation and UCE-backed commit/adjust flows. **(Assumption; locker scope is stated in Epic B docs but details are assumptions)**
  - **Privilege-safe exceptions** (refunds/fee waivers/pay-later/comp) with permissions + audit events. **(Likely)**
- **Why it matters**
  - This is table-stakes for procurement, but we win by making every exception (refund/override/locker disputes) auditable and reconcilable—critical for $20K+ ACV chains. **(Known/Likely)**
- **Primary surfaces**
  - POS/Front Desk
  - Admin Console
  - Member Portal/App (limited: receipts, account views; sales mostly via POS/Admin in MVP)
  - Integrations/Backoffice Jobs (payments integrations, exports/reconciliation)
- **Primary primitives referenced**
  - `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`

### 2) Module map (table)
| Module name | Purpose (JTBD) | Primary persona(s) | Surface(s) | Key dependencies | MVP priority |
|---|---|---|---|---|---|
| POS checkout & cart | Sell offerings quickly with consistent totals and receipts | Front Desk | POS/Front Desk | UOM, UCE | Must |
| Payments/tenders integration surface | Execute pay-now and record payment refs (payments as integrations) | Front Desk, Finance Admin | POS/Front Desk, Backoffice Jobs | UCE, payment processor/hardware | Must |
| Pay-later & admin comp | Support real-world exceptions without breaking reporting | Front Desk, Location Manager | POS/Front Desk, Admin Console | UCE, User Model | Must |
| Refunds & adjustments | Correct post-commit via refunds/adjustments (no silent edits) | Front Desk, Finance Admin | POS/Front Desk, Admin Console | UCE | Must |
| Membership sales & lifecycle hooks | Sell memberships (as Offerings) and expose status basics | Front Desk, Member | POS/Front Desk, Admin Console, Member Portal/App | UOM, UCE, payments integration | Must |
| Packages/credit packs | Sell prepaid value and redeem consistently | Front Desk, Member | POS/Front Desk, Admin Console, Member Portal/App | UOM, UCE | Must |
| Receipt & transaction detail | Provide evidence-grade receipt views tied to committed charges | Member, Finance Admin | Member Portal/App, POS/Front Desk, Admin Console | UCE | Must |
| Day-use locker sessions | Assign/extend/end lockers with concurrency safety and auditable money outcomes | Front Desk, Location Manager | POS/Front Desk, Admin Console | UOM, UCE | Must |
| Closeout & reconciliation views | Reconcile daily activity by site/entity (charge truth vs payments) | Finance Admin | Admin Console, Backoffice Jobs | UCE, Org Hierarchy | Should |

### 3) Module breakdown (repeat per module)

#### 3.1) Module: POS checkout & cart
- **Problem / JTBD**
  - Front desk needs fast checkout that still produces consistent, auditable “economic truth” across locations. **(Known/Likely)**
- **In scope (features)**
  - Sell Offerings across locations (discover + add to cart). **(Known/Likely)**
  - Support discounts in checkout with explainable line items. **(Known/Likely)**
  - Generate quote preview with deterministic line items. **(Likely; via UCE Quote)**
  - Commit creates immutable charge record and receipt. **(Likely; via UCE Commit)**
  - Multi-site context banner (“You are selling at Location X / Entity Y”). **(Likely)**
  - Assisted sale to guest (no prior account) with minimal identity capture. **(Assumption)**
- **Out of scope**: Full retail inventory and purchase ordering. **(Assumption; Epic B out-of-scope note)**
- **Primary screens / flows**
  - POS: Quick sale → item search → cart → quote → pay/comp/pay-later → receipt
  - POS: Customer lookup / create guest
  - POS: Apply discount (permission-gated if needed)
- **Permissions**
  - **Tenant roles**:
    - Front Desk: create orders/charges in assigned location scope. **(Likely)**
    - Location Manager: override discounts/refunds within thresholds. **(Likely)**
    - Finance Admin: configure discount policies (if applicable) and audit. **(Assumption)**
  - **System/Platform Admin**: Not required for POS operations. **(Known/Likely)**
- **Audit events (minimum)**
  - `charge.quoted` (optional) / `charge.committed` (required) **(Likely)**
  - `order.discount_applied` (actor, discount id/reason) **(Assumption)**
- **Acceptance criteria**
  - Checkout uses one canonical quote/commit path (no duplicated pricing logic). **(Known/Likely)**
  - Every committed sale references OfferingVersion(s) and includes category/tax/revenue dims. **(Known/Likely)**
  - Idempotency keys prevent duplicate commits on retry. **(Likely)**
  - Channel dimension is recorded as POS. **(Likely)**
  - Staff can view “effective pricing/policy source” identifiers on the receipt view. **(Likely)**
- **Reporting/exports**
  - Sales facts by site/entity/channel/offering/version/category/revenue/tax. **(Known/Likely)**
- **Dependencies / integration touchpoints**
  - Build: POS UI and UCE quote/commit integration. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.2) Module: Payments/tenders integration surface
- **Problem / JTBD**
  - Payments execute via integrations; the platform must record payment refs without redefining charge truth. **(Known)**
- **In scope (features)**
  - Pay-now (card/other tenders) via processor/hardware integration. **(Known/Likely)**
  - Record payment attempts/outcomes referencing charge IDs. **(Likely)**
  - Partial payments / split tender (minimal) **(Assumption)**
  - Refund execution via processor APIs when applicable (links to UCE Refund). **(Likely)**
- **Out of scope**: Becoming processor / platform revenue from payments. **(Known)**
- **Primary screens / flows**
  - POS: Select tender → pay → success/failure handling
  - Admin: Payment status on charge (read-only)
- **Permissions**
  - **Tenant roles**:
    - Front Desk: initiate payment attempt in POS. **(Likely)**
    - Finance Admin: view reconciliation; manage provider config (if permitted). **(Likely)**
  - **System/Platform Admin**: integration credential troubleshooting only under break-glass. **(Likely)**
- **Audit events (minimum)**
  - `payment.attempted` / `payment.succeeded` / `payment.failed` (PHI-safe payloads) **(Likely)**
  - `integration.config_changed` (if credentials/config updated) **(Likely)**
- **Acceptance criteria**
  - Payment records reference charge IDs; payment outcomes do not mutate charge totals. **(Known)**
  - Failed payment does not erase charge truth; receipt reflects unpaid state clearly. **(Known/Likely)**
  - Refunds reference original charge line items and are auditable. **(Likely)**
- **Reporting/exports**
  - Payment facts exported separately from charges; reconcilable totals by day/site/entity. **(Likely)**
- **Dependencies / integration touchpoints**
  - Partner: payment processor + POS hardware. **(Known/Likely)**
  - Build: adapter layer + idempotent calls. **(Likely)**
- **Open questions**
  - Minimum tender types required for pilots? **(Assumption)**

#### 3.3) Module: Pay-later & admin comp
- **Problem / JTBD**
  - Operators need exceptions (invoice later, comp) without “off-book” behavior. **(Known/Likely)**
- **In scope (features)**
  - Pay-later flag creates unpaid charge state with explicit reporting dimension. **(Known/Likely)**
  - Admin comp sets amount due to $0 via explicit adjustment/comp reason. **(Known/Likely)**
  - Mandatory reason codes (and optional thresholds). **(Likely)**
  - Restricted to Admin/POS (not member self-serve). **(Likely)**
- **Out of scope**: Full invoice lifecycle/dunning in MVP. **(Assumption; aligns to UCE)**
- **Primary screens / flows**
  - POS/Admin: “Pay later” toggle (permission gated)
  - POS/Admin: “Comp” flow (select lines, reason)
- **Permissions**
  - **Tenant roles**:
    - Front Desk: may initiate comp/pay-later only if granted; otherwise blocked. **(Likely)**
    - Location Manager: approve/perform comp within threshold. **(Likely)**
    - Finance Admin: configure thresholds/policies and view audit. **(Likely)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `order.pay_later_applied` (reason, actor, scope) **(Known/Likely)**
  - `order.comp_applied` (lines, reason, actor) **(Known/Likely)**
- **Acceptance criteria**
  - Without permission, user cannot apply pay-later or comp. **(Known/Likely)**
  - Comp/pay-later is visible on receipt and exports. **(Likely)**
  - Comp/pay-later never mutates previous commits; it is captured as state/adjustment at commit time. **(Likely)**
- **Reporting/exports**
  - Exports include paid vs unpaid vs comp signals. **(Known/Likely)**
- **Dependencies / integration touchpoints**
  - UCE reason codes + audit pipeline. **(Likely)**
- **Open questions**
  - Threshold approvals required for early chain pilots? **(Likely/Open)**

#### 3.4) Module: Refunds & adjustments
- **Problem / JTBD**
  - Fix mistakes and handle disputes without editing history; maintain reconciliation integrity. **(Known/Likely)**
- **In scope (features)**
  - Refunds reference original charge line items; partial refunds supported. **(Known/Likely)**
  - Adjustments reference original lines (fee waivers, goodwill credits, post-event fees). **(Known/Likely)**
  - Mandatory reason codes for refunds/adjustments. **(Known/Likely)**
  - Optional approval gating by role/threshold (hooked). **(Likely)**
  - Refund execution via payment provider when applicable; otherwise internal-only credit indicator. **(Likely)**
- **Out of scope**: Silent edits to committed charges. **(Known)**
- **Primary screens / flows**
  - POS/Admin: Charge detail → Refund (select lines, amount, reason)
  - POS/Admin: Charge detail → Adjustment (select type: waive/fee/goodwill)
  - Admin: Approval queue (if configured) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Front Desk: refunds within threshold; adjustments limited. **(Likely)**
    - Location Manager: approve refunds/adjustments within location scope. **(Likely)**
    - Finance Admin: high-risk refunds/adjustments; entity-scoped oversight. **(Likely)**
    - Auditor: read-only. **(Likely)**
  - **System/Platform Admin**: No direct refunds; only support tooling under break-glass with customer approval. **(Likely)**
- **Audit events (minimum)**
  - `refund.issued` (charge_id, lines, amount, reason, actor) **(Known/Likely)**
  - `adjustment.applied` (type, amount, reason, actor) **(Known/Likely)**
  - `refund.approved` / `adjustment.approved` (if approvals enabled) **(Likely)**
- **Acceptance criteria**
  - Post-commit changes occur only via refund/adjustment objects referencing originals. **(Known/Likely)**
  - A user without permission cannot issue refund/adjustment. **(Known/Likely)**
  - Refund/adjustment history is visible on the charge receipt view. **(Likely)**
  - Exports are additive and idempotent (new facts, no rewrites). **(Likely)**
  - Business Entity attribution on refunds matches original charge. **(Likely; Org Hierarchy invariant)**
- **Reporting/exports**
  - Refund and adjustment facts exported with stable IDs, reconcilable totals. **(Known/Likely)**
- **Dependencies / integration touchpoints**
  - UCE refund/adjust APIs; payment provider refund API. **(Known/Likely)**
- **Open questions**
  - Approval thresholds by entity (defaults). **(Assumption/Open)**

#### 3.5) Module: Membership sales & lifecycle hooks
- **Problem / JTBD**
  - Sell and manage recurring memberships across sites with consistent entitlements/receipts. **(Known/Likely)**
- **In scope (features)**
  - Membership sold as an Offering; commit records OfferingVersion. **(Likely)**
  - Membership status basics exposed (active/past-due/frozen/cancelled) (hooked; may be shallow in MVP). **(Likely/Assumption)**
  - Freeze/hold/cancel actions surface (minimal) **(Assumption)**
  - Recurring billing executed via payments integration surface (not in-house). **(Known)**
- **Out of scope**: Full billing engine; advanced proration and dunning beyond minimal hooks. **(Assumption)**
- **Primary screens / flows**
  - POS/Admin: Sell membership → pay/comp/pay-later → receipt
  - Admin: Member → Membership status view (read-only for MVP) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Front Desk: sell memberships at location scope. **(Likely)**
    - Location Manager: perform membership changes within location scope. **(Assumption)**
    - Finance Admin: view billing/reconciliation impacts. **(Likely)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `membership.purchased` (charge_id, offering_version_id) **(Assumption)**
  - `member.status_changed` (actor/system, reason) **(Likely)**
- **Acceptance criteria**
  - Membership purchase produces a committed charge and receipt. **(Likely)**
  - Membership status is reportable and visible to staff/member portals (read-only OK). **(Likely/Assumption)**
  - Membership-related exceptions (comp/pay-later/refund) remain auditable. **(Likely)**
- **Reporting/exports**
  - Membership sales facts by entity/location/offering/version; status changes as events. **(Likely)**
- **Dependencies / integration touchpoints**
  - Partner: recurring billing via processor/subscription adapter. **(Known/Likely)**
  - Build: membership status model + hooks. **(Likely)**
- **Open questions**
  - Minimum membership change operations in MVP (freeze/cancel)? **(Assumption/Open)**

#### 3.6) Module: Packages/credit packs
- **Problem / JTBD**
  - Support prepaid value and consistent redemption across channels. **(Known/Likely)**
- **In scope (features)**
  - Sell pack as Offering; create credit balance/entitlement. **(Likely)**
  - Redeem credits in checkout (POS/Admin first; web later). **(Likely)**
  - Prevent overdraft; track remaining balance. **(Likely)**
  - Redemption represented as explicit credit burn line item. **(Known/Likely; UCE)**
- **Out of scope**: Advanced bundle allocation rules. **(Likely)**
- **Primary screens / flows**
  - POS/Admin: Sell pack → receipt
  - POS/Admin: Redeem credits in cart
  - Member portal: View pack balance **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Front Desk: sell/redeem within location scope. **(Likely)**
    - Location Manager: override redemption rules (if allowed) with audit. **(Assumption)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `credit_pack.sold` / `credit.redeemed` (amount, pack id) **(Assumption)**
- **Acceptance criteria**
  - Pack sale and redemption are distinguishable in exports (sale vs burn). **(Likely)**
  - Credit burn is explicit line item; remaining balance is visible. **(Known/Likely)**
  - OfferingVersion pinning applies to both pack sold and redeemed-against offering. **(Likely)**
- **Reporting/exports**
  - Export pack balances and redemption facts (idempotent). **(Likely)**
- **Dependencies / integration touchpoints**
  - UCE credit burn line items; UOM offering types. **(Known/Likely)**
- **Open questions**
  - Redemption scope model (universal vs scoped credits). **(Conflict/Open; UOM spec decision)**

#### 3.7) Module: Day-use locker sessions
- **Problem / JTBD**
  - Support locker rentals (member + guest) with concurrency-safe allocation and clear financial outcomes. **(Assumption)**
- **In scope (features)**
  - Start a locker session (assign next available by zone/size). **(Assumption)**
  - Commit charge at assignment (default). **(Assumption; aligned to UCE)**
  - Extend/end session; handle expiry. **(Assumption)**
  - Overstay/abandonment outcomes create adjustments with reasons. **(Assumption)**
  - Manual override open/close with permissions + audit. **(Likely)**
  - Prevent double-assignment via concurrency-safe allocation. **(Assumption)**
- **Out of scope**: Broad “smart locker hardware platform” / every locker vendor. **(Assumption; Epic B out-of-scope note)**
- **Primary screens / flows**
  - POS: Locker → Assign (auto-assign) → print/notify (optional) **(Assumption)**
  - POS: Locker session → Extend / End / Transfer (transfer optional) **(Assumption)**
  - Admin: Locker configuration (zones/sizes) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Front Desk: assign/end/extend within location scope. **(Likely)**
    - Location Manager: force-override/waive fees; approve exceptions. **(Likely)**
    - Finance Admin: review adjustments and thresholds. **(Likely)**
  - **System/Platform Admin**: Not for day-to-day; support-only under break-glass. **(Likely)**
- **Audit events (minimum)**
  - `locker.session_started` / `locker.session_ended` / `locker.session_extended` **(Assumption)**
  - `charge.committed` (at assignment) **(Assumption/Likely)**
  - `adjustment.applied` (overstay/waive/forfeit with reason) **(Assumption/Likely)**
- **Acceptance criteria**
  - Allocation is concurrency-safe; no two sessions can hold the same locker at the same time. **(Assumption)**
  - Money outcomes are represented via UCE commit/adjustments (no edits). **(Assumption; aligned to UCE)**
  - Receipts show “effective source” and reason codes for adjustments. **(Likely)**
  - Privileged actions are permissioned and audited. **(Likely)**
- **Reporting/exports**
  - Export locker sessions with dimensions (location, zone/size, member vs guest, net revenue). **(Assumption)**
- **Dependencies / integration touchpoints**
  - Build: session model + allocation; integrate with UCE. **(Assumption/Likely)**
  - Partner (Later): smart-locker vendor APIs. **(Assumption)**
- **Open questions**
  - Are lockers an MVP must for first pilots, or can be feature-flagged by tenant? **(Assumption/Open)**

#### 3.8) Module: Receipt & transaction detail
- **Problem / JTBD**
  - Members and staff need a clear receipt-like view of committed charges, refunds, adjustments, and payment status. **(Known/Likely)**
- **In scope (features)**
  - Charge detail view showing line items, policy snapshot refs, OfferingVersion ids, and payment status. **(Likely)**
  - Print/email receipt from POS (integration). **(Likely)**
  - Member portal receipt list and detail (read-only). **(Likely)**
- **Out of scope**: Customizable receipt templates beyond minimal branding. **(Assumption)**
- **Primary screens / flows**
  - POS: Receipt screen
  - Admin: Charge detail (supporting refund/adjust actions)
  - Member portal: My receipts
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: view own receipts only. **(Known/Likely)**
    - Front Desk: view receipts for customers in-location (scoped). **(Likely)**
    - Auditor: read-only across scope. **(Likely)**
  - **System/Platform Admin**: impersonation only under policy; audited. **(Likely)**
- **Audit events (minimum)**
  - `receipt.emailed` / `receipt.printed` (optional) **(Assumption)**
  - `export.downloaded` (if receipt exported) **(Likely)**
- **Acceptance criteria**
  - Receipt content is consistent across POS/Admin/Member views (same underlying charge truth). **(Likely)**
  - “Why” is explainable via effective policy/pricing source identifiers. **(Likely)**
  - PHI-safe logging (no sensitive payloads in logs). **(Known/Likely)**
- **Reporting/exports**
  - Receipts export uses charge/line ids and is idempotent. **(Likely)**
- **Dependencies / integration touchpoints**
  - UCE receipt model; messaging provider for email/SMS. **(Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.9) Module: Closeout & reconciliation views
- **Problem / JTBD**
  - Finance needs daily closeout and reconcilable totals by site/entity without spreadsheets. **(Known/Likely)**
- **In scope (features)**
  - Closeout summary by day/location (sales, refunds, adjustments, unpaid/pay-later). **(Likely)**
  - Partition and roll up by Business Entity (finance boundary). **(Known/Likely)**
  - Drilldown from totals → underlying charge/payment refs. **(Likely)**
  - Flag mismatches (charge vs payment/settlement). **(Likely)**
- **Out of scope**: Full accounting/GL posting; only hooks/exports. **(Known)**
- **Primary screens / flows**
  - Admin: Closeout → select date/location/entity → view totals → drilldown
  - Backoffice: scheduled closeout export job
- **Permissions**
  - **Tenant roles**:
    - Finance Admin: view closeout/reconciliation for assigned entities. **(Likely)**
    - Location Manager: view location closeout summary (read-only) if permitted. **(Likely)**
    - Auditor: read-only. **(Likely)**
  - **System/Platform Admin**: support-only under break-glass; no mutation of finance facts. **(Likely)**
- **Audit events (minimum)**
  - `closeout.generated` (scope, parameters) **(Assumption)**
  - `export.downloaded` (if artifacts exported) **(Likely)**
- **Acceptance criteria**
  - Closeout totals are explainable (refunds/adjustments shown as deltas). **(Likely)**
  - Closeout uses UCE facts (not POS UI state) as source of truth. **(Known/Likely)**
  - Exports are idempotent and additive (re-runs safe). **(Likely)**
- **Reporting/exports**
  - Export closeout dataset keyed by business_entity_id/location/date with stable ids. **(Likely)**
- **Dependencies / integration touchpoints**
  - UCE reconciliation/export model; payment settlement feeds (partner). **(Likely)**
- **Open questions**
  - Minimum settlement artifacts available from the chosen processor/hardware path. **(Assumption/Open)**

### 4) Admin + System Admin coverage (explicit)
- **Tenant Admin surfaces in this epic**
  - POS settings (tenders/hardware mapping, receipt settings) within entity/location scope. **(Likely)**
  - Refund/adjustment policies and thresholds (entity-scoped). **(Likely)**
  - Membership/package offerings setup is primarily Epic A, but POS/admin sells them here. **(Known/Likely)**
  - Locker configuration (zones/sizes/pricing) if lockers are enabled. **(Assumption)**
- **System/Platform Admin surfaces in this epic**
  - Integration troubleshooting tools for payment providers (credential rotation, webhook replay) **only** via **break-glass**, **time-bound**, **audited** access. **(Likely)**
  - Guardrails: customer approval, session time-boxing, full audit, PHI-safe logging, no direct refunds without tenant-side approval flow. **(Likely)**
- **Separation-of-duties notes**
  - Front Desk executes sales; Location Manager approves exceptions; Finance Admin owns thresholds and export/reconciliation oversight; Security Admin controls role grants. **(Likely)**


