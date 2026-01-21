## FRD: Epic E — Enterprise Controls + Data Portability

### Header
- **Version/date**: v0.1 — 2026-01-21
- **Owner**: Product Analyst
- **Status**: Draft
- **Epic**: E
- **Related Feature FRDs (this repo)**: `ProductRequirements/FRDs/Epic E - Enterprise Controls + Data Portability/` (one per module)

### Sources (primary)
- `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/00_Epic_Overview.md`
- `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/01_Capability_Slices.md`
- `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md`
- `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/03_PRD.md`
- Core constructs (link; do not redefine):
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
- Canonical business rules:
  - `BusinessRules_InScope.md`
  - `BusinessRules_ByModule.md`
  - `BusinessRules_OutOfScope.md`
- CTO/COO constraints:
  - `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`
  - `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md`
  - `Exec/COO/COO_Compliance_Open_Questions.md` (answered; SSO required; consent; health data; photo/ID; door logs; retention up to 7 years)
  - `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md`

### Scope
#### Goals
- Provide enterprise “wedge” controls required for multi-site chain procurement and daily ops:
  - UCE canonical Quote→Commit with refunds/adjustments (no silent edits) and reconciliation-first, idempotent exports.
  - Org hierarchy enforcement (Company→Business Entity→Location→Department) with finance-safe attribution and snapshot semantics.
  - SSO + RBAC/ABAC governance with separation of duties and evidence-grade audit logs/export.
  - Access control orchestration (gold set) with reconciliation, exception workflows, and door event log storage.
  - Implementation toolkit (migration/preflight/repair) and integration config/certification harness.
  - System admin governance tooling (break-glass, time-boxed elevation; impersonation only if allowed).

#### Non-goals (guardrails)
- Full GL/ERP (exports + hooks only).
- Supporting every access control vendor (gold set only).
- Persistent, un-audited superuser access (break-glass only).

Source(s): `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/00_Epic_Overview.md` (out of scope), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (break-glass posture), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md`.

### Actors, roles, permissions (RBAC/ABAC scopes)
| Actor/Role | Scope | Allowed actions (Epic E) | Notes |
|---|---|---|---|
| Company Admin | Company | Org setup, governance configuration (limited), view consolidated reporting (as permitted) | SoD recommended |
| Finance Admin | Business Entity | Exports, reconciliation, approvals for high-risk refunds/adjustments | Finance boundary |
| Security Admin | Company | SSO + role assignments; access reviews; audit access controls | SoD vs Finance |
| Auditor (read-only) | Company/Entity | View/export audit evidence; view exports | Downloads audited |
| IT/Security (tenant) | Company/Location | Configure access control vendor integrations | Least privilege |
| Implementation Admin | Company | Migration/import tooling; integration certification runs | Audit trail required |
| System/Platform Admin (internal) | Internal only | Break-glass support sessions, time-boxed, audited; impersonation only if allowed | No cross-tenant browsing |

Source(s): `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (Module map + permissions), `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` (internal roles posture), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (break-glass principles).

### Functional requirements (epic-level; module-level detail lives in Feature FRDs)
#### FRD-E-REQ-001 — UCE quote/commit invariants (economic truth layer)
- **Statement**: The system shall implement UCE Quote→Commit producing deterministic line items and immutable committed charges with policy snapshots; post-commit changes occur only via refunds/adjustments referencing originals.
- **Priority**: P0
- **Acceptance criteria**:
  - Quote deterministic; Commit immutable and independent of payment outcome.
  - No silent mutation; refunds/adjustments reference original line items; over-refunds prevented.
  - Idempotency keys required on commit/adjust/refund flows.
- **Error/edge handling**: Retry safety prevents duplicate commits/fees; failures produce explicit states rather than rewriting totals.
- **Audit events required**: `charge.committed`, `refund.issued`, `adjustment.applied` (and approvals where configured).
- **Data touched**: Charge, ChargeLineItem, policy snapshot references, adjustment/refund artifacts.
- **Dependencies**: Epic A version pinning; Epic B POS; Epic D policy outcomes.
- **Source(s)**: `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md` (principles/invariants), `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (UCE modules).
- **Related business rules**: BR-0010

#### FRD-E-REQ-002 — Org hierarchy enforcement and finance-safe attribution
- **Statement**: The system shall enforce Company→Business Entity→Location→Department and require every committed financial record be attributed to exactly one Business Entity, immutable post-commit, with snapshot semantics preserving historical correctness.
- **Priority**: P0
- **Acceptance criteria**:
  - Each location assigned to exactly one business entity and has a timezone.
  - Charges/refunds/adjustments preserve business entity attribution and do not re-resolve dynamically for history.
- **Error/edge handling**: Go-live/preflight blocks missing entity assignment; invalid org changes require explicit governance and audit.
- **Audit events required**: org change events (`org.*`), plus evidence exports and role changes as applicable.
- **Data touched**: Org objects; immutable snapshot keys in facts/exports.
- **Dependencies**: Reporting/exports; scheduling timezone anchor.
- **Source(s)**: `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (invariants, reporting enforceability), `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (Org hierarchy admin).
- **Related business rules**: BR-0002

#### FRD-E-REQ-003 — SSO + RBAC/ABAC governance and separation of duties
- **Statement**: The system shall support staff/admin SSO (OIDC/SAML) as MVP and enforce RBAC + ABAC scopes (company/entity/location[/department]) with separation-of-duties role templates and audited privileged changes.
- **Priority**: P0
- **Acceptance criteria**:
  - SSO required for MVP; configuration and role changes audited.
  - Roles are scoped; least privilege enforced consistently across surfaces.
- **Error/edge handling**: Unauthorized access is denied deterministically; access review evidence export supports periodic controls.
- **Audit events required**: `admin.role_changed`, `sso.config_changed`.
- **Data touched**: Role assignments; SSO config metadata; audit records.
- **Dependencies**: Unified User Model; org hierarchy scopes.
- **Source(s)**: `Exec/COO/COO_Compliance_Open_Questions.md` (Q5 answered), `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (SSO + RBAC/ABAC module), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (least privilege).
- **Related business rules**: BR-0007, BR-0009

#### FRD-E-REQ-004 — Audit logs and evidence exports (append-only; PHI-safe)
- **Statement**: The system shall produce append-only audit logs for privileged actions, support searchable audit views, and export audit evidence with audited downloads, using PHI-safe logging practices.
- **Priority**: P0
- **Acceptance criteria**:
  - “Who changed what, where, and why” is answerable for privileged actions.
  - Audit exports are access-controlled; downloads audited.
  - Retention configurable up to 7 years max, locality dependent.
- **Error/edge handling**: Missing audit evidence is a stop-ship for sensitive domains (refunds, overrides, role changes, access exceptions).
- **Audit events required**: `export.job_created/generated/downloaded`, `audit.viewed/exported` (if implemented), plus module-specific audit events.
- **Data touched**: AuditEvent store; export artifacts; retention config.
- **Dependencies**: Storage and retention controls; break-glass governance.
- **Source(s)**: `BusinessRules_InScope.md` (BR-0010), `Exec/COO/COO_Compliance_Open_Questions.md` (Q8 answered), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (audit posture; PHI-safe logs).
- **Related business rules**: BR-0010

#### FRD-E-REQ-005 — Access control orchestration + door event logs + exception workflows
- **Statement**: The system shall support an initial access control vendor gold set with idempotent provisioning, reconciliation (“in sync/out of sync”), time-bound exception workflows, and door event log storage with retention controls.
- **Priority**: P0
- **Acceptance criteria**:
  - Vendor adapters constrained to gold set; provisioning retry-safe/idempotent.
  - Exceptions are time-bound, scoped, and fully audited.
  - Door event logs stored (who entered when) with least-privilege access and audited access.
- **Error/edge handling**: Vendor outages surface as “out of sync” and queue/DLQ states; no silent bypass without audited exception.
- **Audit events required**: `access.exception_requested/granted/denied`, `integration.config_changed`, sync success/failure events.
- **Data touched**: Entitlements, sync status, device health, door event logs, audit events.
- **Dependencies**: Vendor APIs; worker orchestration; retention policy.
- **Source(s)**: `Exec/COO/COO_Compliance_Open_Questions.md` (Q7 answered), `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (Access control modules), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (gold set decision).
- **Related business rules**: BR-0010

#### FRD-E-REQ-006 — Migration/implementation toolkit and integration certification harness
- **Statement**: The system shall provide migration/import tooling with preflight validation and repair/rollback steps, and provide integration configuration + certification tooling for gold-set vendors with evidence artifacts.
- **Priority**: P0
- **Acceptance criteria**:
  - Preflight blocks missing entity attribution and missing required offering publish fields.
  - Migration jobs are auditable; reruns avoid duplication where possible.
  - Certification tests are repeatable; results retained as evidence; secrets never logged.
- **Error/edge handling**: Partial failures provide explicit remediation steps; certification failures block go-live for dependent capabilities.
- **Audit events required**: `migration.job_created/completed`, `integration.config_changed`, certification run events.
- **Data touched**: Migration job logs/mapping tables; integration config metadata; evidence artifacts.
- **Dependencies**: All epics’ data models; job orchestration; storage.
- **Source(s)**: `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (Migration toolkit; Integration certification), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (vendor certification artifacts).
- **Related business rules**: BR-0001, BR-0010

#### FRD-E-REQ-007 — System admin governance tooling (break-glass; time-boxed; audited)
- **Statement**: The platform shall enforce break-glass-only internal support access with approval workflows, time-boxed sessions, PHI-safe observability, and full auditing; impersonation is allowed only if explicitly approved by policy.
- **Priority**: P0
- **Acceptance criteria**:
  - Elevation requires request→approval and auto-expires.
  - All actions in elevated sessions are audited with actor, tenant, scope, and reason.
  - No cross-tenant browsing; tenant isolation preserved.
- **Error/edge handling**: If approval cannot be obtained, support cannot proceed with privileged actions; alternative workflows must be logged as open questions.
- **Audit events required**: break-glass requested/approved/started/ended; impersonation started/ended (if enabled).
- **Data touched**: Support session records; audit logs; access policies.
- **Dependencies**: Unified User Model internal roles; HIPAA-like posture.
- **Source(s)**: `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (System admin governance tooling), `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (break-glass principles).
- **Related business rules**: BR-0007, BR-0010

### Workflows / user journeys (epic)
1. Quote→Commit → payment attempts → refund/adjust → exports reconcile.
2. Configure org hierarchy → configure SSO → assign scoped roles → audit evidence export.
3. Configure access control vendor → provisioning jobs → reconciliation → exception workflows → door event logs stored.
4. Implementation import → preflight → run → repair/rollback; certification tests retained as evidence.
5. Internal support break-glass → time-boxed session → audited actions.

Source(s): `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (module flows).

### Data + domain model (functional view)
- **Key entities**: UCE charges/line items/refunds/adjustments; org hierarchy objects; role assignments; audit events; export artifacts; access control entitlements/sync status/door event logs; migration jobs; support sessions.
- **Invariants**:
  - Tenant isolation; finance boundary at Business Entity; immutable “as-sold/as-booked” snapshots in facts.
  - Append-only audit; PHI-safe logging; idempotent integrations/exports.

Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`, `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`, `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`.

### Integrations
- IdP (SSO): Entra or equivalent (OIDC/SAML).
- Payments processors/refund APIs (token-only).
- Access control vendors (gold set).
- Messaging provider (gold set) for operational notifications.
- BI/accounting export targets (exports/connectors).

Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (critical decisions; gold set), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (vendor program).

### Non-functional requirements (NFRs)
- **Security/privacy**: HIPAA-like posture; encryption in transit/at rest; least privilege; PHI-safe logs; vendor/subprocessor governance.
- **Auditability/evidence**: append-only audit logs; exportable evidence; audited downloads; retention up to 7 years max.
- **Reliability**: idempotent exports; retries/DLQ; reconciliation-first views; integration certification harness.

Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`, `Exec/COO/COO_Compliance_Open_Questions.md`, `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md`.

### Open questions / decisions needed
- Gold set vendor selection for access control, payments, messaging. Owner: CTO + COO/Legal. Source(s): `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (decision #8), `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md` (vendor program).
- Impersonation allowed for pilots and prohibited actions during impersonation. Owner: COO/Legal + Security + CTO. Source(s): `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` (impersonation decision), `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (System admin module).
- Export formats required (CSV-only vs API). Owner: PM + Eng + Finance Ops. Source(s): `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (Exports open question).

### Traceability appendix
| Requirement ID | Source(s) | Related BR IDs |
|---|---|---|
| FRD-E-REQ-001 | `CPO_CTO_Unified_Charge_Engine_Spec.md` (invariants); `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` | BR-0010 |
| FRD-E-REQ-002 | `CPO_CTO_Organizational_Hierarchy_Spec.md` (invariants/reporting enforceability) | BR-0002 |
| FRD-E-REQ-003 | `Exec/COO/COO_Compliance_Open_Questions.md` (Q5); `ProductRequirements/Epics/Epic E - .../02_Modules_and_Features.md` | BR-0007, BR-0009 |
| FRD-E-REQ-004 | `BusinessRules_InScope.md` (BR-0010); `Exec/COO/COO_Compliance_Open_Questions.md` (Q8) | BR-0010 |
| FRD-E-REQ-005 | `Exec/COO/COO_Compliance_Open_Questions.md` (Q7); `ProductRequirements/Epics/Epic E - .../02_Modules_and_Features.md` | BR-0010 |
| FRD-E-REQ-006 | `ProductRequirements/Epics/Epic E - .../02_Modules_and_Features.md` (migration/certification) | BR-0001, BR-0010 |
| FRD-E-REQ-007 | `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (break-glass); `ProductRequirements/Epics/Epic E - .../02_Modules_and_Features.md` (system admin tooling) | BR-0007, BR-0010 |

### Change log
- 2026-01-21 — Initial draft created from epic + core construct + exec sources — Product Analyst


