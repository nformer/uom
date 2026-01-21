## Required structure for `02_Modules_and_Features.md`

### 1) Epic summary (PM voice)
- **What the epic delivers**
  - **Multi-site class scheduling** (recurring schedules, capacity enforcement, waitlist-ready) with deterministic behavior. **(Known/Likely; waitlist behavior specifics are Assumption)**
  - **Appointment/lesson bookings** with staff availability and concurrency-safe booking. **(Known/Likely)**
  - **Policy engine outcomes** (late cancel/no-show/credits/makeups/prereqs) with defined precedence and explainability. **(Known/Likely)**
  - **Economic outcomes represented via UCE** as charges/adjustments (no silent mutations). **(Known/Likely)**
- **Why it matters**
  - Lessons + classes are the must-win workflow for switching; deterministic scheduling and explainable policy outcomes reduce disputes and support costs—directly impacting $20K+ ACV retention and expansion. **(Known/Likely)**
- **Primary surfaces**
  - Member Portal/App
  - POS/Front Desk
  - Admin Console
  - Integrations/Backoffice Jobs (notifications, exports)
- **Primary primitives referenced**
  - `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`

### 2) Module map (table)
| Module name | Purpose (JTBD) | Primary persona(s) | Surface(s) | Key dependencies | MVP priority |
|---|---|---|---|---|---|
| Class schedule publishing | Publish recurring schedules per location/timezone | Location Manager, Instructor | Admin Console | UOM, Org Hierarchy | Must |
| Capacity & roster management | Enforce capacity and manage attendance | Front Desk, Instructor | POS/Front Desk, Admin Console | UOM | Must |
| Waitlist (waitlist-ready) | Define waitlist behavior (notify-only acceptable) | Location Manager | Member Portal/App, Admin Console | Notifications, UOM | Should |
| Appointment booking | Book staff-led sessions without double-booking | Customer/Member, Front Desk | Member Portal/App, POS/Front Desk, Admin Console | UOM | Must |
| Staff availability | Maintain staff calendars and availability rules | Instructor, Location Manager | Admin Console | User Model | Must |
| Policy rules & precedence | Define policy outcomes with precedence and explainability | Location Manager, Company Admin | Admin Console | UOM, Org Hierarchy | Must |
| Policy outcomes execution | Apply late cancel/no-show/credits/makeups/prereqs deterministically | System, Front Desk | All | UCE, Notifications | Must |
| Exceptions & overrides | Permissioned overrides with reason codes and audit | Location Manager, Finance Admin | Admin Console, POS/Front Desk | User Model, UCE | Must |

### 3) Module breakdown (repeat per module)

#### 3.1) Module: Class schedule publishing
- **Problem / JTBD**
  - Publish multi-site class schedules anchored to location timezones with predictable behavior under change. **(Known/Likely)**
- **In scope (features)**
  - Create recurring class schedules per location/timezone. **(Assumption; Epic D implies)**
  - Assign instructors (and substitutions) without corrupting “as-booked” OfferingVersion references. **(Likely)**
  - Configure capacity and (optional) room/resource. **(Likely)**
  - Publish schedule changes affecting future instances only by default. **(Likely/Assumption)**
- **Out of scope**: Advanced series enrollment and complex auto-promotion waitlists. **(Assumption/Guardrail)**
- **Primary screens / flows**
  - Admin: Classes → Schedule builder → Publish
  - Admin: Class instance list → Edit instructor/substitution
- **Permissions**
  - **Tenant roles**:
    - Location Manager: create/edit schedules for assigned locations. **(Likely)**
    - Instructor/Coach: view own schedule; limited edits if allowed. **(Likely)**
  - **System/Platform Admin**: not required. **(Known)**
- **Audit events (minimum)**
  - `schedule.created` / `schedule.updated` (scope, actor, reason) **(Assumption)**
  - `instructor.substituted` (instance id, actor) **(Assumption)**
- **Acceptance criteria**
  - Schedules are timezone-correct and DST-safe (no duplicated/ambiguous instances). **(Likely)**
  - Editing future schedules does not rewrite historical attendance/charges. **(Likely)**
  - Offerings used for bookings remain version-pinned (“as-booked”). **(Likely)**
  - Multi-site day one: schedules exist per location; consolidated visibility is permissioned. **(Known/Likely)**
- **Reporting/exports**
  - Export schedule instances and utilization dimensions (location, instructor, time). **(Likely)**
- **Dependencies / integration touchpoints**
  - UOM Time/People modules; Org Hierarchy timezone anchor. **(Known/Likely)**
- **Open questions**
  - Required schedule materialization horizon (60/90/180 days). **(Assumption/Open; UOM spec decision)**

#### 3.2) Module: Capacity & roster management
- **Problem / JTBD**
  - Enforce capacity deterministically and manage attendance outcomes. **(Known/Likely)**
- **In scope (features)**
  - Capacity enforcement at booking confirmation. **(Known/Likely)**
  - Roster view for class instance; check-in/attendance marking. **(Likely)**
  - Mark no-show (generates policy outcome event). **(Known/Likely)**
  - Prevent concurrent overbooking via locking/idempotency. **(Likely)**
- **Out of scope**: “Best effort” capacity with manual correction; must be deterministic. **(Guardrail)**
- **Primary screens / flows**
  - POS/Admin: Class roster → Check-in / Mark no-show
  - Member: Booking confirmation (capacity check)
- **Permissions**
  - **Tenant roles**:
    - Front Desk: check-in and attendance marking within location scope. **(Likely)**
    - Instructor/Coach: mark attendance for own sessions. **(Likely)**
    - Location Manager: override attendance outcomes with audit. **(Assumption)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - `attendance.checked_in` / `attendance.no_show_recorded` (actor, timing) **(Likely)**
  - `attendance.override_applied` (reason) **(Assumption)**
- **Acceptance criteria**
  - Capacity is enforced consistently across Web/POS/Admin booking flows. **(Known/Likely)**
  - No-show marking triggers policy evaluation and any economic outcomes via UCE adjustment/charge. **(Known/Likely)**
  - Outcomes are explainable (“why did fee apply”). **(Likely)**
- **Reporting/exports**
  - Attendance outcomes exportable (counts by site/instructor/offering/version). **(Likely)**
- **Dependencies / integration touchpoints**
  - Policy engine + UCE for fee outcomes. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.3) Module: Waitlist (waitlist-ready)
- **Problem / JTBD**
  - Handle demand overflow without manual chaos; MVP can be notify-only. **(Assumption; Epic D mentions notify-only acceptable)**
- **In scope (features)**
  - Waitlist enrollment when class is full. **(Assumption)**
  - Notify waitlisted users when spot opens (notify-only). **(Assumption)**
  - Define basic rules (first-in-first-out). **(Assumption)**
- **Out of scope**: Auto-promotion with payment capture strategies. **(Assumption/Guardrail)**
- **Primary screens / flows**
  - Member: Join waitlist
  - Admin: Waitlist roster view
  - Backoffice: send notifications
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: join/leave waitlist for self (and dependents if guardian). **(Assumption)**
    - Location Manager: manage waitlist and open spots. **(Assumption)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - `waitlist.joined` / `waitlist.left` **(Assumption)**
  - `waitlist.notified` **(Assumption)**
- **Acceptance criteria**
  - Waitlist behavior is defined and consistent across surfaces. **(Assumption)**
  - Notifications are sent via partner provider and are auditable at least as delivery events. **(Likely)**
- **Reporting/exports**
  - Export waitlist counts and conversion to bookings (dimensions only). **(Assumption)**
- **Dependencies / integration touchpoints**
  - Messaging provider (SMS/email). **(Likely)**
- **Open questions**
  - Notify-only vs auto-promote MVP decision. **(Assumption/Open; UOM spec decision)**

#### 3.4) Module: Appointment booking
- **Problem / JTBD**
  - Sell PT/lessons without double-booking staff/resources. **(Known/Likely)**
- **In scope (features)**
  - Show available appointment slots respecting staff availability. **(Likely)**
  - Concurrency-safe booking confirmation. **(Likely)**
  - Cancel/reschedule flows that trigger policy outcomes. **(Likely)**
- **Out of scope**: Advanced skill-based matching and staffing optimization. **(Assumption)**
- **Primary screens / flows**
  - Member: Choose service → staff/time → book
  - POS/Admin: Assisted appointment booking
  - Admin: Appointment detail → cancel/reschedule
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: book/cancel within policy. **(Likely)**
    - Front Desk: assisted booking, within scope. **(Likely)**
    - Instructor/Coach: view own appointments; manage within allowed rules. **(Likely)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - `booking.created` / `booking.cancelled` (policy reference) **(Likely)**
  - `booking.rescheduled` **(Assumption)**
- **Acceptance criteria**
  - Double-booking is prevented deterministically. **(Likely)**
  - Booking references OfferingVersion (“as-booked”). **(Likely)**
  - Late cancel/no-show outcomes are consistent across channels and explainable. **(Likely)**
- **Reporting/exports**
  - Export appointment utilization by staff/site/offering/version. **(Likely)**
- **Dependencies / integration touchpoints**
  - UOM People/Time modules; optional calendar integration later. **(Assumption)**
- **Open questions**
  - Calendar integration needed in MVP? **(Assumption/Open)**

#### 3.5) Module: Policy rules & precedence
- **Problem / JTBD**
  - Enforce nuanced rules consistently across sites and channels without manual exceptions. **(Known/Likely)**
- **In scope (features)**
  - Define policy packs for late cancel/no-show/credits/makeups/prereqs. **(Likely)**
  - Precedence model: org → site → template → offering override → admin exception. **(Likely; per Epic D slices)**
  - Effective policy view (show resolved policy + source). **(Known/Likely; UOM spec)**
  - Policy changes are audited. **(Known/Likely)**
- **Out of scope**: Large policy DSL beyond specified domains. **(Guardrail)**
- **Primary screens / flows**
  - Admin: Policies → Policy pack list/detail
  - Admin: Attach policy to scope (org/site/offering)
  - Admin: Effective policy viewer (read-only)
- **Permissions**
  - **Tenant roles**:
    - Company Admin: manage org-wide policies. **(Likely)**
    - Location Manager: manage site-scoped policies within location scope. **(Likely)**
    - Auditor: read-only review. **(Likely)**
  - **System/Platform Admin**: not required. **(Known)**
- **Audit events (minimum)**
  - `policy.created` / `policy.updated` **(Known/Likely)**
  - `policy.applied_to_scope` (org/site/template/offering) **(Known/Likely)**
- **Acceptance criteria**
  - Precedence is deterministic and explainable (“effective policy source” visible). **(Known/Likely)**
  - Policy enforcement does not differ across Web/POS/Admin. **(Known/Likely)**
  - Changes do not rewrite historical charges; new outcomes apply going forward. **(Likely)**
- **Reporting/exports**
  - Export policy definitions and attachments (dimensions only). **(Assumption)**
- **Dependencies / integration touchpoints**
  - UOM policy attachment model; audit pipeline. **(Known/Likely)**
- **Open questions**
  - Tie-breakers between Site vs Template in ambiguous cases. **(Conflict; UOM spec notes this conflict)**

#### 3.6) Module: Policy outcomes execution
- **Problem / JTBD**
  - Apply outcomes (fees/credits/makeups) with economic impact recorded as charges/adjustments, not silent changes. **(Known/Likely)**
- **In scope (features)**
  - Late cancel outcome evaluation (fee/credit). **(Likely)**
  - No-show outcome evaluation (fee/credit). **(Known/Likely)**
  - Prerequisite checks at booking time (block or warn) **(Assumption)**
  - Makeups/credits issuance as explicit credit/adjustment artifacts (hooked). **(Assumption/Likely)**
  - Link outcome to policy snapshot for explainability. **(Known/Likely)**
- **Out of scope**: Silent mutation of booking/payment records to “fix” outcomes. **(Guardrail; UCE)**
- **Primary screens / flows**
  - Member: Cancel booking → show outcome
  - Staff: Mark no-show → outcome applied
  - Admin: Booking detail → policy outcome view
- **Permissions**
  - **Tenant roles**:
    - System (automation): applies policy outcomes under configured rules. **(Likely)**
    - Front Desk/Instructor: triggers outcome via attendance actions. **(Likely)**
    - Location Manager: override outcomes (see next module). **(Likely)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - `booking.cancelled` (with policy decision reference) **(Known/Likely)**
  - `booking.no_show_recorded` (with policy decision reference) **(Known/Likely)**
  - `adjustment.applied` / `credit.issued` (if economic impact) **(Known/Likely/Assumption)**
- **Acceptance criteria**
  - Outcomes with economic impact are represented as UCE charges/adjustments. **(Known/Likely)**
  - Outcome is explainable via effective policy source identifiers and snapshot references. **(Likely)**
  - Cross-channel consistency: same scenario yields same outcome (only permissions differ). **(Known/Likely)**
  - Idempotent processing prevents duplicate fees/credits on retries. **(Likely)**
- **Reporting/exports**
  - Export policy outcomes and related adjustments with stable keys. **(Likely)**
- **Dependencies / integration touchpoints**
  - UCE adjustments; notifications (optional) to inform member. **(Likely)**
- **Open questions**
  - Credit/makeup model minimal requirements for MVP. **(Assumption/Open)**

#### 3.7) Module: Exceptions & overrides
- **Problem / JTBD**
  - Real-world ops require exceptions; they must be permissioned, reason-coded, and auditable. **(Known/Likely)**
- **In scope (features)**
  - Admin exception to waive a fee / grant a makeup / override prereq outcome. **(Likely)**
  - Mandatory reason codes; optional approvals by threshold. **(Likely)**
  - Audit trail and variance reporting (“exception applied”). **(Likely/Assumption)**
- **Out of scope**: Untracked “staff just changes it” outcomes. **(Guardrail)**
- **Primary screens / flows**
  - POS/Admin: Booking detail → “Apply exception”
  - Admin: Approval queue (if enabled) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Location Manager: apply exceptions within location scope. **(Likely)**
    - Finance Admin: exceptions affecting money above threshold. **(Likely)**
    - Auditor: review exceptions. **(Likely)**
  - **System/Platform Admin**: not required; support-only under break-glass. **(Likely)**
- **Audit events (minimum)**
  - `policy.exception_applied` (reason, scope) **(Assumption)**
  - `adjustment.applied` (if money impact) **(Likely)**
- **Acceptance criteria**
  - Exception application is blocked unless user has permission. **(Known/Likely)**
  - Exception is visible in booking history and in exports. **(Likely)**
  - Any money impact is recorded via UCE adjustment/refund paths. **(Known/Likely)**
- **Reporting/exports**
  - Export exceptions as separate facts/dimensions (reason, actor, scope). **(Likely)**
- **Dependencies / integration touchpoints**
  - UCE + audit pipeline; User Model for permissions. **(Known/Likely)**
- **Open questions**
  - Approval rules required in MVP vs later. **(Assumption/Open)**

#### 3.8) Module: Staff availability
- **Problem / JTBD**
  - Maintain staff calendars/availability so appointment booking is concurrency-safe and operationally realistic. **(Known/Likely)**
- **In scope (features)**
  - Define staff working hours/availability windows per location. **(Likely)**
  - Time-off blocks/unavailability. **(Assumption)**
  - Buffers between appointments (setup/teardown). **(Likely)**
  - Prevent double-booking a staff member across concurrent bookings. **(Likely)**
  - Optional calendar integration hooks (Later). **(Assumption)**
- **Out of scope**: Advanced staffing optimization and forecasting. **(Assumption)**
- **Primary screens / flows**
  - Admin: Staff → Availability calendar
  - Admin: Appointment booking → available slots derived from staff availability
- **Permissions**
  - **Tenant roles**:
    - Instructor/Coach: manage own availability if allowed; otherwise view-only. **(Likely)**
    - Location Manager: manage availability for staff in location scope. **(Likely)**
  - **System/Platform Admin**: not required. **(Known)**
- **Audit events (minimum)**
  - `staff.availability_updated` (actor, scope, reason) **(Assumption)**
- **Acceptance criteria**
  - Availability updates do not rewrite historical bookings; they only affect future slot computation. **(Likely)**
  - Double-booking is prevented deterministically, even under concurrent booking attempts. **(Likely)**
  - Availability is timezone-correct per location. **(Likely)**
- **Reporting/exports**
  - Export staff utilization is derived from bookings (not availability inputs). **(Likely)**
- **Dependencies / integration touchpoints**
  - Unified identity model (staff roles/scopes); UOM People/Time module behaviors. **(Known/Likely)**
- **Open questions**
  - Whether calendar sync is needed for MVP. **(Assumption/Open)**

### 4) Admin + System Admin coverage (explicit)
- **Tenant Admin surfaces in this epic**
  - Scheduling admin: class schedule builder, instructor assignment, roster views. **(Known/Likely)**
  - Policy admin: policy packs, attachments, effective policy viewer, exception workflows. **(Known/Likely)**
  - Reporting/export dimensions for scheduling/policy outcomes (exports in Epic E). **(Likely)**
- **System/Platform Admin surfaces in this epic**
  - None required for normal operation; any support intervention must use Epic E break-glass tooling and be fully audited. **(Likely)**
  - Guardrails: break-glass, time-boxed access, audited impersonation (if used), PHI-safe logging. **(Known/Likely)**
- **Separation-of-duties notes**
  - Location Managers own operational policy/schedules; Finance Admin approves high-impact monetary exceptions; Security Admin governs role grants and audit access. **(Likely)**


