## Required structure for `02_Modules_and_Features.md`

### 1) Epic summary (PM voice)
- **What the epic delivers**
  - **Governed offering catalog** for everything we sell/book/rent via a unified Offering model across **Web + POS + Admin**. **(Known)**
  - **Publish-time enforcement** of required reporting fields (**category + tax category + revenue category**) to keep exports/reporting “governance-grade” by construction. **(Known)**
  - **Immutable OfferingVersion pinning** so every booking/order/charge references exactly one version (“as-sold/as-booked”), preserving historical correctness under change. **(Likely)**
  - **Multi-site publication controls** (publish to locations; optionally departments) with audited, governed variance. **(Likely)**
- **Why it matters**
  - Chains won’t trust cross-site reporting (or survive procurement) if catalog changes rewrite history; version pinning + publish gating reduces disputes, refunds chaos, and “Excel reconciliation” overhead. **(Known/Likely)**
  - Standardized catalog rollout accelerates multi-location implementations and supports $20K+ ACV procurement expectations. **(Likely)**
- **Primary surfaces**
  - Admin Console
  - POS/Front Desk (read-only offer discovery + “effective source” visibility)
  - Member Portal/App (offer discovery; read-only version-backed details)
  - Integrations/Backoffice Jobs (exports, validations)
- **Primary primitives referenced**
  - `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`

### 2) Module map (table)
| Module name | Purpose (JTBD) | Primary persona(s) | Surface(s) | Key dependencies | MVP priority |
|---|---|---|---|---|---|
| Offering templates & types | Start from standardized templates so operators don’t create invalid offerings | Company Admin, Location Manager | Admin Console | UOM, User Model | Must |
| Offering builder (draft) | Create/edit offerings with server-enforced validation | Company Admin, Location Manager | Admin Console | UOM, Org Hierarchy | Must |
| Publish gating & validation | Block publish unless required reporting fields + required modules are present | Company Admin, Location Manager | Admin Console, Backoffice Jobs | UOM | Must |
| Multi-site publication & rollout | Publish offerings to locations (and optionally departments) with governed variance | Company Admin, Location Manager | Admin Console | Org Hierarchy, UOM | Must |
| OfferingVersion lifecycle & pinning | Ensure “as-sold/as-booked” references are immutable and discoverable | Front Desk, Finance Admin, Auditor | Admin Console, POS/Front Desk | UOM, UCE | Must |
| Catalog discoverability (channels) | Ensure channel visibility (Web/POS/Admin) is consistent and auditable | Company Admin, Location Manager | Admin Console | UOM, User Model | Must |
| Catalog governance audit trail | Produce evidence-grade logs for create/publish/retire/version actions | Auditor, Security Admin | Admin Console, Backoffice Jobs | User Model, HIPAA-like posture | Must |
| Reporting dimensions stewardship | Manage categories/tax/revenue categories as stable reporting dimensions | Finance Admin, Company Admin | Admin Console | UOM, Org Hierarchy | Must |

### 3) Module breakdown (repeat per module)

#### 3.1) Module: Offering templates & types
- **Problem / JTBD**
  - Operators need fast, standardized setup for memberships/classes/appointments/rentals/retail/gift cards without creating “snowflake catalogs.” **(Known/Likely)**
- **In scope (features)**
  - Create offering from a predefined template per Offering Type (membership, class, appointment, rental, retail, gift card, package/credit pack). **(Known)**
  - Template includes default required modules for its type (server-side enforced). **(Likely)**
  - Duplicate existing offering (creates new draft). **(Likely)**
  - Template/version metadata displayed (“template family”, last updated). **(Assumption)**
  - Bulk create placeholder offerings for rollout (without publish). **(Assumption)**
- **Out of scope**: Custom template designer DSL beyond predefined templates. **(Likely/Guardrail)**
- **Primary screens / flows**
  - Admin: Offerings → “New offering” → choose template/type
  - Admin: Offerings → Duplicate offering
  - Admin: Offerings → Template reference view (read-only)
- **Permissions**
  - **Tenant roles**:
    - Company Admin: create/duplicate offerings (company scope) **(Likely)**
    - Location Manager: create offerings only if granted company-wide catalog permission (otherwise read-only) **(Assumption)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `offering.created` (template/type, scope, actor, reason) **(Likely)**
  - `offering.duplicated` (source offering/version) **(Assumption)**
- **Acceptance criteria**
  - Server rejects creation attempts missing required template/type metadata. **(Likely)**
  - Created offering is Draft and not sellable/bookable until published. **(Likely)**
  - Every create/duplicate action emits an audit event with scope. **(Likely)**
  - Cross-channel semantics are not implied by template; only publish/channel settings control availability. **(Likely)**
  - Template/type is visible to downstream modules (scheduling/checkout) via OfferingVersion. **(Likely)**
- **Reporting/exports**
  - Export list of offerings with type/template and status (draft/published/retired). **(Assumption)**
- **Dependencies / integration touchpoints**
  - Build: UOM offering type/template model. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.2) Module: Offering builder (draft)
- **Problem / JTBD**
  - Configure what’s sold/booked/rentable in a consistent, validated way. **(Known)**
- **In scope (features)**
  - Edit core offering fields (name, description, images). **(Likely)**
  - Configure required modules by offering type (Time/People/Resource/Location/Goods/Pricing as applicable). **(Likely)**
  - Set channel visibility toggles (Web/POS/Admin). **(Known/Likely)**
  - Set site scope (one or more locations; optionally departments). **(Likely)**
  - Set required reporting fields: category, tax category, revenue category. **(Known)**
  - Draft validation preview (what will block publish). **(Likely)**
  - Version history panel (draft vs last published). **(Likely)**
- **Out of scope**: Non-minimal policy engine authoring; defer to Epic D/E. **(Guardrail)**
- **Primary screens / flows**
  - Admin: Offerings → Draft edit (modules tabs)
  - Admin: Validate draft
  - Admin: Compare draft vs last published version
- **Permissions**
  - **Tenant roles**:
    - Company Admin: edit all draft offering fields. **(Likely)**
    - Finance Admin: edit tax/revenue categories only if granted; otherwise view-only. **(Likely)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `offering.updated` (draft-only; include changed fields summary; PHI-safe) **(Likely)**
  - `offering.draft_validated` (result, blockers) **(Assumption)**
- **Acceptance criteria**
  - All validations are enforced server-side (UI cannot bypass). **(Known/Likely)**
  - Draft edits do not affect any existing bookings/orders/charges. **(Known/Likely)**
  - Category/tax/revenue category are required fields for publish (see next module). **(Known)**
  - Multi-site selection is supported day one. **(Known)**
  - “Effective source” can later be traced via OfferingVersion ID. **(Likely)**
- **Reporting/exports**
  - Export offering definitions (id, name, type, sites, channels, category/tax/revenue). **(Likely)**
- **Dependencies / integration touchpoints**
  - Build: UOM module attachments and validations. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.3) Module: Publish gating & validation
- **Problem / JTBD**
  - Prevent invalid or un-reportable offerings from entering sellable/ bookable surfaces. **(Known)**
- **In scope (features)**
  - Publish is blocked unless category + tax category + revenue category are set. **(Known)**
  - Publish is blocked unless required modules for offering type are configured. **(Known/Likely)**
  - Publish is blocked unless at least one location is selected. **(Likely)**
  - Publish is blocked unless at least one channel is enabled. **(Likely)**
  - Publish action captures reason and creates a new immutable OfferingVersion. **(Likely)**
  - Warn-only checks for risky changes (e.g., changing revenue category) with forced acknowledgement + audit. **(Likely)**
- **Out of scope**: Approval workflows beyond mandatory reasons/audit (unless required by User Model/Epic E). **(Assumption/Guardrail)**
- **Primary screens / flows**
  - Admin: Validate → Publish (blocked list and warnings)
  - Admin: Publish confirmation modal (scope + channels + reason)
- **Permissions**
  - **Tenant roles**:
    - Company Admin: publish offerings. **(Likely)**
    - Location Manager: publish only within allowed scopes. **(Likely)**
    - Finance Admin: may require joint ownership for revenue/tax mapping changes (SoD posture). **(Likely)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `offering.version_published` (offering_id, offering_version_id, scope, channels, reason, warnings_acknowledged) **(Known/Likely)**
  - `offering.publish_blocked` (blockers) **(Assumption)**
- **Acceptance criteria**
  - Publish is blocked unless category/tax/revenue are set. **(Known)**
  - Published version is immutable; any change requires a new draft + publish. **(Likely)**
  - Publication is consistent across channels (channel is visibility, not semantics). **(Likely)**
  - Every publish writes an audit event and is visible to auditors. **(Likely)**
  - Publishing to multiple locations is supported without duplicating offerings per location. **(Likely)**
- **Reporting/exports**
  - Export OfferingVersion snapshots and “published at” timestamps (for “as-sold” audit). **(Likely)**
- **Dependencies / integration touchpoints**
  - Build: UOM version lifecycle. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.4) Module: Multi-site publication & rollout
- **Problem / JTBD**
  - Roll out standardized offerings to many locations while allowing controlled variance. **(Likely)**
- **In scope (features)**
  - Publish an offering to selected locations (and optionally departments). **(Likely)**
  - Bulk publish/update publication scope (add/remove locations) with audit. **(Likely)**
  - Governed variance flags (e.g., local price override allowed) tracked for reporting. **(Assumption)**
  - Staged rollout support (pilot location first) (optional). **(Assumption)**
- **Out of scope**: Deep variance rules beyond what UOM specifies. **(Guardrail)**
- **Primary screens / flows**
  - Admin: Offering → “Publish to locations”
  - Admin: Bulk publish actions
  - Admin: Variance report (where location differs from template) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Company Admin: manage publication scope across locations. **(Likely)**
    - Location Manager: view publications; edit local-only settings if allowed. **(Likely)**
    - Security Admin: manage who can publish cross-location. **(Likely)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `offering.publication_scope_changed` (locations added/removed; reason) **(Likely)**
  - `offering.location_override_applied` (override type; reason) **(Assumption)**
- **Acceptance criteria**
  - Multi-site is supported day one (offerings can be published to multiple locations). **(Known/Likely)**
  - Publication changes never rewrite historical “as-sold” facts; they only affect future discoverability/sales. **(Likely)**
  - Publication scope is visible in Admin and exportable. **(Likely)**
  - All changes are audited and scope-labeled (company/entity/location). **(Likely)**
- **Reporting/exports**
  - Export offering publications by location/department. **(Likely)**
- **Dependencies / integration touchpoints**
  - Org Hierarchy for location/department boundaries. **(Known/Likely)**
- **Open questions**
  - Department-level publication required for MVP? **(Likely/Open; Org Hierarchy allows it)**

#### 3.5) Module: OfferingVersion lifecycle & pinning
- **Problem / JTBD**
  - Preserve historical correctness when pricing/policies/schedules change. **(Known/Likely)**
- **In scope (features)**
  - Immutable OfferingVersion objects created at publish. **(Likely)**
  - Downstream objects reference exactly one OfferingVersion (bookings/orders/charges). **(Likely)**
  - OfferingVersion history UI: list versions, status, publish timestamp, scope. **(Likely)**
  - “Used by” visibility: show where a version has transactions/bookings (counts only). **(Assumption)**
  - “Effective source” identifiers visible on downstream detail screens (read-only). **(Likely)**
- **Out of scope**: Retroactive re-pinning of historical transactions to new versions. **(Known/Guardrail)**
- **Primary screens / flows**
  - Admin: Offering → Versions list
  - Admin: OfferingVersion detail (read-only snapshot)
  - POS/Admin: Transaction/booking detail → “OfferingVersion: <id>” (read-only)
- **Permissions**
  - **Tenant roles**:
    - Front Desk: view effective OfferingVersion on transactions/bookings. **(Likely)**
    - Finance Admin / Auditor: view version history and references. **(Likely)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `offering.version_created` (at publish) **(Likely)**
  - `offering.version_retired` (if version is retired) **(Likely)**
- **Acceptance criteria**
  - Each booking/order/charge stores an immutable OfferingVersion reference. **(Likely)**
  - Staff can view “effective policy/pricing source” identifiers for a transaction. **(Likely)**
  - Version pinning is consistent across Web/POS/Admin. **(Likely)**
  - Changing an offering’s configuration requires creating a new version (no in-place mutation of published version). **(Likely)**
- **Reporting/exports**
  - Exports include stable Offering ID + OfferingVersion ID (“as-sold”). **(Known/Likely)**
- **Dependencies / integration touchpoints**
  - UCE (Epic E) for transaction facts referencing OfferingVersion. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.6) Module: Reporting dimensions stewardship
- **Problem / JTBD**
  - Ensure category/tax category/revenue category are stable, governed dimensions for exports and reconciliation. **(Known)**
- **In scope (features)**
  - Manage category list (create/rename/deactivate) with governance guardrails. **(Assumption)**
  - Manage tax category list (create/rename/deactivate) (hooks only; no tax engine implied). **(Known/Likely)**
  - Manage revenue category list (create/rename/deactivate) and GL mapping hooks reference. **(Known/Likely)**
  - Publish blocking requires selecting all three. **(Known)**
  - “As-sold snapshot” requirement: transactions retain the category/tax/revenue values used at commit time. **(Known/Likely)**
- **Out of scope**: Full accounting/GL system. **(Known)**
- **Primary screens / flows**
  - Admin: Reporting setup → Categories / Tax categories / Revenue categories
  - Admin: Offering publish → select categories
- **Permissions**
  - **Tenant roles**:
    - Finance Admin: manage tax/revenue categories. **(Likely)**
    - Company Admin: manage categories; may be restricted from tax/bank configs by SoD. **(Likely)**
    - Auditor: read-only view. **(Likely)**
  - **System/Platform Admin**: Only for support migrations; see Epic E. **(Likely)**
- **Audit events (minimum)**
  - `reporting.category_changed` / `tax_category_changed` / `revenue_category_changed` **(Assumption)**
- **Acceptance criteria**
  - Publish is blocked unless categories are set. **(Known)**
  - Category changes are audited and do not rewrite historical “as-sold” facts. **(Known/Likely)**
  - Exports always include category/tax/revenue dimensions. **(Known/Likely)**
- **Reporting/exports**
  - Export dimension tables + usage mapping to offerings/versions. **(Likely)**
- **Dependencies / integration touchpoints**
  - Org Hierarchy (entity-level defaults may apply) **(Likely)**
  - UCE exports use these dimensions. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.7) Module: Catalog discoverability (channels)
- **Problem / JTBD**
  - Operators need consistent channel visibility controls (Web/POS/Admin) without changing transaction semantics. **(Known/Likely)**
- **In scope (features)**
  - Enable/disable channel visibility per offering (Web, POS, Admin). **(Known/Likely)**
  - Block sales/booking in a channel when channel visibility is disabled. **(Likely)**
  - Show channel eligibility on offering detail in each surface (read-only in POS/Member). **(Likely)**
  - Audit changes to channel visibility. **(Likely)**
- **Out of scope**: Channel-specific pricing/semantics that diverge reporting truth. **(Guardrail)**
- **Primary screens / flows**
  - Admin: Offering draft → Channels (Web/POS/Admin toggles)
  - POS/Member: Offering detail → “Available in this channel” (read-only)
- **Permissions**
  - **Tenant roles**:
    - Company Admin: manage channel visibility. **(Likely)**
    - Location Manager: manage channel visibility only within allowed scope. **(Likely)**
  - **System/Platform Admin**: Not required. **(Known)**
- **Audit events (minimum)**
  - `offering.channel_visibility_changed` (before/after, actor, reason) **(Assumption)**
- **Acceptance criteria**
  - Channel visibility gates availability but does not alter the meaning of the transaction (channel is a dimension only). **(Likely)**
  - Disabled channels cannot sell/book the offering (server-enforced). **(Likely)**
  - Changes require a new OfferingVersion publish when they affect published offerings. **(Likely)**
- **Reporting/exports**
  - Export channel visibility state per offering/version. **(Likely)**
- **Dependencies / integration touchpoints**
  - UOM channel rules; User Model for permissions. **(Known/Likely)**
- **Open questions**
  - Site-scoped channel visibility needed in MVP vs org-wide. **(Assumption/Open; UOM spec notes this as optional)**

#### 3.8) Module: Catalog governance audit trail
- **Problem / JTBD**
  - Procurement and internal controls require evidence-grade traceability for catalog changes. **(Known/Likely)**
- **In scope (features)**
  - Append-only audit events for offering create/update/validate/publish/retire/version actions. **(Known/Likely)**
  - Capture scope (company/entity/location), actor, reason, and before/after summaries (PHI-safe). **(Likely)**
  - Audit search/filter by offering and time range (read-only). **(Likely)**
- **Out of scope**: Tamper-evident/WORM guarantees in this epic UI (handled in Epic E hardening). **(Likely)**
- **Primary screens / flows**
  - Admin: Offering → “Audit history” (filtered view)
  - Admin: Global audit log filter “Catalog governance” (links to Epic E audit log)
- **Permissions**
  - **Tenant roles**:
    - Auditor: view catalog audit events (read-only). **(Likely)**
    - Security Admin: manage who can view/export audit logs. **(Likely)**
  - **System/Platform Admin**: Not required for tenant audit; internal audit handled in Epic E. **(Likely)**
- **Audit events (minimum)**
  - `offering.created`
  - `offering.updated`
  - `offering.version_published`
  - `offering.retired/archived` **(Likely)**
- **Acceptance criteria**
  - Every privileged catalog action produces an audit event with actor + reason. **(Known/Likely)**
  - Audit entries are exportable via Epic E export tooling and access-controlled. **(Likely)**
  - Logs are PHI-safe (no sensitive payloads). **(Known/Likely)**
- **Reporting/exports**
  - Catalog audit events appear in the audit export dataset (Epic E). **(Likely)**
- **Dependencies / integration touchpoints**
  - Unified User Model (roles, auditor access) + HIPAA-like posture. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

### 4) Admin + System Admin coverage (explicit)
- **Tenant Admin surfaces in this epic**
  - Offerings: list/create/edit/validate/publish/retire; version history (why: governed catalog + version pinning). **(Known/Likely)**
  - Reporting dimensions: categories/tax categories/revenue categories (why: publish gating + export correctness). **(Known/Likely)**
  - Location publication scope tools (why: multi-site rollout + controlled variance). **(Likely)**
- **System/Platform Admin surfaces in this epic**
  - None required beyond standard support posture; any internal mutation must be handled via Epic E break-glass + audited migration tooling. **(Likely)**
  - Guardrails (if any internal operations touch offerings): **break-glass**, **time-bound**, **audited**, **impersonation only with explicit approval + banner**. **(Known/Likely)**
- **Separation-of-duties notes**
  - Finance Admin should own revenue/tax category governance; Company Admin owns general catalog setup; Security Admin owns role assignment/publish permissions. **(Likely)**


