## Business Rules Mapping (In-scope Only)

This document maps **in-scope** business rules (from `BusinessRules_InScope.md`) to the new product’s delivery structure (Epics A–E) and highlights cross-cutting dependencies and collisions.

---

### Epic A — Unified Offering Model (catalog + publish + versioning)

#### Offering primitives + publish governance
- **Rule IDs**: BR-0003, BR-0004, BR-0005, BR-0018
- **Key behaviors enforced**
  - Everything sellable/bookable/rentable is modeled as an Offering.
  - Offerings cannot be sold/booked until governance requirements are met (publish validation).
  - Published Offering configurations are versioned and immutable; transactions pin to one version.
  - Channel visibility gates discovery/sale without changing semantics.
- **Dependencies**
  - Organizational hierarchy (BR-0002) for publish scoping and reporting attribution.
  - Audit logs (BR-0010) for publish/version governance evidence.
  - Identity/RBAC (BR-0006–BR-0009) for permissions to publish/retire.
- **Notable edge cases**
  - “What changes create a new version?” must be explicit and audited.
  - Bulk rollout + controlled variance should still preserve version pinning for historical truth.

---

### Epic B — Baseline Commerce + POS (memberships, packages/credits, POS/front desk)

#### POS + tills + accountability
- **Rule IDs**: BR-0024, BR-0025
- **Key behaviors enforced**
  - Till lifecycle and cash-handling controls exist (closeout is auditable).
  - Staff attribution exists on POS actions (sale/refund/override actions are attributable).
  - Refund/credit policies exist and are explainable/auditable (no “mystery edits”).
- **Dependencies**
  - Audit logs (BR-0010) and identity/RBAC (BR-0006–BR-0009) for controlled overrides.
  - Payments boundary controls (BR-0011) to stay token-only.
- **Notable edge cases**
  - Refund/credit behavior must be consistent across POS/admin/web channels.

#### Memberships + stored value (baseline)
- **Rule IDs**: BR-0026
- **Key behaviors enforced**
  - Memberships/packages/credits/gift cards exist as first-class value instruments with lifecycle states.
  - Recurring billing is integration-driven (no payment-facilitation posture).
- **Dependencies**
  - Identity model (BR-0006–BR-0007) for multi-role member/staff experiences.
  - Audit logs (BR-0010) for lifecycle changes, freezes/cancels, and exceptions.
- **Notable edge cases**
  - Define “membership lifecycle states” minimum set and their impact on eligibility/access.

---

### Epic C — Member Experience + Basic CRM (member portal/app, basic CRM)

#### Member identity + communications compliance
- **Rule IDs**: BR-0006, BR-0012, BR-0013, BR-0014
- **Key behaviors enforced**
  - One user profile supports member + staff/admin roles (no duplicated accounts).
  - Multiple user creation paths exist; archive + password reset supported.
  - DOB-based age logic can enforce eligibility rules.
  - Communications preferences/consent is tracked and auditable.
- **Dependencies**
  - Authentication controls (BR-0008) and auditing (BR-0009, BR-0010).
  - Sensitive-data governance (BR-0015) for any health-like/member notes.
- **Notable edge cases**
  - Regional compliance differences (US/CA/NZ) can alter consent defaults and retention.

---

### Epic D — Lessons + Classes Excellence (classes, appointments/lessons, policy outcomes)

#### Scheduling correctness + policy outcomes
- **Rule IDs**: BR-0017, BR-0019, BR-0020, BR-0021, BR-0022
- **Key behaviors enforced**
  - Location context governs scheduling behavior and operational state constraints.
  - Capacity/overlap/usage limits are enforced deterministically.
  - People/place/equipment resources constrain bookings.
  - Prerequisites/progression rules gate booking and remain explainable.
  - Recurrence generates instances/availability deterministically.
- **Dependencies**
  - Offering version pinning (BR-0005) for “as-booked” truth.
  - Staff multi-location assignment (BR-0016) for instructor availability and scheduling scopes.
  - Notifications (BR-0023) for reminders/cancellations/no-show flows.
- **Notable edge cases**
  - Concurrency/holds and “who wins” semantics must be deterministic (avoid oversell).
  - DST/timezone correctness is a hard requirement even if not explicitly stated in IntelliOralReview.

---

### Epic E — Enterprise Controls + Data Portability (UCE, SSO/RBAC/ABAC, audit, exports, access control orchestration)

#### Governance foundation (identity + org + audit)
- **Rule IDs**: BR-0001, BR-0002, BR-0006, BR-0007, BR-0008, BR-0009, BR-0010
- **Key behaviors enforced**
  - Multi-tenant configuration-driven behavior.
  - Finance-safe org attribution for all records.
  - Unified identity with RBAC/ABAC and audited privileged actions.
  - Append-only audit logs are exportable by date and have defined retention.
- **Dependencies**
  - Storage/immutability posture (CTO architecture) for tamper-resistance.
  - Compliance program gates (COO) for pilots (SSO, auditability, export controls).
- **Notable edge cases**
  - Retention needs harmonization across audit/operational logs/financial data classes.

#### Compliance boundary: payments + sensitive data
- **Rule IDs**: BR-0011, BR-0015
- **Key behaviors enforced**
  - Token-only payment integrations; no raw credentials storage; not payment facilitator.
  - PHI-like sensitive data is access-controlled and audited.
- **Dependencies**
  - Vendor “gold set” approach for integrations.
  - Logging redaction and export access controls.
- **Notable edge cases**
  - Prevent PAN/CVV leakage into logs/exports (explicit stop-ship trigger).

---

### Cross-cutting rules (apply across multiple epics/modules)
- **Identity foundation**: BR-0006, BR-0007, BR-0008, BR-0009 (touches A/B/C/D/E)
- **Auditability**: BR-0010 (touches A/B/C/D/E)
- **Org attribution**: BR-0002 (touches A/B/D/E)
- **Payments boundary**: BR-0011 (touches B/E and affects C receipts/portal expectations)

---

### Conflicts / collisions (needs harmonization)
- **Audit retention duration**
  - **Collision**: `ProductRequirements/IntelliOralReview.md` suggests “60-day default retention” (L67), while COO/CTO materials describe longer retention needs for procurement and evidence (e.g., up to 7 years as policy target).  
  - **Action**: Define retention by data class (auth logs, audit events, financial facts, door events) and make it configurable per tenant/contract.

---

### PM Decision Log
- Dropped “native calendar UI” as a business rule (BR-0037) because it is UX/UI, not behavior; kept scheduling correctness rules instead.
- Treated **audit logs** (BR-0010) as a cross-cutting **enterprise gate** because COO/CTO explicitly require evidence-grade auditability pre-pilot.
- Kept **token-only payments** (BR-0011) as a non-negotiable constraint to avoid PCI scope creep and align to “payments are integrations.”
- Deferred grouped accounts/households (BR-0027) to avoid identity complexity before unified identity + safe merge workflows are hardened.
- Flagged audit retention as a collision between legacy defaults and procurement reality; recommended retention-by-data-class with tenant configurability.

