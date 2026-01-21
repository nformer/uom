## FRD: Epic A — Unified Offering Model (catalog + publish + versioning)

### Header
- **Version/date**: v0.1 — 2026-01-21
- **Owner**: Product Analyst
- **Status**: Draft
- **Epic**: A
- **Related Feature FRDs (this repo)**: `ProductRequirements/FRDs/Epic A - Unified Offering Model/` (one per module; see document list in generator plan)

### Sources (primary)
- `ProductRequirements/Epics/Epic A - Unified Offering Model/00_Epic_Overview.md`
- `ProductRequirements/Epics/Epic A - Unified Offering Model/01_Capability_Slices.md`
- `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md`
- `ProductRequirements/Epics/Epic A - Unified Offering Model/03_PRD.md`
- Core constructs (link; do not redefine):
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
- Canonical business rules:
  - `BusinessRules_InScope.md`
  - `BusinessRules_ByModule.md`
  - `BusinessRules_OutOfScope.md`
- CTO constraints:
  - `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md`
  - `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`

### Scope
#### Goals
- Provide a governed catalog for everything sellable/bookable/rentable (Offerings) with publish-time validation and immutable version pinning (“as-sold/as-booked”).
- Support multi-site publication (publish to Locations; Departments optional) without duplicating offerings per location.
- Ensure channel visibility (Web/POS/Admin) is a discoverability gate only and is auditable.

#### Non-goals (guardrails)
- Any capability not explicit in Epic A sources (or CoreConstructs) is out of scope for this epic.
- Retroactive re-pinning of historical bookings/orders/charges to newer versions.
- Channel-specific semantics that diverge reporting truth (channel is a dimension/visibility gate only).

#### In-scope vs out-of-scope reconciliation (BusinessRules)
- **In-scope BRs (non-exhaustive, key)**: BR-0003 (Everything is an Offering), BR-0004 (Publish governance), BR-0005 (Immutable OfferingVersion pinning), BR-0010 (Append-only audit), BR-0002 (Org attribution boundaries).  
  Source(s): `BusinessRules_InScope.md`, `BusinessRules_ByModule.md`
- **Out-of-scope BR reminders** (do not implement as part of this epic): BR-0027 (group accounts), BR-0028 (full merge UX), etc.  
  Source(s): `BusinessRules_OutOfScope.md`

### Actors, roles, permissions (RBAC/ABAC scopes)
| Actor/Role | Scope (ABAC) | Allowed actions (Epic A) | Notes |
|---|---|---|---|
| Company Admin | Company | Create/edit drafts, validate, publish/retire offerings; manage category dimension list | Separation of duties recommended vs Finance/Security |
| Location Manager | Location (or delegated) | Create/edit drafts and publish within allowed scopes | Exact cross-location publish permission is tenant policy |
| Finance Admin | Business Entity (typical) | Manage tax/revenue categories (where permitted); view offering versions | SoD: finance controls may gate revenue/tax changes |
| Security Admin | Company | Manage who can publish cross-location; manage audit access | SoD: separate from finance |
| Auditor (read-only) | Company/Entity (as permitted) | View audit history and version history | Export via Epic E tooling |
| Front Desk | Location | Read-only discoverability + view effective OfferingVersion identifiers | No mutation required in Epic A |

Source(s): `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Permissions per module), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` (role taxonomy), `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (scope boundaries).

### Functional requirements (epic-level; module-level detail lives in Feature FRDs)
> **Note**: Detailed requirements per module are captured in Feature FRDs under `ProductRequirements/FRDs/Epic A - Unified Offering Model/`. This Epic FRD records the epic-level system invariants and cross-module requirements to avoid duplication.

#### FRD-A-REQ-001 — Offering as canonical sellable/bookable primitive
- **Statement**: The system shall represent everything sellable/bookable/rentable as an `Offering` with an immutable `OfferingVersion` used by downstream transactions (“as-sold/as-booked”).
- **Priority**: P0
- **Acceptance criteria**:
  - Bookings/orders/charges reference exactly one `OfferingVersion` and that reference never changes.
  - Future offering changes create a new draft version and a new published version.
- **Error/edge handling**: If a downstream operation attempts to reference an unpublished/draft version, the request is rejected with a deterministic validation error.
- **Audit events required**: `offering.version_published` at publish; downstream events reference `offering_version_id`.
- **Data touched**: Offering, OfferingVersion, module attachments (conceptual), downstream references.
- **Dependencies**: Core UOM spec; Epic E UCE; Epic D scheduling; Epic B POS; Epic C member receipts.
- **Source(s)**: `ProductRequirements/Epics/Epic A - Unified Offering Model/00_Epic_Overview.md` (MVP acceptance), `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (glossary, lifecycle), `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (OfferingVersion invariants).
- **Related business rules**: BR-0003, BR-0005

#### FRD-A-REQ-002 — Publish-time governance for reporting correctness
- **Statement**: The system shall block publish unless category + tax category + revenue category (and required type modules) are set, preventing “unreportable offerings.”
- **Priority**: P0
- **Acceptance criteria**:
  - Publish is blocked server-side when any required field is missing.
  - Validation output distinguishes blockers vs warnings.
- **Error/edge handling**: Publish returns structured blocker list; UI must not bypass.
- **Audit events required**: `offering.publish_blocked` (if implemented), `offering.version_published` includes warnings acknowledged.
- **Data touched**: OfferingVersion publish fields; validation results; audit events.
- **Dependencies**: Reporting dimensions; audit pipeline (Epic E).
- **Source(s)**: `ProductRequirements/Epics/Epic A - Unified Offering Model/01_Capability_Slices.md` (Capability 1), `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Publish gating), `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (publish validation rules).
- **Related business rules**: BR-0004, BR-0010

#### FRD-A-REQ-003 — Multi-site publication model (Locations; Departments optional)
- **Statement**: The system shall support publishing Offerings to one or more Locations, and optionally Departments if enabled, with bulk scope changes that never rewrite historical facts.
- **Priority**: P0
- **Acceptance criteria**:
  - Multi-site publication is supported day one.
  - Publication scope changes affect future discoverability/sales only.
- **Error/edge handling**: Invalid scopes (e.g., department spanning multiple locations, if disallowed) are rejected with deterministic validation errors.
- **Audit events required**: `offering.publication_scope_changed` (locations added/removed; reason).
- **Data touched**: Publication mappings (offering/version → location[/department]); org scope objects.
- **Dependencies**: Org hierarchy boundaries; downstream availability checks.
- **Source(s)**: `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Multi-site publication & rollout), `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (scope model and open questions re departments).
- **Related business rules**: BR-0002, BR-0005

#### FRD-A-REQ-004 — Channel visibility as discoverability gate
- **Statement**: The system shall support per-offering channel visibility (Web/POS/Admin) as a discoverability gate enforced server-side, without changing transaction semantics.
- **Priority**: P0
- **Acceptance criteria**:
  - Disabled channels cannot sell/book the offering.
  - Channel visibility changes to a published offering result in a new `OfferingVersion` (immutability preserved).
- **Error/edge handling**: Attempts to sell/book via a disabled channel return a deterministic “not available in channel” error.
- **Audit events required**: `offering.channel_visibility_changed` (before/after; reason).
- **Data touched**: Channel visibility flags on offering version; audit records.
- **Dependencies**: UCE channel dimension; identity permissions for who can change visibility.
- **Source(s)**: `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Catalog discoverability), `BusinessRules_ByModule.md` (Epic A notes on channel semantics).
- **Related business rules**: BR-0004

#### FRD-A-REQ-005 — Evidence-grade catalog governance audit trail (PHI-safe)
- **Statement**: The system shall emit append-only, PHI-safe audit events for privileged catalog actions (create/update/validate/publish/retire/version actions) and support filtered audit views for authorized roles.
- **Priority**: P0
- **Acceptance criteria**:
  - Every privileged action emits an audit event containing actor, scope, timestamp, and redacted before/after summary (no sensitive payloads).
  - Audit entries are exportable via Epic E export tooling.
- **Error/edge handling**: If audit write fails, privileged mutation must fail (atomicity expectation) or be captured via compensating evidence; exact behavior must be deterministic and documented.
- **Audit events required**: `offering.created`, `offering.updated`, `offering.version_published`, `offering.retired` (or archived), and scope/visibility changes.
- **Data touched**: AuditEvent store; offering metadata.
- **Dependencies**: Epic E audit log & evidence exports; HIPAA-like posture.
- **Source(s)**: `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Catalog governance audit trail), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (PHI-safe logging, append-only audit posture).
- **Related business rules**: BR-0010

### Workflows / user journeys (epic)
1. **Create offering → configure draft → validate → publish**
   - Happy path: template/type selected → draft edited → validation passes → publish with reason → new immutable `OfferingVersion` created.
   - Key edge cases: publish blocked (missing required fields/modules/sites/channels); publish warning acknowledgement required; permission denied (insufficient scope).
2. **Roll out to multiple locations**
   - Happy path: publish to multiple locations → later add/remove locations via bulk update → audit trail preserved.
   - Key edge cases: department-level scoping ambiguity; variance/override flags (if supported) must be auditable.
3. **Diagnose transaction “as-sold” correctness**
   - Happy path: staff/auditor views transaction/booking → sees `OfferingVersion` and “effective source” identifiers.

Source(s): `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Primary flows), `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (lifecycle), `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (version pinning).

### Data + domain model (functional view)
- **Key entities**: `Offering`, `OfferingVersion` (immutable), publication mappings to `Location` (and optional `Department`), reporting dimensions (category/tax/revenue), audit events.
- **Invariants**:
  - Published versions immutable; edits create new draft and new publish.
  - Downstream references pin to one `OfferingVersion`.
  - Publication/visibility changes do not rewrite historical facts.

Source(s): `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`, `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md`, `BusinessRules_InScope.md` (BR-0005).

### Integrations (Epic A scope)
- **Internal**: Epic E (exports/audit evidence), Epic B/C/D consume OfferingVersion references.
- **External**: None required for core catalog publish/versioning (payments/messaging/access control are integration domains in other epics).

Source(s): `ProductRequirements/Epics/Epic A - Unified Offering Model/01_Capability_Slices.md` (dependencies/integrations), `ProductRequirements/Epics/Epic A - Unified Offering Model/00_Epic_Overview.md`.

### Non-functional requirements (NFRs)
- **Security/privacy**:
  - PHI-safe logging (no sensitive payloads in logs/audits by default).
  - Least privilege enforced via RBAC/ABAC scopes; privileged actions audited.
  Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`, `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
- **Auditability**:
  - Append-only audit events for privileged catalog actions; exportable evidence.
  Source(s): `BusinessRules_InScope.md` (BR-0010), `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md`
- **Reliability**:
  - Server-side validation is authoritative; publish operations must be deterministic and idempotent where retried.
  Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (idempotent integrations posture), `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`

### Risks & mitigations
- **Misconfiguration / “snowflake catalogs”**: mitigate with templates, server-side validation, and publish gating.
- **Reporting drift under change**: mitigate with immutable OfferingVersion pinning and as-sold dimension capture.
- **Multi-site governance friction**: mitigate with bulk tooling + audit trails + controlled variance (explicitly scoped).

Source(s): `ProductRequirements/Epics/Epic A - Unified Offering Model/00_Epic_Overview.md`, `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md`, `BusinessRules_ByModule.md`.

### Open questions / decisions needed
- **Department-level publication required for MVP?**
  - **Owner**: PM + Eng + Finance Ops
  - **Where to decide**: `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (open questions) + `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (publication scoping semantics)
  - **Source(s)**: `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Multi-site publication open question)
- **Site-scoped channel visibility needed in MVP vs org-wide?**
  - **Owner**: PM + Eng
  - **Where to decide**: `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (channel semantics)
  - **Source(s)**: `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Catalog discoverability open question)

### Traceability appendix
| Requirement ID | Source(s) | Related BR IDs |
|---|---|---|
| FRD-A-REQ-001 | `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md` (§2, §4); `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (OfferingVersion invariants) | BR-0003, BR-0005 |
| FRD-A-REQ-002 | `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Publish gating); `BusinessRules_InScope.md` | BR-0004, BR-0010 |
| FRD-A-REQ-003 | `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Multi-site publication); `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` | BR-0002, BR-0005 |
| FRD-A-REQ-004 | `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Catalog discoverability) | BR-0004 |
| FRD-A-REQ-005 | `ProductRequirements/Epics/Epic A - Unified Offering Model/02_Modules_and_Features.md` (Catalog governance audit trail); `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (PHI-safe logging) | BR-0010 |

### Change log
- 2026-01-21 — Initial draft created from epic + core construct + exec sources — Product Analyst


