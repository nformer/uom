### Epic A — Capability slices

Source of truth: `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`

---

### Capability 1: Offering Builder (templates) + publish-time reporting requirements

- **JTBD**: Create/standardize everything we sell/book/rent (memberships, classes, appointments, rentals, retail, packages, gift cards, and facility add-ons like day-use lockers) across sites without catalog chaos. (Assumption for lockers; Known for baseline catalog need)
- **Acceptance criteria**:
  - Offerings support **Web + POS + Admin** channels. (Known)
  - Publish is blocked unless **category + tax category + revenue category** are set. (Known)
  - Offerings can be published to specific **Locations** (and optionally **Departments**) with governed variance. (Likely)
- **Dependencies/integrations**: none required; touches reporting/exports and governance. (Likely)

---

### Capability 2: Immutable OfferingVersion pinning (“as-sold / as-booked”)

- **JTBD**: Change prices/policies/schedules without breaking historical reporting or refunds. (Known/Likely)
- **Acceptance criteria**:
  - Every booking/order/charge references exactly one **`OfferingVersion`**; future changes create a new version. (Likely)
  - Staff can view “effective policy/pricing source” for a transaction. (Likely)
- **Dependencies/integrations**: reporting model; audit events. (Likely)


