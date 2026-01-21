### Epic E — Capability slices

Source of truth: `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`

---

### Capability 10: Unified Charge Engine (canonical Quote → Commit + adjustments, reconciliation-first)

- **JTBD**: Price and sell/book anything and always produce a consistent, auditable “receipt of value”—even if unpaid/comped/pay-later. (Known)
- **Acceptance criteria**:
  - Quote returns deterministic line items; Commit persists an immutable Charge with line items + policy snapshot reference. (Known/Likely)
  - Post-commit changes occur only via **Adjustment/Refund** referencing original line items; reason codes required; approvals supported where configured. (Known/Likely)
  - Exports are additive and idempotent; reconciliation totals remain explainable. (Likely)
- **Dependencies/integrations**: payment processors & refund APIs (partner integrations); taxes approach (hook/integration). (Assumption)

---

### Capability 11: Multi-site governance controls (org boundaries + SSO/RBAC/ABAC + audit)

- **JTBD**: Run multi-site operations with least privilege, approvals, and evidence-grade audit trails that survive procurement. (Known/Likely)
- **Acceptance criteria**:
  - **Organizational hierarchy enforced** (Company → Business Entity → Location → Department); every committed financial record is attributed to exactly one **Business Entity** and is immutable post-commit. (Known/Likely)
  - SSO (OIDC/SAML) supported for staff/admin; roles scoped by company/entity/location; separation-of-duties roles exist; privileged actions are auditable. (Likely)
  - **Tenant Admin vs System/Platform Admin is explicit**:
    - Tenant admins (operator roles) are scoped to the customer’s Company/Entity/Location and cannot bypass tenant isolation. (Likely)
    - System/Platform admins (internal) are **break-glass only**: time-bound elevation, least privilege, fully audited (and impersonation only if explicitly approved by policy). (Likely)
- **Dependencies/integrations**: IdP (Entra or equivalent); audit log store/export. (Likely)

---

### Capability 12: Access control orchestration (gold set) + governance-grade reporting/exports + implementation tooling

- **JTBD**: Keep member status/entitlements aligned to door rules reliably, trust cross-site reporting, and switch without day-1 disruption. (Known/Likely)
- **Acceptance criteria**:
  - Supports an initial access control vendor **gold set**; idempotent provisioning; device health signals; staff-operable exception workflows; reconciliation (“in sync/out of sync”). (Known/Likely)
  - Standard KPIs by site/entity/department and by Offering (stable ID) + OfferingVersion (as-sold); exports are idempotent, reconcilable, access-controlled/audited. (Known/Likely)
  - Migration supports required objects: org hierarchy, offerings, members, schedules, POS catalog items, and baseline CRM leads; pre-flight validation and rollback/repair steps exist. (Likely)
- **Dependencies/integrations**: access control vendors; messaging; BI/warehouse (partner); accounting export targets (partner). (Known/Likely)


