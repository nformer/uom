### Feature — User Management (Member directory + Staff/Admin onboarding + Role administration)

**Purpose**: Provide a single, discoverable definition of operator-facing “User Management” requirements that are currently distributed across the Unified User Model core construct and Epic E governance modules.

**Primary sources**
- `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md`
- `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` (Module 3.6 SSO + RBAC/ABAC governance)
- `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` (Module 3.1 Member auth & profile — notes on directory/export scope)

---

### 1) Scope (what “User Management” means here)

#### In scope
- **Member directory (operator-facing)**
  - Search/find people (members, staff, admins) by common identifiers.
  - View a person’s effective tenant memberships, roles, and scopes.
  - Dedupe support: candidate match suggestions + link-then-merge workflow safeguards (where enabled).
  - Exportable member directory (role-gated) as part of governance-grade exports.
- **Staff/admin onboarding**
  - Invite-only creation for staff/admin (no open self-signup), scoped + expiring invitations.
  - Offboarding/deactivation that revokes access immediately while preserving attribution/audit history.
- **Role administration**
  - Role templates + scoped assignments (company/entity/location/department).
  - Separation-of-duties expectations (Security Admin vs Finance Admin vs operational roles).
  - Access reviews (exportable evidence) and auditing of role changes and SSO config changes.

#### Out of scope (explicit or implied)
- **SCIM auto-provisioning** (deferred / GA hardening).
- A fully-custom “RBAC designer” (role templates + limited exceptions are preferred).
- Member self-serve “directory export” (member-facing export is out of scope in Epic C).

---

### 2) Primary surfaces
- **Admin/Manager Console**: Users directory, role assignments (scopes), access review export, audit views (Epic E).
- **Staff console / POS**: Assisted recovery/linking entrypoints (as permitted), but not a full admin surface.
- **Member Portal/App**: Member authentication + basic profile management only (Epic C); not staff/admin provisioning.
- **System Admin Console (internal)**: Break-glass/time-boxed internal access and (optional) impersonation guardrails (Epic E).

---

### 3) Roles (who does what)

Canonical role taxonomy is defined in the Unified User Model. For this feature, the key operator roles are:
- **Security Admin / Company Admin**: manages staff/admin role grants, SSO configuration, access reviews.
- **Location Manager**: can grant location-scoped operational roles within their scope (e.g., Front Desk, Instructor).
- **Finance Admin**: approval for finance-sensitive roles/actions (separation-of-duties posture).
- **Auditor**: read-only access to audit logs, evidence exports, access review exports.
- **System/Platform Admin (internal)**: break-glass only; time-bound and fully audited (not tenant admin).

---

### 4) Key user management journeys (operator-grade)

#### J1 — Find a person (directory search)
- Search by email, phone, name, external IdP identifier (if present), member ID, staff ID, last activity.
- The directory must include both member and staff/admin identities (one authoritative Person per human).

#### J2 — Invite staff/admin (provision access)
- Staff/admin accounts are created via **invite** (scoped + expiring), not open self-signup.
- Invite flow selects role template(s) + scope(s) up front.
- Invite acceptance is auditable.

#### J3 — Assign/revoke roles and scopes (role administration)
- Admin: “Users → Role assignments (scopes)”.
- Every role grant/revoke is auditable with actor, scope, reason, timestamp.
- Scopes are mandatory for privileged roles; least-privilege defaults.

#### J4 — Run an access review (evidence)
- Export evidence listing privileged roles, cross-location access, inactive staff, and expiring/time-bound roles.
- Exports/downloads are access-controlled and audited.

#### J5 — Offboard/deactivate (remove access safely)
- Deactivation removes access immediately (including sessions), preserves historical attribution and audit history.
- “Delete” (privacy) is restricted and auditable; may require anonymization while preserving evidence.

#### J6 — Dedupe/link/merge (support load reduction)
- Candidate match suggestions with confidence signals.
- Link-then-merge workflow with safeguards and approvals for high-risk merges (especially privileged roles).

---

### 5) Requirements (consolidated, with traceability)

#### Directory + search
- **UM-REQ-001 (P0)**: The system shall provide an operator-facing directory/search that can locate a Person by email, phone, name, external IdP identifier (if present), member ID, staff ID, and last activity.
  - **Source(s)**: Unified User Model → “Administration UX → User search + dedupe”.

#### Staff/admin onboarding
- **UM-REQ-002 (P0)**: Staff/admin accounts shall be **invite-only** (no open self-signup) with scoped, expiring invitations.
  - **Source(s)**: Unified User Model → “Invite vs self-signup”.
- **UM-REQ-003 (P0)**: Offboarding/deactivation shall revoke access immediately while preserving attribution and audit trails.
  - **Source(s)**: Unified User Model → “Role change… Deactivation”; “Acceptance criteria… Offboarding”.

#### Role administration (RBAC + scopes) + evidence
- **UM-REQ-004 (P0)**: The Admin Console shall support “Users → Role assignments (scopes)” using role templates and explicit scopes (company/entity/location/department).
  - **Source(s)**: Epic E → `02_Modules_and_Features.md` → Module 3.6 “Primary screens / flows”; Unified User Model → “Role assignment UI”.
- **UM-REQ-005 (P0)**: Every role grant/revoke shall emit an audit event with actor, scope, reason, and timestamp.
  - **Source(s)**: Epic E → Module 3.6 “Audit events”; Unified User Model → “Acceptance criteria… role grant/revoke audit”.
- **UM-REQ-006 (P0)**: The Admin Console shall support exporting access review evidence (privileged roles, inactive staff, expiring roles), with audited generation/download.
  - **Source(s)**: Epic E → Module 3.6 “Access reviews export”; Epic E PRD → “Must-have exports include role assignments/access review evidence”; Unified User Model → “Access reviews”.

#### Member directory export scope boundary
- **UM-REQ-007 (P1)**: The system shall support an exportable, role-gated member directory as part of governance-grade exports (operators), while member self-export remains out of scope for Epic C.
  - **Source(s)**: Epic C → `02_Modules_and_Features.md` → Module 3.1 “Reporting/exports”; Epic E → exports posture.

---

### 6) Known gaps / clarifications needed (to make implementation unambiguous)

These items are implied by the sources above but are not yet specified as explicit UX/flow requirements:
- **Member Directory UI details**: list views, filters, pagination, profile detail layout, which fields are editable by which roles, and whether directory is “people only” vs “people + memberships/entitlements view”.
- **Role exception model**: whether “exceptions” are allowed in MVP beyond templates (and how they are displayed, time-bounded, and audited).
- **Dedupe/merge safety policy**: concrete “strong signal” requirements and approval thresholds for merges involving privileged roles.

---

### 7) Traceability appendix (quick pointers)
- Directory/search/dedupe UX: `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md` → “Administration UX”.
- Staff/admin invite-only onboarding: same doc → “Invite vs self-signup”.
- Role admin + access review export surface: `ProductRequirements/Epics/Epic E - Enterprise Controls + Data Portability/02_Modules_and_Features.md` → Module 3.6.
- Member directory export boundary note: `ProductRequirements/Epics/Epic C - Member Experience + Basic CRM/02_Modules_and_Features.md` → Module 3.1.


