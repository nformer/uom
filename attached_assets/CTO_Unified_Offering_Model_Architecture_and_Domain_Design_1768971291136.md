### CTO — Unified Offering Model Architecture + Domain Design (Implementation-Oriented)

**Context**: New **B2B SaaS** ops platform launching first in **fitness**, expanding to **parks & recreation**, **spas**, **salons**, and other environments involving booking/renting/selling/scheduling. (Known)  
**Core construct (non‑negotiable)**: a **Unified Offering Model** where every bookable/rentable/sellable/schedulable item is an **Offering**, composed from interchangeable modules (time/people/resources/locations/goods/pricing). (Known)  
**Commercial constraints**: **SaaS-only**; **payments are integrations** (not platform revenue). (Known; from `Exec/CEO/...` and `Exec/CPO/...`)  
**Fitness wedge (v1)**: **lessons + classes excellence**, **multi-site governance + audit**, **access control orchestration**, **governance-grade reporting + exports**. (Known/Likely; from `Exec/CEO/...` and `Exec/CPO/...`)  
**Specs availability**: `ProductRequirements/` currently has no implementable specs; anything beyond exec docs is labeled **(Assumption)** and kept minimal. (Known)

---

### 1) Executive summary (CTO voice)

#### Recommended approach: modular monolith vs services (and why)
- **Recommendation**: **Modular monolith (v1)** with strict bounded contexts, internal APIs, and an outbox-based event pipeline. (Likely)
- **Why**: The unified offering construct spans catalog + scheduling + pricing + reporting. Building microservices first increases delivery risk (distributed transactions, duplicated authZ, eventual consistency bugs) before product/scale justify it. (Likely)
- **Service-ready boundaries** (v1):
  - Separate packages/modules for `catalog`, `scheduling`, `pricing`, `commerce`, `reporting`, `identity_governance`, `audit`, `integrations`.
  - Outbox pattern for domain events; integration adapters are isolated behind interfaces (extractable later). (Likely)

#### Canonical Offering design: how we represent Offering + module attachments
- **Stable identity**: `Offering` is a durable identifier and “marketing/catalog handle” (name, category, owner org/site scope). (Likely)
- **Immutable configuration**: `OfferingVersion` is the publishable, immutable configuration snapshot that runtime transactions reference. (Likely)
- **Composition**: `ModuleAttachment` binds an `OfferingVersion` to concrete module instances (time, capacity, resources, staffing, pricing, tax, policies, etc.). (Likely)
- **Key runtime rule**: Bookings, reservations, orders, refunds, and entitlements must reference **one specific `OfferingVersion`** to keep reporting and reconciliation stable as offerings evolve. (Likely)

#### Top 5 technical risks + mitigations (incl. reporting correctness and config explosion)
1) **Reporting correctness under config change** (Known/Likely)  
   - **Mitigation**: Immutable `OfferingVersion`; canonical line items and facts reference the version; store pricing-rule snapshots and “as-sold” attributes on line items.
2) **Configuration explosion (“modules everywhere”)** (Likely)  
   - **Mitigation**: Opinionated v1 offering types with allowed module combinations; server-side validation; templates/policy packs; UI guardrails that prevent illegal mixes.
3) **Scheduling concurrency and oversell** (Likely)  
   - **Mitigation**: Explicit short-lived **holds**; DB locking per resource/time bucket; idempotency keys; deterministic conflict semantics.
4) **Pricing logic scattered across flows** (Likely)  
   - **Mitigation**: Single pricing engine entry point that produces canonical line items; forbid “random overrides” (only audited `Adjustment`); unit tests on rule packs.
5) **Multi-site governance complexity** (Known/Likely)  
   - **Mitigation**: RBAC + ABAC with org/site scopes; template rollout with controlled variance; audit events for all config and override actions.

#### Decisions needed now (max 8)
1) **Versioning posture**: Immutable `OfferingVersion` (recommended) vs effective-dated mutable configs.  
2) **Tenant isolation**: shared DB with `tenant_id` + RLS (recommended) vs schema-per-tenant.  
3) **Offering types in v1 (fitness)**: define 4–6 first-class types and allowed module sets (classes, appointments, rentals, retail, membership/package).  
4) **Scheduling storage model**: session instances materialized vs computed-on-read (recommended: materialize instances for publishable schedules).  
5) **Pricing semantics**: commit to canonical “priced line item” model (recommended) and rule snapshotting approach.  
6) **Reporting foundations**: commit to ledger-like event trail + facts/dimensions exports (recommended) vs ad hoc report queries.  
7) **Integration contract strategy**: outbox → webhooks/adapters with idempotency and reconciliation (recommended).  
8) **Access control linkage** (fitness wedge): whether access control entitlements are derived from membership and/or offerings (Assumption; likely both for facilities/amenities).

---

### 2) Domain model: entities and invariants (make it precise)

#### Core entities (minimum set)
| Entity | Purpose | Key fields (illustrative) |
|---|---|---|
| `Offering` | Stable identity of a sellable/bookable thing | `offering_id`, `tenant_id`, `status`, `default_name`, `category_id`, `created_by`, `created_at` |
| `OfferingVersion` | Immutable published config snapshot | `offering_version_id`, `offering_id`, `version_number`, `state(draft/published/retired)`, `published_at`, `effective_from` (optional) |
| `ModuleAttachment` | Links version → module instance | `attachment_id`, `offering_version_id`, `module_type`, `module_id`, `required`, `order` |
| `Policy` | Evaluatable rules (scheduling/pricing/eligibility/cancel/no-show) | `policy_id`, `policy_type`, `dsl/json`, `scope(org/site)`, `version` |
| `PriceList` / `PriceRule` | Pricing catalogs + dynamic rules | `price_list_id`, `currency`, `scope`, `rule_id`, `priority`, `conditions`, `effects` |
| `Availability` / `Slot` | Computed availability windows and reservable slots | `slot_id`, `resource_id`, `start_at`, `end_at`, `capacity`, `status` |
| `Booking` / `Reservation` | Commitments for time-based offerings | `booking_id`, `offering_version_id`, `customer_id`, `start_at`, `end_at`, `status`, `hold_id` |
| `Order` / `Invoice` / `PaymentIntent` | Commerce container + payment integration surface | `order_id`, `customer_id`, `total`, `status`, `external_payment_ref` |
| `Refund` / `Adjustment` | Post-sale changes tied to original lines | `refund_id`, `order_id`, `line_item_id`, `amount`, `reason`, `approved_by` |
| `Customer` / `Member` | Person + membership relationship | `customer_id`, `member_id`, `status`, `home_site_id` |
| `Staff` | Workers/coaches/instructors | `staff_id`, `roles`, `sites`, `availability_rules` |
| `Resource` | Things consumed by bookings/rentals | `resource_id`, `resource_type(room/equipment)`, `capacity`, `exclusive` |
| `Location` / `Site` | Physical site; timezone anchor | `site_id`, `timezone`, `address`, `org_id` |
| `TaxCategory` | Tax classification for line items | `tax_category_id`, `jurisdiction`, `rate_rules` |
| `ReportingDimension` | Dimension catalog and mappings | `dimension_key`, `source`, `mapping_rules` |
| `AuditEvent` | Evidence trail of changes and sensitive actions | `audit_event_id`, `actor`, `action`, `entity_ref`, `before`, `after`, `timestamp` |

#### Invariants (must always be true)
- **Version pinning**: Every `Booking` and every `OrderLineItem` references exactly one **`OfferingVersion`**. Once created, that reference is immutable. (Likely)
- **Timezone correctness**: Every time-based entity stores:
  - `site_id` and `timezone` (or derives timezone via site),
  - timestamps stored in UTC plus a deterministic local representation for UX. DST edges are handled explicitly. (Likely)
- **Capacity correctness**:
  - A booking consumes capacity according to the active `CapacityModule` and resource constraints at the booked time.
  - No booking transitions to `confirmed` if it would violate capacity or exclusivity constraints. (Likely)
- **Financial traceability**:
  - Refunds/adjustments must reconcile to original `OrderLineItem`s; you cannot refund more than was charged for the line (except explicit, audited goodwill adjustments). (Likely)
- **Multi-tenant isolation**: `tenant_id` on all data; cross-tenant references are impossible at DB constraint level where feasible. (Likely)
- **Auditability**: Any mutation to offering configuration, pricing rules, policy rules, and privileged overrides emits an `AuditEvent` with actor, timestamp, reason (when required), and before/after. (Known/Likely)

#### How “interchangeable modules” works: composition rules + validation lifecycle

##### Module types (v1 baseline)
- **TimeModule**: one-time, recurring, series; duration rules; time windows; lead time; blackout windows.
- **CapacityModule**: max seats; shared vs per-resource capacity; per-instructor capacity.  
- **ResourceModule**: required resources; exclusivity; resource pools; setup/teardown buffers.  
- **StaffingModule**: required roles; specific staff assignment; staff pools; staff availability constraints.  
- **LocationModule**: allowed sites/rooms; site-specific availability and pricing deltas.  
- **GoodsModule** (retail): SKU set, inventory rules (Assumption: full inventory may be v2; v1 can be “tracked” vs “untracked”).  
- **PricingModule**: price list selection + price rule set; produces priced line items.  
- **TaxModule**: tax category mapping and jurisdiction selection.  
- **Eligibility/EntitlementModule**: membership requirements, credits, prerequisites (Known/Likely from lessons policy wedge).  
- **PolicyPackModule**: pointer to a bundle of policies (cancel/no-show, waitlist, makeups, etc.).  

##### Composition rules (examples)
- `RetailPurchase` offering type:
  - Must include: `GoodsModule`, `PricingModule`, `TaxModule`
  - Must not include: `TimeModule`, `ResourceModule`, `StaffingModule` (unless retail-with-appointment add-on is modeled as separate offering) (Likely)
- `ClassSession` offering type:
  - Must include: `TimeModule`, `CapacityModule`, `PricingModule`, `PolicyPackModule`
  - Optional: `StaffingModule`, `LocationModule`, `Eligibility/EntitlementModule` (Likely)
- `Appointment` offering type:
  - Must include: `TimeModule`, `StaffingModule`, `PricingModule`, `PolicyPackModule`
  - Optional: `ResourceModule`, `LocationModule`, `Eligibility/EntitlementModule` (Likely)
- `FacilityRental` offering type:
  - Must include: `TimeModule`, `ResourceModule`, `PricingModule`, `PolicyPackModule`
  - Optional: `CapacityModule`, `LocationModule`, `TaxModule` (Likely)

##### Validation lifecycle
- **Draft**: modules can be attached freely but must validate before publish.  
- **Publish**: server runs full validator:
  - type-based module requirements
  - cross-module constraints (e.g., if `ResourceModule.exclusive=true`, capacity must be 1 or derive from resource)
  - pricing completeness (currency, price list availability per site)
  - policy pack completeness (cancel/no-show/waitlist rules present where required)
  - deterministic timezone anchor (site/timezone)
- **Runtime**: booking/checkout re-validates only runtime constraints (availability conflicts, rule applicability), never structural composition. (Likely)

---

### 3) Data model strategy (relational-first, reporting-safe)

#### Candidate schema shape (tables/aggregates) for Offering + modules

##### Core catalog (stable)
- `offerings(offering_id, tenant_id, offering_type, default_name, status, category_id, created_at, created_by)`
- `offering_versions(offering_version_id, offering_id, version_number, state, created_at, created_by, published_at, retired_at, hash)`
- `module_attachments(attachment_id, offering_version_id, module_type, module_id, required, sort_order)`

##### Modules (typed tables; relational-first)
- `time_modules(time_module_id, schedule_type, duration_minutes, recurrence_rule, start_time_local, end_time_local, timezone_source, buffers_json)`
- `capacity_modules(capacity_module_id, capacity_type, max_capacity, per_staff, per_resource, overbooking_policy)`
- `resource_modules(resource_module_id, resource_pool_id, exclusive, required_count, setup_minutes, teardown_minutes)`
- `staffing_modules(staffing_module_id, staffing_mode, required_role_ids, staff_pool_id, allow_substitution, max_per_staff)`
- `location_modules(location_module_id, allowed_site_ids, allowed_room_ids, site_pricing_overrides_json)`
- `goods_modules(goods_module_id, sku_ids, inventory_mode, allow_backorder)` (Assumption)
- `pricing_modules(pricing_module_id, currency, price_list_id, rule_set_id, allow_manual_override)`
- `tax_modules(tax_module_id, tax_category_id, tax_inclusive)`
- `entitlement_modules(entitlement_module_id, requires_membership, credit_type_id, prerequisites_json)` (Likely)
- `policy_packs(policy_pack_id, policy_ids, policy_pack_version, notes)`

##### Runtime objects
- `holds(hold_id, tenant_id, offering_version_id, start_at, end_at, resource_locks_json, expires_at, status)`
- `bookings(booking_id, tenant_id, offering_version_id, customer_id, site_id, start_at, end_at, status, hold_id, created_at)`
- `booking_attendees(booking_id, customer_id)` (classes; group bookings) (Likely)
- `orders(order_id, tenant_id, customer_id, site_id, status, currency, created_at, external_refs_json)`
- `order_line_items(line_item_id, order_id, offering_version_id, quantity, unit_amount, tax_amount, discount_amount, total_amount, reporting_attrs_json, pricing_snapshot_json)`
- `refunds(refund_id, tenant_id, order_id, line_item_id, amount, reason_code, created_at, approved_by, external_refs_json)`
- `adjustments(adjustment_id, tenant_id, order_id, line_item_id, amount, reason, created_at, approved_by)`

##### Reporting scaffolding (v1)
- `facts_sales(fact_id, tenant_id, occurred_at, site_id, offering_id, offering_version_id, staff_id, resource_id, channel, gross, net, tax, discounts, refunds)`
- `facts_bookings(fact_id, tenant_id, start_at, site_id, offering_id, offering_version_id, status, capacity_consumed, attendance_status)`
- `dim_offering(offering_id, tenant_id, type, category, name)`
- `dim_site(site_id, tenant_id, timezone, region)` (Assumption)
- `dim_staff(staff_id, tenant_id, role, site_id)`
- `dim_resource(resource_id, tenant_id, type, site_id)`

#### Versioning strategy and tradeoffs

##### Recommended: immutable versions (publishable snapshots)
- **Pros**:
  - Reporting stability and auditability (as-sold config preserved)
  - Safer governance (publish/rollback is explicit)
  - Easier reconciliation for refunds/adjustments and exports
- **Cons**:
  - More rows; more UI complexity (draft/publish lifecycle)
  - Need migration tooling when reusing templates (Likely)

##### Alternative: mutable + effective dates (not recommended for v1)
- **Pros**: fewer records, simpler UI for small businesses.  
- **Cons**: historical reporting becomes ambiguous; backdated corrections are harder; audit needs become heavier. (Likely)

#### Multi-tenant strategy (and why)
- **Recommendation**: shared DB, explicit `tenant_id`, and **RLS** (row-level security). (Likely; aligns with fitness multi-site governance and procurement expectations)
- **Why**: lowest operational overhead for v1 while allowing strong isolation and clean migrations; schema-per-tenant increases migration and reporting complexity. (Likely)

#### Keeping financial reporting stable even as offerings change
- **“As-sold” snapshot**:
  - Every `order_line_items` row stores:
    - `offering_version_id` (immutable reference)
    - `pricing_snapshot_json` (rules applied + inputs like member tier/credits; redacted if needed)
    - `reporting_attrs_json` (category, revenue account, tax category, channel, promo) (Likely)
- **Refund linkage**: every refund references original line item and carries its own reason, timestamps, and external payment references. (Likely)
- **Export integrity**: exports are idempotent (export run IDs), and can be reconciled to totals by date/site. (Likely)

---

### 4) API surface (public + internal) and lifecycle flows

#### CRUD for Offerings (draft → published → retired)
- `POST /v1/offerings` → create `Offering` + initial `OfferingVersion(draft)`  
- `GET /v1/offerings/{offering_id}` → stable identity + latest version pointers  
- `POST /v1/offerings/{offering_id}/versions` → create new draft version  
- `POST /v1/offering-versions/{version_id}/publish` → validate + publish (immutable)  
- `POST /v1/offering-versions/{version_id}/retire` → prevent new transactions, allow historical reads  
- `GET /v1/offering-versions/{version_id}` → full configuration snapshot

#### Module attachment endpoints (and validation)
- `POST /v1/offering-versions/{version_id}/modules/{module_type}` → create module instance and attach  
- `PUT /v1/modules/{module_type}/{module_id}` → update module (draft only)  
- `DELETE /v1/offering-versions/{version_id}/attachments/{attachment_id}` → detach (draft only)  
- `POST /v1/offering-versions/{version_id}/validate` → returns structured validation errors/warnings (must be clean to publish)

#### Booking/reservation flow (idempotency, concurrency, locking strategy)

##### Flow (member-facing)
1) **Quote availability**: `GET /v1/availability?offering_version_id=...&range=...&site_id=...`  
2) **Create hold** (short-lived): `POST /v1/holds` with `Idempotency-Key`  
3) **Confirm booking**: `POST /v1/bookings` referencing `hold_id` (idempotent)  
4) **Optional checkout** (if booking requires payment): `POST /v1/orders` (see below)

##### Concurrency/locking (recommended)
- On hold creation and booking confirmation:
  - Acquire DB **advisory lock** on a stable key: `(tenant_id, resource_id, time_bucket)` or `(tenant_id, session_instance_id)` (Likely)
  - Validate capacity/exclusivity, then insert hold/booking transactionally.
- Holds have `expires_at`; a background job releases expired holds and marks them as `expired`. (Likely)

#### Order/checkout flow (payments are integrations)
- `POST /v1/orders/quote` → pricing engine returns priced line items (no persistence)  
- `POST /v1/orders` → persists order + line items + creates `PaymentIntent` (external integration surface)  
- `POST /v1/payment-intents/{id}/confirm` → triggers provider confirm (or returns provider client_secret) (Assumption)  
- `POST /v1/webhooks/payments/{provider}` → receives provider events; idempotent processing  
- `POST /v1/orders/{id}/refunds` → creates refund request and triggers provider refund (if applicable)

#### Reporting/export endpoints (dimensions, consistent semantics)
- `GET /v1/reports/sales?range=...&site_id=...` (standard KPIs; stable definitions)  
- `POST /v1/exports` → create export job (facts/dimensions, orders, bookings, audit logs)  
- `GET /v1/exports/{job_id}` → status + artifact metadata  
- Export artifacts are immutable once generated; re-runs create new artifacts with new export IDs. (Likely)

#### Eventing/webhooks (what events; consumers)

##### Internal domain events (outbox)
- `offering.version_published`
- `booking.hold_created`, `booking.confirmed`, `booking.cancelled`, `booking.no_show_recorded`
- `order.placed`, `payment.intent_created`, `payment.succeeded`, `payment.failed`
- `refund.issued`, `adjustment.applied`
- `policy.updated` (governance)  
- `audit.event_recorded`

##### External webhooks (customer systems; integrations)
- Offerings and pricing changes (optional; likely internal only in v1)
- Booking created/cancelled (calendar/messaging)
- Orders/refunds (accounting exports, BI sync)
- Entitlement changes (access control orchestration) (Known/Likely)

---

### 5) Scheduling + availability engine (works across verticals)

#### Core approach (v1, extensible)
- **Model**:
  - `TimeModule` defines the schedule pattern (one-time, recurring, series).
  - Publishing an `OfferingVersion` that includes time-based modules materializes **SessionInstances** (for classes) or **availability windows** (for appointment slots). (Likely)
- **Why materialize**: It makes capacity accounting and conflict detection deterministic and fast at multi-site scale. (Likely)

#### Required concepts
- **Recurring schedules**: store recurrence rules + generated instances within a horizon (e.g., 90 days) with rolling extension. (Assumption)
- **One-time bookings**: direct instance creation.
- **Session series**: explicit series ID linking instances; supports enroll-in-series (parks programs/spa packages later). (Likely)

#### Resource constraints + staff availability
- **Exclusive vs shared resources**:
  - Exclusive: one booking holds the resource for the interval (rental room).
  - Shared: capacity decremented (class room seats).
- **Staff availability**:
  - Staff has base availability + exceptions (time-off).
  - Appointment booking must satisfy staff availability; class may allow unassigned instructor at publish-time but must be assigned before start (Assumption; depends on ops).

#### Waitlists, holds, expirations, no-shows, cancellations
- **Waitlist**:
  - A waitlist entry is an intent with priority and expiration semantics.
  - When a seat opens, system can auto-offer or notify; acceptance uses a hold token. (Likely)
- **No-shows/late cancel**:
  - Policy engine produces outcomes: fee, credit reduction, strike count, etc., and records audit/explanations. (Known/Likely)

#### Time zones, DST edge cases
- **Invariants**:
  - Store UTC timestamps; store site timezone; compute local wall times from site timezone.
  - For DST “missing hour” and “repeated hour,” represent schedules as local time + timezone and materialize instances with explicit offsets; never infer ambiguously. (Likely)

#### Conflict detection and resolution semantics (what wins)
- **Deterministic wins**:
  - Confirmed booking beats hold.
  - Earlier hold with unexpired token beats later hold (if both compete).
  - Admin override can force booking but must emit `AuditEvent` and can require approval depending on role/policy. (Likely)

---

### 6) Pricing engine (consistent line items across offerings)

#### Price lists, tiers, dynamic rules, discounts, taxes
- **PriceList**: base prices by offering type/version/site; can include tiers (member tier, quantity, peak/off-peak). (Likely)
- **PriceRules**: conditional modifiers:
  - discounts (promo codes, bundles)
  - surcharges (late booking, peak hours)
  - taxes via `TaxModule` mapping (jurisdiction/site) (Likely)

#### Membership entitlements/credits as pricing modifiers
- **In scope (fitness wedge)**: credits/makeups and prerequisites are explicitly called out in exec docs. (Known/Likely)
- **Approach**:
  - Pricing engine accepts a `PricingContext` including member status, memberships, credit balances, and policy pack references.
  - Output line items include how credits were consumed (or why not). (Likely)

#### Pricing produces canonical line items (for reporting)
- **Canonical output**: `PricedLineItem[]` with stable fields:
  - `offering_version_id`, `quantity`, `unit_amount`, `tax_amount`, `discount_amount`, `total_amount`
  - `reporting_tags`: site, category, staff/resource attribution, channel, promo, tax category
  - `pricing_snapshot`: rule IDs + inputs + outcomes (PHI-safe) (Likely)

#### Guardrails to prevent “pricing logic scattered everywhere”
- One authoritative API: `pricing.quote(...)` used by booking checkout, POS checkout, and invoice generation.  
- Ban manual price edits except via explicit `Adjustment` entity (audited).  
- Keep rule definitions versioned; store rule set hash on line items. (Likely)

---

### 7) Unified reporting model (dimensions + ledger-like traceability)

#### Canonical “facts + dimensions” mental model
- **Facts**: immutable events/rows representing economic or operational truth:
  - sales facts (order placed, refund issued)
  - booking facts (booking confirmed, attendance recorded)
- **Dimensions**: stable descriptors:
  - offering, offering type, site, staff, resource, customer segment, channel, promo, tax category (Likely)

#### Required dimensions tied back to Offering + modules
- **Always**: `tenant`, `site`, `offering_id`, `offering_version_id`, `offering_type`, `category`, `currency`. (Likely)
- **When applicable**:
  - `staff_id` (appointment instructor)
  - `resource_id` (room/equipment rental)
  - `channel` (web, front desk, admin)
  - `promo_code`
  - `tax_category_id` / jurisdiction (Likely)

#### Refund/adjustment semantics and auditability
- Refunds reference original line items; they produce negative facts with reason codes.
- Adjustments are separate from refunds (e.g., goodwill credit) and must be auditable and permissioned. (Likely)

#### Export integrity principles (reconciliation, idempotent exports)
- Every export job has an immutable export ID, parameters, and artifact hash.
- Exports include reconciliation totals (e.g., gross/net/tax/refunds by day/site) and can be re-run idempotently without duplicating downstream ingestion. (Likely)

---

### 8) Extensibility plan (vertical expansion without rewrites)

#### Adding new Offering types
- New types are mostly “allowed module sets + validation rules,” not new domain cores:
  - Parks program registration (series enrollment + eligibility + waivers module)
  - Spa package (bundle of appointments + retail add-ons)
  - Salon services (appointment with staff + optional goods) (Likely)

#### Adding new modules
- Modules are additive:
  - waiver/consent
  - eligibility (age, residency)
  - equipment maintenance windows
  - deposits and cancellation penalties (policy pack) (Likely)

#### Per-vertical policy packs without forking core
- Policy packs are versioned bundles referenced by `PolicyPackModule`.
- Each vertical ships an opinionated policy pack catalog and UI; underlying evaluator is shared. (Likely)

---

### 9) Security, governance, and auditability (minimum viable posture)

#### Role model (org/site scopes), least privilege, audit taxonomy
- **Scopes**: tenant(org) → site → (optional region/group) (Assumption).
- **Roles** (illustrative):
  - Org Admin, Site Admin, Finance, Front Desk, Instructor/Coach, Reporting Viewer, Integration Admin, Security Admin (Likely)
- **Audit event taxonomy** (minimum):
  - offering/version publish/retire
  - module attach/detach/update
  - pricing rule changes
  - policy pack changes
  - booking overrides/cancellations/no-show changes
  - refunds/adjustments/voids
  - role assignments and privilege changes
  - export generation and download (Known/Likely)

#### “Who changed what” for offering config and pricing rules
- All config mutations emit `AuditEvent` with:
  - actor, timestamp, scope (tenant/site), entity reference, before/after, reason (if required)
- Publish action stores a config hash for the `OfferingVersion`. (Likely)

#### Data retention and deletion considerations (PII)
- Retention classes (Assumption):
  - customer PII: contract-defined retention; deletion is audited
  - audit events: longer retention; potentially immutable storage later
  - financial records: retained per accounting requirements; PII minimized where possible (Likely)

---

### 10) v1 delivery plan (fitness-first) + decision gates (30/60/90)

#### What to build first to validate the model with real bookings and real revenue events
- **Phase 1**: Offerings + versioning + module attachments + publish lifecycle + audit events. (Likely)
- **Phase 2**: Scheduling/availability (classes + appointments) with holds, capacity, waitlists. (Likely)
- **Phase 3**: Pricing engine → canonical line items; POS baseline and checkout/invoicing surfaces; payments integration stubs. (Known/Likely)
- **Phase 4**: Reporting facts/dimensions + exports; reconciliation artifacts. (Known/Likely)

#### What to defer intentionally (avoid over-generalization)
- Full inventory management (beyond basic retail items) (Assumption)
- Full marketplace/marketing automation CRM features (Known)
- “Support every vendor” integration strategy; start with a constrained gold set. (Known/Likely)

#### Hard “gates” that must be met before adding new verticals
- **Gate A**: Offering versioning, audit, and reporting correctness (refund reconciliation passes).  
- **Gate B**: Scheduling engine handles DST + concurrency with measurable error rates and SLOs.  
- **Gate C**: Pricing engine is the single source of truth for line items; no ad hoc pricing in code.  
- **Gate D**: Exports are idempotent and reconcilable; downstream accounting/BI can ingest reliably. (Likely)

---

### 11) Example walkthroughs (prove the domain model)

> Each scenario shows key entities and events. IDs are illustrative.

#### 1) Recurring class booking with capacity
- **Setup**:
  - Create `Offering(ClassSession)` → draft `OfferingVersion v1`
  - Attach `TimeModule(recurrence=MWF 6am, duration=60)` + `CapacityModule(max=20)` + `PricingModule(price_list=...)` + `PolicyPackModule(waitlist+late cancel rules)`
  - Publish `OfferingVersion v1`
  - System materializes `SessionInstances` for next 90 days (Assumption)
- **Booking**:
  - Member queries availability → sees session instance `S123`
  - Create `Hold(H1)` for `S123` (expires in 5 minutes)
  - Confirm booking → `Booking(B1, offering_version_id=v1, start_at=..., status=confirmed)`
- **Events**:
  - `offering.version_published`, `booking.hold_created`, `booking.confirmed`
- **Reporting**:
  - If paid at booking: `Order(O1)` + `OrderLineItem(L1, offering_version_id=v1)` + sale fact emitted.

#### 2) 1:1 appointment booking with staff
- **Setup**:
  - `Offering(Appointment)` with `TimeModule(duration=50, windows=...)`, `StaffingModule(role=Trainer, pool=P1)`, optional `ResourceModule(room=R1)`
  - Publish `OfferingVersion v3`
- **Booking**:
  - Availability computes staff slots from staff calendars + room constraints
  - Hold locks `(staff_id, time_bucket)` and `(resource_id, time_bucket)` if applicable
  - Confirm booking `Booking(B55)` pinned to `OfferingVersion v3`
- **Events**:
  - `booking.confirmed`
- **Policy**:
  - Cancellation triggers policy evaluation; if late cancel, emit `Adjustment` or fee line item according to policy (Likely)

#### 3) Facility rental with exclusive resource
- **Setup**:
  - `Offering(FacilityRental)` with `TimeModule`, `ResourceModule(exclusive=true, resource=RoomA, setup=15, teardown=15)`, `PricingModule` (hourly)
  - Publish `OfferingVersion v2`
- **Booking**:
  - Hold locks `RoomA` for full interval including buffers
  - Confirm booking; no overlapping bookings allowed by invariant
- **Commerce**:
  - Order line item stores as-sold hourly rate + taxes (if applicable)
- **Events**:
  - `booking.confirmed`, `order.placed` (if paid)

#### 4) Retail purchase with optional add-on (and refund)
- **Setup**:
  - `Offering(RetailPurchase)` with `GoodsModule(SKUs: water bottle)` + `PricingModule` + `TaxModule`
  - Optional add-on modeled as:
    - separate `Offering(RetailAddOn)` (recommended), or
    - multiple SKUs in same goods module (v1 convenience) (Assumption)
- **Purchase**:
  - POS creates `Order(O9)` with `OrderLineItems(L1 bottle, L2 add-on)`
  - Payments integration records external references
- **Refund**:
  - Refund `L2` only → `Refund(R1, line_item_id=L2, amount=...)`
  - Facts updated: negative sale fact; audit event records actor and reason
- **Events**:
  - `order.placed`, `refund.issued`, `audit.event_recorded`

---

### 12) Open questions (only what materially changes architecture)

1) **Offering types in v1**: do we want membership/package itself to be an `Offering` (recommended) or modeled separately with only “sellable” offerings referencing memberships?  
2) **Payments integration**: which provider(s) and whether we need client-side payment intents vs server-only capture?  
3) **Access control linkage**: will access entitlements be derived strictly from membership status, or can certain offerings (e.g., “amenity pass”) grant access?  
4) **Inventory**: is retail inventory tracking required in v1, or can we treat retail as “untracked SKUs” initially?  
5) **Scheduling horizon**: what publish horizon is acceptable (e.g., 60/90/180 days), and do we need backdated schedule edits?  
6) **Waitlist behavior**: auto-promote vs notify-and-expire; does policy differ per site/brand?  
7) **Refund governance**: do refunds require approval workflows for certain roles/amounts (multi-site governance)?  
8) **Reporting exports**: which downstream targets matter first (accounting/ERP vs BI), and what reconciliation format is required by finance teams?


