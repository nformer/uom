### Organizational Hierarchy (Company → Business Entity → Location → Department) — Product + Architecture Spec (Fitness-first, cross-vertical)

**Authors**: CPO + CTO (joint)  
**Status**: Draft v0.1  
**Grounding (primary)**:  
- `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md` (multi-site governance, audit logs, access control orchestration, reporting/exports)  
- `Exec/CPO/CPO_Unified_Offering_Model_Product_Definition.md` (Offerings, versioning, governance, reporting dimensions)  
- `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (version pinning, facts/dimensions, tenant isolation, RLS)  
- `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (HIPAA-like controls, RBAC/ABAC, audit posture, RLS recommendation)  
**Pinned constraints (Known)**: **SaaS-only**; **payments are integrations** (not revenue model); **multi-site is day one**; design with **PHI-like sensitivity** and **HIPAA-like controls**.

---

## Prompt A (CPO) — Product definition for Organizational Hierarchy

### 1) Executive summary (CPO voice)
We will implement an enterprise-grade organizational hierarchy—**Company → Business Entity → Location → Department**—as a first-class product construct that powers **checkout/refunds**, **scheduling**, **access control**, **reporting**, and **exports** with finance-safe separation and governed local autonomy. This is not “org chart UI”; it is the system’s operating boundary model for **tax**, **banking**, **ledger separation**, and **permissions** across multi-site operators.

The business impact is direct: it prevents cross-entity financial leakage, makes multi-site reporting trustworthy under change, and de-risks compliance and audits by ensuring “who can do what, where, and why” is enforced at the data and authorization layers. It also future-proofs us for parks/rec and spas without inventing a second hierarchy later.

### 2) Definitions + boundaries (precise)

| Layer | What it represents | What it owns/controls | What must not cross its boundary |
|---|---|---|---|
| **Company** | The top-level customer/tenant in our B2B SaaS. It is the umbrella for all business entities and locations operated by a customer brand/group. (Known/Likely; tenant model in exec docs) | - **Identity boundary**: tenant isolation, SSO configuration, global RBAC/ABAC primitives (Known/Likely)  <br>- **Governance**: global templates/policy packs/pricing rule sets (as “source templates”), audit retention settings (Likely) <br>- **Reporting**: consolidated cross-entity views (where permitted) (Likely) | - **No implicit financial merging**: company-level reporting does not imply shared ledgers/bank accounts/tax treatment (Known/Likely) <br>- **No unrestricted data access** across entities without explicit role scope (Known/Likely) |
| **Business Entity** | A legal/finance entity (e.g., LLC, GmbH, charity/municipal entity) that must keep financials and compliance separable. (Known/Likely) | - **Ledger boundary**: attribution for orders/charges/refunds, reconciliation, exports (Known/Likely) <br>- **Tax**: tax registrations/jurisdictions, tax category mapping defaults, exemptions (Likely) <br>- **Banking/payout configuration**: which bank accounts receive settlements; refund funding source rules (Likely; payments are integrations but configuration must exist) <br>- **Finance governance**: refund/comp approval thresholds, closeout/export policies (Likely) | - **Bank accounts must not be shared** across entities by default; cross-entity payouts are forbidden without explicit configuration and audit (Known/Likely) <br>- **Tax treatment must not bleed** across entities (Known/Likely) <br>- **Orders/refunds must not be re-attributed** across entities after the fact (except via controlled migration rules; see CTO section) (Likely) |
| **Location** | A physical operating site (gym, studio, facility) with timezone and local operations. (Known) | - **Operating context**: timezone, address, local schedules/resources/staffing (Known/Likely) <br>- **Local overrides** (controlled): pricing/policies/schedule settings within governance guardrails (Known/Likely from multi-site governance construct) <br>- **Access control mapping**: which doors/devices belong to the site; local exception handling (Known/Likely) | - **Financial boundary is not at Location** (it rolls up to Business Entity); locations cannot “choose” their own legal entity ad hoc (Known/Likely) <br>- **Staff permissions** cannot silently grant cross-location access (Known/Likely) |
| **Department** | An operational subdivision within a location used for staffing, scheduling, utilization, and reporting (e.g., “Fitness Floor”, “Group Classes”, “Pilates”, “Spa Services”, “Aquatics”, “Pro Shop”). (Likely) | - **Operational policies**: department schedules, staffing pools, resource grouping, utilization metrics (Likely) <br>- **Catalog scoping**: which offerings/resources/staff are offered by that department (Likely) <br>- **Reporting**: utilization, labor, and revenue breakdown (Likely) | - **Departments must not be a second legal/finance entity**; they cannot have independent bank/tax configs (Known/Likely) <br>- **A department cannot span multiple locations** in v1 (Assumption; see open questions) |

### 3) Personas + JTBD

| Persona | JTBD enabled by the hierarchy (3–5 each) |
|---|---|
| **CFO / Finance Ops** | - Separate revenue, taxes, refunds, and exports by **Business Entity** without manual spreadsheets. <br>- Reconcile settlements/refunds by entity and bank account configuration (integration-driven) with audit-ready trails. <br>- Enforce approval controls for comps/refunds and see an evidence-grade “who/what/where/why”. <br>- Produce consolidated reporting while preserving entity-level separation. |
| **COO / Ops leadership** | - Standardize policies and offering rollouts across locations while allowing controlled local variance. <br>- Compare performance across locations/departments using consistent definitions (utilization, revenue, staffing). <br>- Reduce operational risk: prevent staff from accidentally selling/refunding under the wrong entity. |
| **Regional / Area Manager** *(if applicable)* | - Manage a set of locations with scoped permissions and bulk operations (pricing/policy rollouts). <br>- Review KPIs by location/department in region, without seeing other entities unless granted. <br>- Approve exceptional refunds/overrides for their region. |
| **Location GM** | - Run day-to-day operations with correct site context (schedules, staff, resources, access devices). <br>- Understand department-level utilization and staffing needs. <br>- Execute refunds/overrides within policy and approval limits for that location. |
| **Front Desk / Staff** | - Sell/book/refund in the correct **Location** context automatically; avoid entity mistakes. <br>- Apply policy outcomes (late cancel/no-show, credits) consistently with clear explanations. <br>- Perform permitted overrides with mandatory reason codes. |
| **IT / Security** | - Configure SSO and assign least-privilege roles scoped to company/entity/location. <br>- Prove audit trails for sensitive actions; support access reviews and incident response. <br>- Configure integrations (payments, access control) with strict scope and separation-of-duties. |
| **Implementation Admin** | - Onboard a chain by mapping current legal entities, locations, departments, and naming conventions. <br>- Validate hierarchy correctness (no mixed tax/banking in one entity) and prevent go-live misconfigurations. <br>- Roll out templates/policies progressively (pilot sites first) with governance controls. |

### 4) MVP vs Later (fitness-first, future-proof)

**Must ship (MVP for fitness chains/boutique groups)**:
- **Company/Business Entity/Location/Department objects** with clear creation/edit flows and strong validation.
- **Business Entity attribution** on every transaction primitive (orders/charges/refunds/adjustments) and every booking/schedule primitive.
- **Location timezone** as an invariant for scheduling and reporting.
- **Department as a reporting + operational dimension** (offerings and bookings can be attributed to a department; see CTO for snapshot semantics).
- **RBAC/ABAC scoping** at least to Company, Business Entity, and Location with audit logs for role assignments and sensitive actions (Known/Likely from governance and HIPAA-like controls).
- **Exports + reporting rollups** by entity/location/department (governance-grade reporting is a non-negotiable wedge). (Known)

**Can be deferred (but must be structurally supported)**:
- **Parks/rec**: residency pricing, subsidies/third-party payers, waivers, facility rentals/program enrollment (Known from Offering/policy constructs; depth can be later).
- **Spas**: appointment-heavy catalogs, packages/series, staff commission/export hooks (Assumption; common vertical need).
- **Advanced org governance**: region/group layer between entity and location (Assumption), delegated admin approval workflows beyond MVP thresholds, SCIM provisioning (Likely GA hardening).
- **Entity migrations**: moving a location between entities with tooling and reconciliation (supported structurally; see CTO “under change”). (Likely)

### 5) Governance + permissioning expectations (multi-site)

**Scope of roles (expected)**:
- **Company-scoped**: Company Admin, Security Admin, Reporting Viewer (consolidated), Template/Policy Owner.
- **Business Entity-scoped**: Finance Admin, Tax/Bank Config Admin (separation-of-duties), Entity Reporting Viewer.
- **Location-scoped**: Location Manager/GM, Front Desk, Instructor/Coach.
- **Department-scoped**: Department Lead (optional), Scheduling Coordinator (optional). (Assumption: depends on operator complexity)

**Approvals required (minimum expectations)**:
- **Refunds**: approval required above threshold and/or for cross-day refunds (Likely; threshold policy per entity).
- **Comps/price overrides**: permissioned; require reason; optionally approval based on role and amount (Likely).
- **Policy changes** (cancellation/no-show/pricing rule sets): entity or company-level approval gate depending on scope; always audited (Known/Likely).
- **Bank/tax changes**: two-person rule (separation of duties) recommended (Likely; aligned with HIPAA-like governance posture).
- **Exports**: export generation and download are audited; sensitive exports may require approval (Likely).

**Audit logs (product-level expectations)**:
- Every sensitive action produces an audit entry: **actor**, **action**, **scope (company/entity/location/department)**, **object**, **before/after (redacted as needed)**, **reason code**, **timestamp**. (Known/Likely)
- Audit UX must answer: “**who changed what, where, and why**” (Known; multi-site governance wedge).

### 6) Reporting requirements (must be enforceable)

**Required dimensions (always present on facts)**:
- **Company (tenant)**, **Business Entity**, **Location**, **Department (when applicable)**, **Channel** (web/POS/admin), **Offering + OfferingVersion** (Known/Likely from Offering model), **Currency**, **Tax category**, **Revenue category** (Known from Offering publish requirements), **Actor (staff/system)**.

**Required rollups/examples**:
- Revenue by **Business Entity** with independent tax and banking behavior (must reconcile cleanly).
- Location-level P&L proxy views: revenue, refunds, discounts, utilization (Known/Likely; P&L is “reporting” not accounting system).
- Department metrics: utilization (capacity fill, appointment utilization), staffing (hours/sessions), attach revenue per department.
- Consolidated exec view vs separated entity view:
  - Exec can see consolidated; finance sees separated with drilldowns; operators see only scoped data.

**Enforceability**:
- Reports and exports must be generated from fact tables keyed by **immutable entity/location references “as-sold/as-booked”** (see CTO), not from mutable org structure resolved at query time. (Known/Likely; mirrors offering version pinning strategy)

### 7) Commerce + Unified Offering implications

**Where Offerings live**:
- **Company-level templates**: canonical Offering templates, policy packs, and pricing rule sets live at Company scope for reuse. (Known/Likely)
- **Sellable/Bookable Offerings** are **published to specific Locations (and optionally Departments)** as governed instances referencing a template/version. (Likely; aligns with “central templates with local variance” from Offering model)

**Roll-down defaults (Company → Entity → Location → Department)**:
- **Company** sets global defaults (policy packs, template definitions).
- **Business Entity** sets finance-safe defaults (tax category mappings, revenue category/GL hooks, refund approvals, export formats).
- **Location** sets operational defaults (timezone, schedule rules, resource sets, local pricing overrides allowed).
- **Department** sets operational routing defaults (staff pools/resources; what shows where in the UI). (Likely)

**Overrides (allowed, audited, reportable)**:
- Allowed: location-level pricing adjustments within a governed price list framework; department-level scheduling/staffing differences; local policy deltas where explicitly permitted. (Known/Likely)
- Not allowed: changing Business Entity attribution for a transaction; changing bank/tax config without approvals; cross-entity selling/refunding without explicit configuration. (Known/Likely)
- Every override must be:
  - **intentional** (explicit action),
  - **reason-coded**,
  - **audited**,
  - **reportable** as a variance (“local override applied”). (Likely)

### 8) Migration/onboarding approach (chain with multiple legal entities)

**Mapping guidance (discovery)**:
- Identify: (1) legal entities used for tax filing/banking/merchant accounts, (2) locations and timezones, (3) departments used for scheduling and reporting.
- Capture: existing POS “store IDs”, payment merchant IDs, tax registrations, and access control site/device mapping. (Likely; integration-heavy reality)

**Validation rules**
- **Block**:
  - Location missing a Business Entity assignment.
  - Business Entity missing required tax/banking placeholders needed for go-live exports (even if payments are integrations).
  - Duplicate external IDs (merchant IDs, store IDs) across entities if that implies financial leakage. (Likely)
- **Warn**:
  - Departments with ambiguous naming or inconsistent usage across locations.
  - Offerings mapped to multiple departments without clear reporting intent. (Likely)

**Common gotchas**
- Mixed tax treatments under one “store” in legacy systems.
- Inconsistent naming (“Downtown”, “DT”, “Main”) that breaks reporting adoption.
- Locations that share staff/resources operationally but must remain entity-separated financially.
- Historical data entanglement: refunds issued under a different entity than the original sale in legacy workflows (must be prevented going forward). (Likely)

### 9) Risks + mitigations (top 8)

1) **Operator confusion between Business Entity vs Location** (Likely)  
- Mitigation: guided onboarding, “effective entity” shown on checkout/refund screens, strong validations, and context banners (“You are operating as Entity X / Location Y”).

2) **Cross-entity financial leakage** (Known risk)  
- Mitigation: entity is a required immutable dimension on charges/orders/refunds; DB constraints + authZ prevent cross-entity actions.

3) **Over-flexible departments creating a second hierarchy** (Likely)  
- Mitigation: v1 restrict departments to be within a location; treat as operational dimension only; expand later only with deliberate decision.

4) **Reporting drift under org changes** (Known/Likely)  
- Mitigation: snapshot “as-sold/as-booked” entity/location/department on transaction facts; never resolve dynamically for historical facts.

5) **Governance backlash (too rigid)** (Likely)  
- Mitigation: controlled variance model: templates + allowed overrides + variance reporting.

6) **Onboarding mistakes** (Likely)  
- Mitigation: validation, pre-flight checks, and “pilot site first” rollout controls.

7) **Permission sprawl / least privilege failures** (Likely; PHI-like posture)  
- Mitigation: ABAC by scope + separation-of-duties roles; audit all role assignments/privileged actions; access review exports.

8) **Integration scope mismatches** (Likely)  
- Mitigation: integration configs must be entity-scoped (payments) and location-scoped (access control devices) with explicit reconciliation tooling.

### 10) Open questions (max 12)
1) Can a **Department span multiple Locations** (shared “brand department”), or is it strictly location-contained? (Assumption; recommend location-contained v1)  
2) Do we allow **a Location to move between Business Entities** post-go-live, and what governance/approvals are required? (Likely)  
3) Are **tax/bank configurations** always entity-scoped, or can some operators require location-specific tax registrations under one entity? (Likely)  
4) Do we need a **Region/Area layer** between entity and location in MVP for governance/approvals, or can we model it as tags/groups initially? (Assumption)  
5) What are the **minimum export targets** (accounting/ERP/BI) that must reconcile by entity on day one? (Likely)  
6) Do we need **merchant account mapping** per entity (payments integration), and how do we support shared processors with multiple MIDs? (Assumption)  
7) Should Offerings be publishable to **Departments** directly, or only to Locations with department attribution at booking time? (Likely)  
8) What are initial **refund/comp approval thresholds** for chain pilots? (Assumption)  
9) Do we support **shared staff across locations** operationally (scheduling) while preserving entity finance boundaries? (Likely)  
10) How should we present **consolidated reporting** for execs while still meeting least privilege and entity separation? (Likely)  
11) Should we support **multiple currencies** under one company across entities (international), or enforce single-currency v1? (Assumption)  
12) What audit **retention durations** are required for pilot procurement (1 year vs longer)? (Assumption)

---

## Prompt B (CTO) — Architecture + domain model for Organizational Hierarchy

### 1) Executive summary (CTO voice)
Implement the hierarchy as **invariants-first** domain primitives—enforced in **database constraints + authorization**, not just the UI. Treat **Business Entity** as the non-negotiable finance boundary (ledger/tax/banking attribution) and propagate immutable org references into every transaction and booking “fact” at creation time. This de-risks compliance, prevents cross-entity financial leakage, and keeps reporting correct under org structure changes (e.g., moving a location between entities) using “as-sold/as-booked” snapshot semantics consistent with our Offering versioning approach. (Known/Likely)

### 2) Domain model (entities + invariants)

#### Entities (core)
- **Company** (`company_id`) — the SaaS tenant boundary. (Known/Likely)
- **BusinessEntity** (`business_entity_id`) — finance/legal boundary under a company. (Known/Likely)
- **Location** (`location_id`) — physical operating site; timezone anchor; belongs to one business entity. (Known/Likely)
- **Department** (`department_id`) — operational subdivision; belongs to one location (v1). (Assumption)

#### Relationships (v1)
- `Company 1..N BusinessEntity`
- `BusinessEntity 1..N Location`
- `Location 1..N Department`

#### Invariants (must always be true)
- **Tenant isolation**: every row carries `company_id` (tenant) and is protected via RLS. (Known/Likely; aligns with CTO Azure plan)
- **Finance boundary**:
  - Every `Order/Charge/Invoice/Refund/Adjustment` references exactly one `business_entity_id` and it is immutable post-commit. (Likely; mirrors “immutable commit” UCE principle)
  - A `Location` belongs to exactly one `business_entity_id` at any point in time (current assignment). (Likely)
- **Operational anchor**:
  - Every time-based record references `location_id` and uses that location’s timezone semantics. (Known/Likely)
- **Department scoping**:
  - `department.location_id` is required; department cannot reference multiple locations in v1. (Assumption)
- **Auditability**:
  - Mutations to org structure and finance/tax/bank config emit `AuditEvent` with scope and before/after (PHI-safe). (Known/Likely)

#### Layer ownership (required)
- **Banking configuration**: owned by `BusinessEntity` (may include per-provider merchant mappings). (Known/Likely)
- **Tax configuration**: owned by `BusinessEntity` (with optional location overrides for jurisdictional rules). (Likely)
- **Financial separation boundaries**: enforced at `BusinessEntity` in both data constraints and authZ. (Known/Likely)

#### ID propagation (where it must be present)
- **Offerings + Offering Versions**
  - `OfferingTemplate` at company scope (optional, recommended).
  - `OfferingPublication` scoped to one or more locations; includes `location_id` (and optional `department_id`) plus “effective finance attribution” resolved at publish time (see controlled variance). (Likely)
  - `OfferingVersion` remains the “as-sold” config anchor; org scope must be resolvable for enforcement at runtime. (Known/Likely)
- **Bookings/reservations**
  - Store `location_id`, optional `department_id`, and **snapshot** `business_entity_id_at_booking` (derived from location at booking time). (Likely)
- **Orders/invoices + refunds/adjustments**
  - Store `business_entity_id` as a required immutable field on committed financial records.
  - Store `location_id` and optional `department_id` for operational attribution.
  - Store “as-sold” org snapshot fields in line items/facts (see reporting). (Likely)
- **Entitlements/access-control sync**
  - Access control devices map to `location_id`.
  - Entitlements/events carry `company_id`, `location_id`, and (when relevant) `department_id`; finance entity typically not required but may be included for audit context. (Likely)
- **Reporting facts/dimensions and exports**
  - Facts must include immutable org snapshot keys: `business_entity_id`, `location_id`, `department_id` (if applicable) plus “current org” keys for current-state reporting. (Likely)

### 3) Boundary rules + “controlled variance”

#### Must be isolated at Business Entity
- Ledger boundary: no order/charge/refund can span multiple business entities.
- Tax and banking configuration: default and primary; changes require approvals and are audited.
- Export identifiers and reconciliation totals are grouped by entity. (Known/Likely)

#### Can be shared at Company level
- Offering templates, policy packs, pricing rule set templates, UI configuration patterns.
- Reporting definitions/metric catalogs (definitions are company-owned; data is scoped). (Likely)

#### Rollouts and preventing “Franken-config”
- Use a **template + publication** model:
  - Company defines templates.
  - Publishing to locations creates governed publications with explicit override allowances.
- Enforce:
  - Only approved override types (e.g., local price delta, schedule time windows).
  - Overrides must be reason-coded and audited.
  - Variance reporting shows where overrides exist. (Likely)

### 4) Authorization model (RBAC + ABAC)

#### Scope rules per layer
- **Company scope**: manage templates, global policy packs, tenant-wide roles.
- **Business Entity scope**: finance roles can manage tax/bank config, refunds policies, exports, and see entity reports.
- **Location scope**: operational roles can manage schedules, bookings, staff, access devices, and perform permitted checkout/refunds.
- **Department scope** (optional): manage department schedules/staff/resources and view department KPIs. (Assumption)

#### Separation of duties (SoD) requirements (PHI-like posture)
- Split roles:
  - **Security Admin** (roles/SSO) vs **Finance Admin** (refund approvals/export) vs **Tax/Bank Config Admin** (sensitive configs).
- Two-person approval (recommended) for:
  - bank account changes,
  - tax registration changes,
  - high-value refunds/voids/adjustments. (Likely)

#### Audit event taxonomy (minimum for sensitive operations)
- **Org structure**: create/update/deactivate company/entity/location/department; move location between entities; rename with reason.
- **Tax/bank config**: create/update/activate/deactivate; provider merchant mapping changes.
- **Offering publish/version**: offering version published/retired; publication scope changes; override applied/removed.
- **Refunds/comps/overrides**: refund issued/approved; comp applied; manual adjustment created; threshold approvals.
- **Exports**: export job created, generated, downloaded, deleted (if allowed); parameters and scope captured.
- **Integrations**: integration config changes (payments/access control), credential rotations, webhook endpoints. (Known/Likely)

### 5) Database strategy

#### Table/key shape (hierarchy)
- `companies(company_id, ...)`
- `business_entities(business_entity_id, company_id, legal_name, status, ...)`
- `locations(location_id, company_id, business_entity_id, timezone, address, status, ...)`
- `departments(department_id, company_id, location_id, name, status, ...)`
- Optional: effective-dated mapping for location→entity changes:
  - `location_entity_history(location_id, company_id, business_entity_id, valid_from, valid_to, changed_by, change_reason)` (Likely; supports audit and “current vs historical”)

#### Isolation strategy
- **Shared DB** + `company_id` on all tables + **Postgres RLS** (recommended in existing CTO plan). (Known/Likely)

#### Constraints preventing cross-entity financial leakage
- On committed finance tables:
  - `business_entity_id` is NOT NULL and immutable (enforced at app + DB trigger where feasible).
  - Foreign keys ensure `business_entity.company_id = record.company_id`.
- On operational tables:
  - `location.business_entity_id` must match `business_entity_id_at_booking` at booking time (snapshot captured), but historical bookings remain valid if location moves later.
- On refunds:
  - `refund.business_entity_id` must equal `original_charge.business_entity_id`. (Likely)

#### Migration strategy for org structure changes (e.g., moving a location between entities)
- Require:
  - approvals (SoD),
  - effective date/time,
  - automatic creation of a `location_entity_history` record,
  - explicit statement of what changes (future bookings/orders) vs what does not (historical facts).
- Default rule:
  - **Future transactions** use the new entity after effective time.
  - **Historical facts** preserve the original `business_entity_id_at_*` snapshot. (Likely)

### 6) Reporting correctness under change

#### Immutable references (“as-sold/as-booked” snapshots)
At transaction time, snapshot the org attribution into facts/line items:
- `business_entity_id_at_sale`
- `location_id_at_sale`
- `department_id_at_sale` (nullable)
- plus “current” keys for convenience reporting, if desired. (Likely)

#### Offering Versioning interactions
- If a Location moves to another Business Entity:
  - Existing `OrderLineItems` and historical exports remain attributed to `business_entity_id_at_sale`.
  - New orders after effective date use the new business entity.
  - Offering templates are unaffected; offering publications may require re-validation because tax/bank defaults changed. (Likely)
- Snapshot vs dynamic resolution:
  - **Snapshot** on financial facts is required (reporting correctness).
  - **Dynamic** resolution can be used for “current operational views” (e.g., today’s location list), not for historical finance reporting. (Known/Likely)

### 7) Operational flows (sequence-level detail)

#### Flow: Create hierarchy + assign roles
1) Company Admin creates `BusinessEntity` objects (legal names, identifiers).  
2) Company Admin creates `Location`s and assigns each to exactly one `BusinessEntity`; sets timezone.  
3) Location Admin creates `Department`s for each location.  
4) Security Admin configures SSO; assigns RBAC roles with ABAC scopes (company/entity/location).  
5) System emits audit events for all creations and role assignments.

#### Flow: Publish an Offering to multiple Locations with governed overrides
1) Company-level template created/updated (draft) and versioned/published.  
2) Admin selects target locations (and optional departments) and publishes to them (creates `OfferingPublication`s).  
3) System validates finance constraints (tax/revenue categories required; entity defaults resolved).  
4) Location-level overrides (if allowed) are applied with reason codes; audit events emitted.  
5) Variance report shows which locations differ from template defaults.

#### Flow: Checkout + refund with correct Business Entity attribution
1) Checkout starts in a `location_id` context (POS/admin/web).  
2) System resolves `business_entity_id = location.business_entity_id` and prices the order.  
3) Commit creates `Charge/OrderLineItems` with immutable `business_entity_id` and snapshot org keys.  
4) Payment integration uses entity-scoped merchant mapping (if needed) and records external refs.  
5) Refund flow requires selecting original line items; refund inherits the original `business_entity_id`; approvals enforced; audit event emitted.

#### Flow: Generate an export that reconciles by Entity/Location/Department
1) Finance user chooses date range and scope (entity/location).  
2) Export job runs, producing artifacts partitioned by `business_entity_id` with reconciliation totals.  
3) Artifact includes facts keyed by snapshot org fields; idempotent export IDs.  
4) Download is audited; export is stored with hash for integrity evidence.

### 8) Extensibility
Parks/rec requirements fit without refactoring the hierarchy:
- **Subsidies/third-party payers**: attach to `BusinessEntity` finance rules and appear as dimensions on charges; locations/departments remain operational attribution.
- **Residency/eligibility**: eligibility rules can be policy-driven and location-scoped (residency boundaries are usually location/region) while finance settlement still occurs at entity.
- **Waivers**: captured at booking time with location/department context; audit trails remain company-wide.
- **Facility rentals/program enrollment**: time/resource consumption is location/department-scoped; charges remain entity-scoped with snapshot attribution. (Likely)

### 9) Risks + mitigations (top 10)
1) **Misconfiguration of entity/location mapping** → financial leakage.  
   - Mitigation: hard validations, blocked publish/go-live, pre-flight checklist, immutable entity attribution on committed finance records.
2) **Location moves between entities** breaking downstream integrations.  
   - Mitigation: effective-dated migration tooling, re-validation of publications, export reconciliation by snapshot keys.
3) **Partial rollouts create “Franken-config”**.  
   - Mitigation: template/publication model, controlled override types, variance reporting.
4) **Cross-scope permissions accidentally granted**.  
   - Mitigation: ABAC scopes required; default-deny; tests for scope isolation; SoD role design.
5) **Audit gaps** for privileged operations.  
   - Mitigation: mandatory audit events, append-only storage posture, periodic audit export.
6) **Reporting drift** if queries use current org mapping.  
   - Mitigation: enforce snapshot keys for finance facts; standard report definitions rely on snapshot keys.
7) **Integration edge cases** (payments/access control) not properly scoped.  
   - Mitigation: entity-scoped payment configs; location-scoped device configs; reconciliation tools.
8) **Department misuse** as pseudo-entity.  
   - Mitigation: no tax/bank configs at department; strict containment within location in v1.
9) **Performance** of RLS and joins at scale.  
   - Mitigation: indexed `company_id` everywhere; composite indexes on `(company_id, business_entity_id, location_id)`; pre-aggregated facts tables.
10) **PHI-like leakage via logs/exports**.  
   - Mitigation: PHI-safe logging allowlist; export scope controls; audited downloads; retention policies.

### 10) Decisions needed now (max 10)
1) Is **Company == tenant** always true (recommended), or do we need “portfolio tenants” above company? (Assumption)  
2) Can **Departments span Locations**? (Assumption; recommend “no” in v1)  
3) Can a **Location move to a different Business Entity** post-go-live? If yes, what approvals and effective-dating rules are mandatory? (Likely)  
4) Are **tax registrations** purely entity-scoped, or do we need location-specific tax registrations within an entity? (Likely)  
5) Do we require **merchant account mapping** per entity for payments integrations in MVP? (Assumption)  
6) Do we support a **Region/Group layer** in the domain model, or treat it as tags/groups initially? (Assumption)  
7) What are the **snapshot fields** required on financial facts for “as-sold” correctness (minimum set)? (Likely)  
8) Which operations require **two-person approval** (SoD) in MVP vs GA? (Likely)  
9) What are initial **export formats and reconciliation requirements** per entity (CSV only vs API; required totals)? (Likely)  
10) What **audit retention and immutability posture** is required for pilots (append-only + export vs WORM now)? (Assumption)


