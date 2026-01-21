## Required structure for `02_Modules_and_Features.md`

### 1) Epic summary (PM voice)
- **What the epic delivers**
  - **Member portal/app** for booking (classes/appointments), account basics, and **receipts tied to committed charges**. **(Known/Likely)**
  - **Policy transparency** for cancellations/no-shows (member sees explainable outcomes). **(Likely)**
  - **Basic CRM** from lead → trial → member with minimal stages, tasks, and conversion tracking by location. **(Likely)**
  - **Comms hooks** (SMS/email partner) for confirmations and basic follow-ups (no marketing automation arms race). **(Known/Likely)**
- **Why it matters**
  - Procurement expects self-serve and basic CRM; the differentiator is coherent receipts + policy explainability that reduce disputes and support load at scale. **(Known/Likely)**
- **Primary surfaces**
  - Member Portal/App
  - Admin Console (CRM + assisted support)
  - POS/Front Desk (assisted booking/account help)
  - Integrations/Backoffice Jobs (notifications, exports)
- **Primary primitives referenced**
  - `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`
  - `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
  - `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md`
  - `ProductRequirements/CoreConstructs/Unified Offering Model/PM_Unified_Offering_Model_Spec.md`
  - `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md`

### 2) Module map (table)
| Module name | Purpose (JTBD) | Primary persona(s) | Surface(s) | Key dependencies | MVP priority |
|---|---|---|---|---|---|
| Member auth & profile | One login, correct routing, basic profile management | Customer/Member, Guardian | Member Portal/App | User Model | Must |
| Self-serve booking | Browse schedule and book classes/appointments | Customer/Member, Guardian | Member Portal/App | UOM, scheduling (Epic D) | Must |
| Account & membership view | View membership/pack balances and account status | Customer/Member | Member Portal/App | User Model, Epic B (memberships/packs) | Should |
| Receipts & charge history | View receipts tied to committed charges and outcomes | Customer/Member | Member Portal/App | UCE | Must |
| Policy transparency UI | Show cancellation/no-show outcomes and “why” | Customer/Member | Member Portal/App | Epic D policy outcomes, UCE | Should |
| Notifications & messaging | Send confirmations, reminders, receipts via partner providers | Customer/Member, Staff | Backoffice Jobs, Member Portal/App | Messaging provider | Must |
| Lead capture | Capture leads and basic contact intent by location | Prospect, Front Desk | Member Portal/App, Admin Console | User Model, Org Hierarchy | Must |
| CRM pipeline & tasks | Manage stages, tasks, and conversions | Front Desk, Location Manager | Admin Console | Org Hierarchy | Must |
| Lead → member conversion | Convert lead to member/customer profile safely | Front Desk, Location Manager | Admin Console, POS/Front Desk | User Model | Must |

### 3) Module breakdown (repeat per module)

#### 3.1) Module: Member auth & profile
- **Problem / JTBD**
  - Members need one coherent login and basic profile management; operators must avoid duplicate accounts. **(Known/Likely)**
- **In scope (features)**
  - Member sign-in (email/phone) and post-login routing to member surface. **(Likely)**
  - Profile basics: name, contact methods, notification preferences. **(Likely)**
  - Guardian delegation (act-for dependents) if enabled. **(Likely)**
  - “I have another account” linking entrypoint (hand-off to admin-assisted flow). **(Likely)**
- **Out of scope**: Open self-signup for staff/admin. **(Likely/Guardrail)**
- **Primary screens / flows**
  - Member: Sign-in → Home
  - Member: Profile → Edit contact info
  - Member: Dependent switcher (guardian) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: manage own profile; view own receipts/bookings. **(Known/Likely)**
    - Guardian: act-for dependent (book/pay/waivers where applicable). **(Likely)**
  - **System/Platform Admin**: no direct member access; support requires impersonation policy (Epic E guardrails). **(Likely)**
- **Audit events (minimum)**
  - `user.profile_updated` (fields changed; PHI-safe) **(Likely)**
  - `user.delegation_granted` / `user.delegation_revoked` **(Likely)**
- **Acceptance criteria**
  - One authoritative profile per human; actions attributed to the right user (and acting-for where relevant). **(Known/Likely)**
  - Sensitive actions require step-up verification if configured (role changes handled in Admin). **(Likely)**
  - PHI-safe logging (no sensitive data in telemetry). **(Known/Likely)**
- **Reporting/exports**
  - Exportable member directory (role-gated) is Epic E; member self export is out of scope here. **(Likely)**
- **Dependencies / integration touchpoints**
  - User Model for roles/scopes and unified identity. **(Known/Likely)**
- **Open questions**
  - Email-only vs email+phone as MVP identifier. **(Assumption/Open; User Model decision)**

#### 3.2) Module: Self-serve booking
- **Problem / JTBD**
  - Members need to browse schedules and book without calling the front desk. **(Known/Likely)**
- **In scope (features)**
  - Browse schedule by location and date range (classes/appointments). **(Known/Likely)**
  - Book a class or appointment (confirm flow). **(Known/Likely)**
  - Cancel booking within allowed rules; show outcome preview if available. **(Likely)**
  - View upcoming/past bookings. **(Likely)**
  - Basic eligibility gating (e.g., membership required) if provided by Epic D/B. **(Assumption)**
- **Out of scope**: Deep waitlist automation UX beyond notify-only. **(Assumption; Epic D notes)**
- **Primary screens / flows**
  - Member: Schedule → Class details → Book
  - Member: Appointments → Pick service/staff/time → Book **(Likely; depends on Epic D)**
  - Member: My bookings → Cancel
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: book/cancel for self. **(Known/Likely)**
    - Guardian: book/cancel for dependent. **(Likely)**
    - Front Desk: assisted booking happens in POS/Admin, not here. **(Likely)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - `booking.created` (channel=member) **(Likely)**
  - `booking.cancelled` (timing, policy decision reference) **(Likely)**
- **Acceptance criteria**
  - Booking is concurrency-safe (no double-booking/capacity oversell). **(Likely; Epic D)**
  - Booking references a single OfferingVersion (“as-booked”). **(Likely)**
  - Cancellation outcome is consistent with Admin/POS behavior and is explainable. **(Likely)**
- **Reporting/exports**
  - Booking facts feed reporting/exports (Epic E). **(Likely)**
- **Dependencies / integration touchpoints**
  - Scheduling + policy engine (Epic D), UOM version pinning. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.3) Module: Receipts & charge history
- **Problem / JTBD**
  - Members need receipts they can trust, tied to committed charges (including unpaid/comp). **(Known/Likely)**
- **In scope (features)**
  - Receipt list (date range, location). **(Likely)**
  - Receipt detail: line items, taxes/discounts, payment status, adjustments/refunds history. **(Likely)**
  - Download/share receipt (PDF/email) via integration. **(Assumption)**
- **Out of scope**: Custom receipt template builder. **(Assumption)**
- **Primary screens / flows**
  - Member: Receipts → Receipt detail
  - Member: Receipt → Download/share **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: view only own receipts. **(Known/Likely)**
    - Guardian: view receipts for dependents they manage. **(Likely)**
  - **System/Platform Admin**: impersonation is handled via User Model guardrails; no direct access by default. **(Likely)**
- **Audit events (minimum)**
  - `receipt.viewed` (optional) **(Assumption)**
  - `export.downloaded` if receipt artifacts are exported. **(Likely)**
- **Acceptance criteria**
  - Receipts are derived from UCE committed charges; no “member receipt view” divergence from Admin/POS truth. **(Known/Likely)**
  - Refunds/adjustments appear as additive facts (explainable net totals). **(Likely)**
  - Receipt shows OfferingVersion/source identifiers (at least IDs) for dispute resolution. **(Likely)**
- **Reporting/exports**
  - Member receipts are not “reporting”; they are a view on charge truth. **(Known/Likely)**
- **Dependencies / integration touchpoints**
  - UCE data model; messaging provider for emailed receipts. **(Known/Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.4) Module: Policy transparency UI
- **Problem / JTBD**
  - Members need to understand cancellation/no-show outcomes to reduce disputes and chargebacks. **(Likely)**
- **In scope (features)**
  - Show cancellation/no-show outcome on booking detail (fee/credit/none). **(Likely)**
  - Show “why” via effective policy source label/identifier (e.g., “Site policy”). **(Likely)**
  - Show resulting charge/adjustment link in receipt history. **(Likely)**
- **Out of scope**: Full policy simulator; defer to Admin. **(Likely/Guardrail)**
- **Primary screens / flows**
  - Member: Booking detail → “Policy outcome”
  - Member: Receipt detail → “Related booking/policy outcome”
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: view only; cannot override. **(Known/Likely)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - None beyond booking/charge events already recorded. **(Likely)**
- **Acceptance criteria**
  - Policy outcomes shown match the canonical outcomes applied by Epic D/E, not UI-only logic. **(Likely)**
  - Cross-channel consistency: member sees the same outcome that staff sees. **(Likely)**
- **Reporting/exports**
  - Policy outcome events are exported via Epic E. **(Likely)**
- **Dependencies / integration touchpoints**
  - Policy outcome events and UCE adjustments/refunds. **(Likely)**
- **Open questions**
  - None. **(Assumption)**

#### 3.5) Module: Lead capture
- **Problem / JTBD**
  - Capture prospects and associate them to locations for conversion tracking. **(Likely)**
- **In scope (features)**
  - Lead capture form (name, contact, interested location, interest type). **(Likely)**
  - Consent flags for contact (SMS/email opt-in). **(Likely)**
  - Deduplication check (match on email/phone) to prevent duplicates. **(Likely)**
- **Out of scope**: Marketing automation workflows. **(Known/Likely)**
- **Primary screens / flows**
  - Member portal/app: “Try us” / “Request info” form **(Assumption)**
  - Admin/POS: Create lead (assisted) **(Likely)**
- **Permissions**
  - **Tenant roles**:
    - Prospect: create lead (public) if allowed by tenant policy. **(Assumption)**
    - Front Desk: create lead in Admin/POS. **(Likely)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - `lead.created` (channel, location) **(Likely)**
- **Acceptance criteria**
  - Lead is attributed to a location (and company) for reporting. **(Likely)**
  - Contact consent is stored and exported. **(Likely)**
  - PHI-safe logging (do not log message bodies or sensitive notes). **(Known/Likely)**
- **Reporting/exports**
  - Lead counts and conversions by location (exported via Epic E). **(Likely)**
- **Dependencies / integration touchpoints**
  - Messaging provider for outreach (optional). **(Likely)**
- **Open questions**
  - Public lead capture vs staff-only in MVP? **(Assumption/Open)**

#### 3.6) Module: CRM pipeline & tasks
- **Problem / JTBD**
  - Staff need a minimal lead→trial→member workflow without a full CRM arms race. **(Known/Likely)**
- **In scope (features)**
  - Pipeline stages (minimal) and stage changes. **(Likely)**
  - Tasks/reminders (call, tour, follow-up) and completion tracking. **(Likely)**
  - Conversion tracking by location (lead → trial → member). **(Likely)**
  - Notes (minimal; PHI-safe) **(Assumption)**
- **Out of scope**: Deep marketing automation, complex campaign attribution. **(Known/Likely)**
- **Primary screens / flows**
  - Admin: Leads list → Lead detail → Stage change
  - Admin: Tasks list → Complete task
  - Admin: Conversion report (simple) **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Front Desk: manage leads/tasks for their location scope. **(Likely)**
    - Location Manager: view/assign tasks; manage pipeline in location scope. **(Likely)**
    - Auditor: read-only (optional). **(Assumption)**
  - **System/Platform Admin**: not required. **(Known)**
- **Audit events (minimum)**
  - `lead.stage_changed` (from/to, actor) **(Likely)**
  - `task.created` / `task.completed` **(Assumption)**
- **Acceptance criteria**
  - Stage changes are auditable with actor + timestamp. **(Likely)**
  - Conversion is measurable by location and exportable (dimensions, not dashboards). **(Likely)**
  - Access is scoped by location (least privilege). **(Likely)**
- **Reporting/exports**
  - Export lead pipeline events and conversions (idempotent). **(Likely)**
- **Dependencies / integration touchpoints**
  - Org Hierarchy for location attribution and scoping. **(Known/Likely)**
- **Open questions**
  - Minimal required pipeline stages for MVP (names). **(Assumption/Open)**

#### 3.7) Module: Lead → member conversion
- **Problem / JTBD**
  - Convert prospect records into customer/member identities without creating duplicates. **(Likely)**
- **In scope (features)**
  - Convert lead into a customer/member profile (link or create). **(Likely)**
  - Match suggestion list (email/phone) to link to existing person. **(Likely)**
  - Audit trail for conversions and linking actions. **(Likely)**
- **Out of scope**: Unsafe automatic merges without strong signals. **(Likely/Guardrail; User Model)**
- **Primary screens / flows**
  - Admin: Lead detail → “Convert” → choose existing person or create new
  - POS: Assisted conversion during purchase **(Likely)**
- **Permissions**
  - **Tenant roles**:
    - Front Desk: convert leads within location scope (with safeguards). **(Likely)**
    - Location Manager: approve unsafe conversions/links (if required). **(Assumption)**
    - Security Admin: controls merge/link permissions. **(Likely)**
  - **System/Platform Admin**: not required. **(Known)**
- **Audit events (minimum)**
  - `lead.converted` (lead_id, person_id, actor) **(Likely)**
  - `user.linked` / `user.merged` (if applicable; guarded) **(Likely)**
- **Acceptance criteria**
  - Conversion preserves auditability (“who converted, when, to whom”). **(Likely)**
  - Linking requires strong signals or explicit approval; unsafe merges are blocked. **(Likely)**
  - Converted member can immediately see receipts/bookings under the unified identity model. **(Likely)**
- **Reporting/exports**
  - Conversion events exportable with location attribution. **(Likely)**
- **Dependencies / integration touchpoints**
  - Unified User Model for linking/merge safeguards. **(Known/Likely)**
- **Open questions**
  - Do we support self-serve conversion (lead to signup) in MVP? **(Assumption/Open)**

#### 3.8) Module: Account & membership view
- **Problem / JTBD**
  - Members need a clear view of their membership status and prepaid balances to self-serve and reduce front desk load. **(Known/Likely)**
- **In scope (features)**
  - View membership status (active/past-due/frozen/cancelled) and basic plan details. **(Likely/Assumption; depends on Epic B membership hooks)**
  - View package/credit pack balances and expiry. **(Likely/Assumption)**
  - View saved locations and default location selection (multi-site). **(Assumption)**
- **Out of scope**: Full self-serve membership changes (freeze/cancel/plan change) unless explicitly enabled in Epic B. **(Assumption/Guardrail)**
- **Primary screens / flows**
  - Member: My account → Membership
  - Member: My account → Credits/packs
- **Permissions**
  - **Tenant roles**:
    - Customer/Member: view own membership/balances only. **(Known/Likely)**
    - Guardian: view dependents’ statuses/balances where delegated. **(Likely)**
  - **System/Platform Admin**: not applicable. **(Known)**
- **Audit events (minimum)**
  - None beyond membership status events and charge events already recorded. **(Likely)**
- **Acceptance criteria**
  - Member-facing status/balances match the authoritative system of record (no client-side derivations). **(Likely)**
  - Cross-channel consistency: staff and member see consistent membership status. **(Likely)**
  - Access is least-privilege (own data only). **(Known/Likely)**
- **Reporting/exports**
  - Account views are not exports; the underlying status/balance events are exported via Epic E. **(Likely)**
- **Dependencies / integration touchpoints**
  - Membership/package primitives from Epic B; unified identity model. **(Known/Likely)**
- **Open questions**
  - Minimum membership status model for MVP (and which transitions are supported). **(Assumption/Open)**

#### 3.9) Module: Notifications & messaging
- **Problem / JTBD**
  - Members need confirmations/reminders; staff need minimal comms hooks without deep marketing automation. **(Known/Likely)**
- **In scope (features)**
  - Booking confirmation and cancellation notifications (SMS/email via partner). **(Likely)**
  - Receipt delivery notifications (email/SMS link). **(Likely)**
  - CRM task follow-up messages (manual or triggered) (minimal). **(Assumption)**
  - Delivery event tracking (sent/failed) without logging sensitive bodies. **(Likely)**
- **Out of scope**: Marketing automation and campaign orchestration. **(Known/Likely)**
- **Primary screens / flows**
  - Backoffice: Notification jobs (send, retry, DLQ) **(Likely)**
  - Admin: (optional) Notification settings and templates **(Assumption)**
- **Permissions**
  - **Tenant roles**:
    - Security Admin/Company Admin: configure provider settings (if exposed). **(Assumption)**
    - Front Desk/Location Manager: trigger operational notifications via booking/CRM actions. **(Likely)**
  - **System/Platform Admin**: integration troubleshooting under break-glass only; PHI-safe logs. **(Likely)**
- **Audit events (minimum)**
  - `notification.sent` / `notification.failed` (type, recipient id, correlation id; PHI-safe) **(Assumption)**
  - `integration.config_changed` (messaging provider) **(Likely)**
- **Acceptance criteria**
  - Notifications are idempotent and retry-safe (no duplicate spam on retries). **(Likely)**
  - Payload logging is PHI-safe (no message bodies in logs by default). **(Known/Likely)**
  - Notification type is attributable to a business event (booking, receipt, CRM). **(Likely)**
- **Reporting/exports**
  - Export delivery outcomes as dimensions (optional; not dashboards). **(Assumption)**
- **Dependencies / integration touchpoints**
  - Partner: SMS/email provider. **(Known/Likely)**
- **Open questions**
  - Which provider(s) are in the initial messaging “gold set”? **(Assumption/Open)**

### 4) Admin + System Admin coverage (explicit)
- **Tenant Admin surfaces in this epic**
  - CRM admin pages: lead list/detail, stage configuration (minimal), tasks, conversion reporting dimensions. **(Likely)**
  - Member support: assisted recovery entrypoints (handoff to identity admin tools; see User Model). **(Likely)**
  - Notification settings (templates and opt-in policy) within tenant policy. **(Assumption)**
- **System/Platform Admin surfaces in this epic**
  - Support tooling is primarily Epic E: impersonation (if allowed), break-glass access, audit exports. **(Likely)**
  - Guardrails: **break-glass**, **time-bound**, **audited**, **PHI-safe logs**, impersonation only with explicit policy + banners. **(Known/Likely)**
- **Separation-of-duties notes**
  - Front Desk/Location teams manage leads; Security Admin owns identity governance (SSO, role grants, merges); Finance/Admin teams own exports/audit access. **(Likely)**


