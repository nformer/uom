## FRD: Epic D — Lessons + Classes Excellence (scheduling + policy outcomes)

### Header
- **Version/date**: v0.1 — 2026-01-21
- **Owner**: Product Analyst
- **Status**: Draft
- **Epic**: D
- **Related Feature FRDs (this repo)**: `ProductRequirements/FRDs/Epic D - Lessons + Classes Excellence/` (one per module)

### Sources (primary)
- `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/00_Epic_Overview.md`
- `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/01_Capability_Slices.md`
- `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md`
- `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/03_PRD.md`
- Core constructs (link; do not redefine):
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
- CTO constraints:
  - `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (deterministic holds/locks; version pinning)
  - `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (idempotent integrations, PHI-safe logs)

### Scope
#### Goals
- Deliver deterministic, multi-site scheduling for classes and staff-led appointments with timezone correctness and concurrency safety.
- Provide policy rules, precedence, and explainable policy outcomes (late cancel/no-show/credits/makeups/prereqs) consistent across channels.
- Ensure economic outcomes (fees/credits) are represented via UCE charges/adjustments (no silent mutations).

#### Non-goals (guardrails)
- Additional policy domains or waitlist automation beyond what is explicit in Epic D sources.
- Silent edits to bookings/charges to “fix” outcomes; corrections must be adjustments/refunds.

Source(s): `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/00_Epic_Overview.md` (guardrails), `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (policy outcomes out-of-scope).

### Actors, roles, permissions (RBAC/ABAC scopes)
| Actor/Role | Scope | Allowed actions (Epic D) | Notes |
|---|---|---|---|
| Member/Customer | Self | Book/cancel within policy; view outcomes | Member UI lives in Epic C |
| Front Desk | Location | Check-in, attendance/no-show marking; assisted booking | Sensitive overrides permissioned |
| Instructor/Coach | Location (or assigned) | View rosters; mark attendance for own sessions | Limited ops permissions |
| Location Manager | Location | Manage schedules and site-scoped policies; apply exceptions within scope | Reason-coded actions |
| Finance Admin | Business Entity | Approve high-impact monetary exceptions | SoD posture |
| Auditor (read-only) | Company/Entity | Review policy changes, exceptions, outcomes | Exportable evidence via Epic E |

Source(s): `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (Permissions and SoD notes), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`.

### Functional requirements (epic-level; module-level detail lives in Feature FRDs)
#### FRD-D-REQ-001 — Deterministic scheduling with timezone correctness (multi-site)
- **Statement**: The system shall support publishing and operating schedules per location/timezone with DST-safe behavior and deterministic instance semantics.
- **Priority**: P0
- **Acceptance criteria**:
  - Schedules are anchored to location timezone and handle DST edges without ambiguous/double instances.
  - Schedule edits affect future instances only by default and do not rewrite historical attendance/charges.
- **Error/edge handling**: Invalid timezone or schedule definitions are rejected at publish/validation time with structured errors.
- **Audit events required**: `schedule.created/updated` (scope, actor, reason where required).
- **Data touched**: Schedule definitions; session instances/availability; location timezone.
- **Dependencies**: Org hierarchy timezone invariant; UOM time module; exports (Epic E).
- **Source(s)**: `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (Class schedule publishing acceptance criteria), `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (location timezone invariant).
- **Related business rules**: BR-0019, BR-0022

#### FRD-D-REQ-002 — Concurrency-safe capacity and booking confirmation
- **Statement**: The system shall enforce capacity and resource/staff constraints deterministically at booking confirmation, preventing oversell and double-booking under concurrent traffic.
- **Priority**: P0
- **Acceptance criteria**:
  - Capacity enforcement is consistent across channels (Member/POS/Admin).
  - Concurrency controls prevent oversell; retries are idempotent.
- **Error/edge handling**: When conflicts are detected, system returns deterministic conflict semantics and does not create partial bookings.
- **Audit events required**: `booking.created` (channel), attendance events as applicable.
- **Data touched**: Booking records; capacity consumption; resource/staff allocations; holds/locks (conceptual).
- **Dependencies**: UOM modules; CTO concurrency posture (holds/locking).
- **Source(s)**: `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (Capacity & roster), `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (scheduling concurrency mitigations).
- **Related business rules**: BR-0017, BR-0019, BR-0021

#### FRD-D-REQ-003 — Policy rules, precedence, and explainability
- **Statement**: The system shall support defining policy packs and applying deterministic precedence (org → site → template → offering override → admin exception) with an effective policy viewer for explainability.
- **Priority**: P0
- **Acceptance criteria**:
  - Precedence is deterministic and explainable (“effective policy source” visible).
  - Policy enforcement is consistent across channels.
  - Policy changes are audited and apply forward (do not rewrite historical charges).
- **Error/edge handling**: If precedence resolution is ambiguous, system must choose deterministic tie-breakers or block with explicit error; unresolved ambiguity is an open decision.
- **Audit events required**: `policy.created/updated`, `policy.applied_to_scope`.
- **Data touched**: Policy definitions; policy attachments; effective policy resolution metadata.
- **Dependencies**: UOM policy attachment model; audit pipeline (Epic E).
- **Source(s)**: `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (Policy rules & precedence), `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (policy explainability invariant).
- **Related business rules**: BR-0020, BR-0022

#### FRD-D-REQ-004 — Policy outcomes executed via UCE (no silent mutation)
- **Statement**: The system shall apply late cancel/no-show (and related) outcomes deterministically and record any economic impact via UCE charges/adjustments with idempotent processing.
- **Priority**: P0
- **Acceptance criteria**:
  - Outcomes with economic impact are represented as UCE adjustments/charges (no silent mutation).
  - Each outcome links to a policy snapshot/reference for explainability.
  - Retries do not duplicate fees/credits.
- **Error/edge handling**: If downstream payment collection fails, economic truth remains recorded; system surfaces unpaid state rather than altering totals.
- **Audit events required**: `booking.cancelled`, `attendance.no_show_recorded`, `adjustment.applied` (and related policy outcome events).
- **Data touched**: Policy outcome records; adjustments/refunds; policy snapshots.
- **Dependencies**: Epic E UCE; Epic C policy transparency UI.
- **Source(s)**: `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (Policy outcomes execution), `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (invariants: no silent mutation, idempotency, policy snapshot).
- **Related business rules**: BR-0022

#### FRD-D-REQ-005 — Permissioned exceptions/overrides with audit trail
- **Statement**: The system shall support permissioned overrides (waive fee, grant makeup, override prereq outcomes) with mandatory reason codes, audit trail, and optional approvals.
- **Priority**: P0
- **Acceptance criteria**:
  - Unauthorized users cannot apply exceptions.
  - Exceptions are visible in booking history and exports as separate facts/dimensions.
  - Money-impacting exceptions are captured via UCE adjustments/refunds.
- **Error/edge handling**: Approval gating (if enabled) blocks until approved; denial is explicit and auditable.
- **Audit events required**: `policy.exception_applied`, approvals where applicable, and adjustment/refund events.
- **Data touched**: Exception records; reason codes; adjustments; audit logs.
- **Dependencies**: Unified User Model permissions; exports/audit evidence (Epic E).
- **Source(s)**: `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (Exceptions & overrides).
- **Related business rules**: BR-0010

### Workflows / user journeys (epic)
1. Publish schedule (location/timezone) → members book → capacity enforced.
2. Staff check-in/no-show marking → policy outcome applied → member sees “why” and receipt linkage.
3. Manager applies exception with reason code → audit/export reflect delta.

Source(s): `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (flows).

### Data + domain model (functional view)
- **Key entities**: Schedules, session instances/availability, bookings, attendance outcomes, policy packs/attachments, policy outcomes, UCE charges/adjustments, audit events.
- **Invariants**:
  - Bookings pinned to OfferingVersion.
  - Capacity correctness enforced at confirmation.
  - Outcome execution is idempotent.

Source(s): `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (holds/locks; pinning), `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (policy snapshots), `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (timezone anchor).

### Integrations
- Messaging provider for notifications (Epic C/E).
- Optional calendar integration is explicitly open / later.

Source(s): `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (open questions), `BusinessRules_OutOfScope.md` (iCal deferred).

### Non-functional requirements (NFRs)
- **Security/privacy**: PHI-safe logging; least privilege; auditability of sensitive actions.
- **Reliability**: deterministic concurrency semantics; idempotent processing for outcomes and notifications.
- **Performance**: targets not specified in sources; capture as open question.

Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`, `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md`.

### Open questions / decisions needed
- Notify-only vs auto-promote waitlist (and payment capture strategy if auto-promote).  
  Owner: PM + Eng. Source(s): `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (decisions list), `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (waitlist open question).
- Schedule materialization horizon (60/90/180 days).  
  Owner: Eng + PM. Source(s): `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`.
- Policy precedence tie-breakers (Site vs Template conflicts).  
  Owner: PM + Eng. Source(s): `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (policy precedence open question).
- Minimum credit/makeup model for MVP.  
  Owner: PM + Finance Ops. Source(s): `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (policy outcomes open question), `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (scenarios).

### Traceability appendix
| Requirement ID | Source(s) | Related BR IDs |
|---|---|---|
| FRD-D-REQ-001 | `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (schedule publishing); `CPO_CTO_Organizational_Hierarchy_Spec.md` (timezone) | BR-0019 |
| FRD-D-REQ-002 | `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (capacity/roster); `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (concurrency) | BR-0017, BR-0021 |
| FRD-D-REQ-003 | `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (policy precedence); `PM_Unified_Offering_Model_Spec.md` (policy explainability) | BR-0020 |
| FRD-D-REQ-004 | `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (policy outcomes); `CPO_CTO_Unified_Charge_Engine_Spec.md` (no silent mutation/idempotency) | BR-0022 |
| FRD-D-REQ-005 | `ProductRequirements/Epics/Epic D - Lessons + Classes Excellence/02_Modules_and_Features.md` (exceptions/overrides) | BR-0010 |

### Change log
- 2026-01-21 — Initial draft created from epic + core construct + exec sources — Product Analyst


