## In-scope Business Rules (Implement in New Product)

### Summary
- **Total in-scope rules**: 26
- **Top themes**:
  - **Unified primitives** (Offering/UOM, immutable versions, unified identity)
  - **Enterprise governance** (org hierarchy, RBAC/ABAC, auditability, retention/exports)
  - **Scheduling + policies** (capacity/resources/prereqs/recurrence)
  - **Commerce integrity** (pricing groups, refunds/credits, POS attribution)
  - **Compliance posture** (token-only payments, no raw credentials, PHI-like controls)

---

### In-scope Business Rules (Implement in New Product)

- **ID**: BR-0001  
  **Rule (canonical)**: The platform is **multi-tenant** and **configuration-driven**; tenant configuration governs behavior without code changes.  
  **Applies to**: **Epic E** — Platform foundations / Configuration governance  
  **Rationale**: Foundational constraint for SaaS delivery and enterprise scalability.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §1 "Product Overview" (L6-L16)`; `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md: §6 "Tenant strategy" (shared DB + RLS)`  
  **Confidence**: High  

- **ID**: BR-0002  
  **Rule (canonical)**: Every operational/financial record is attributable to a **finance-safe enterprise hierarchy** (Company/tenant → Business Entity → Location/Venue), and that attribution must not be ambiguous.  
  **Applies to**: **Epic E** — Organizational hierarchy / Reporting & exports  
  **Rationale**: Prevents cross-entity financial leakage and supports governance-grade reporting.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §2.3 "Enterprise Hierarchy" (L32-L37)`; `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md: "Invariants" + "Reporting correctness under change"`  
  **Confidence**: High  

- **ID**: BR-0003  
  **Rule (canonical)**: Everything sellable/bookable/rentable/assignable is represented as an **Offering** with extensible attributes.  
  **Applies to**: **Epic A** — Unified Offering Model / Catalog primitives  
  **Rationale**: Core UOM invariant enabling cross-vertical extensibility without parallel catalogs.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §2.1 "Unified Offering Model" (L21-L26)`; `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md: §1 "Executive summary"`  
  **Confidence**: High  

- **ID**: BR-0004  
  **Rule (canonical)**: An Offering must meet **publish/sellability governance** (required classification + policy bindings) before it is visible/sellable/bookable in any channel.  
  **Applies to**: **Epic A** — Catalog governance / Publish lifecycle  
  **Rationale**: Minimizes “unreportable” offerings and prevents inconsistent runtime behavior.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §11 "Unified Offerings" (L119-L128)`; `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md: §4 "Publish-time validation rules"`  
  **Confidence**: High  

- **ID**: BR-0005  
  **Rule (canonical)**: Published Offering configurations are **versioned and immutable**, and bookings/transactions reference exactly one immutable version (“as-booked/as-sold”).  
  **Applies to**: **Epic A** — Version pinning; **Epic E** — Reporting correctness  
  **Rationale**: Required for audit-grade reporting and stable reconciliation under catalog change.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §2.1 "Unified Offering Model" (L21-L26)`; `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md: §1–2 (OfferingVersion invariants)`  
  **Confidence**: High  

- **ID**: BR-0006  
  **Rule (canonical)**: The system maintains a **single authoritative user record per human**, and a user can be a client/member/staff/admin concurrently.  
  **Applies to**: **Epic C/E** — Unified identity / Cross-surface routing  
  **Rationale**: Reduces duplicates and enables consistent governance across member/staff/admin surfaces.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §2.2 "Unified User Model" (L27-L31)`; `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md: §1–3`  
  **Confidence**: High  

- **ID**: BR-0007  
  **Rule (canonical)**: Access is enforced via **roles + attribute-based scopes** (e.g., tenant/entity/location), and privileged actions require least-privilege controls.  
  **Applies to**: **Epic E** — RBAC/ABAC / Governance controls  
  **Rationale**: Procurement and HIPAA-like posture require least privilege and separation-of-duties patterns.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §2.2 "Unified User Model" (L27-L31)`; `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md: §2 "Least privilege" + §7 "RBAC/ABAC"`  
  **Confidence**: High  

- **ID**: BR-0008  
  **Rule (canonical)**: Password policy is **configurable** and the platform supports MFA mechanisms (e.g., OTP/SMS) per tenant policy.  
  **Applies to**: **Epic E** — Authentication controls  
  **Rationale**: Baseline security requirement for enterprise customers.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §4 "Security & Identity" (L53-L59)`; `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md: "Pilot readiness gates" (SSO + MFA posture)`  
  **Confidence**: Medium  

- **ID**: BR-0009  
  **Rule (canonical)**: All authentication and authorization events (login, MFA, role changes) are **audited**.  
  **Applies to**: **Epic E** — Audit / Identity governance  
  **Rationale**: Evidence-grade oversight for security incidents and procurement requirements.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §4 "Security & Identity" (L53-L59)`; `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md: §7 "Audit logs (minimum)"`  
  **Confidence**: High  

- **ID**: BR-0010  
  **Rule (canonical)**: Every meaningful action is logged to an **append-only**, **tamper-resistant** audit trail; logs are exportable by date and have a default retention policy.  
  **Applies to**: **Epic E** — Audit logs / Evidence exports  
  **Rationale**: Core governance wedge; needed for disputes, finance trust, and incident response.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §5 "Auditability" (L62-L68)`; `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md: §1–2 (audit immutability posture)`  
  **Confidence**: High  
  **Notes**: Retention duration needs harmonization (see decision log in `BusinessRules_ByModule.md`).

- **ID**: BR-0011  
  **Rule (canonical)**: The platform is **not a payment facilitator** and must use **tokenized payment integrations only**; the system must not store raw card credentials.  
  **Applies to**: **Epic B/E** — Payments boundary / PCI-adjacency controls  
  **Rationale**: Reduces PCI scope and aligns to “payments are integrations.”  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §6 "Compliance & Payments" (L71-L76)`; `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md: §3C "PCI adjacency" (token-only)`  
  **Confidence**: High  

- **ID**: BR-0012  
  **Rule (canonical)**: Users can be created via multiple paths (self-service, staff-created, imported), and user lifecycle supports **archive** and **password reset**.  
  **Applies to**: **Epic C/E** — Identity lifecycle / Onboarding  
  **Rationale**: Required to support real operational onboarding and migrations without duplicate accounts.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §7 "Users & Records" (L79-L89)`; `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md: §6 "Lifecycle"`  
  **Confidence**: Medium  

- **ID**: BR-0013  
  **Rule (canonical)**: Age-related rules are evaluated using **DOB** with **configurable age logic** (e.g., minimum age requirements).  
  **Applies to**: **Epic C/D** — Eligibility / Registration rules  
  **Rationale**: Needed for youth programs and policy enforcement across verticals.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §7 "Users & Records" (L81-L83)`; `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md: minors/guardian considerations`  
  **Confidence**: Medium  

- **ID**: BR-0014  
  **Rule (canonical)**: Member communications honor privacy rules (e.g., GDPR-style compliance) and maintain auditable communication preferences/consent state.  
  **Applies to**: **Epic C/E** — Member portal + messaging compliance  
  **Rationale**: Explicit compliance requirement; Canada/NZ constraints make this a pilot gate.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §7 "Users & Records" (L81-L84)`; `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md: §5 "Consent ledger"`  
  **Confidence**: Medium  

- **ID**: BR-0015  
  **Rule (canonical)**: Sensitive member data (e.g., medical notes, emergency contacts) must be access-controlled and treated as PHI-like; access and changes are audited.  
  **Applies to**: **Epic E** — Sensitive data governance / RBAC + audit  
  **Rationale**: COO requires explicit handling of health-like data before pilots.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §7 "Users & Records" (L83-L86)`; `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md: §1 "Go/no-go posture" + §2 mapping`  
  **Confidence**: Medium  

- **ID**: BR-0016  
  **Rule (canonical)**: Staff can be assigned to multiple locations, and staff grouping is supported as an extensible dimension.  
  **Applies to**: **Epic D/E** — Staff model / Scheduling + permissions  
  **Rationale**: Common operational requirement for multi-site fitness organizations.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §9 "Staff & HR (Light)" (L102-L107)`; `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md: multi-site governance posture`  
  **Confidence**: Medium  

- **ID**: BR-0017  
  **Rule (canonical)**: Locations/venues are first-class objects, and booking behavior can be constrained by location-based rules and operational states.  
  **Applies to**: **Epic D/E** — Scheduling context / Location governance  
  **Rationale**: Prevents inconsistent scheduling behavior and enables multi-site operations.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §10 "Locations & Venues" (L110-L116)`; `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md: location/timezone invariants`  
  **Confidence**: Medium  

- **ID**: BR-0018  
  **Rule (canonical)**: Offerings support **web and POS visibility controls** (channel gating) without changing underlying semantics.  
  **Applies to**: **Epic A/B** — Channel visibility / Publish scope  
  **Rationale**: Needed to run consistent multi-channel operations and avoid channel divergence.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §11 "Unified Offerings" (L119-L123)`; `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md: §8 "Channel behavior"`  
  **Confidence**: High  

- **ID**: BR-0019  
  **Rule (canonical)**: Scheduling policies enforce capacity, overlap/conflict prevention, and usage limits deterministically.  
  **Applies to**: **Epic D** — Scheduling engine / Policy enforcement  
  **Rationale**: Required to avoid oversell/double-booking and to support “classes excellence.”  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §11 "Unified Offerings" (L123-L126)`; `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md: module constraints`  
  **Confidence**: High  

- **ID**: BR-0020  
  **Rule (canonical)**: Bookings can require and allocate resources (people/place/equipment) and must honor those constraints.  
  **Applies to**: **Epic D** — Resources / Staff availability / Rentals  
  **Rationale**: Enables appointments and rentals with correct exclusivity and staffing constraints.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §11 "Unified Offerings" (L124-L126)`; `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md: scheduling concurrency/holds`  
  **Confidence**: High  

- **ID**: BR-0021  
  **Rule (canonical)**: Eligibility constraints (prerequisites/progression) are enforced at booking time and are explainable.  
  **Applies to**: **Epic D** — Policy engine / Eligibility  
  **Rationale**: Part of lessons/classes excellence and reduces disputes.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §11 "Unified Offerings" (L125-L127)`; `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md: Capability 9 policy outcomes incl. prereqs`  
  **Confidence**: Medium  

- **ID**: BR-0022  
  **Rule (canonical)**: Recurring offerings generate recurring instances/availability (materialized or equivalent) for reliable scheduling operations.  
  **Applies to**: **Epic D** — Recurrence / Scheduling horizon  
  **Rationale**: Needed for class schedules and availability browsing.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §11 "Unified Offerings" (L125-L128)`; `Exec/CTO/CTO_Unified_Offering_Model_Architecture_and_Domain_Design.md: §5 scheduling materialization`  
  **Confidence**: Medium  

- **ID**: BR-0023  
  **Rule (canonical)**: Notifications are event-driven and can send email/SMS/webhooks using admin-configured templates.  
  **Applies to**: **Epic C/E** — Notifications / Integrations  
  **Rationale**: Required for booking confirmations, reminders, cancellations, and operational messaging.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §13 "Notifications & Email" (L140-L147)`; `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md: integrations posture (gold set)`  
  **Confidence**: Medium  

- **ID**: BR-0024  
  **Rule (canonical)**: POS/till operations maintain a lifecycle with cash-handling controls and staff attribution on sales actions.  
  **Applies to**: **Epic B** — POS / Till lifecycle / Audit  
  **Rationale**: Operational necessity for front desk throughput and accountability.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §14 "POS, Tills & Hardware" (L150-L156)`; `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md: Capability 4 POS baseline`  
  **Confidence**: Medium  

- **ID**: BR-0025  
  **Rule (canonical)**: Pricing supports price groups and explicit refund/credit policies; financial outcomes must be explainable and auditable.  
  **Applies to**: **Epic B/E** — Commerce policies / Refund controls  
  **Rationale**: Finance trust and dispute handling are core to chain adoption.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §15 "Pricing, Billing & Accounting" (L159-L166)`; `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md: adjustments/refunds not edits`  
  **Confidence**: Medium  

- **ID**: BR-0026  
  **Rule (canonical)**: Memberships, packages/credits, and gift cards exist as first-class value instruments (with lifecycle states and integration-driven recurring billing where applicable).  
  **Applies to**: **Epic B** — Memberships + stored value / Entitlements  
  **Rationale**: Table-stakes capability for fitness-first MVP; also supports parks/rec and other verticals later.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §16 "Memberships & Recurring Billing" (L169-L175)`; `ProductRequirements/IntelliOralReview.md: §7 "Users & Records" (L85-L88)`  
  **Confidence**: Medium  
