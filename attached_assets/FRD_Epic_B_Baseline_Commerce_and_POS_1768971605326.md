## FRD: Epic B — Baseline Commerce + POS

### Header
- **Version/date**: v0.1 — 2026-01-21
- **Owner**: Product Analyst
- **Status**: Draft
- **Epic**: B
- **Related Feature FRDs (this repo)**: `ProductRequirements/FRDs/Epic B - Baseline Commerce + POS/` (one per module)

### Sources (primary)
- `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/00_Epic_Overview.md`
- `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/01_Capability_Slices.md`
- `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md`
- `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/03_PRD.md`
- Core constructs (link; do not redefine):
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
- Canonical business rules:
  - `BusinessRules_InScope.md`
  - `BusinessRules_ByModule.md`
  - `BusinessRules_OutOfScope.md`
- CTO/COO constraints:
  - `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (PHI-safe logging, idempotency posture)
  - `Exec/COO/COO_Compliance_Open_Questions.md` (tokenization-only payments, consent, retention)
  - `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (PCI adjacency, audit/export controls)

### Scope
#### Goals
- Deliver baseline commerce and POS “table stakes” with governance-grade correctness: deterministic quotes, immutable commits, additive refunds/adjustments, and reconcilable exports.
- Sell memberships and packages/credit packs as Offerings with OfferingVersion pinning at sale/usage and cross-channel consistency.
- Support controlled exceptions (pay-later, comp, refunds/adjustments) via permissions + reason codes + audit events.

#### Non-goals (guardrails)
- Becoming a payment facilitator / storing raw card data (PAN/CVV) — tokenization-only integrations.
- Full inventory management / ERP / GL posting (hooks + exports only).
- Smart-locker vendor platform breadth (locker hardware integrations are explicitly “later”).

Source(s): `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/00_Epic_Overview.md` (out of scope), `BusinessRules_InScope.md` (BR-0011), `BusinessRules_OutOfScope.md`, `Exec/COO/COO_Compliance_Open_Questions.md` (Q2 answered).

### Actors, roles, permissions (RBAC/ABAC scopes)
| Actor/Role | Scope | Allowed actions (Epic B) | Notes |
|---|---|---|---|
| Front Desk | Location | Checkout, initiate payment attempts, issue limited refunds/adjustments within threshold, create receipts | Sensitive actions permission-gated |
| Location Manager | Location | Approve/perform exceptions/refunds/adjustments within threshold; manage locker exceptions (if enabled) | Reason-coded actions |
| Finance Admin | Business Entity | Configure thresholds/policies; view closeout/reconciliation; approve high-risk refunds/adjustments | SoD vs Security Admin |
| Auditor (read-only) | Company/Entity | View receipts and audit trails; view exports | Downloads audited |
| Member/Customer | Self | View own receipts (member surface) | Member portal is Epic C; truth from UCE |

Source(s): `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Permissions, SoD notes), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`.

### Functional requirements (epic-level; module-level detail lives in Feature FRDs)
#### FRD-B-REQ-001 — Canonical quote → commit for POS/Admin checkout
- **Statement**: The system shall use UCE Quote→Commit as the single pricing/commit path for checkout across POS and Admin, producing deterministic line items and an immutable committed charge/receipt independent of payment success.
- **Priority**: P0
- **Acceptance criteria**:
  - Quote produces deterministic line items for the same inputs.
  - Commit persists immutable charge + line items; later changes are refunds/adjustments (no silent edits).
- **Error/edge handling**: Retries must not duplicate commits; commit operations require idempotency keys.
- **Audit events required**: `charge.committed` (required); optionally `charge.quoted`.
- **Data touched**: Charge, ChargeLineItem, policy snapshot reference, channel dimension (POS/Admin).
- **Dependencies**: Epic E UCE; Epic A OfferingVersion pinning; identity permissions.
- **Source(s)**: `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (POS checkout & cart), `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (principles + invariants).
- **Related business rules**: BR-0024, BR-0025 (POS accountability), BR-0010 (audit), BR-0005 (version pinning)

#### FRD-B-REQ-002 — Tokenization-only payments boundary (PCI adjacency control)
- **Statement**: The system shall integrate payments via tokenization-only mechanisms and must not store or log raw card credentials; payment outcomes must reference charges and must not redefine charge truth.
- **Priority**: P0
- **Acceptance criteria**:
  - Store only provider tokens/refs; prohibit PAN/CVV storage.
  - Payment attempts/outcomes reference charge IDs; charge totals remain independent of payment status.
  - Logging is PHI/PCI-safe (no sensitive payload capture).
- **Error/edge handling**: Any detection of PAN/CVV in logs/DBs is a stop-ship severity event; integration payload logging is allowlisted.
- **Audit events required**: `payment.attempted/succeeded/failed`; `integration.config_changed` when payment config changes.
- **Data touched**: PaymentAttempt records (provider refs only); audit events.
- **Dependencies**: Payment processor/hardware; COO compliance posture.
- **Source(s)**: `BusinessRules_InScope.md` (BR-0011), `Exec/COO/COO_Compliance_Open_Questions.md` (Q2 answered), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (PCI adjacency mitigations), `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Payments module).
- **Related business rules**: BR-0011

#### FRD-B-REQ-003 — Permissioned, reason-coded exceptions (pay-later, comp, refunds, adjustments)
- **Statement**: The system shall support pay-later and comp at commit time, and post-commit refunds/adjustments as additive facts only, all permissioned and reason-coded with audit trails.
- **Priority**: P0
- **Acceptance criteria**:
  - Unauthorized users cannot apply pay-later/comp/refund/adjustment actions.
  - Reasons are required and visible on receipts and exports.
  - Refunds/adjustments reference original line items; over-refunds are prevented.
- **Error/edge handling**: Approval thresholds (if enabled) block execution until approved; failures are explicit and auditable.
- **Audit events required**: `order.pay_later_applied`, `order.comp_applied`, `refund.issued`, `adjustment.applied` (and approvals where applicable).
- **Data touched**: Adjustment, Refund, reason codes, audit events.
- **Dependencies**: UCE; Unified User Model scopes; Org hierarchy (entity attribution).
- **Source(s)**: `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Pay-later & comp; Refunds & adjustments), `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (no silent mutation).
- **Related business rules**: BR-0010

#### FRD-B-REQ-004 — Memberships and packs as Offerings with version pinning
- **Statement**: The system shall sell memberships and packages/credit packs as Offerings and pin OfferingVersion references at sale/usage, ensuring entitlements and receipts are consistent across channels.
- **Priority**: P0
- **Acceptance criteria**:
  - Membership/pack sale produces committed charge referencing the sold OfferingVersion.
  - Credit redemption is represented as explicit credit-burn line items and prevents overdraft.
- **Error/edge handling**: Redemption attempts exceeding available balance are rejected deterministically.
- **Audit events required**: Membership/credit lifecycle events as defined; charge commit and credit burn events.
- **Data touched**: Entitlement/balance records; charge line items (credit burn); OfferingVersion references.
- **Dependencies**: Epic A UOM; Epic E UCE; Epic C member account views.
- **Source(s)**: `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/01_Capability_Slices.md` (Capability 3), `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Memberships; Packages), `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (types/templates).
- **Related business rules**: BR-0005, BR-0026

#### FRD-B-REQ-005 — Closeout and reconciliation (entity/location/day)
- **Statement**: The system shall provide closeout/reconciliation views and exports by date/location/entity that reconcile charge truth to payments/settlements and highlight mismatches.
- **Priority**: P1
- **Acceptance criteria**:
  - Closeout shows charges, refunds, adjustments, and unpaid/pay-later.
  - Drilldowns link totals to underlying charge/payment references.
  - Exports are idempotent and additive.
- **Error/edge handling**: When settlement feeds are missing/unavailable, system surfaces “unknown/unreconciled” states rather than altering charge truth.
- **Audit events required**: Export generation/download events; (optional) closeout.generated.
- **Data touched**: Reconciliation aggregates; export artifacts; audit events.
- **Dependencies**: Epic E exports; payment provider settlement feeds.
- **Source(s)**: `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Closeout & reconciliation views), `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (Idempotent exports).
- **Related business rules**: BR-0002, BR-0010

#### FRD-B-REQ-006 — Optional day-use lockers (feature-flagged, assumption-heavy)
- **Statement**: If enabled, the system shall support day-use locker sessions with concurrency-safe allocation and UCE-backed money outcomes (commit at assignment; later changes via adjustments), with full auditability.
- **Priority**: P2 (unless pilot requires; then elevate)
- **Acceptance criteria**:
  - No double-assignment under concurrency.
  - Session lifecycle actions and money outcomes are auditable and reflected on receipts/exports.
- **Error/edge handling**: Allocation conflicts return deterministic “locker unavailable” responses; retries are idempotent.
- **Audit events required**: `locker.session_started/extended/ended`, plus charge/adjustment events.
- **Data touched**: Locker session records; allocation locks; charge/adjustment artifacts.
- **Dependencies**: UCE; identity permissions; (later) locker vendor integrations.
- **Source(s)**: `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Day-use locker sessions), `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/01_Capability_Slices.md` (Capability 4 assumptions).
- **Related business rules**: BR-0010

### Workflows / user journeys (epic)
1. **POS quick sale**: search offering → cart → quote → pay/comp/pay-later → commit → receipt.
2. **Post-sale correction**: open charge → refund/adjust (reason-coded) → (optional approval) → receipt/export reflect deltas.
3. **Membership/pack sale and redemption**: sell → committed charge → redeem credits in later checkout.
4. **Closeout**: finance runs daily closeout by entity/location → drilldowns → export.

Source(s): `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Primary screens/flows per module).

### Data + domain model (functional view)
- **Key entities**: Charge + ChargeLineItem; PaymentAttempt (refs only); Refund; Adjustment; Entitlement/Credit balance; Receipt views.
- **Invariants**:
  - Deterministic quote; immutable commit; post-commit changes only via refund/adjustment.
  - Business Entity attribution immutable post-commit.
  - Payments never redefine value (they reference charges).

Source(s): `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`, `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`.

### Integrations
- **Payments processor + POS hardware**: token-only; idempotent calls; retry/DLQ posture.
- **Messaging provider**: receipt delivery (email/SMS) handled via Epic C/E integration patterns.
- **Accounting/BI**: exports (Epic E) used for reconciliation and reporting.

Source(s): `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/00_Epic_Overview.md` (dependencies), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (gold set posture), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (vendor program).

### Non-functional requirements (NFRs)
- **Security/privacy**: PHI-safe logs; strict export access control; PCI adjacency controls (token-only, no PAN/CVV logging).
- **Auditability**: privileged actions are append-only audited and exportable.
- **Reliability**: idempotency keys on commit/refund/adjust; retries safe; reconciliation-first behavior.

Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`, `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md`, `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`.

### Open questions / decisions needed
- Tender minimums for pilots (card-only vs cash vs split tender).  
  Owner: PM + Eng + Finance Ops. Source(s): `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Payments open question).
- Refund/adjustment approval thresholds per Business Entity.  
  Owner: Finance Ops + PM. Source(s): `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Open questions), `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (approvals posture).
- Credit redemption scope model (universal vs scoped).  
  Owner: PM + Eng. Source(s): `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (decisions list).
- Are lockers required for pilot #1–3 or feature-flagged per tenant?  
  Owner: PM + Pilot customer ops lead. Source(s): `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (Open questions).

### Traceability appendix
| Requirement ID | Source(s) | Related BR IDs |
|---|---|---|
| FRD-B-REQ-001 | `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (principles/invariants); `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (POS checkout) | BR-0005, BR-0010 |
| FRD-B-REQ-002 | `BusinessRules_InScope.md` (BR-0011); `Exec/COO/COO_Compliance_Open_Questions.md` (Q2) | BR-0011 |
| FRD-B-REQ-003 | `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (exceptions, refunds); `CPO_CTO_Unified_Charge_Engine_Spec.md` (no silent mutation) | BR-0010 |
| FRD-B-REQ-004 | `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/01_Capability_Slices.md` (Capability 3); `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` | BR-0005, BR-0026 |
| FRD-B-REQ-005 | `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (closeout); `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (exports) | BR-0002, BR-0010 |
| FRD-B-REQ-006 | `ProductRequirements/Epics/Epic B - Baseline Commerce + POS/02_Modules_and_Features.md` (lockers) | BR-0010 |

### Change log
- 2026-01-21 — Initial draft created from epic + core construct + exec sources — Product Analyst


