### Epic D — Capability slices

Source of truth: `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`

---

### Capability 7: Multi-site class scheduling + capacity + waitlist-ready

- **JTBD**: Publish schedules across locations and manage demand deterministically. (Known/Likely)
- **Acceptance criteria**:
  - Recurring schedules per location/timezone; capacity enforcement; waitlist behavior defined (notify-only acceptable in MVP). (Assumption)
  - Instructor assignment and substitution do not corrupt “what was sold/booked” (version pinned). (Likely)
- **Dependencies/integrations**: member portal/app; staff/instructor model; notifications. (Likely)

---

### Capability 8: Appointment / lesson bookings (staff-led)

- **JTBD**: Sell PT/lessons without double-booking staff/resources. (Likely)
- **Acceptance criteria**:
  - Availability respects staff calendars; booking is concurrency-safe; cancellations/no-shows flow into the policy engine with explainable outcomes. (Likely)
- **Dependencies/integrations**: staff availability; (optional) calendar integration. (Assumption)

---

### Capability 9: Policy engine outcomes (late cancel/no-show/credits/makeups/prereqs)

- **JTBD**: Enforce nuanced rules consistently across sites and channels without manual exception chaos. (Known/Likely)
- **Acceptance criteria**:
  - Policy precedence is defined (org → site → template → offering override → admin exception), and outcomes are explainable. (Likely)
  - Outcomes that create economic impact (fees/credits) are represented as **charges/adjustments** (via UCE), not silent mutations. (Known/Likely)
- **Dependencies/integrations**: UCE; reporting/exports; notifications. (Likely)


