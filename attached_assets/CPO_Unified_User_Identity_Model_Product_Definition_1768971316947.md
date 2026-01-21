### CPO — Unified User Identity Model (Exec-Ready Product Definition)

**Role**: Chief Product Officer (CPO)  
**Scope**: Fitness-first MVP; structurally extensible to parks & recreation, spas, salons, and other verticals.  
**Core construct (non-negotiable)**: **One authoritative profile per human**, with **multi-role** access across all portals/surfaces determined by **role(s) + permission mappings + scopes** (not duplicated accounts). (Known)

**Grounding (primary inputs)**:
- `ProductRequirements/CoreConstructs/Organizational Hierarchy/CPO_CTO_Organizational_Hierarchy_Spec.md` (Company → Business Entity → Location → Department; scope boundaries; audit posture) (Known)
- `Exec/CTO/CTO_Azure_HIPAA_Like_Architecture_Plan.md` (HIPAA-like controls; SSO; RBAC/ABAC; audit posture; separation of duties) (Known/Likely)
- `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md` (multi-site governance wedge; SSO/ABAC; audit logs; access control orchestration expectations) (Known/Likely)

---

### 1) Executive summary (CPO voice)

#### Unified identity thesis: why this is the correct foundation
- **Operational leverage**: one identity reduces duplicate accounts, shrinks support load (“I can’t log in,” “I’m in the wrong portal”), and enables consistent administration across multi-site operators. (Known/Likely)
- **Security + auditability**: a single access-control plane (roles + scopes + audit trails) supports HIPAA-like posture and procurement expectations (least privilege, SoD, evidence exports). (Known/Likely)
- **Cross-surface coherence**: the same human can be staff + customer + guardian; unified identity prevents “shadow accounts” and makes experiences predictable across web/POS/admin/member apps. (Known)
- **Future-proofing**: parks/rec, spas, and salons add edge cases (minors, households, contractors, auditors); unified identity makes those additive, not a refactor. (Likely)

#### MVP decision (fitness-first, not fitness-only)
Ship **one global sign-in** (email/phone + optional SSO) that lands users in the **right surface(s)** based on **tenant membership + role templates + location scopes**, with an operator-grade **user admin + dedupe workflow** and an **audit trail** for all access changes. This unlocks fitness value now (multi-site governance + staff + member experiences) without embedding fitness-specific assumptions into identity. (Known/Likely)

#### Top 5 product risks + mitigations
1) **Role model feels confusing** (Likely)  
   - Mitigation: small default role taxonomy, role templates by surface, “effective access” viewer, and guided admin UX with least-privilege defaults. (Likely)
2) **Account linking mistakes (unsafe merges)** (Likely)  
   - Mitigation: confidence-scored dedupe, “unsafe merge” warnings, staged merge with reversible “link” step, manual review queue, and audit logs. (Likely)
3) **Onboarding friction (verification / SSO confusion)** (Likely)  
   - Mitigation: clear invite vs self-signup rules, progressive verification (step-up only for sensitive actions), and predictable post-login routing. (Likely)
4) **Support edge cases explode** (lost email, shared emails, minors, staff turnover) (Known/Likely)  
   - Mitigation: assisted recovery playbooks, guardian/minor model, role expirations, and deactivation rules that preserve auditability. (Likely)
5) **Admin complexity slows implementations** (Likely)  
   - Mitigation: bulk actions, SCIM later (non-goal v1), standard import templates, and “pilot site first” rollout controls. (Likely)

#### Decisions needed now (max 8)
1) **Identity boundary**: is “one authoritative profile” **global across our platform** (a user can belong to multiple Companies/tenants) or **tenant-local only**? (Likely global; confirm)  
2) **Primary identifier**: email-only vs email+phone as first-class identifiers in MVP. (Assumption)  
3) **SSO scope**: staff/admin SSO in MVP (recommended for chains) vs GA-only. (Likely)  
4) **Impersonation policy**: do we allow staff/support impersonation, and under what approvals/time limits? (Likely needed; confirm)  
5) **Minor policy**: minimum age rules and whether minors can self-login or must be guardian-managed in MVP. (Assumption)  
6) **Household model**: do we need “households/shared billing” in MVP, or treat as guardian delegation only? (Likely defer; confirm)  
7) **Account merge reversibility**: “link then merge” vs direct merge; and what is reversible. (Likely link-first)  
8) **Break-glass access**: do we need time-bound break-glass for tenant admins in MVP, or pilot-only process. (Likely)

---

### 2) Personas + “human types” (cross-vertical, fitness-first)

| Persona | Primary job-to-be-done | Portal(s)/surface(s) | Common multi-role overlaps | Identity risks/edge cases |
|---|---|---|---|---|
| **Member / customer** | Book/buy services, manage membership, pay, view receipts | Consumer portal/app, POS (assisted) | Customer + guardian; customer + staff (employees who also train) | Duplicate profiles; changed phone/email; “wrong location” access; shared family email |
| **Prospect / lead** | Evaluate offerings, convert to trial/membership | Consumer portal/app (light), CRM lead capture | Lead → customer | Duplicate lead→member merges; same email reused across family; marketing-only identities |
| **Parent / guardian** | Manage bookings/payments for minors/dependents | Consumer portal/app, POS (assisted) | Guardian + customer; guardian + staff | Delegation ambiguity; shared emails; consent and notification policies |
| **Minor / dependent** | Attend sessions; possibly self-check-in | Consumer portal/app (optional), access control surfaces (future) | Minor linked to guardian | No email/phone; shared devices; age/consent requirements; deletion/retention constraints |
| **Front desk / staff** | Sell, book, refund, manage attendance, handle exceptions | Staff console/POS, Admin (limited) | Staff + customer; staff across multiple locations | Least privilege; staff turnover; over-broad access; impersonation abuse risk |
| **Instructor / coach / contractor** | Manage schedule, rosters, client notes (future), deliver sessions | Staff console, (optional) consumer view | Contractor + customer | Time-bound access; multi-location assignments; offboarding and auditability |
| **Location manager / GM** | Run site ops; approve exceptions; manage staff access | Admin/manager console | Manager + customer | Approval workflows; escalation paths; cross-location scope mistakes |
| **Owner / franchise / corporate admin** | Govern multi-site; standardize policies; security posture | Admin console | Owner + manager | Scope complexity; SoD needs; consolidated vs entity-separated views |
| **Partner/vendor tech** | Integrate devices/systems; troubleshoot | Partner tools (limited), Admin (very limited) | Vendor + auditor | External user access; least privilege; time-boxed access; audit evidence |
| **Auditor / finance ops / security** | Review logs, access changes, exports | Admin console (read-only), export tools | Auditor + support | Evidence-grade audit; access review cadence; export access controls |
| **Internal support agent** | Resolve login/linking/access problems | Support tooling (internal) | Support + admin (break-glass) | PHI-like leakage; impersonation controls; overreach across tenants |

---

### 3) Unified identity principles and non-goals

#### What “one authoritative profile” means (and what it does *not* mean)
- **Means**: one human has a single **Person profile** with one sign-in, and can have multiple **tenant memberships** and multiple roles/scopes within each tenant. (Likely; aligns with SaaS multi-tenant reality)  
- **Means**: “which portal do I see?” is determined by **effective access**, not by separate accounts. (Known)  
- **Means**: identity changes (roles, scopes, merges, deactivations) are **audited** and reviewable. (Known/Likely)
- **Does not mean**: we unify/merge people across tenants without explicit linking rules and proof; tenant boundaries remain strict for data access. (Known/Likely)  
- **Does not mean**: households/shared billing are required in v1 (unless decided); delegation can cover most MVP needs. (Likely)

#### Account linking rules (detect + merge duplicates; when we refuse)
**Signals (ordered by reliability)**:
- **Strong**: verified SSO subject (IdP user ID) within a tenant; verified email; verified phone. (Likely)
- **Medium**: same email unverified; same phone unverified; same name + DOB (if collected) + location history. (Assumption: DOB collection varies by vertical)
- **Weak**: name-only, shared household address, device fingerprints (avoid in MVP). (Non-goal v1)

**Linking approach (recommended)**:
- **Step 1 — Link**: allow an admin/support agent to link two profiles under a “pending merge” state with a confidence score and warnings. (Likely)
- **Step 2 — Merge**: merge only when there is at least one strong signal match and no hard conflicts. (Likely)

**Refuse/require escalation when**:
- Two profiles have **different verified emails/phones** and neither can prove ownership. (Likely)
- One profile has **high-privilege roles** (e.g., finance/security admin) and the other does not; require approval workflow. (Likely)
- There are **active disputes/security flags** (e.g., fraud, account takeover suspicion). (Assumption)

#### Non-goals for v1 (explicit)
- **SCIM auto-provisioning** (GA hardening for chains). (Likely)
- **Biometric identity**, device-based identity, or “passwordless-only” enforcement. (Non-goal v1)
- **Cross-tenant discovery** (“find my account across all gyms”) unless explicitly designed and consented. (Likely non-goal v1)
- **Full household billing / family plan financial instruments** (beyond guardian delegation). (Likely)
- **Complex identity proofing** (KYC-style). (Non-goal v1)

---

### 4) Role + permission model (product-level, not technical)

#### Stance
Adopt **RBAC + scopes** with **role templates + exceptions**:
- **Role templates** keep the model learnable (“Front Desk,” “Location Manager,” “Instructor,” “Finance Admin,” “Security Admin,” “Member/Customer,” “Guardian”). (Likely)
- **Scopes** define where the role applies (company/entity/location/department) and optionally which domains (offerings/resources) it can operate on. (Known/Likely)
- **Exceptions** exist, but must be explicit, time-bound where possible, and audited. (Likely)

#### Role taxonomy (small, learnable default set)
| Role | High-level can-do |
|---|---|
| **Customer/Member** | Book/buy, manage own profile, view own receipts/entitlements |
| **Guardian** | Act on behalf of linked minors/dependents (book/pay/waivers) |
| **Front Desk** | POS/admin checkout, check-in/attendance actions, permitted refunds within thresholds, assisted account recovery |
| **Instructor/Coach** | View own schedule/rosters, manage attendance, limited customer notes (future), no finance admin actions |
| **Location Manager** | Manage staff assignments for a location, approve exceptions/refunds within thresholds, local reporting |
| **Finance Admin (Entity-scoped)** | Configure finance policies/exports for a Business Entity, approve high-risk refunds/adjustments, view entity-level reporting |
| **Security Admin (Company-scoped)** | Configure SSO, manage roles/assignments, run access reviews, manage break-glass workflows |
| **Company Admin** | Full admin for tenant governance (recommended to split from Security/Finance in SoD posture) |
| **Auditor (Read-only)** | View audit logs, access change history, exports (no mutation) |
| **Partner/Vendor (Restricted)** | Limited integration admin tools within explicit scope; time-bound access preferred |

#### Scopes (what access can be scoped by)
Minimum MVP scopes (aligned to org hierarchy):
- **Company (tenant)**
- **Business Entity**
- **Location**
- **Department** (optional in MVP; Likely as a dimension)

Additional scopes (support future verticals; MVP-ready structure):
- **Program/Offering category** (e.g., aquatics vs fitness vs spa services) (Likely)
- **Resource** (rooms/courts/equipment) (Likely)
- **Time-bound access** (contractors, temporary managers, support) (Likely)

#### Delegation patterns
- **Guardian acting for minors**: guardian is a first-class role; actions are attributed to guardian with “acting-for” context in audit trails. (Likely)
- **Staff impersonation (support/assisted login)**: allowed only with explicit permission, time-boxed sessions, and prominent banners; high-risk actions require step-up approval. (Likely; confirm)
- **Shared households**: v1 supports delegation links; shared billing instruments and household-level identities are a non-goal unless explicitly required. (Likely)

---

### 5) Portal experience mapping (right user → right experience)

| Surface | Who sees it (persona/role) | Default landing experience | Critical feature gates (protected + why) | Escalation paths when access is missing |
|---|---|---|---|---|
| **Consumer portal/app** | Customer/Member, Guardian, Prospect | “My account” + “Book” + “Membership/Passes” | Payments methods, receipts, dependent management, waiver acceptance; prevent accidental staff/admin access | “Request staff help” flow; “I have another account” linking flow; support ticket |
| **Staff console / POS** | Front Desk, Instructor/Coach, (some) Managers | “Today” (check-in, schedule, quick sale) | Refunds/comps, pay-later, account merges, viewing sensitive customer data; enforce least privilege + audit | “Request elevated access” to Manager; manager approval; support escalation |
| **Admin/Manager console** | Location Manager, Finance Admin, Security Admin, Company Admin, Auditor | “Operations overview” (site/entity scoped) | Role assignment, SSO config, export generation, finance/tax policy, audit logs; enforce SoD + approvals | Access request workflow; time-bound elevation; break-glass (if enabled) |
| **Partner tools** | Vendor tech, integrators | Integration dashboard (scoped) | Integration credentials, device mappings, export configs; least privilege and time-bound | Tenant admin grants access; auto-expiry; audited access reviews |

---

### 6) Identity lifecycle (end-to-end)

#### Invite vs self-signup (and when each is allowed)
- **Self-signup** (consumer): allowed for customers/guardians/prospects with email/phone; creates a Person + tenant membership only when they transact or are explicitly associated to a tenant. (Likely; confirm per go-to-market)
- **Invite** (staff/admin): required for staff and any privileged roles; invitations are scoped (tenant + locations/entities) and expire. (Likely)

**Acceptance criteria**
- Users can authenticate once and be routed to the correct surface(s) based on effective roles/scopes. (Known)
- Staff/admin accounts cannot be created by open self-signup. (Likely)

#### Verification (email/phone; friction tradeoffs)
- **Baseline**: verify at least one channel (email or phone) for account recovery and fraud reduction. (Likely)
- **Step-up**: require verification (or re-auth) for sensitive actions (role changes, merges, exports, refunds above threshold). (Likely)

**Acceptance criteria**
- Verification requirements are explainable and consistent across surfaces; failure states are recoverable. (Likely)

#### Role assignment (who can grant which roles; approvals)
- **Security Admin / Company Admin** can grant staff/admin roles; **Finance Admin** approval required for finance-sensitive roles (SoD). (Likely)
- **Location Manager** can grant location-scoped operational roles (Front Desk, Instructor) within their location scope. (Likely)

**Acceptance criteria**
- Every role grant/revoke emits an audit event with actor, scope, reason, and timestamp. (Known/Likely)

#### Role change (staff turnover, contractor expiry, temporary roles)
- Support **time-bound roles** (contractor end dates, temporary manager coverage). (Likely)
- Deactivation of staff removes access immediately but preserves historical attribution and audit trails. (Known/Likely)

**Acceptance criteria**
- Offboarding is one-click per user with a clear preview of impacts; no “orphaned” privileged sessions remain active. (Likely)

#### Account recovery (lost email/phone; “help me merge accounts”)
- Customer recovery: standard reset/OTP flows plus “I have another account” linking workflow. (Likely)
- Assisted recovery: staff can initiate recovery but cannot take over without explicit controls and audit; step-up recommended. (Likely)

**Acceptance criteria**
- Recovery flows never require creating a new duplicate account as the default “fix.” (Known)

#### Deactivation / deletion (privacy, retention, auditability)
- **Deactivation**: reversible; used for staff offboarding and compromised accounts. (Likely)
- **Deletion**: privacy requests may require anonymization while preserving transactional/audit evidence (HIPAA-like posture). (Likely)

**Acceptance criteria**
- “Delete” actions are restricted, audited, and reflect retention obligations; user-facing messaging is clear. (Likely)

---

### 7) Administration UX (operators must succeed)

#### User search + dedupe
- Search by: email, phone, name, external IdP identifier (if present), member ID, staff ID, last activity. (Likely)
- Dedupe UI: shows match candidates with confidence score and the evidence signals used; warns on unsafe merges. (Likely)

#### Role assignment UI
- Role templates with least-privilege defaults by surface.
- Scoping picker: company/entity/location/department; supports bulk assign for new-location rollouts. (Likely)
- Exceptions: explicit, reason-coded, optionally time-bound. (Likely)

#### Access reviews
- Periodic review checklist (exportable): privileged roles, cross-location access, inactive staff, expiring roles. (Likely)
- Approvals: finance/security-sensitive role changes require approval workflow (SoD). (Likely)

#### Audit trail
- Audit entries for: role changes, merges/links, impersonation sessions, exports, sensitive profile edits, deactivations. (Known/Likely)
- “Who changed what, where, and why” is answerable in one screen. (Known/Likely)

#### Support tooling
- Impersonation (if allowed): time-boxed, bannered, restricted; audited. (Likely)
- Assisted login: generate recovery links/OTPs with limited scope/time. (Likely)
- Escalation: break-glass workflow for tenant admins with approvals and audit evidence export. (Likely)

---

### 8) MVP scope for fitness (capabilities + acceptance criteria)

**12 MVP capabilities grouped into 5 epics.**

#### Epic A — Unified identity foundation (one login, many roles)
1) **Single authoritative Person profile + tenant memberships**
- **JTBD**: “I should have one account even if I’m staff and a member.”  
- **Done**: one login can hold multiple roles; switching surfaces is role-driven, not account-driven.  
- **Dependencies**: auth provider; org hierarchy scoping (Company/Entity/Location).  
- **Commercial**: reduces support tickets; enables multi-site governance posture.

2) **Post-login routing + surface selection**
- **JTBD**: “Send me to the right place every time.”  
- **Done**: deterministic landing based on effective roles; explicit surface switcher if multi-surface.  
- **Dependencies**: role templates; surface definitions.  
- **Commercial**: reduces confusion, speeds adoption for staff.

#### Epic B — Role templates + scoped access (least privilege)
3) **Role templates (customer/guardian/front desk/instructor/manager/finance/security/auditor)**
- **JTBD**: “Assign access without building a custom role model per customer.”  
- **Done**: predefined roles; customer can add limited exceptions; learnable role set.  
- **Dependencies**: admin console.  
- **Commercial**: enterprise-ready without enterprise complexity.

4) **Scope assignments (company/entity/location; department optional)**
- **JTBD**: “Give staff access only to the sites they work at.”  
- **Done**: role assignments require explicit scopes; bulk assignment supported.  
- **Dependencies**: org hierarchy.  
- **Commercial**: procurement and security requirements for chains.

#### Epic C — Lifecycle + governance (invite, offboard, audit)
5) **Staff/admin invite flow (scoped + expiring)**
- **JTBD**: “Onboard staff quickly and safely.”  
- **Done**: invites expire; role and scope selected at invite; acceptance is auditable.  
- **Dependencies**: email/SMS provider (integration).  
- **Commercial**: reduces implementation effort; supports scale.

6) **Offboarding + time-bound roles**
- **JTBD**: “Turn off access immediately when someone leaves.”  
- **Done**: deactivate user, revoke sessions, preserve audit history; optional expirations.  
- **Dependencies**: session management.  
- **Commercial**: reduces risk; expected by chains.

7) **Audit logs for identity/admin actions**
- **JTBD**: “Prove who granted access and why.”  
- **Done**: searchable audit events for access changes and sensitive actions; exportable.  
- **Dependencies**: audit pipeline.  
- **Commercial**: enterprise trust + procurement readiness.

#### Epic D — Dedupe + account linking (support load killer)
8) **User search + candidate match suggestions**
- **JTBD**: “Find a user fast and detect likely duplicates.”  
- **Done**: search across identifiers; system suggests candidates; confidence visible.  
- **Dependencies**: indexing/search.  
- **Commercial**: reduces support and implementation churn.

9) **Link-then-merge workflow with safeguards**
- **JTBD**: “Fix duplicates without breaking access or data.”  
- **Done**: link step is reversible; merges require strong signals; unsafe merges are blocked or require approval.  
- **Dependencies**: audit logs; approval workflow.  
- **Commercial**: prevents high-severity incidents.

#### Epic E — Delegation + assisted support (real-world operations)
10) **Guardian delegation for minors/dependents**
- **JTBD**: “Book/pay/waive on behalf of a child.”  
- **Done**: guardian can act-for dependent; actions are attributed correctly; consent messaging is clear.  
- **Dependencies**: dependent profile model.  
- **Commercial**: essential for parks/rec adjacency; common in youth fitness programs.

11) **Assisted recovery (staff-initiated, controlled)**
- **JTBD**: “Help customers recover access without creating new accounts.”  
- **Done**: staff can initiate recovery with limited powers; all actions are audited.  
- **Dependencies**: messaging provider; support UX.  
- **Commercial**: reduces churn and support time.

12) **Impersonation (if approved) with strict guardrails**
- **JTBD**: “Support resolves issues quickly, safely.”  
- **Done**: time-boxed sessions, bannered, restricted, audited; step-up required for sensitive actions.  
- **Dependencies**: policy/approvals; audit logs.  
- **Commercial**: accelerates pilot success; reduces escalations.

---

### 9) Migration and rollout strategy (from fragmented identities → unified)

#### Pilots → GA plan (phased rollout)
- **Phase 0 (internal)**: identity model + admin UX + audit events; run synthetic migrations and abuse tests. (Likely)
- **Phase 1 (pilot tenants)**: migrate staff identities first (SSO optional), then members/customers; enforce link-first dedupe; daily review queue. (Likely)
- **Phase 2 (expansion)**: enable broader self-signup, guardian flows, and tighter step-up verification; add periodic access reviews. (Likely)
- **Phase 3 (GA hardening)**: SCIM, stronger immutability/tamper-evidence for audit exports, and refined delegated admin roles. (Likely)

#### Data migration approach
- **Inputs**: legacy member lists, staff lists, CRM leads, access control user maps (if any). (Likely)
- **Dedupe strategy**:
  - Deterministic matches first (verified email/phone, consistent external IDs).
  - Probabilistic matches second (name + DOB + location history) placed into **manual review**. (Assumption: DOB availability varies)
- **Unsafe cases**: shared emails, minors without identifiers, conflicting verified contacts, staff+member overlaps—require operator review and/or customer outreach. (Known/Likely)
- **Rollback**: link-first approach limits irreversible merges; keep pre-migration snapshots and exportable mapping tables. (Likely)

#### Customer communication + training
- Operator playbooks: “how to invite staff,” “how to link duplicates,” “how to handle minors,” “how to request access.” (Likely)
- End-user comms: clear messaging that one login works across surfaces; avoid instructing users to create new accounts. (Known/Likely)

#### Success metrics
- **Duplicate profile rate** (new + legacy) and trend.
- **Failed login rate** and recovery completion rate.
- **Median time to onboard staff** (invite → first successful login).
- **Access incidents** (wrong-scope access attempts; blocked high-risk actions).
- **Support tickets** per location/week related to login/linking/permissions. (Likely)

---

### 10) Risks, tradeoffs, and guardrails

#### Top 8 risks specific to unified identity
1) **Incorrect merge causes access or data corruption** (Likely)  
2) **Over-broad roles/scopes leak sensitive data** (Known/Likely)  
3) **Impersonation becomes a liability** (Likely)  
4) **SSO misconfiguration blocks staff access at go-live** (Likely)  
5) **Minors/guardian consent mishandled** (Assumption; varies by vertical)  
6) **Too many exceptions make the model unlearnable** (Likely)  
7) **Inconsistent enforcement across surfaces (web/POS/admin)** (Likely)  
8) **Audit evidence not procurement-grade** (Known/Likely)

#### Guardrails (keep it learnable + operable)
- Small default role set; discourage custom roles in v1. (Likely)
- Scopes are mandatory; default-deny for privileged actions. (Known/Likely)
- Link-then-merge with confidence and approvals for high-risk merges. (Likely)
- Audit everything sensitive; exports are access-controlled and monitored. (Known/Likely)
- Step-up verification for sensitive actions; clear user messaging. (Likely)

#### Explicit tradeoffs we accept in v1 (and why)
- **We prioritize operability over perfect flexibility**: role templates + limited exceptions vs full custom RBAC designer. (Likely)
- **We prioritize safety over automation**: manual review for ambiguous dedupe cases. (Likely)
- **We prioritize tenant security over cross-tenant convenience**: no global account discovery without explicit consent and design. (Likely)

---

### 11) Open questions (ask only what materially changes product scope)

1) Is the authoritative Person identity **global across our platform** (multi-tenant memberships) or **tenant-local**?  
2) Do we require **phone** as a first-class identifier in MVP, or is email-only acceptable for fitness-first?  
3) Are we committing to **staff/admin SSO** in MVP for chain pilots (recommended), and which IdP patterns must we support first (OIDC/SAML)?  
4) Do we allow **impersonation** at all; if yes, what approvals and time limits are required (and does it differ by role like Support vs Location Manager)?  
5) What is the **minor model** for MVP: can minors self-authenticate, or must all actions be guardian-mediated?  
6) Do we need **department-scoped roles** in MVP, or can we defer to location scope only?  
7) What is the required **audit retention duration** for pilot procurement (e.g., 1 year vs 7 years)?  
8) Do we need a formal **break-glass** workflow in MVP (time-bound elevation), or can it be pilot-only ops process initially?


