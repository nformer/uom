### Epic B — Capability slices

Source of truth: `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`

---

### Capability 3: Membership management + packages/credit packs baseline

- **JTBD**: Sell and manage recurring memberships, freezes/holds, and packages/credits across multiple locations without policy drift. (Known/Likely)
- **Acceptance criteria**:
  - Memberships and packages are modeled as **Offerings** with **OfferingVersion** pinning at sale/usage. (Likely)
  - Entitlements/usage (e.g., credits, membership eligibility) are consistent across channels. (Likely)
- **Dependencies/integrations**: UCE; payments processor (partner) for recurring billing execution; reporting/exports. (Known/Likely)

---

### Capability 4: POS + front desk operations (fast checkout + day-use locker rentals)

- **JTBD**: Run high-throughput front desk operations (sales, returns, closeout) and facility add-ons like **day-use lockers** with evidence-grade exceptions. (Known for POS need; Assumption for lockers)
- **Acceptance criteria**:
  - Fast POS flows for selling offerings, discounts, and receipts across locations. (Known/Likely)
  - **Day-use locker rental sessions** support **members and guests**, with **auto-assign next available** (by zone/size) and concurrency-safe allocation. (Assumption)
  - Default financial pattern for lockers: **Commit at assignment**; later changes handled via **adjustments** with reason codes (refund/waive/forfeit). (Assumption; aligned to UCE)
  - End/expire/extend flows exist; policy outcomes like **overstay** and **abandonment** can generate charges/adjustments via UCE and are explainable. (Assumption)
  - Privileged actions (refunds/fee waivers/override open) are permissioned and auditable. (Likely)
- **Dependencies/integrations**: payments hardware/processors (partner); optional smart-locker integrations (Later; Assumption); audit logs; reporting/exports. (Known/Likely)


