### Epic C — Capability slices

Source of truth: `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`

---

### Capability 5: Member app/portal (booking + account + receipts)

- **JTBD**: Let members self-serve booking, membership/account changes, and receipts to reduce front desk load. (Known/Likely)
- **Acceptance criteria**:
  - Members can book classes/appointments, view schedules, manage account, and see transaction receipts tied to committed charges. (Known/Likely)
  - Policy transparency: cancellations/no-shows show explainable outcomes. (Likely)
- **Dependencies/integrations**: notifications (SMS/email partner), identity; UCE for receipts. (Likely)

---

### Capability 6: Basic CRM (lead → trial → member)

- **JTBD**: Track leads, convert to trials/members, and hand off to staff without a full CRM arms race. (Known/Likely)
- **Acceptance criteria**:
  - Minimal pipeline stages, tasks, and conversion tracking by location. (Likely)
  - Comms hooks exist (SMS/email) but deep marketing automation is out of scope. (Known/Likely)
- **Dependencies/integrations**: messaging provider (partner); marketing automation/CRM (partner) for advanced use. (Known/Likely)


