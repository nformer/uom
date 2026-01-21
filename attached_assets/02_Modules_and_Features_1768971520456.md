## Required structure for `02_Modules_and_Features.md`

### 1) Epic summary (PM voice)
- **What the epic delivers**
  - **Unified Charge Engine (UCE)** as canonical Quote → Commit + adjustments/refunds (reconciliation-first, idempotent exports). **(Known/Likely)**
  - **Multi-site governance controls**: enforced org hierarchy boundaries, SSO/RBAC/ABAC, separation-of-duties, and audit evidence. **(Known/Likely)**
  - **Access control orchestration** for an initial “gold set” vendor set: provisioning, device health, exception workflows, and reconciliation. **(Known/Likely)**
  - **Governance-grade reporting/exports + implementation tooling** (migration, preflight, repair, and export controls). **(Known/Likely)**
- **Why it matters**
  - This is the chain wedge: CFO/COO trust comes from reconciliation-first exports, entity boundaries, and evidence-grade auditability—key to $20K+ ACV procurement and reducing switching risk. **(Known/Likely)**
- **Primary surfaces**
  - Admin Console
  - System Admin Console
  - Integrations/Backoffice Jobs
  - POS/Front Desk (read-only finance context + exception prompts)
  - Member Portal/App (receipts and transparency read-only)
- **Primary primitives referenced**
  - `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
  - `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md`

### 2) Module map (table)
| Module name | Purpose (JTBD) | Primary persona(s) | Surface(s) | Key dependencies | MVP priority |
|---|---|---|---|---|---|
| UCE quote & commit | Produce deterministic line items and immutable committed charges | Front Desk, System | POS/Front Desk, Admin Console | UCE, UOM | Must |
| Adjustments & refunds | Post-commit changes via traceable adjustments/refunds only | Finance Admin, Location Manager | Admin Console, POS/Front Desk | UCE | Must |
| Reconciliation views | Reconcile charge truth to payments/settlements and deltas | Finance Admin | Admin Console | UCE, payments integrations | Must |
| Idempotent exports | Generate additive, idempotent exports for BI/accounting | Finance Admin, Auditor | Admin Console, Backoffice Jobs | UCE, Org Hierarchy | Must |
| Org hierarchy admin | Manage Company→Entity→Location→Department with snapshot semantics | Company Admin, Finance Admin | Admin Console | Org Hierarchy | Must |
| SSO + RBAC/ABAC governance | Least privilege, scopes, SoD, access reviews | Security Admin | Admin Console | User Model, HIPAA posture | Must |
| Audit log & evidence exports | Evidence-grade audit events, export/download audits | Auditor, Security Admin | Admin Console, Backoffice Jobs | HIPAA posture | Must |
| Access control orchestration | Keep entitlements aligned to door rules; reconcile “in sync/out of sync” | IT/Security, Location Manager | Admin Console, Backoffice Jobs | Access control vendors | Must |
| Exception workflows for access control | Staff-operable exceptions with full audit | Front Desk, Location Manager | POS/Front Desk, Admin Console | User Model, audit | Must |
| Migration & implementation toolkit | Preflight, import, rollback/repair for core objects | Implementation Admin | Admin Console, System Admin Console, Backoffice Jobs | Migration spec (Epic E), Org/UOM/UCE | Must |
| System admin governance tooling | Break-glass, time-boxed elevation, impersonation policy, support operations | Internal Support, Platform Admin | System Admin Console | User Model, HIPAA posture | Must |
| Integration config & certification | Configure vendors (payments/access control/messaging) and validate | Implementation Admin, IT/Security | Admin Console, System Admin Console | Integrations | Must |

### 3) Module breakdown (repeat per module)

#### 3.1) Module: UCE quote & commit
- **Problem / JTBD**
  - Compute and record “economic truth” consistently, even when unpaid/comp/pay-later. **(Known)**
- **In scope (features)**
  - Quote returns deterministic line items. **(Known/Likely)**
  - Commit persists immutable charge + line items + policy snapshot reference. **(Known/Likely)**
  - Charge line items include required dimensions: tenant/site/channel/offering/version/type/category/revenue/tax. **(Known/Likely)**
  - Idempotency keys required on commit paths. **(Known/Likely)**
  - Charge detail view (as receipt-of-value). **(Likely)**
- **Out of scope**: Using payment provider as source of truth for value. **(Known)**
- **Primary screens / flows**
  - POS/Admin: Quote → Commit → Receipt
  - Admin: Charge detail view
- **Permissions**
  - **Tenant roles**:
    - Front Desk: create charges within location scope. **(Likely)**
    - Finance Admin/Auditor: view charges within entity/company scope. **(Likely)**
  - **System/Platform Admin**: no direct mutations; support uses break-glass tooling. **(Likely)**
- **Audit events (minimum)**
  - `charge.committed` (actor/channel/scope) **(Likely)**
- **Acceptance criteria**
  - Deterministic quote/immutable commit invariants hold. **(Known/Likely)**
  - Charge exists independent of payment success. **(Known)**
  - “As-sold” attributes are captured and do not change. **(Likely)**
  - Multi-site day one: charge attributed to exactly one Business Entity and immutable post-commit. **(Known/Likely)**
- **Reporting/exports**
  - Export includes charges and line items with stable keys. **(Known/Likely)**
- **Dependencies / integration touchpoints**
  - Payments integration references charge IDs. **(Known)**
- **Open questions**
  - None. **(Assumption)**

#### 3.2) Module: Adjustments & refunds
- **Problem / JTBD**
  - Correct and reverse value without rewriting history; stay reconcilable. **(Known/Likely)**
- **In scope (features)**
  - Adjustments reference original line items; reason codes required. **(Known/Likely)**
  - Refunds reference original line items; partial supported. **(Known/Likely)**
  - Optional approval hooks for high-risk actions. **(Likely)**
  - Prevent over-refunds beyond original value. **(Likely)**
- **Out of scope**: Editing committed charges. **(Known)**
- **Primary screens / flows**
  - Admin: Charge → Apply adjustment
  - Admin: Charge → Issue refund
  - Admin: Approval queue (if configured) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Location Manager: adjustments/refunds within threshold. **(Likely)**
    - Finance Admin: high-value refunds; entity oversight. **(Likely)**
    - Auditor: read-only. **(Likely)**
  - **System/Platform Admin**: cannot bypass tenant approvals; support only with explicit tenant approval and full audit. **(Likely)**
- **Audit events (minimum)**
  - `adjustment.applied` (reason, actor) **(Known/Likely)**
  - `refund.issued` (reason, actor) **(Known/Likely)**
  - `refund.approved` / `adjustment.approved` (if approvals enabled) **(Likely)**
- **Acceptance criteria**
  - Post-commit changes occur only via adjustments/refunds referencing originals. **(Known/Likely)**
  - Every action is reason-coded and auditable. **(Known/Likely)**
  - Refund business_entity_id matches original charge business_entity_id. **(Likely)**
- **Reporting/exports**
  - Exports are additive (new facts); idempotent. **(Likely)**
- **Dependencies / integration touchpoints**
  - Payment processor refund APIs where applicable. **(Likely)**
- **Open questions**
  - Approval thresholds by early chain pilots. **(Likely/Open)**

#### 3.3) Module: Reconciliation views
- **Problem / JTBD**
  - Finance ops must reconcile charge totals to settlements/refunds and identify mismatches. **(Known/Likely)**
- **In scope (features)**
  - Daily closeout summary by site/entity: charges, payments, refunds, adjustments. **(Likely)**
  - “In sync/out of sync” flags and drilldowns. **(Likely)**
  - Reconciliation filters by location, entity, date, provider. **(Likely)**
- **Out of scope**: Full GL posting. **(Known)**
- **Primary screens / flows**
  - Admin: Reconciliation dashboard → drill into mismatch
  - Admin: Charge detail → payment/settlement refs
- **Permissions**
  - **Tenant roles**:
    - Finance Admin: view reconciliation for assigned entities. **(Likely)**
    - Auditor: view reconciliation read-only. **(Likely)**
  - **System/Platform Admin**: can assist via break-glass; no edits to finance facts. **(Likely)**
- **Audit events (minimum)**
  - `reconciliation.viewed` (optional) **(Assumption)**
  - `export.generated` / `export.downloaded` (for reconciliation artifacts) **(Likely)**
- **Acceptance criteria**
  - Reconciliation totals are explainable (what changed via refunds/adjustments). **(Likely)**
  - Views are partitionable by Business Entity. **(Known/Likely)**
  - Data is PHI-safe in logs and exports are access-controlled. **(Known/Likely)**
- **Reporting/exports**
  - Reconciliation exports include stable keys and totals; idempotent reruns. **(Likely)**
- **Dependencies / integration touchpoints**
  - Payment settlement feeds (partner/provider). **(Likely)**
- **Open questions**
  - Minimum settlement reporting availability by chosen processor. **(Assumption/Open)**

#### 3.4) Module: Idempotent exports
- **Problem / JTBD**
  - Provide BI/accounting exports that reconcile and can be re-run safely. **(Known/Likely)**
- **In scope (features)**
  - Export charges, line items, refunds, adjustments, payments with stable keys. **(Known/Likely)**
  - Additive corrections only (no destructive rewrites). **(Likely)**
  - Partition exports by Business Entity and date range. **(Known/Likely)**
  - Audit generation + download. **(Known/Likely)**
  - Role-gated export scopes. **(Known/Likely)**
- **Out of scope**: Building a BI warehouse UI. **(Assumption)**
- **Primary screens / flows**
  - Admin: Exports → configure job → run → download
  - Backoffice: scheduled export jobs
- **Permissions**
  - **Tenant roles**:
    - Finance Admin: create/run exports for entity scope. **(Likely)**
    - Auditor: download/view exports read-only. **(Likely)**
    - Security Admin: controls export access and retention policy. **(Likely)**
  - **System/Platform Admin**: support export regeneration only under break-glass and customer approval. **(Likely)**
- **Audit events (minimum)**
  - `export.job_created` / `export.generated` / `export.downloaded` **(Known/Likely)**
- **Acceptance criteria**
  - Exports are idempotent (same parameters → same keys; re-run safe). **(Likely)**
  - Exports include required dimensions (tenant/site/channel/offering/version/type/category/revenue/tax). **(Known/Likely)**
  - Export access is least-privilege and fully audited. **(Known/Likely)**
  - Exports are PHI-safe by default (no sensitive payloads unless explicitly scoped). **(Likely)**
- **Reporting/exports**
  - This module is the export surface; dashboards are out of scope. **(Known/Likely)**
- **Dependencies / integration touchpoints**
  - Optional partner connectors to BI/accounting. **(Known/Likely)**
- **Open questions**
  - Required export formats (CSV only vs API). **(Assumption/Open)**

#### 3.5) Module: Org hierarchy admin
- **Problem / JTBD**
  - Enforce finance-safe boundaries and correct attribution for all facts/exports. **(Known/Likely)**
- **In scope (features)**
  - Manage Company → Business Entity → Location → Department objects. **(Known/Likely)**
  - Assign each location to exactly one business entity. **(Known/Likely)**
  - Capture location timezone (scheduling anchor). **(Known/Likely)**
  - Block invalid go-live configs (location missing entity assignment). **(Likely)**
  - Support effective-dated location→entity moves with approvals (future). **(Likely/Assumption)**
- **Out of scope**: Allowing transactions to span multiple business entities. **(Known/Guardrail)**
- **Primary screens / flows**
  - Admin: Org setup → Entities/Locations/Departments
  - Admin: Location detail → Entity assignment + timezone
- **Permissions**
  - **Tenant roles**:
    - Company Admin: manage org structure. **(Likely)**
    - Finance Admin: manage entity finance settings and review changes. **(Likely)**
    - Security Admin: scope-based access and approvals. **(Likely)**
  - **System/Platform Admin**: can assist only under break-glass; org changes are tenant-owned. **(Likely)**
- **Audit events (minimum)**
  - `org.entity_created/updated` / `org.location_created/updated` / `org.department_created/updated` **(Likely)**
  - `org.location_entity_changed` (if supported) **(Likely)**
- **Acceptance criteria**
  - Every committed financial record is attributed to exactly one Business Entity and immutable post-commit. **(Known/Likely)**
  - Snapshot semantics ensure reporting correctness under org changes. **(Known/Likely)**
- **Reporting/exports**
  - Org dimension exports (entity/location/department). **(Likely)**
- **Dependencies / integration touchpoints**
  - None required; feeds all other modules. **(Known)**
- **Open questions**
  - Department spanning multiple locations (v1 stance). **(Assumption/Open; spec recommends no)**

#### 3.6) Module: SSO + RBAC/ABAC governance
- **Problem / JTBD**
  - Least privilege and auditability are procurement blockers for chains; must be built-in. **(Known/Likely)**
- **In scope (features)**
  - SSO for staff/admin (OIDC/SAML) via IdP integration. **(Likely)**
  - Role templates + scoped assignments (company/entity/location/department). **(Known/Likely)**
  - Separation-of-duties role splits (security vs finance vs ops). **(Likely)**
  - Time-bound roles for contractors/temp access (optional). **(Likely)**
  - Access reviews export (privileged roles, inactive staff). **(Likely)**
- **Out of scope**: SCIM in MVP (GA hardening). **(Likely)**
- **Primary screens / flows**
  - Admin: SSO config
  - Admin: Users → Role assignments (scopes)
  - Admin: Access review export
- **Permissions**
  - **Tenant roles**:
    - Security Admin: manage SSO and role assignments. **(Known/Likely)**
    - Company Admin: general admin; recommended split from security/finance. **(Likely)**
    - Auditor: view audit logs and access review exports read-only. **(Likely)**
  - **System/Platform Admin**: not tenant admins; internal operator roles are separate (see module 3.11). **(Known/Likely)**
- **Audit events (minimum)**
  - `admin.role_changed` (grant/revoke, scope, actor, reason) **(Known/Likely)**
  - `sso.config_changed` **(Likely)**
- **Acceptance criteria**
  - Roles are scoped (location/entity) and enforced consistently across surfaces. **(Known/Likely)**
  - Privileged role changes are audited with reason. **(Known/Likely)**
  - PHI-safe logging and least privilege defaults. **(Known/Likely)**
- **Reporting/exports**
  - Export role assignments and access review evidence. **(Likely)**
- **Dependencies / integration touchpoints**
  - Partner: IdP (Entra or equivalent). **(Likely)**
- **Open questions**
  - SSO required for MVP pilots (chain) vs GA only. **(Likely/Open; User Model decision)**

#### 3.7) Module: Audit log & evidence exports
- **Problem / JTBD**
  - Produce evidence-grade traceability: who/what/where/why for sensitive actions. **(Known/Likely)**
- **In scope (features)**
  - Append-only audit events for: role changes, policy changes, refunds/adjustments, exports, integration config changes, access control exceptions. **(Known/Likely)**
  - Search and filter audit events by scope. **(Likely)**
  - Audit export (downloadable, access-controlled). **(Likely)**
  - Audit retention policy configuration (baseline). **(Assumption)**
- **Out of scope**: WORM/tamper-evidence guarantees in MVP UI (direction can be stated; GA hardening). **(Likely)**
- **Primary screens / flows**
  - Admin: Audit log → search/filter
  - Admin: Export audit evidence
- **Permissions**
  - **Tenant roles**:
    - Auditor: view/export audit logs (read-only). **(Likely)**
    - Security Admin: manage retention/access to audit exports. **(Likely)**
  - **System/Platform Admin**: cannot delete/alter tenant audit logs; internal audit logs separate. **(Likely)**
- **Audit events (minimum)**
  - `audit.exported` / `audit.viewed` **(Assumption)**
  - (All other modules emit their own required audit events.) **(Known/Likely)**
- **Acceptance criteria**
  - “Who changed what, where, and why” is answerable for all privileged actions. **(Known/Likely)**
  - Exports/downloads are audited. **(Known/Likely)**
  - PHI-safe log content: no sensitive payloads captured. **(Known/Likely)**
- **Reporting/exports**
  - Audit export is idempotent per run id, with hashes if enabled. **(Likely)**
- **Dependencies / integration touchpoints**
  - Storage for exports; optional WORM for GA. **(Likely)**
- **Open questions**
  - Audit retention requirement for procurement (1y vs 7y). **(Assumption/Open; appears in multiple specs)**

#### 3.8) Module: Access control orchestration
- **Problem / JTBD**
  - Keep member status/entitlements aligned to door rules reliably; prove “in sync/out of sync.” **(Known/Likely)**
- **In scope (features)**
  - Gold set vendor adapters (initial 1–2). **(Known/Likely)**
  - Idempotent provisioning/deprovisioning events. **(Known/Likely)**
  - Device health ingestion (basic) and reconciliation view. **(Likely)**
  - “In sync/out of sync” per member/device/site. **(Likely)**
- **Out of scope**: Supporting every access control vendor. **(Known/Likely)**
- **Primary screens / flows**
  - Admin: Access Control → Vendor config
  - Admin: Reconciliation dashboard → drill down
  - Backoffice: sync jobs + DLQ triage
- **Permissions**
  - **Tenant roles**:
    - Security Admin / IT: configure access control integration for tenant. **(Likely)**
    - Location Manager: view site-specific sync status; handle exceptions. **(Likely)**
  - **System/Platform Admin**: integration support under break-glass and audited; no cross-tenant browsing. **(Likely)**
- **Audit events (minimum)**
  - `entitlement.provision_requested` / `entitlement.sync_succeeded` / `entitlement.sync_failed` **(Assumption)**
  - `integration.config_changed` **(Likely)**
- **Acceptance criteria**
  - Provisioning is idempotent; retries do not create duplicate entitlements. **(Known/Likely)**
  - Reconciliation explains sync state; staff can see “why out of sync.” **(Likely)**
  - Access exceptions are auditable and time-bound where applicable. **(Known/Likely)**
- **Reporting/exports**
  - Export sync state and exception events (dimensions only). **(Likely)**
- **Dependencies / integration touchpoints**
  - Partner: access control vendor APIs. **(Known/Likely)**
- **Open questions**
  - Which vendors are in the initial gold set? **(Assumption/Open; CTO plan)**

#### 3.9) Module: Exception workflows for access control
- **Problem / JTBD**
  - When integrations fail or edge cases occur, staff need safe, auditable exception tooling. **(Known/Likely)**
- **In scope (features)**
  - Temporary access grants (time-bound) with reason + approval if configured. **(Likely)**
  - Manual reconcile/retry actions (idempotent). **(Likely)**
  - Prominent banners and audit trail of who granted access and why. **(Likely)**
- **Out of scope**: Silent bypass of access control without audit trail. **(Guardrail)**
- **Primary screens / flows**
  - POS/Admin: Member detail → “Grant temporary access”
  - Admin: Exception queue → approve/deny
  - Admin: Retry sync
- **Permissions**
  - **Tenant roles**:
    - Front Desk: request exception; may grant only if permitted. **(Likely)**
    - Location Manager: approve and grant within location scope. **(Likely)**
    - Security Admin: configure exception policies and approval rules. **(Likely)**
  - **System/Platform Admin**: support-only under break-glass; cannot grant access without tenant-side approval. **(Likely)**
- **Audit events (minimum)**
  - `access.exception_requested` / `access.exception_granted` / `access.exception_denied` **(Assumption)**
- **Acceptance criteria**
  - Exceptions are time-bound and fully audited. **(Known/Likely)**
  - Access control state eventually reconciles back to vendor truth. **(Likely)**
  - Least privilege: staff cannot grant exceptions outside their scopes. **(Known/Likely)**
- **Reporting/exports**
  - Export exceptions and approvals as evidence artifacts. **(Likely)**
- **Dependencies / integration touchpoints**
  - Access control orchestration jobs + audit pipeline. **(Known/Likely)**
- **Open questions**
  - Default exception duration and approval thresholds. **(Assumption/Open)**

#### 3.10) Module: Migration & implementation toolkit
- **Problem / JTBD**
  - Switch to our platform without day-1 disruption; validate and repair safely. **(Known/Likely)**
- **In scope (features)**
  - Import/migrate required objects: org hierarchy, offerings, members, schedules, POS catalog items, CRM leads. **(Likely)**
  - Pre-flight validation and rollback/repair steps. **(Likely)**
  - Migration audit trail (who ran what, when, results). **(Likely)**
- **Out of scope**: Fully automated “any legacy system” migration; start with defined formats + tooling. **(Likely)**
- **Primary screens / flows**
  - Admin: Implementation → Import wizard → validate → run
  - System Admin: Job runner/triage for failed imports (internal) **(Likely)**
- **Permissions**
  - **Tenant roles**:
    - Implementation Admin / Company Admin: run migrations. **(Likely)**
    - Auditor: view migration logs read-only. **(Likely)**
  - **System/Platform Admin**: assist with migration jobs under break-glass and approvals; full audit required. **(Likely)**
- **Audit events (minimum)**
  - `migration.job_created` / `migration.preflight_failed` / `migration.completed` **(Likely)**
- **Acceptance criteria**
  - Migrations are idempotent where possible; reruns don’t duplicate records. **(Likely)**
  - Preflight blocks go-live on critical invalid configs (missing entity attribution, missing required offering fields). **(Likely)**
  - Rollback/repair steps exist for partial failures. **(Likely)**
- **Reporting/exports**
  - Export migration mapping tables and validation reports. **(Likely)**
- **Dependencies / integration touchpoints**
  - Integrations for importing from legacy exports; backoffice job system. **(Likely)**
- **Open questions**
  - Minimum supported import formats for MVP (CSV only vs APIs). **(Assumption/Open)**

#### 3.11) Module: System admin governance tooling
- **Problem / JTBD**
  - Internal support needs tooling without violating tenant isolation or HIPAA-like posture. **(Known/Likely)**
- **In scope (features)**
  - Break-glass elevation workflow: request → approve → time-boxed access. **(Known/Likely)**
  - Impersonation (if allowed): explicit approval, bannered session, restricted actions, full audit. **(Likely)**
  - Tenant-safe debugging: view logs/metrics without sensitive payloads. **(Likely)**
  - Support case timeline: link support actions to tickets/case id. **(Assumption)**
- **Out of scope**: Persistent, un-audited superuser access. **(Known/Guardrail)**
- **Primary screens / flows**
  - System Admin Console: Request break-glass → approvals → session start/end
  - System Admin Console: Impersonation session (if allowed)
  - System Admin Console: Integration health triage
- **Permissions**
  - **Tenant roles**: Not applicable (internal only). **(Known)**
  - **System/Platform Admin**:
    - Internal Support: request access
    - Platform Admin/Security: approve access
    - All sessions time-bound and audited
- **Audit events (minimum)**
  - `system.break_glass_requested` / `system.break_glass_approved` / `system.break_glass_started` / `system.break_glass_ended` **(Likely)**
  - `system.impersonation_started` / `system.impersonation_ended` **(Likely)**
- **Acceptance criteria**
  - Time-boxed elevation enforced technically (auto-expiry). **(Likely)**
  - All actions during elevated sessions are captured with actor, tenant, scope, and reason. **(Known/Likely)**
  - PHI-safe logging and least privilege principles enforced. **(Known/Likely)**
- **Reporting/exports**
  - Evidence export for support actions (for procurement/audits). **(Likely)**
- **Dependencies / integration touchpoints**
  - Unified User Model for internal roles and guardrails. **(Known/Likely)**
- **Open questions**
  - Whether impersonation is allowed at all for pilots. **(Assumption/Open; User Model decision)**

#### 3.12) Module: Integration config & certification
- **Problem / JTBD**
  - Configure critical integrations (payments/access control/messaging) safely and prove they work via repeatable checks (“gold set” discipline). **(Known/Likely)**
- **In scope (features)**
  - Configure vendor adapters per tenant (credentials, endpoints, scopes). **(Likely)**
  - Run certification harness checks: connectivity, contract tests, failure-mode simulations (minimal). **(Likely)**
  - Show integration health: last success, error codes, retry/DLQ counts. **(Likely)**
  - Credential rotation flow with audit logging. **(Likely)**
- **Out of scope**: Supporting “any vendor” without certification; stay constrained to the gold set. **(Known/Likely)**
- **Primary screens / flows**
  - Admin: Integrations → Configure provider → Test connection
  - Admin/System Admin: Certification run → results → remediation checklist
- **Permissions**
  - **Tenant roles**:
    - Security Admin / IT: manage integration config. **(Likely)**
    - Finance Admin: view/manage payment integration scopes affecting reconciliation. **(Likely)**
    - Auditor: read-only view of integration config changes and certification results. **(Likely)**
  - **System/Platform Admin**: support credential troubleshooting only via break-glass, time-bound sessions, fully audited. **(Likely)**
- **Audit events (minimum)**
  - `integration.config_changed` (provider, scope, actor, reason) **(Known/Likely)**
  - `integration.cert_test_run_started` / `integration.cert_test_run_completed` (result summary) **(Assumption)**
  - `integration.credential_rotated` **(Assumption)**
- **Acceptance criteria**
  - Integration changes are auditable (who/what/where/why). **(Known/Likely)**
  - Certification runs are repeatable and idempotent; results are retained as evidence. **(Likely)**
  - Integration errors do not corrupt canonical charge truth; they show as reconciliation deltas and retryable jobs. **(Likely)**
  - PHI-safe logging (no sensitive payloads in logs; secrets never logged). **(Known/Likely)**
- **Reporting/exports**
  - Export certification results and integration change logs as evidence artifacts. **(Likely)**
- **Dependencies / integration touchpoints**
  - Partner: payment processors, access control vendors, messaging providers. **(Known/Likely)**
- **Open questions**
  - Which exact vendors are in the initial gold set for pilots (payments + access control + messaging). **(Assumption/Open)**

### 4) Admin + System Admin coverage (explicit)
- **Tenant Admin surfaces in this epic**
  - UCE admin: charge detail, adjustments/refunds, reconciliation views, exports. **(Known/Likely)**
  - Governance admin: org hierarchy setup, SSO, role assignments/scopes, access reviews, audit log. **(Known/Likely)**
  - Access control admin: vendor config, sync state, exception workflows. **(Known/Likely)**
  - Implementation admin: migration/import tools and validation reports. **(Likely)**
- **System/Platform Admin surfaces in this epic**
  - System Admin Console: break-glass, time-bound elevation, impersonation policy tooling, integration triage, migration job assistance. **(Known/Likely)**
  - Guardrails: approvals, time-boxing, full audit, least privilege, PHI-safe logging, tenant isolation (no cross-tenant browsing). **(Known/Likely)**
- **Separation-of-duties notes**
  - Split Security Admin (SSO/roles) from Finance Admin (refund approvals/exports) and from operational managers; internal Platform Admin approvals separate from support execution. **(Known/Likely)**


