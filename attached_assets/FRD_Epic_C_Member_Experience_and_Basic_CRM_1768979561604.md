## FRD: Epic C — Member Experience + Basic CRM

### Header
- **Version/date**: v0.1 — 2026-01-21
- **Owner**: Product Analyst
- **Status**: Draft
- **Epic**: C
- **Related Feature FRDs (this repo)**: `ProductRequirements/FRDs/Epic C - Member Experience + Basic CRM/` (one per module)

### Sources (primary)
- `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/00_Epic_Overview.md`
- `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/01_Capability_Slices.md`
- `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md`
- `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/03_PRD.md`
- Core constructs (link; do not redefine):
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (receipts from committed charges)
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (OfferingVersion “as-booked/as-sold”)
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (location scoping)
- Compliance anchors:
  - `Exec/COO/COO_Compliance_Open_Questions.md` (consent in-product; geos US/CA/NZ)
  - `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (consent ledger, CASL posture)
- CTO constraints:
  - `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (PHI-safe logging, idempotency posture)

### Scope
#### Goals
- Provide member portal/app capabilities for auth/profile, self-serve booking, receipts, and policy transparency.
- Provide basic CRM lead→trial→member pipeline with tasks and conversion tracking by location.
- Support notifications/messaging via a “gold set” provider model with in-product consent management and PHI-safe logging.

#### Non-goals (guardrails)
- Full marketing automation / CRM arms race.
- Open self-signup for staff/admin.
- Unsafe automated merges of identities.

Source(s): `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/00_Epic_Overview.md` (out of scope), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` (link-then-merge safeguards).

### Actors, roles, permissions (RBAC/ABAC scopes)
| Actor/Role | Scope | Allowed actions (Epic C) | Notes |
|---|---|---|---|
| Customer/Member | Self | Sign in; manage own profile; book/cancel within policy; view own receipts | Least privilege |
| Guardian | Delegated | Act-for dependent for booking/receipts where delegated | Actions attributed with acting-for context |
| Prospect/Lead | Public or tenant policy | Submit lead capture form (if enabled) | Spam/fraud posture TBD |
| Front Desk / Location Manager | Location | Manage leads/tasks and convert leads to members within location scope | Staff tools primarily in Admin/POS |

Source(s): `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Permissions per module), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` (roles, delegation).

### Functional requirements (epic-level; module-level detail lives in Feature FRDs)
#### FRD-C-REQ-001 — Unified member auth/profile with PHI-safe logging
- **Statement**: The system shall support member authentication and basic profile management aligned to the unified identity model, and ensure profile changes are PHI-safe in logs/audits.
- **Priority**: P0
- **Acceptance criteria**:
  - Member can authenticate via the MVP identifier(s) (email and/or phone; SSO for staff/admin is Epic E).
  - Profile updates emit audit events without sensitive payload logging beyond allowlists.
- **Error/edge handling**: Failed sign-in does not leak account existence beyond allowed UX; rate limits/lockouts are governed by identity policy (if specified).
- **Audit events required**: `user.profile_updated`, delegation events if enabled.
- **Data touched**: Person profile fields; notification preferences; consent fields (where applicable).
- **Dependencies**: Unified User Model; HIPAA-like posture.
- **Source(s)**: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Member auth & profile), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (PHI-safe logging), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`.
- **Related business rules**: BR-0006, BR-0009, BR-0010

#### FRD-C-REQ-002 — Concurrency-safe self-serve booking with OfferingVersion pinning
- **Statement**: The system shall allow members to browse schedules and book/cancel classes/appointments using concurrency-safe flows, with bookings pinned to a single OfferingVersion.
- **Priority**: P0
- **Acceptance criteria**:
  - Booking confirmation is capacity-safe and prevents double-booking/oversell.
  - Bookings reference exactly one OfferingVersion (“as-booked”).
  - Cancellation outcomes are consistent with staff channels and are explainable.
- **Error/edge handling**: If capacity is exceeded at confirmation time, system returns a deterministic “no capacity” response; retries are idempotent.
- **Audit events required**: `booking.created`, `booking.cancelled` (policy decision reference where available).
- **Data touched**: Booking records; capacity consumption; OfferingVersion reference.
- **Dependencies**: Epic D scheduling/policies; Epic A version pinning.
- **Source(s)**: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Self-serve booking), `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (capacity/policy execution), `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (versioning).
- **Related business rules**: BR-0005, BR-0017, BR-0019

#### FRD-C-REQ-003 — Receipts from committed charges (no divergence)
- **Statement**: The member portal/app shall display receipt history and receipt details derived from committed UCE charges, including payment status and refund/adjustment history, without diverging from Admin/POS truth.
- **Priority**: P0
- **Acceptance criteria**:
  - Receipt detail includes line items, taxes/discounts, payment status, and any refund/adjustment history.
  - Receipt view includes OfferingVersion/source identifiers at least as IDs.
- **Error/edge handling**: Access is restricted to own receipts (and delegated dependents); unauthorized access attempts are denied and auditable where required.
- **Audit events required**: optional `receipt.viewed` (if implemented); export/download events for artifacts.
- **Data touched**: Receipt/charge views; identifiers; (optional) PDF/email artifacts.
- **Dependencies**: Epic E UCE; Epic B receipt model.
- **Source(s)**: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Receipts & charge history), `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`.
- **Related business rules**: BR-0010, BR-0011 (payments boundary affects receipt posture)

#### FRD-C-REQ-004 — Policy transparency UI
- **Statement**: The member portal/app shall display cancellation/no-show outcomes and a “why” indicator referencing effective policy source identifiers, and link outcomes to related charges/adjustments.
- **Priority**: P1
- **Acceptance criteria**:
  - Outcome shown matches canonical applied outcome (no UI-only logic).
  - “Why” references effective policy source identifiers and snapshot where available.
- **Error/edge handling**: If policy decision reference is unavailable, UI displays “policy outcome unavailable” without inventing explanations and logs an internal diagnostic (PHI-safe).
- **Audit events required**: none beyond booking/charge events unless explicitly implemented.
- **Data touched**: Booking outcome references; policy snapshot identifiers.
- **Dependencies**: Epic D policy rules/outcomes; Epic E adjustments.
- **Source(s)**: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Policy transparency UI), `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (policy explainability).
- **Related business rules**: BR-0020, BR-0021, BR-0022

#### FRD-C-REQ-005 — Consent-managed notifications and messaging (gold set)
- **Statement**: The system shall send operational notifications (booking confirmations/cancellations, receipts) via partner providers, manage consent in-product, and implement idempotent delivery with PHI-safe logging (no message bodies by default).
- **Priority**: P0
- **Acceptance criteria**:
  - Consent is captured and stored (SMS/email opt-in) and is exportable/auditable.
  - Notifications are retry-safe and idempotent (no duplicate spam on retries).
  - Provider configuration changes are audited.
- **Error/edge handling**: If a user has no consent for a channel, messages are suppressed and (optionally) recorded as “not sent due to consent,” without leaking message content to logs.
- **Audit events required**: `notification.sent/failed` (PHI-safe), `integration.config_changed`.
- **Data touched**: Consent ledger entries; notification delivery events; provider config metadata.
- **Dependencies**: Messaging provider; Epic E integration governance and audit exports; COO compliance gates (US/CA/NZ).
- **Source(s)**: `Exec/COO/COO_Compliance_Open_Questions.md` (Q6 answered), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (consent ledger requirement), `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Notifications module).
- **Related business rules**: BR-0014, BR-0023, BR-0010

#### FRD-C-REQ-006 — Basic CRM pipeline and lead conversion safeguards
- **Statement**: The system shall capture leads with location attribution and consent flags, support a minimal pipeline with tasks, and enable lead→member conversion via link-or-create with safeguards against unsafe merges.
- **Priority**: P0
- **Acceptance criteria**:
  - Leads are attributed to a location for conversion reporting.
  - Stage changes are auditable (actor + timestamp).
  - Conversion emits an auditable `lead.converted` event and blocks unsafe automatic merges.
- **Error/edge handling**: If dedupe signals are weak, system requires explicit staff action/approval and logs the decision trail; spam/fraud controls are an open decision if public lead capture is enabled.
- **Audit events required**: `lead.created`, `lead.stage_changed`, `lead.converted`; optional task events.
- **Data touched**: Lead records; tasks; conversion links to Person profiles.
- **Dependencies**: Org hierarchy for location scoping; Unified User Model link-then-merge rules.
- **Source(s)**: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Lead capture, CRM pipeline, conversion), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` (linking safeguards).
- **Related business rules**: BR-0006, BR-0012, BR-0014

#### FRD-C-REQ-007 — Membership hold/freeze visibility and deterministic eligibility messaging
- **Statement**: The member portal/app shall surface membership status including **on hold/frozen** and, when membership status blocks member actions (e.g., booking), present deterministic, canonical eligibility messaging without UI-invented logic.
- **Priority**: P1
- **Acceptance criteria**:
  - Member can view membership status including on hold/frozen (if applicable) and any effective hold window (start/end or “until”) when provided by the authoritative system of record.
  - If a member action is blocked due to membership status (including hold/freeze), the UI shows a consistent “not eligible” state with a canonical reason (or a safe generic fallback if a reason code is unavailable).
  - Epic C does not introduce self-serve membership changes (freeze/unfreeze/cancel/plan change) unless explicitly enabled elsewhere (Epic B).
- **Error/edge handling**: If hold/freeze metadata is missing, UI displays status + safe generic guidance (e.g., “Contact your location”) and logs a PHI-safe diagnostic.
- **Audit events required**: none beyond existing membership/status/eligibility events unless explicitly implemented.
- **Data touched**: Membership status view; (optional) hold effective window; eligibility decision + reason code/message.
- **Dependencies**: Epic B membership primitives and hold semantics; Epic D eligibility gating (for booking); Organizational Hierarchy for location-scoped support routing where applicable.
- **Source(s)**: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Account & membership view; booking eligibility gating), `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/03_PRD.md` (EC-REQ-008, EC-REQ-016).

#### FRD-C-REQ-008 — Forms/waivers/agreements e-sign as part of member experience
- **Statement**: The member portal/app shall allow members (and guardians where permitted) to complete required **forms/waivers/agreements** (versioned) via e-signature and block gated actions (e.g., booking confirmation) when required documents are unsigned.
- **Priority**: P1
- **Acceptance criteria**:
  - Member can see outstanding vs signed forms/agreements and view signed artifacts (read-only) with version identifiers and signed timestamp.
  - When a gated action requires an unsigned agreement, the system prompts signing and prevents completion until signed (or user cancels).
  - Audit/logging is PHI-safe: do not log agreement body text or signature payloads beyond allowlisted identifiers/metadata.
- **Error/edge handling**: If the document service is unavailable at time of gating, the system fails closed for the gated action with a user-safe message and PHI-safe diagnostic logging.
- **Audit events required**: `agreement.presented`, `agreement.signed`, `agreement.declined` (at minimum; PHI-safe).
- **Data touched**: Agreement template identifier + version identifier; signature timestamp; acting-for context where applicable; retrieval pointers to signed artifact.
- **Dependencies**: Unified User Model (identity + delegation); Org Hierarchy for location scoping; Epic D/B for authoritative gating rules; Epic E for exports/audit access controls.
- **Source(s)**: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (3.11), `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/03_PRD.md` (EC-REQ-017), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (PHI-safe logging).

### Workflows / user journeys (epic)
1. Member sign-in → browse schedule → book.
2. Member cancellation → outcome transparency → receipt linkage.
3. Prospect submits lead → staff pipeline/tasks → convert lead → member sees receipts/bookings under unified identity.

Source(s): `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Primary flows).

### Data + domain model (functional view)
- **Key entities**: Person profile (unified identity), Delegation (guardian/dependent), Lead, Task, Booking, Consent ledger entry, Notification delivery event, Receipt view on UCE charge truth.
- **Invariants**:
  - Least privilege: members see own data only.
  - Cross-channel consistency: receipt and policy outcomes match staff/admin truth.
  - No unsafe auto-merges; link-then-merge guarded.

Source(s): `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`, `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md`.

### Integrations
- **Messaging provider (SMS/email)**: “gold set” vendor approach; certification and config governance in Epic E.
- **Scheduling & policy outcomes**: Epic D provides scheduling/policy outcome events.
- **Payments boundary**: token-only; receipts derived from UCE (payments are integrations).

Source(s): `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/00_Epic_Overview.md` (dependencies), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (gold set decisions), `Exec/COO/COO_Compliance_Open_Questions.md` (Q2/Q6).

### Non-functional requirements (NFRs)
- **Security & privacy**: PHI-like posture; consent ledger; minimize sensitive payload logging; export access controls.
- **Reliability**: booking flows concurrency-safe; notifications idempotent.
- **Compliance**: US + Canada + New Zealand in scope; CASL posture requires explicit consent management and unsubscribe handling.

Source(s): `Exec/COO/COO_Compliance_Open_Questions.md` (Q4/Q6), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md`, `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`.

### Open questions / decisions needed
- MVP member identifier: email-only vs email+phone. Owner: PM + Eng + Security. Source(s): `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` (decisions).
- Public lead capture vs staff-only lead creation. Owner: PM + Legal + Security. Source(s): `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Lead capture open question).
- Messaging provider “gold set” selection. Owner: CTO + COO/Legal. Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (gold set decision), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (vendor program).

### Traceability appendix
| Requirement ID | Source(s) | Related BR IDs |
|---|---|---|
| FRD-C-REQ-001 | `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (auth/profile); `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (PHI-safe logs) | BR-0006, BR-0009, BR-0010 |
| FRD-C-REQ-002 | `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (booking); `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (capacity/policy) | BR-0005, BR-0017 |
| FRD-C-REQ-003 | `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (receipts); `CPO_CTO_Unified_Charge_Engine_Spec.md` | BR-0010 |
| FRD-C-REQ-004 | `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (policy transparency) | BR-0020 |
| FRD-C-REQ-005 | `Exec/COO/COO_Compliance_Open_Questions.md` (Q6); `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (consent) | BR-0014, BR-0023 |
| FRD-C-REQ-006 | `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (CRM modules); `CPO_Unified_User_Identity_Model_Product_Definition.md` (linking safeguards) | BR-0006, BR-0012 |
| FRD-C-REQ-007 | `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (membership view; booking gating); `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/03_PRD.md` (EC-REQ-008, EC-REQ-016) | TBD (membership hold semantics BR if/when defined) |
| FRD-C-REQ-008 | `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (forms/waivers module); `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/03_PRD.md` (EC-REQ-017) | TBD (document/waiver rules BR if/when defined) |

### Change log
- 2026-01-21 — Initial draft created from epic + core construct + exec sources — Product Analyst


