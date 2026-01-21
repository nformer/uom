## Unified Offering Model (UOM) — Product Specification (Fitness-first, architecture-aligned)

**Owner**: Product (PM)  
**Primary sources (source of truth)**:
- `Exec/CPO/CPO_Unified_Offering_Model_Product_Definition.md`
- `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md` (via `@.cursor/commands/CTO_Unified_Offering_Model_Architecture_Prompt.md`)

**Status**: Draft (v0.1)  
**Scope**: Fitness-first MVP, structurally extensible to parks & recreation, spas, salons, and other bookable/rentable/sellable/schedulable verticals.  

**Source-of-truth rule**: If something is not explicit in the sources, it is labeled **(Assumption)** and minimized. If sources conflict or are ambiguous, it is labeled **(Conflict)** with a proposed decision.

---

## 1) Executive summary (PM voice, 8–12 bullets)

- **What we’re building**: A **Unified Offering Model (UOM)** where *everything customers can buy/book/rent/schedule* is an **Offering**, built by composing modules (**Time / People / Resource / Location / Goods / Pricing**) and governed by publish-time validation + policies. (Known)
- **Why**: One catalog model eliminates parallel “mini-catalogs” per vertical, improves multi-site governance, and makes reporting/auditability stable as offerings evolve. (Known/Likely)
- **Fitness-first MVP outcome**: Multi-site operators can create and publish Offerings for **Memberships, Packages/Credit Packs, Classes, Appointments, Resource Rentals, Retail Items, Gift Cards**, sell them across **Web + POS + Admin checkout**, enforce core policies, and export reconcilable reports. (Known)
- **MVP boundary (in)**: Offering builder + publish/versioning, scheduling (classes/appointments/rentals) with deterministic conflict prevention, unified checkout (mixed carts where applicable), pay-now/pay-later/admin comp, membership recurring billing integration surface, gift card sell/redeem/balance, package/credit pack sell/redeem, policy enforcement + explainability, reporting dimensions + audit logs, GL mapping hooks (no accounting integrations mandated). (Known/Likely)
- **MVP boundary (out)**: Full inventory management, complex promo-rule DSL/stacking, deep public-sector eligibility (residency/householding) beyond minimal subsidy/corporate payer support, automated accounting postings, complex bundles with allocation, complex approval workflows beyond “minimum viable gates.” (Likely/Assumption; aligned to CTO “defer” guidance)
- **Invariant: publish gating**: An Offering **cannot be published** without **Offering category + tax category + revenue category** (and required modules for its type). (Known)
- **Invariant: multi-site day one**: Offerings are scoped to **one or more sites** and behave consistently across sites with controlled local variance and bulk rollout tools. (Known/Likely)
- **Invariant: version pinning (“as-sold/as-booked”)**: Bookings, orders, refunds, and entitlements must reference **one specific Offering Version**; that reference is immutable to preserve reporting correctness. (Known/Likely)
- **Invariant: policy explainability**: Every policy outcome (late cancel/no-show charge/credit/refund/override) must be explainable via an “Effective Policy” view showing the rule and its source, plus recorded outcome events for dispute resolution. (Known/Likely)
- **Invariant: deterministic scheduling**: Holds + conflict semantics prevent oversell/double-booking deterministically (capacity/exclusivity/staff conflicts). (Likely; from CTO)
- **Decisions needed now (max 8)**:
  - **Packages/credit packs redemption model**: universal credits vs offering-type-scoped vs offering-scoped (or allow multiple). (Known need; CPO + CTO)
  - **Gift card refund/void rules**: what is allowed pre/post redemption and how balances behave across channels. (Assumption)
  - **Corporate/subsidy payments**: minimum viable payer mechanics (corporate billed flag vs chargeable payment method vs split tender). (Assumption)
  - **Waitlist**: notify-only vs auto-promote; if auto-promote, payment capture strategy. (Likely/Assumption)
  - **Eligibility in MVP**: membership status only vs prerequisites (levels/age) in fitness. (Likely)
  - **Multi-site hierarchy**: org + site only vs add region/group layer in v1 for governance. (Assumption; CTO suggests optional)
  - **Access control linkage**: membership-only entitlements vs other offerings granting access (e.g., day pass). (Assumption; CTO flags)
  - **Scheduling horizon**: how far schedules are materialized/published for classes (e.g., 60/90/180 days). (Assumption; CTO flags)

---

## 2) Glossary + canonical concepts (precise)

- **Offering**: A *stable catalog identity* representing anything sellable/bookable/rentable/schedulable. It has lifecycle (draft/published/retired) and can be scoped to sites/channels.  
  - **Synonyms**: product, service, rental, pass, membership plan (operator language).  
  - **Anti-terms**: “class instance”, “appointment booking” (those are runtime objects, not catalog).

- **Offering Type**: A product classification that determines allowed module composition and validations (e.g., Membership, Class, Appointment, Rental, Retail, Package/Credit Pack, Gift Card). (Known/Likely)
  - **Synonyms**: product kind, template family.
  - **Anti-terms**: “Category” (business grouping) — separate concept.

- **Template**: An opinionated starting configuration (modules + default policies) used to create an Offering. Templates accelerate setup and constrain invalid combinations. (Likely)
  - **Synonyms**: blueprint, preset.
  - **Anti-terms**: “Offering Type” (template is an instance preset of a type).

- **Offering Version** (“as-sold/as-booked”): The immutable snapshot of an Offering’s configuration that transactions reference. (Known/Likely)
  - **Version pinning**: A booking/order line item stores `offering_version_id` (or equivalent) and **never changes**; future edits produce a new version. (Known/Likely)

- **Module**: A composable capability area that determines operational behavior and reporting dimensions: **Time / People / Resource / Location / Goods / Pricing**. (Known)
  - **Anti-terms**: “feature flag” (modules are core business behavior, not toggles).

- **Module Attachment**: The binding between an **Offering Version** and a concrete module instance/config; used to validate allowed compositions and to compute runtime behavior. (Likely; CTO)

- **Policy**: An evaluatable rule set that governs outcomes (cancellation, refund, no-show, waiver requirement, subsidy/corporate payment rules). (Known)
  - **Policy Template**: A reusable, named policy definition intended for rollout at org/site/template level. (Likely)
  - **Effective Policy**: The resolved policy *for a specific situation* after applying precedence (org/site/template/offering/exception). (Known/Likely)

- **Category vs Tax Category vs Revenue Category**:
  - **Category**: Operator-facing business grouping for reporting/navigation (e.g., “Group Fitness”, “PT”, “Retail”). (Known)
  - **Tax Category**: Tax behavior classification applied at checkout and in reporting exports (e.g., “Service”, “Retail taxable”). (Known)
  - **Revenue Category**: Finance/reporting grouping used for rollups and GL mapping hooks (e.g., “Membership revenue”, “Gift card liability drawdown”). (Known/Likely)

- **Channel**: The sales/booking context: **Web**, **POS**, **Admin**. (Known)
  - **Channel visibility**: Whether an Offering is discoverable/sellable in a given channel; toggles must not change semantics. (Known/Likely)

- **Booking/Reservation vs Order vs Payment**:
  - **Booking/Reservation**: A time-bound commitment (class attendance, appointment time, rental slot) created from a time-based Offering Version. (Likely)
  - **Order**: A commerce container containing one or more priced line items (bookings and/or goods), with totals, status, and audit trail. (Likely)
  - **Payment**: The external settlement action handled by an integration (Payment Intent/authorization/capture/refund). “Payments are integrations.” (Known)

- **Package/Credit Pack**: A sellable Offering that creates a redeemable balance/entitlement used as payment for future bookings/purchases. (Known/Likely)
- **Gift Card**: A stored-value instrument sold and later redeemed; requires balance tracking and partial redemption. (Known/Likely)
- **Subsidy**: A contribution from a third party that reduces amount owed by customer (e.g., public program aid). (Known)
- **Corporate payer**: A third-party payer entity with policies on which offerings it can pay for and how. (Known)

---

## 3) In-scope Offering types and templates (MVP)

**MVP Offering types**: Membership, Package/Credit Pack, Class, Appointment, Facility/Resource Rental, Retail Item, Gift Card. (Known)

> Notes:
> - “Required modules” below refer to the six core modules; additional non-core modules (e.g., capacity/eligibility) are treated as behaviors within those modules or as policy domains unless explicitly called out. (Assumption; aligns to CPO’s six-module non-negotiable)
> - “Reporting outcomes” list **dimensions** required for v1 exports and internal reporting (see §10). (Known/Likely)

### Membership (template)

| Field | Spec |
|---|---|
| **Primary user journey** | **Customer**: buy membership (web/POS/admin) → recurring billing → use benefits. **Staff**: sell/comp/admin adjust → view status and eligibility impact. |
| **Required modules** | **Pricing**, **Location** (Known/Likely) |
| **Optional modules** | Time, People, Resource, Goods (e.g., included perks), Pricing variants (Known/Likely) |
| **Required publish fields** | Category + Tax Category + Revenue Category (Known) |
| **Key policy domains** | Refunds, cancellations (membership cancel), corporate/subsidy payment rules, waivers (if required) (Known/Likely) |
| **Primary reporting outcomes** | tenant, site, channel, offering, offering version, offering type, category, revenue category, tax category; membership status outcomes (active/past-due/frozen/cancelled) (Known/Likely) |
| **Edge cases (v1)** | proration rules (Assumption), past-due impacts eligibility (Assumption), admin comp with audit, refunds after partial period (Assumption), site-scoped membership vs org-wide membership (Assumption) |

### Package / Credit Pack (template)

| Field | Spec |
|---|---|
| **Primary user journey** | **Customer**: buy pack → redeem credits at checkout for bookings/purchases. **Staff**: sell pack, redeem/override, view balances and expiry. |
| **Required modules** | **Pricing**, **Location** (Known/Likely) |
| **Optional modules** | Goods (if modeled as SKU), Time/People/Resource (not typical) |
| **Required publish fields** | Category + Tax Category + Revenue Category (Known) |
| **Key policy domains** | Refunds, redemption rules, expiration, transferability, corporate/subsidy eligibility (Known/Likely) |
| **Primary reporting outcomes** | Pack sale vs redemption signals; payer and channel; offering version pinning for both pack sold and redeemed-against offering (Likely) |
| **Edge cases (v1)** | partial redemption, redemption priority (credits vs other tender) (Assumption), refunds of unused portion (Assumption), credits expiring mid-checkout (Assumption), multi-site redemption allowed/blocked (Assumption) |

### Class (template)

| Field | Spec |
|---|---|
| **Primary user journey** | **Customer**: browse schedule → book → attend (or cancel/no-show). **Staff**: publish schedule, manage capacity/waitlist, check-in/mark no-show, enforce policies. |
| **Required modules** | **Time**, **Pricing**, **Location** (Known/Likely) |
| **Optional modules** | People (instructor), Resource (room), Goods (add-ons) |
| **Required publish fields** | Category + Tax Category + Revenue Category (Known) |
| **Key policy domains** | Cancellations, refunds, no-show credits/charges, waivers, waitlist behavior (Known/Likely) |
| **Primary reporting outcomes** | class utilization (fill rate), attendance outcomes, policy outcome counts/amounts; required dims in §10 (Likely) |
| **Edge cases (v1)** | DST schedule edges (Known/Likely), instructor substitution (Assumption), multi-site schedule publishing, overbooking prevention (Likely), waitlist notify-only vs auto-promote (Decision) |

### Appointment (template)

| Field | Spec |
|---|---|
| **Primary user journey** | **Customer**: choose service → pick staff/time → book/pay → attend/cancel. **Staff**: manage availability, enforce late cancel/no-show rules, override with audit. |
| **Required modules** | **Time**, **People**, **Pricing**, **Location** (Known/Likely) |
| **Optional modules** | Resource (room/equipment), Goods (add-ons) |
| **Required publish fields** | Category + Tax Category + Revenue Category (Known) |
| **Key policy domains** | Cancellations, refunds, no-show charges, waivers, corporate/subsidy payment rules (Known) |
| **Primary reporting outcomes** | staff utilization, revenue by staff/service/site/channel; required dims in §10 (Likely) |
| **Edge cases (v1)** | double-booking prevention (Likely), staff time-off overrides (Assumption), buffers (Likely), rescheduling rules (Assumption), package redemption against appointments (Known/Likely) |

### Facility / Resource Rental (template)

| Field | Spec |
|---|---|
| **Primary user journey** | **Customer**: find availability → reserve/pay → use resource. **Staff**: define resources, buffers, enforce exclusivity, handle conflicts deterministically. |
| **Required modules** | **Time**, **Resource**, **Pricing**, **Location** (Known/Likely) |
| **Optional modules** | People (attendant), Goods (add-ons) |
| **Required publish fields** | Category + Tax Category + Revenue Category (Known) |
| **Key policy domains** | Cancellations, refunds, waivers, no-show charges (if applicable) (Known/Likely) |
| **Primary reporting outcomes** | utilization by resource, revenue by resource/site/channel; required dims in §10 (Likely) |
| **Edge cases (v1)** | buffers/setup/teardown (Likely), exclusive vs shared capacity (Likely), conflict attempt prevented deterministically (Known/Likely), multi-site resource pools (Assumption) |

### Retail Item (template)

| Field | Spec |
|---|---|
| **Primary user journey** | **Customer**: add to cart → pay → return/refund if needed. **Staff**: sell in POS/admin/web, refund with audit, map taxes correctly. |
| **Required modules** | **Goods**, **Pricing** (Known/Likely) |
| **Optional modules** | Location (site-specific availability), Time (pickup windows) (Assumption) |
| **Required publish fields** | Category + Tax Category + Revenue Category (Known) |
| **Key policy domains** | Refunds, corporate/subsidy restrictions, gift card redemption support (Known/Likely) |
| **Primary reporting outcomes** | sales/refunds by SKU/offering, tax category, channel, site (Likely) |
| **Edge cases (v1)** | mixed carts (retail + bookings), partial refunds, pay-later/admin comp for retail with audit (Known/Likely) |

### Gift Card (template)

| Field | Spec |
|---|---|
| **Primary user journey** | **Customer**: buy gift card → redeem partially over time across channels. **Staff**: sell/redeem, view balance, handle void/refund rules. |
| **Required modules** | **Goods**, **Pricing** (Known/Likely) |
| **Optional modules** | Location (sell/redeem site scoping) (Assumption) |
| **Required publish fields** | Category + Tax Category + Revenue Category (Known) |
| **Key policy domains** | Refunds/voids, fraud controls (Assumption), corporate/subsidy rules (Known/Likely) |
| **Primary reporting outcomes** | gift card sold vs redeemed vs remaining balance; required dims in §10 (Assumption/Likely) |
| **Edge cases (v1)** | partial redemption, redemption across channels, refund after partial redemption (Decision), multi-site redemption (Assumption) |

---

## 4) Canonical Offering lifecycle (requirements)

### States (draft → published → retired/archived)
- **Draft**: Editable. Not sellable/bookable. May be duplicated. (Likely)
- **Published**: Sellable/bookable per channel + site scope. Immutable configuration for that version. (Likely; aligns to CTO immutable versions)
- **Retired/Archived**: Not sellable/bookable for new transactions. Historical bookings/orders remain readable and reportable. (Likely)

**Naming**: “Retired” vs “Archived” is product wording; semantics are identical: stop future use, preserve history. (Assumption)

### Allowed actions by state

| Action | Draft | Published | Retired/Archived |
|---|---:|---:|---:|
| Create new Offering | ✅ | — | — |
| Edit fields/modules/policies | ✅ | ❌ (creates new draft version instead) | ❌ |
| Duplicate Offering | ✅ | ✅ | ✅ |
| Publish | ✅ | ❌ | ❌ |
| Retire/Archive | ❌ | ✅ | — |
| Create new draft version from current | ✅ | ✅ | ✅ (to reintroduce offering via republish) (Assumption) |

### Publish-time validation rules (blocked vs warned)

**Blocked (must fix)**:
- Missing required publish fields: **category, tax category, revenue category**. (Known)
- Missing required modules for the Offering Type (see §3 + §5). (Known/Likely)
- Channel visibility has no enabled channels. (Likely)
- Site scope has no sites selected. (Likely)
- For time-based offerings: timezone anchor missing (site timezone) or invalid schedule definition. (Likely)
- For appointments: People module missing or empty staff pool/assignment. (Likely)
- For rentals: Resource module missing or invalid exclusivity/capacity constraints. (Likely)

**Warn (publish allowed with acknowledgement + audit)**:
- Changing category/tax/revenue category from a prior published version that has historical sales. (Likely)
- Reducing capacity in a way that could affect future already-booked instances (must require explicit “impact scope”). (Likely)
- Changing cancellation/no-show rules materially (warn about customer experience and disputes). (Likely)

### Versioning rules (what forces new version vs edit-in-place)

**Hard rule**: Published versions are immutable. Changes are made by creating a new draft version and publishing it. (Likely; CTO)

**Changes that force new version**: all changes to:
- publish fields (category/tax/revenue), channel visibility, site scope
- module configuration for Time/People/Resource/Location/Goods/Pricing
- attached policies and policy precedence bindings
- anything that impacts booking/checkout/reporting semantics (Likely)

**Edit-in-place allowed** (Assumption; does not change semantics):
- typo fixes in description/marketing text
- images/media
- internal notes

### Impact scope options (future-only vs other)

**Default**: **Future-only** — new bookings/orders use the new version; existing bookings/orders remain pinned to prior versions. (Likely; CTO)

**Additional options** (Assumption; may ship later):
- “Apply to unbooked future schedule instances only”
- “Apply to future bookings, keep existing unpaid orders pinned”

### Audit requirements

**Must capture for publish/retire**:
- actor (user/system), timestamp, offering ID + offering version, action, reason (free text or code), before/after summary, impacted sites/channels. (Known/Likely)

**Must capture for sensitive edits/overrides**:
- price overrides, comps/pay-later, refunds, booking exceptions, policy exceptions, corporate/subsidy overrides. (Known/Likely)

---

## 5) Module requirements (Time / People / Resource / Location / Goods / Pricing)

For each module: **minimum v1 fields/behaviors**, **constraints**, **validation**, and impacts on **booking/availability**, **checkout**, and **reporting**.

### Time module

- **Minimum v1**:
  - schedule mode: one-time / recurring / slot-based (appointments) (Likely)
  - duration, start/end times, buffers (setup/teardown) (Likely)
  - booking window: horizon, lead time, cutoff rules (Assumption)
  - timezone anchor: derived from site timezone (Likely)
- **Constraints/invariants**:
  - times are stored in UTC with deterministic local representation; DST edges handled explicitly. (Likely; CTO)
  - published schedules are deterministic for a site/timezone. (Likely)
- **Validation**:
  - recurring rules must generate valid instances within the chosen horizon (Decision; §1)
  - buffers must not be negative; end > start; duration > 0.
- **Impacts**:
  - **Booking/availability**: drives slot generation and conflicts.
  - **Checkout**: time-based line items include booked interval metadata.
  - **Reporting**: dimensions like start time, day-of-week, schedule instance utilization.

### People module

- **Minimum v1**:
  - required vs optional staff assignment
  - staff pool/roles and basic availability constraints (Likely)
  - substitution allowed flag (Assumption)
- **Constraints/invariants**:
  - appointment bookings must not double-book a staff member. (Likely)
- **Validation**:
  - appointment: must have at least one eligible staff option.
  - class: if staff required, must have assignment or pool defined.
- **Impacts**:
  - **Booking/availability**: staff calendars constrain slots.
  - **Checkout**: line item attribution includes staff where applicable.
  - **Reporting**: staff utilization and revenue by staff.

### Resource module

- **Minimum v1**:
  - resource assignment: specific resource or pool
  - exclusivity (exclusive vs shared capacity) (Likely)
  - buffers: setup/teardown time (Likely)
- **Constraints/invariants**:
  - confirmed bookings cannot violate exclusivity/capacity constraints. (Likely; CTO)
- **Validation**:
  - rentals require a resource selection.
  - buffers must be applied consistently in availability and locking.
- **Impacts**:
  - **Booking/availability**: resource locks for holds/confirmation.
  - **Checkout**: line items carry resource attribution (where relevant).
  - **Reporting**: utilization by resource; conflict/override metrics.

### Location module

- **Minimum v1**:
  - site scope (one or more sites) (Known)
  - channel visibility per site (Assumption: per-site visibility optional)
  - site timezone anchor (Likely)
- **Constraints/invariants**:
  - multi-site is supported from day one; offering can be sold in multiple sites. (Known)
- **Validation**:
  - must select at least one site to publish.
  - time-based offerings must have a deterministic timezone via selected site(s).
- **Impacts**:
  - **Booking/availability**: site filters, timezone correctness.
  - **Checkout**: order has site; line items inherit site.
  - **Reporting**: site dimension required on all facts.

### Goods module

- **Minimum v1**:
  - SKU-like identifier(s) for retail items and gift cards (Likely)
  - ability to sell goods in mixed carts with bookings (Likely)
  - inventory tracking depth is not required (Assumption; CTO defer)
- **Constraints/invariants**:
  - goods line items must remain traceable to offering version and tax/revenue categories. (Likely)
- **Validation**:
  - retail/gift card offerings must have at least one goods identifier.
- **Impacts**:
  - **Booking/availability**: none.
  - **Checkout**: produces goods line items; supports refunds/voids.
  - **Reporting**: sales/refunds by goods offering; gift card liability signals (Assumption).

### Pricing module

- **Minimum v1**:
  - base price and currency per site (Assumption: currency per tenant or site)
  - rule application surface for discounts/credits and taxes via tax category (Likely)
  - canonical line items generation for all channels (Likely; CTO)
- **Constraints/invariants**:
  - pricing is computed via a single pricing engine entry point; manual overrides only via audited adjustments. (Likely; CTO)
  - line items store “as-sold” snapshot attributes sufficient for reporting correctness. (Likely; CTO)
- **Validation**:
  - price must be present for each enabled site/channel combination (Assumption: at least per site).
  - tax category must be set (publish requirement).
- **Impacts**:
  - **Booking/availability**: may affect eligibility (e.g., member pricing) (Assumption).
  - **Checkout**: determines totals, taxes, and tender options.
  - **Reporting**: revenue/tax rollups, discounts, comps, pay-later signals.

### Cross-module validation (examples; must be enforced server-side)
- Appointment: Time + People required; if Resource also present, enforce both staff and resource conflicts. (Likely)
- Rental: Time + Resource required; enforce buffers and exclusivity. (Likely)
- Class: Time required; if capacity behavior exists, must enforce capacity at booking confirm. (Likely)
- Mixed carts: ensure all line items have required publish fields and pinned versions. (Likely)

---

## 6) Policy attachment + precedence (requirements + UX)

### Where policies can be defined
- **Org-level defaults** (tenant) (Likely)
- **Site-level defaults** (Likely; multi-site)
- **Template-level** (offering type template defaults) (Likely)
- **Offering-level overrides** (versioned) (Likely)
- **Booking exception** (admin-only exception on an individual booking/order) (Likely)

### Required precedence order
- **Recommended**: **Org → Site → Template → Offering override → Booking exception**. (Likely; CPO recommends, CTO consistent)
- **(Conflict)**: Sources imply precedence but do not explicitly define tie-breakers between Template vs Site in all cases.  
  - **Decision proposal**: *Site should override Template* to respect local regulatory/pricing realities, while central template remains default. (Likely)

### “Effective policy” UX behaviors (required)
- **Show effective rule + source**:
  - For each policy domain (cancellation/refund/no-show/waiver/subsidy/corporate), display the effective rule and where it came from (org default, site override, template, offering override, booking exception). (Known/Likely)
- **Preview/simulator** (“what happens if…”):
  - Provide a policy simulator that answers at least:
    - “If customer cancels at X minutes before start, what happens?” (fee/credit/refund)
    - “If customer is a no-show, what happens?” (charge/credit/strike)
    - “If staff/admin overrides, what is logged and what changes?” (audit event + reporting signal) (Likely)
- **Explainability in receipts and admin views**:
  - Receipts and booking detail views must include policy outcomes (e.g., “Late cancel fee applied: $10, rule: Site policy v2”). (Likely)

### Outcomes we must record as events (for reporting + dispute resolution)
- booking.cancelled (with cancellation timing and policy decision)
- booking.no_show_recorded (with policy decision)
- refund.issued (linked to original line item, reason)
- adjustment.applied (comp, override, goodwill, policy fee)
- waiver.accepted (for required waivers)
- corporate_payer.applied / subsidy_applied (payer signals) (Assumption)
- offering.version_published / policy.updated (governance) (Likely; CTO)

---

## 7) Multi-site governance requirements

### Site scoping and “home site” semantics
- Offerings must be assignable to **one or more sites**. (Known)
- **Home site** (Assumption): An offering may have a “home site” used for default timezone, default pricing, and primary ownership for governance; the offering can still be sold at additional sites as configured.

### Templates vs local variance
- **Central templates**: org-level templates define default module sets and default policies. (Likely)
- **Local overrides**:
  - Allowed: local pricing differences, local policy overrides, channel visibility differences. (Likely)
  - Disallowed (v1): changing Offering Type or removing required modules at site level (to avoid reporting and operational divergence). (Assumption)

### Bulk actions required (minimum viable)
- bulk assign/remove sites
- bulk enable/disable channels (web/POS/admin) for selected offerings
- bulk apply policy templates (e.g., “Standard cancel/no-show policy”)
- bulk update categories (category/tax/revenue) with warnings and audit
- bulk publish new versions (with optional staged rollout: pilot site first) (Likely/Assumption)
- bulk retire/archive offerings

### Optional approvals (proposal; minimum viable)
- **Sensitive changes** should be permission-gated and optionally approval-gated:
  - revenue category/tax category changes
  - refund policy changes
  - enabling pay-later/admin comp
  - corporate/subsidy eligibility changes (Likely)
- **MVP approach**: RBAC permission gates + mandatory reasons + audit log; add approval workflow later if enterprise deals require it. (Assumption)

---

## 8) Channel behavior requirements (Web vs POS vs Admin)

### Must behave identically across channels
- **Policy enforcement and outcomes**: cancellation/no-show/refund rules compute the same outcomes for the same scenario; only permissions can differ (e.g., admin-only exceptions). (Known/Likely)
- **Publish gating**: an Offering must be published and eligible for that channel before it can be sold/booked. (Known/Likely)
- **Receipts and audit trails**: all channels must write the same canonical events/line items and retain the same pinned offering version references. (Likely)
- **Reporting semantics**: channel is a dimension; it must not change the meaning of the transaction. (Likely)

### Can differ without changing semantics
- **UI constraints**: POS can have simplified discovery, fewer configuration controls, faster checkout UX; admin can expose full simulator and override tooling. (Likely)
- **Permissions**: admin/POS can access pay-later/admin comp, booking exceptions; web generally cannot. (Likely)

### Channel visibility rules + multi-site interaction
- Offerings have channel visibility toggles for **Web**, **POS**, **Admin**. (Known)
- Channel visibility can be **site-scoped** (Assumption; optional in v1). If not site-scoped, it is org-wide and must still respect site scope.
- **Rules**:
  - If channel is disabled, offering is not discoverable and cannot be sold/booked in that channel.
  - Admin channel may remain enabled even if web/POS are disabled to support back-office operations. (Assumption)

---

## 9) Commerce + payments requirements (integration-aware)

### Unified checkout (mixed carts)
- **Requirement**: Checkout must support carts that combine:
  - bookings (classes/appointments/rentals)
  - goods (retail items)
  - memberships
  - packages/credit packs
  - gift cards (purchase and redemption) (Known/Likely)
- **Acceptance criteria**:
  - A single order can contain multiple line item types and still produces a coherent receipt.
  - Each line item includes pinned offering version + category/tax/revenue category. (Likely)

### Pay-now / pay-later / admin comp semantics + audit
- **Pay-now**: order is paid via payment integration immediately; record payment references. (Known)
- **Pay-later**: order is created as unpaid receivable (or “unpaid order”) with a clear status; requires permission; must be reported distinctly. (Known/Likely)
- **Admin comp**: order line item(s) can be comped to $0 (or with an adjustment) with required reason and actor. (Known/Likely)
- **Acceptance criteria**:
  - Every pay-later/comp produces an audit event and a reporting signal.
  - A user without permission cannot apply pay-later/comp.

### Membership recurring payments (minimum v1)
- Payments are integrations; membership billing uses subscription-like provider features or an adapter. (Known)
- **Minimum status outcomes** (Likely/Assumption):
  - active, past-due, frozen/suspended, cancelled
- **Dependencies**:
  - Eligibility/access hooks consume membership status (see §11 flow #4). (Assumption)
- **Acceptance criteria**:
  - A membership purchase creates a membership entitlement with a billing schedule reference and pinned offering version.
  - Billing failures transition status to past-due and trigger downstream eligibility changes (at least in reporting + access hook outputs). (Assumption)

### Gift cards (sell + redeem + balance)
- **Requirements**:
  - Sell gift card as an Offering across channels.
  - Redeem gift card (partial redemption allowed) across channels.
  - Track balance deterministically; prevent overdraft.
  - Record redemption as an order tender/adjustment with audit and reporting signals. (Known/Likely)
- **Refund/void expectations (v1)**:
  - **(Decision)**: What refunds are allowed after partial redemption; minimum is: allow void before settlement and refund of unused balance only with audit. (Assumption)

### Packages/credit packs (sell + redeem) and decision fork
- **Requirements**:
  - Pack purchase creates a redeemable balance/entitlement with expiry rules.
  - Redemption at checkout reduces amount owed and records redemption link. (Known/Likely)
- **Decision fork**:
  - **Option A: Universal credits** (Assumption): credits can be redeemed against any eligible offering types/sites.
  - **Option B: Scoped credits** (Assumption): credits apply only to specific offering type(s) or specific offerings.
- **v1 must behave**:
  - For A: enforce global eligibility rules and site scope.
  - For B: enforce mapping at redemption time and show “why not eligible” explanation.
  - In both: report cash vs redemption separately (sale vs recognition). (Likely)

### Subsidies / corporate pay (minimum viable)
- **Requirement**: Support third-party payer signals and policy enforcement with minimal bespoke workflows. (Known)
- **Minimum viable payer model** (Assumption):
  - corporate payer account (org-level entity) that can be selected during checkout in admin/POS
  - subsidy amount or coverage rule applied to reduce customer owed amount
  - reporting dimensions capture payer type and covered amount
- **Acceptance criteria**:
  - payer selection is permissioned
  - receipts and exports include payer signals
  - policy rules can restrict which offerings are eligible

---

## 10) Reporting + auditability requirements (product-level)

### Required reporting dimensions for every transaction event

For every sale-like event (order placed/paid), refund, adjustment, booking confirmation, cancellation/no-show:
- **tenant**
- **site**
- **channel** (web/POS/admin)
- **offering** (stable identity)
- **offering version** (as-sold/as-booked)
- **offering type**
- **category**
- **revenue category**
- **tax category** (Known/Likely; CPO publish requirement + CTO dimension expectations)

### Additional conditional dimensions (when applicable)
- staff (instructor/coach/therapist)
- resource (room/court/equipment)
- session instance / time slot
- promotion/discount identifier
- payer type (customer/corporate/subsidy)
- waiver status (required/satisfied)
- membership status at time of sale/booking (Assumption)
- package/credit pack usage: pack ID/type, credits consumed, remaining balance (Likely)

### Version pinning requirements (“as-sold” snapshots)
- **Must never change historically**:
  - offering version reference on bookings and order line items
  - category/tax/revenue category values used for the transaction (captured as “as-sold” attributes)
  - prices/discounts/taxes applied (captured as line item snapshot)
- **Acceptance criteria**:
  - If operator changes an offering’s price/category/policy and republishes, existing orders/bookings retain original reporting attributes and remain reconcilable. (Likely)

### Audit event taxonomy (product-level)

Minimum v1 audit events must include:
- **Offering governance**:
  - offering.created
  - offering.version_created
  - offering.version_validated (optional)
  - offering.version_published
  - offering.retired/archived
- **Policy governance**:
  - policy.created/updated
  - policy.applied_to_scope (org/site/template/offering)
- **Commerce overrides**:
  - order.pay_later_applied
  - order.comp_applied
  - refund.issued (with actor/reason)
  - adjustment.applied (with actor/reason)
- **Operational outcomes**:
  - booking.cancelled (with policy decision)
  - booking.no_show_recorded (with policy decision)
  - waiver.accepted
  - corporate_payer.applied / subsidy_applied (Assumption)

---

## 11) End-to-end flows (sequence-level, testable)

Each flow includes: Preconditions, Steps, Artifacts created (names only), Acceptance criteria + failure modes.

### Flow 1) Create + publish a Class Offering (multi-site) → book via web → attend → no-show outcome

**Preconditions**
- Tenant with 2+ sites, each with timezone configured. (Known/Likely)
- Operator has permissions to create/publish offerings and manage policies. (Likely)

**Steps**
1) Operator creates Class Offering (draft) from “Class template”.
2) Operator selects sites (multi-site), channels (web + POS + admin), sets category/tax/revenue category.
3) Operator configures Time module (recurring schedule) and optional People/Resource.
4) Operator attaches cancellation/no-show policy template.
5) Operator runs validation and publishes.
6) Customer books a class instance via web.
7) Staff marks attendance; customer is marked no-show.
8) System applies no-show policy outcome (charge/credit/strike as configured).

**Artifacts created**
- Offering
- OfferingVersion (published)
- Time module attachment (and optional People/Resource)
- Policy bindings (effective policy resolution)
- Booking/Reservation (pinned to offering version)
- Order + OrderLineItem (if paid)
- Audit events (publish, booking, no-show outcome)

**Acceptance criteria**
- Publish is blocked unless category/tax/revenue are set.
- Booking is pinned to the published offering version used at time of booking.
- No-show outcome is explainable (effective policy view shows rule + source).
- Reporting shows correct dims: tenant/site/channel/offering/version/type/category/revenue/tax for booking and any fees/credits.

**Failure modes**
- DST edge causes duplicated/missing instances: system must materialize deterministically and not double-sell capacity. (Likely)
- Capacity conflict: booking attempt is rejected deterministically (no “sometimes it books”). (Likely)

### Flow 2) Appointment Offering → staff availability respected → cancel late → fee/credit outcome

**Preconditions**
- Staff member with availability schedule; appointment template exists. (Likely)

**Steps**
1) Operator creates and publishes Appointment Offering with People + Time + Pricing + Location.
2) Customer selects staff and time; system shows available slots only.
3) Customer books and pays (or pay-later in admin/POS).
4) Customer cancels within late-cancel window.
5) System applies late-cancel policy: fee and/or credit outcome.

**Artifacts created**
- Offering + OfferingVersion
- Booking (pinned version, staff attribution)
- Order + line item (if paid) or unpaid order record (pay-later)
- Policy outcome event + audit log

**Acceptance criteria**
- Double-booking staff is prevented deterministically.
- Late cancel outcome matches policy and is shown to customer/staff.
- Overrides (if any) require permission and are audited with reason.

**Failure modes**
- Two customers attempt same staff slot concurrently: only one booking confirms; the other is rejected/asked to choose different slot. (Likely)

### Flow 3) Resource rental → exclusivity + buffers → conflict attempt prevented deterministically

**Preconditions**
- A resource (e.g., Court A) exists; rental template enabled. (Likely)

**Steps**
1) Operator publishes Rental Offering with Time + Resource + Pricing + Location; sets buffers.
2) Customer attempts to book a slot.
3) Another customer attempts overlapping slot including buffers.

**Artifacts created**
- Offering + OfferingVersion
- Holds (short-lived) (Likely; CTO)
- Bookings
- Audit events for bookings and any overrides

**Acceptance criteria**
- Buffers are applied consistently in availability display and conflict prevention.
- Overlapping booking is rejected deterministically (or waitlisted if policy allows; Assumption).

**Failure modes**
- Clock skew/timezone bugs: booking displays correct local time and stores UTC correctly. (Likely)

### Flow 4) Membership purchase → recurring billing cycle → status change impacts eligibility (Assumption where needed)

**Preconditions**
- Payments integration configured for recurring billing. (Assumption)

**Steps**
1) Customer buys membership via web/POS/admin.
2) System creates membership entitlement pinned to offering version and sets status active.
3) Billing cycle runs; payment fails.
4) Membership status transitions to past-due or frozen (Decision).
5) Eligibility/access hooks reflect new status for downstream features (e.g., booking eligibility). (Assumption)

**Artifacts created**
- Offering + OfferingVersion
- Order + line item
- Membership entitlement
- Billing record / external subscription reference
- Audit events for status changes

**Acceptance criteria**
- Status transitions are visible and reportable.
- Eligibility checks consume the membership status at runtime (at least as a gating signal for booking/discount). (Assumption)

### Flow 5) Gift card sold → partially redeemed in POS/admin/web → balance tracked → refund/void rules applied

**Preconditions**
- Gift card offering published; channels enabled. (Known)

**Steps**
1) Gift card is purchased in POS.
2) Gift card is redeemed partially in web checkout.
3) Remaining balance is redeemed in admin checkout.
4) Operator attempts refund/void; system applies allowed rules.

**Artifacts created**
- Gift card instrument/balance record (Assumption name)
- Orders + line items for sale and redemption
- Audit events for refunds/voids and redemptions

**Acceptance criteria**
- Balance is correct after each redemption; overdraft is prevented.
- Redemption works across channels with consistent semantics.
- Refund/void behavior is deterministic and audited.

### Flow 6) Package/credit pack sold → redeemed against a booking/purchase → reporting reflects redemption vs cash

**Preconditions**
- Package offering published; redemption rules set (Decision). (Known)

**Steps**
1) Customer purchases pack.
2) Customer books appointment and redeems credits.
3) System records credit consumption and any remaining cash paid.

**Artifacts created**
- Pack entitlement/balance record (Assumption name)
- Orders + line items (pack sale; appointment sale; redemption tender)
- Policy/explainability artifacts (“why credits applied”)

**Acceptance criteria**
- Checkout clearly shows credits applied and remaining balance.
- Reporting distinguishes pack sale (liability) vs redemption (recognition) using revenue category hooks. (Assumption/Likely)

---

## 12) MVP scope: epics, stories, and acceptance criteria

**Epics (4–6)**; **total MVP capabilities: 8–12** (aligned to CPO).

### Epic 1 — Unified Offering Builder + publish/versioning (multi-site day one)
- **Capability 1: Offering templates + builder**
  - **JTBD**: “Create standardized offerings quickly without invalid configurations.”
  - **Acceptance criteria**:
    - Templates exist for all MVP offering types in §3.
    - Builder enforces required modules per type and prevents illegal combos.
    - Offerings can be scoped to multiple sites and channels.
  - **Dependencies**: identity/RBAC (Likely)
  - **Out of scope (v1)**: deep custom template designer and conditional UI logic.

- **Capability 2: Publish lifecycle + version pinning**
  - **JTBD**: “Change offerings without breaking future bookings or reporting.”
  - **Acceptance criteria**:
    - Published versions are immutable; changes require new version.
    - Bookings/orders pin to an offering version; immutable reference.
    - Publish-time validation blocks missing category/tax/revenue.
  - **Dependencies**: reporting/audit events (Likely)
  - **Out of scope (v1)**: effective-dated mutable configs.

### Epic 2 — Scheduling + availability (classes, appointments, rentals)
- **Capability 3: Classes scheduling + attendance + no-show**
  - **JTBD**: “Publish schedules and manage attendance outcomes reliably.”
  - **Acceptance criteria**:
    - Recurring class schedules are created per site timezone.
    - Capacity is enforced; conflict attempts are prevented deterministically.
    - Attendance/no-show outcomes apply policies and are recorded as events.
  - **Dependencies**: policy engine, reporting facts (Likely)
  - **Out of scope (v1)**: complex series enrollment and advanced waitlist automation.

- **Capability 4: Appointments with staff availability**
  - **JTBD**: “Sell staff-led sessions without double-booking.”
  - **Acceptance criteria**:
    - Available slots reflect staff calendars and buffers.
    - Concurrency protection prevents double-booking deterministically.
    - Late cancel/no-show outcomes apply policies consistently.
  - **Dependencies**: staff model, policy engine (Likely)
  - **Out of scope (v1)**: advanced staffing optimization, skill-based matching.

- **Capability 5: Resource rentals with exclusivity + buffers**
  - **JTBD**: “Rent spaces/equipment reliably.”
  - **Acceptance criteria**:
    - Exclusive/shared rules enforced; buffers respected.
    - Holds/confirmation semantics prevent oversell deterministically. (Likely)
  - **Dependencies**: resource inventory (Likely)
  - **Out of scope (v1)**: deposits/damage fees workflows.

### Epic 3 — Commerce + payments (web/POS/admin)
- **Capability 6: Unified checkout + mixed carts**
  - **JTBD**: “Sell bookings and goods in one transaction.”
  - **Acceptance criteria**:
    - Mixed carts supported where applicable.
    - Receipts include pinned offering version and publish fields.
  - **Dependencies**: pricing engine, payments integration (Likely)
  - **Out of scope (v1)**: complex promotions stacking.

- **Capability 7: Pay-now, pay-later, admin comp**
  - **JTBD**: “Handle real-world exceptions without breaking reporting.”
  - **Acceptance criteria**:
    - pay-later and comp are permissioned, require reason, audited.
    - reporting distinguishes paid vs unpaid vs comp.
  - **Dependencies**: RBAC/audit (Likely)
  - **Out of scope (v1)**: approvals workflow for refunds/comps.

- **Capability 8: Membership recurring billing integration surface**
  - **JTBD**: “Run recurring billing and reflect membership status.”
  - **Acceptance criteria**:
    - membership status outcomes exist and are visible/reportable.
    - billing failures create deterministic state transitions. (Assumption)
  - **Dependencies**: payments adapter (Assumption)
  - **Out of scope (v1)**: in-house billing engine.

### Epic 4 — Stored value (gift cards + packages/credit packs)
- **Capability 9: Gift cards (sell + redeem + balance)**
  - **JTBD**: “Support gifting and stored value across channels.”
  - **Acceptance criteria**:
    - partial redemption supported; balance tracked; overdraft prevented.
    - refund/void rules are deterministic and audited. (Decision)
  - **Dependencies**: checkout + reporting (Likely)
  - **Out of scope (v1)**: advanced fraud models.

- **Capability 10: Packages/credit packs (sell + redeem)**
  - **JTBD**: “Sell prepaid value and redeem against offerings.”
  - **Acceptance criteria**:
    - redemption rules enforced and explainable.
    - reporting separates pack sale vs redemption behavior. (Likely)
  - **Dependencies**: pricing + eligibility + reporting (Likely)
  - **Out of scope (v1)**: complex bundles with allocation.

### Epic 5 — Reporting + auditability (governance-grade)
- **Capability 11: Reporting exports with required dimensions**
  - **JTBD**: “Trust sales and utilization reporting across sites.”
  - **Acceptance criteria**:
    - exports include required dimensions (see §10) for all events.
    - exports are reconcilable by day/site totals. (Likely)
  - **Dependencies**: eventing/audit (Likely)
  - **Out of scope (v1)**: prebuilt accounting integrations (GL hooks only).

- **Capability 12: Audit logs for sensitive actions**
  - **JTBD**: “Know who changed what and why.”
  - **Acceptance criteria**:
    - offering publish/version, policy changes, refunds/comps/overrides are logged with actor + reason.
  - **Dependencies**: RBAC (Likely)
  - **Out of scope (v1)**: immutable WORM storage guarantees (Assumption).

---

## 13) Non-functional requirements (minimum viable)

- **Reliability (booking/checkout)**:
  - Booking confirmation and checkout must be robust to retries; user-facing outcomes must be deterministic (no “double booking” on refresh). (Likely)
- **Idempotency (product requirement)**:
  - Booking confirm and order create must accept idempotency keys; repeating the same request yields the same result or a safe conflict response. (Likely; CTO)
- **Timezone/DST correctness**:
  - All time-based offerings are anchored to site timezone; DST edges are handled explicitly without ambiguous local times. (Likely; CTO)
- **Audit log retention**:
  - Retain audit logs for at least **7 years**. (Assumption; adjust per compliance and contracts)
- **Performance expectations** (qualitative):
  - Schedule browsing should feel instant for common ranges (e.g., 7–14 days) at multi-site scale.
  - Reporting exports should complete within a reasonable time for typical mid-market tenants (minutes, not hours) for monthly exports. (Assumption)

---

## 14) Open questions (max 8)

1) **Packages/credit packs**: Which redemption model is MVP—universal, offering-type-scoped, offering-scoped, or multiple?  
2) **Gift cards**: What are the exact **refund/void** rules pre- and post-redemption (including partial redemption)?  
3) **Corporate/subsidy pay**: Is MVP allowed to be “corporate billed flag + reporting” (invoice later), or must we charge a corporate payment method in v1?  
4) **Waitlist**: notify-only vs auto-promote; if auto-promote, do we require stored payment method or hold-and-expire flow?  
5) **Eligibility**: Is fitness MVP eligibility limited to membership status (active/past-due/frozen), or do we need prerequisites/levels now?  
6) **Access control linkage**: Can non-membership offerings grant access entitlements in v1 (e.g., day pass), or membership-only?  
7) **Multi-site hierarchy**: Do we need region/group governance layer in v1 (for approvals and rollout), or org+site only?  
8) **Scheduling horizon**: What publish horizon do we commit to for materialized class instances/availability (e.g., 60/90/180 days)?


